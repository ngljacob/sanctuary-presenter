import { execFile } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

export interface ImportedPptSlide {
  label: string;
  heading?: string;
  lines: string[];
  stageNotes?: string;
  imageUrl?: string;
}

export interface ImportedPptResult {
  fileName: string;
  mode: 'images' | 'text';
  converter: 'powerpoint' | 'libreoffice' | 'pptx-xml';
  slides: ImportedPptSlide[];
}

function toMediaUrl(filePath: string): string {
  return `sanctuary-media://local/?path=${encodeURIComponent(filePath)}`;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
}

/**
 * Extracts readable paragraphs from a PowerPoint XML slide or notes file.
 */
export function extractParagraphsFromPptxXml(xml: string): string[] {
  const paragraphs: string[] = [];
  const pMatches = xml.match(/<a:p\b[^>]*>[\s\S]*?<\/a:p>/g) ?? [];
  for (const pBlock of pMatches) {
    const tMatches = pBlock.match(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g) ?? [];
    if (tMatches.length === 0) continue;
    const text = tMatches
      .map((tag) => decodeXmlEntities(tag.replace(/<[^>]+>/g, '')))
      .join('')
      .trim();
    if (text.length > 0) {
      paragraphs.push(text);
    }
  }
  return paragraphs;
}

/**
 * Tier 1 (Windows): Export every slide of a .ppt/.pptx as crisp 1920x1080 PNG images
 * using installed Microsoft PowerPoint via COM automation (no visible window).
 */
async function tryPowerPointComExport(
  sourceFile: string,
  outDir: string
): Promise<ImportedPptSlide[] | null> {
  if (process.platform !== 'win32') return null;

  fs.mkdirSync(outDir, { recursive: true });
  const scriptPath = path.join(os.tmpdir(), `sanctuary-ppt-${Date.now()}.ps1`);
  const escapedSrc = sourceFile.replace(/'/g, "''");
  const escapedOut = outDir.replace(/'/g, "''");

  const psScript = `
$ErrorActionPreference = 'Stop'
$ppt = $null
$pres = $null
try {
  $ppt = New-Object -ComObject PowerPoint.Application
  $pres = $ppt.Presentations.Open('${escapedSrc}', $true, $true, $false)
  $count = $pres.Slides.Count
  $notesList = @()
  for ($i = 1; $i -le $count; $i++) {
    $slide = $pres.Slides.Item($i)
    $pngPath = Join-Path '${escapedOut}' ("slide-{0:D3}.png" -f $i)
    $slide.Export($pngPath, "PNG", 1920, 1080)
    $noteText = ""
    try {
      if ($slide.HasNotesPage -and $slide.NotesPage.Shapes.Placeholders.Count -ge 2) {
        $noteText = $slide.NotesPage.Shapes.Placeholders.Item(2).TextFrame.TextRange.Text
      }
    } catch {}
    $notesList += $noteText
  }
  $notesJson = $notesList | ConvertTo-Json -Compress
  Set-Content -Path (Join-Path '${escapedOut}' 'notes.json') -Value $notesJson -Encoding UTF8
  Write-Output "OK:$count"
} finally {
  if ($pres) { try { $pres.Close() } catch {} }
  if ($ppt) {
    try {
      if ($ppt.Presentations.Count -eq 0) { $ppt.Quit() }
    } catch {}
  }
}
`;

  try {
    fs.writeFileSync(scriptPath, psScript, 'utf-8');
    const { stdout } = await execFileAsync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
      { timeout: 60000 }
    );
    if (!stdout.includes('OK:')) return null;

    const pngFiles = fs
      .readdirSync(outDir)
      .filter((f) => f.toLowerCase().endsWith('.png'))
      .sort();
    if (pngFiles.length === 0) return null;

    let notes: string[] = [];
    const notesPath = path.join(outDir, 'notes.json');
    if (fs.existsSync(notesPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(notesPath, 'utf-8').replace(/^\uFEFF/, ''));
        notes = Array.isArray(parsed) ? parsed : typeof parsed === 'string' ? [parsed] : [];
      } catch {
        notes = [];
      }
    }

    return pngFiles.map((file, idx) => ({
      label: `Slide ${idx + 1}`,
      lines: [],
      stageNotes: notes[idx]?.trim() || undefined,
      imageUrl: toMediaUrl(path.join(outDir, file)),
    }));
  } catch {
    return null;
  } finally {
    try {
      fs.unlinkSync(scriptPath);
    } catch {
      // Ignore cleanup errors
    }
  }
}

/**
 * Tier 2: Check for LibreOffice soffice headless conversion to HTML/PNG images.
 */
async function findSofficeBinary(): Promise<string | null> {
  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Program Files\\LibreOffice\\program\\soffice.exe',
          'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe',
          'soffice',
        ]
      : ['soffice', 'libreoffice'];

  for (const bin of candidates) {
    if (bin.includes('\\') || bin.includes('/')) {
      if (fs.existsSync(bin)) return bin;
    } else {
      try {
        await execFileAsync(bin, ['--version'], { timeout: 5000 });
        return bin;
      } catch {
        // Not on PATH
      }
    }
  }
  return null;
}

