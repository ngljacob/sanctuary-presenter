import { execFile } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

export interface OfflineOcrResult {
  text: string;
  lines: string[];
  rotationDegrees: number;
  engine: 'windows-ocr';
}

const WINRT_OCR_SCRIPT = `
param([string]$ImagePath)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
[void][Windows.Graphics.Imaging.BitmapTransform, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
[void][Windows.Graphics.Imaging.BitmapRotation, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
[void][Windows.Graphics.Imaging.BitmapPixelFormat, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
[void][Windows.Graphics.Imaging.BitmapAlphaMode, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
[void][Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
[void][Windows.Graphics.Imaging.ExifOrientationMode, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
[void][Windows.Graphics.Imaging.ColorManagementMode, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
[void][Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
[void][Windows.Media.Ocr.OcrResult, Windows.Foundation, ContentType = WindowsRuntime]

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
})[0]

function Await-WinRT($winrtTask, $resultType) {
  $netTask = $asTaskGeneric.MakeGenericMethod($resultType).Invoke($null, @($winrtTask))
  $netTask.Wait() | Out-Null
  return $netTask.Result
}

function Score-OcrLines($lines) {
  $score = 0
  foreach ($line in $lines) {
    $words = [regex]::Matches($line, '[A-Za-z]{3,}')
    foreach ($w in $words) {
      $len = $w.Value.Length
      if ($len -ge 4) { $score += 3 } else { $score += 1 }
    }
  }
  return $score
}

$ocrEngine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if ($null -eq $ocrEngine) {
  $avail = [Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages
  if ($avail.Count -gt 0) {
    $ocrEngine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($avail[0])
  }
}
if ($null -eq $ocrEngine) {
  throw 'Windows OCR language pack is not installed on this PC.'
}

$fullPath = [System.IO.Path]::GetFullPath($ImagePath)
$fileStream = [System.IO.File]::OpenRead($fullPath)
$stream = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($fileStream)
$decoder = Await-WinRT ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])

$rotations = @(
  @{ Deg = 0; Enum = [Windows.Graphics.Imaging.BitmapRotation]::None },
  @{ Deg = 90; Enum = [Windows.Graphics.Imaging.BitmapRotation]::Clockwise90Degrees },
  @{ Deg = 270; Enum = [Windows.Graphics.Imaging.BitmapRotation]::Clockwise270Degrees },
  @{ Deg = 180; Enum = [Windows.Graphics.Imaging.BitmapRotation]::Clockwise180Degrees }
)

$bestScore = -1
$bestLines = @()
$bestDeg = 0

foreach ($rot in $rotations) {
  $transform = New-Object Windows.Graphics.Imaging.BitmapTransform
  $transform.Rotation = $rot.Enum
  $bmp = Await-WinRT (
    $decoder.GetSoftwareBitmapAsync(
      [Windows.Graphics.Imaging.BitmapPixelFormat]::Bgra8,
      [Windows.Graphics.Imaging.BitmapAlphaMode]::Premultiplied,
      $transform,
      [Windows.Graphics.Imaging.ExifOrientationMode]::RespectExifOrientation,
      [Windows.Graphics.Imaging.ColorManagementMode]::DoNotColorManage
    )
  ) ([Windows.Graphics.Imaging.SoftwareBitmap])

  $ocrResult = Await-WinRT ($ocrEngine.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])
  $lines = @()
  foreach ($l in $ocrResult.Lines) {
    $t = ($l.Text -replace '\\s+', ' ').Trim()
    if ($t.Length -gt 0) { $lines += $t }
  }
  $score = Score-OcrLines $lines
  $bmp.Dispose()

  if ($score -gt $bestScore) {
    $bestScore = $score
    $bestLines = $lines
    $bestDeg = $rot.Deg
  }
  # Fast exit if upright 0 deg already reads clearly
  if ($rot.Deg -eq 0 -and $score -ge 45) {
    break
  }
}

$stream.Dispose()
$fileStream.Dispose()

$output = [PSCustomObject]@{
  text = ($bestLines -join "\`n")
  lines = $bestLines
  rotationDegrees = $bestDeg
}
$output | ConvertTo-Json -Depth 4 -Compress
`;

/**
 * Runs 100% offline optical character recognition using Windows' built-in WinRT OcrEngine.
 * Automatically tries 0°, 90°, 270°, and 180° rotations so sideways phone photos of hymnals
 * are recognized cleanly without internet or an API key.
 */
export async function runOfflineWindowsOcr(imagePath: string): Promise<OfflineOcrResult> {
  if (!fs.existsSync(imagePath)) {
    throw new Error('Selected song image file could not be found.');
  }
  if (process.platform !== 'win32') {
    throw new Error('Built-in Offline OCR is currently supported on Windows 10/11.');
  }

  const tmpScript = path.join(
    os.tmpdir(),
    `sanctuary-ocr-${process.pid}-${Date.now()}.ps1`
  );
  fs.writeFileSync(tmpScript, WINRT_OCR_SCRIPT, 'utf8');

  try {
    const stdout = await new Promise<string>((resolve, reject) => {
      execFile(
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-ExecutionPolicy',
          'Bypass',
          '-File',
          tmpScript,
          imagePath,
        ],
        { maxBuffer: 8 * 1024 * 1024, timeout: 45_000, windowsHide: true },
        (err, out, errOut) => {
          if (err) {
            const detail = (errOut || err.message || '').trim();
            reject(new Error(`Offline OCR failed: ${detail.slice(0, 220)}`));
            return;
          }
          resolve(out);
        }
      );
    });

    const trimmed = stdout.trim();
    if (!trimmed) {
      throw new Error('Offline OCR returned no readable text. Try a sharper, well-lit photo.');
    }

    const parsed = JSON.parse(trimmed) as {
      text?: string;
      lines?: string[] | string;
      rotationDegrees?: number;
    };

    const lines = Array.isArray(parsed.lines)
      ? parsed.lines.map((l) => String(l ?? '').trim()).filter(Boolean)
      : typeof parsed.lines === 'string' && parsed.lines.trim()
        ? [parsed.lines.trim()]
        : [];
    const text = typeof parsed.text === 'string' && parsed.text.trim()
      ? parsed.text.trim()
      : lines.join('\n');

    if (!text) {
      throw new Error(
        'No readable lyrics were detected in this photo. Try a closer, brighter photo of the lyrics.'
      );
    }

    return {
      text,
      lines,
      rotationDegrees: typeof parsed.rotationDegrees === 'number' ? parsed.rotationDegrees : 0,
      engine: 'windows-ocr',
    };
  } finally {
    try {
      fs.unlinkSync(tmpScript);
    } catch {
      // Ignore cleanup errors
    }
  }
}