async function tryLibreOfficeExport(
  sourceFile: string,
  outDir: string
): Promise<ImportedPptSlide[] | null> {
  const soffice = await findSofficeBinary();
  if (!soffice) return null;

  fs.mkdirSync(outDir, { recursive: true });
  try {
    // Convert Impress presentation to HTML which generates individual slide PNGs (img0.png, img1.png...)
    await execFileAsync(
      soffice,
      ['--headless', '--convert-to', 'html:impress_html_Export', '--outdir', outDir, sourceFile],
      { timeout: 60000 }
    );

    const imgs = fs
      .readdirSync(outDir)
      .filter((f) => /^img\d+\.(png|jpg|jpeg)$/i.test(f))
      .sort((a, b) => {
        const na = parseInt(a.replace(/\D+/g, ''), 10);
        const nb = parseInt(b.replace(/\D+/g, ''), 10);
        return na - nb;
      });

    if (imgs.length === 0) return null;

    return imgs.map((file, idx) => ({
      label: `Slide ${idx + 1}`,
      lines: [],
      imageUrl: toMediaUrl(path.join(outDir, file)),
    }));
  } catch {
    return null;
  }
}

/**
 * Tier 3 (Universal Zero-Dependency Fallback): Extract text & speaker notes
 * directly from .pptx ZIP XML archives so .pptx files ALWAYS import even without
 * PowerPoint or LibreOffice installed.
 */
async function tryPptxXmlImport(sourceFile: string): Promise<ImportedPptSlide[] | null> {
  if (!sourceFile.toLowerCase().endsWith('.pptx')) return null;

  const extractDir = path.join(os.tmpdir(), `sanctuary-pptx-xml-${Date.now()}`);
  fs.mkdirSync(extractDir, { recursive: true });

  try {
    if (process.platform === 'win32') {
      const escapedSrc = sourceFile.replace(/'/g, "''");
      const escapedDst = extractDir.replace(/'/g, "''");
      await execFileAsync(
        'powershell.exe',
        [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory('${escapedSrc}', '${escapedDst}')`,
        ],
        { timeout: 30000 }
      );
    } else {
      await execFileAsync('unzip', ['-qq', sourceFile, '-d', extractDir], { timeout: 30000 });
    }

    const slidesDir = path.join(extractDir, 'ppt', 'slides');
    if (!fs.existsSync(slidesDir)) return null;

    const slideFiles = fs
      .readdirSync(slidesDir)
      .filter((f) => /^slide\d+\.xml$/i.test(f))
      .sort((a, b) => {
        const na = parseInt(a.replace(/\D+/g, ''), 10);
        const nb = parseInt(b.replace(/\D+/g, ''), 10);
        return na - nb;
      });

    if (slideFiles.length === 0) return null;

    const notesDir = path.join(extractDir, 'ppt', 'notesSlides');

    return slideFiles.map((file, idx) => {
      const slideNum = parseInt(file.replace(/\D+/g, ''), 10);
      const xml = fs.readFileSync(path.join(slidesDir, file), 'utf-8');
      const paragraphs = extractParagraphsFromPptxXml(xml);

      let stageNotes: string | undefined;
      const notesFile = path.join(notesDir, `notesSlide${slideNum}.xml`);
      if (fs.existsSync(notesFile)) {
        const notesXml = fs.readFileSync(notesFile, 'utf-8');
        const noteLines = extractParagraphsFromPptxXml(notesXml).filter(
          (line) => !/^\d+$/.test(line)
        );
        if (noteLines.length > 0) {
          stageNotes = noteLines.join(' ');
        }
      }

      const heading = paragraphs.length > 1 ? paragraphs[0] : undefined;
      const lines =
        paragraphs.length > 1
          ? paragraphs.slice(1)
          : paragraphs.length === 1
            ? paragraphs
            : ['(Visual slide — install PowerPoint or LibreOffice for image export)'];

      return {
        label: `Slide ${idx + 1}`,
        heading,
        lines,
        stageNotes,
      };
    });
  } catch {
    return null;
  } finally {
    try {
      fs.rmSync(extractDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  }
}

export async function importPowerPointFile(
  sourceFile: string,
  userDataDir: string
): Promise<ImportedPptResult> {
  const fileName = path.basename(sourceFile, path.extname(sourceFile));
  const safeSlug = fileName.replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 40) || 'slides';
  const outDir = path.join(userDataDir, 'imported-ppts', `${safeSlug}-${Date.now()}`);

  // 1. Try Microsoft PowerPoint COM export (pixel-exact PNG images)
  const pptSlides = await tryPowerPointComExport(sourceFile, outDir);
  if (pptSlides && pptSlides.length > 0) {
    return {
      fileName,
      mode: 'images',
      converter: 'powerpoint',
      slides: pptSlides,
    };
  }

  // 2. Try LibreOffice headless export (pixel-exact PNG images)
  const loSlides = await tryLibreOfficeExport(sourceFile, outDir);
  if (loSlides && loSlides.length > 0) {
    return {
      fileName,
      mode: 'images',
      converter: 'libreoffice',
      slides: loSlides,
    };
  }

  // 3. Universal built-in .pptx XML extractor (always works offline with zero external apps)
  const xmlSlides = await tryPptxXmlImport(sourceFile);
  if (xmlSlides && xmlSlides.length > 0) {
    return {
      fileName,
      mode: 'text',
      converter: 'pptx-xml',
      slides: xmlSlides,
    };
  }

  throw new Error(
    'Could not import this PowerPoint file. For legacy .ppt files, please save as .pptx or install Microsoft PowerPoint / LibreOffice.'
  );
}
