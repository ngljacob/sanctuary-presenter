import { execFile } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

export interface ImportedDocumentResult {
  filePath: string;
  fileName: string;
  fileExt: string;
  text: string;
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
 * Extracts clean line-by-line paragraphs from Word OpenXML (word/document.xml),
 * preserving blank lines between stanzas and soft line breaks (<w:br/>).
 */
export function extractTextFromDocxXml(xml: string): string {
  const paragraphs: string[] = [];
  const pMatches = xml.match(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g) ?? [];

  for (const pBlock of pMatches) {
    // Replace explicit line breaks and tabs inside runs before stripping tags
    const withBreaks = pBlock
      .replace(/<w:br\b[^>]*\/>/g, '\n')
      .replace(/<w:cr\b[^>]*\/>/g, '\n')
      .replace(/<w:tab\b[^>]*\/>/g, ' ');

    const tokens = withBreaks.match(/<w:t\b[^>]*>[\s\S]*?<\/w:t>|\n/g) ?? [];
    if (tokens.length === 0) {
      paragraphs.push('');
      continue;
    }

    const joined = tokens
      .map((tok) => (tok === '\n' ? '\n' : decodeXmlEntities(tok.replace(/<[^>]+>/g, ''))))
      .join('');

    const subLines = joined.split('\n').map((line) => line.replace(/\s+/g, ' ').trim());
    paragraphs.push(...subLines);
  }

  return paragraphs
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function extractDocxFile(sourceFile: string): Promise<string> {
  const extractDir = path.join(os.tmpdir(), `sanctuary-docx-${Date.now()}`);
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

    const docXmlPath = path.join(extractDir, 'word', 'document.xml');
    if (!fs.existsSync(docXmlPath)) {
      throw new Error('This .docx file does not contain readable Word text.');
    }

    const xml = fs.readFileSync(docXmlPath, 'utf-8');
    return extractTextFromDocxXml(xml);
  } finally {
    try {
      fs.rmSync(extractDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  }
}

async function extractLegacyDocFile(sourceFile: string): Promise<string> {
  const outDir = path.join(os.tmpdir(), `sanctuary-doc-${Date.now()}`);
  fs.mkdirSync(outDir, { recursive: true });
  const outTxt = path.join(outDir, 'extracted.txt');

  try {
    // 1. Try Microsoft Word COM on Windows
    if (process.platform === 'win32') {
      const scriptPath = path.join(os.tmpdir(), `sanctuary-word-${Date.now()}.ps1`);
      const escapedSrc = sourceFile.replace(/'/g, "''");
      const escapedOut = outTxt.replace(/'/g, "''");
      const psScript = `
$ErrorActionPreference = 'Stop'
$word = $null
$doc = $null
try {
  $word = New-Object -ComObject Word.Application
  $word.Visible = $false
  $doc = $word.Documents.Open('${escapedSrc}', $false, $true)
  $text = $doc.Content.Text
  Set-Content -Path '${escapedOut}' -Value $text -Encoding UTF8
} finally {
  if ($doc) { try { $doc.Close($false) } catch {} }
  if ($word) { try { $word.Quit() } catch {} }
}
`;
      try {
        fs.writeFileSync(scriptPath, psScript, 'utf-8');
        await execFileAsync(
          'powershell.exe',
          ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
          { timeout: 30000 }
        );
        if (fs.existsSync(outTxt)) {
          const text = fs
            .readFileSync(outTxt, 'utf-8')
            .replace(/^\uFEFF/, '')
            .replace(/\r/g, '\n')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
          if (text) return text;
        }
      } catch {
        // Fall through to LibreOffice
      } finally {
        try {
          fs.unlinkSync(scriptPath);
        } catch {
          // Ignore
        }
      }
    }

    // 2. Try LibreOffice headless fallback
    const candidates =
      process.platform === 'win32'
        ? [
            'C:\\Program Files\\LibreOffice\\program\\soffice.exe',
            'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe',
            'soffice',
          ]
        : ['soffice', 'libreoffice'];

    for (const bin of candidates) {
      if ((bin.includes('\\') || bin.includes('/')) && !fs.existsSync(bin)) continue;
      try {
        await execFileAsync(
          bin,
          ['--headless', '--convert-to', 'txt:Text', '--outdir', outDir, sourceFile],
          { timeout: 30000 }
        );
        const txtFile = fs.readdirSync(outDir).find((f) => f.toLowerCase().endsWith('.txt'));
        if (txtFile) {
          const text = fs
            .readFileSync(path.join(outDir, txtFile), 'utf-8')
            .replace(/^\uFEFF/, '')
            .trim();
          if (text) return text;
        }
      } catch {
        // Try next candidate
      }
    }

    throw new Error(
      'Could not read this legacy .doc file. Please save it as .docx or .pdf in Word, or paste the lyrics directly.'
    );
  } finally {
    try {
      fs.rmSync(outDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  }
}

async function extractPdfFile(sourceFile: string): Promise<string> {
  const buffer = fs.readFileSync(sourceFile);
  // Require the internal parser module directly so pdf-parse v1.1.1 never runs its self-test script
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const pdfParse = require('pdf-parse/lib/pdf-parse.js') as (
    dataBuffer: Buffer
  ) => Promise<{ text?: string }>;

  const result = await pdfParse(buffer);
  const text = (result?.text ?? '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!text) {
    throw new Error(
      'This PDF appears to be a scanned image with no selectable text. Try "Scan Song Photo (AI)" or paste the lyrics directly.'
    );
  }
  return text;
}

/**
 * Extracts lyrics / document text from .docx, .doc, .pdf, .txt, or .md files
 * so Sanctuary can automatically build clean congregation slides.
 */
export async function importDocumentFile(sourceFile: string): Promise<ImportedDocumentResult> {
  const ext = path.extname(sourceFile).toLowerCase();
  const fileName = path.basename(sourceFile, ext);

  let text = '';
  if (ext === '.docx') {
    text = await extractDocxFile(sourceFile);
  } else if (ext === '.doc') {
    text = await extractLegacyDocFile(sourceFile);
  } else if (ext === '.pdf') {
    text = await extractPdfFile(sourceFile);
  } else {
    text = fs.readFileSync(sourceFile, 'utf-8').replace(/^\uFEFF/, '').trim();
  }

  if (!text.trim()) {
    throw new Error(`No readable lyrics or text were found in "${path.basename(sourceFile)}".`);
  }

  return {
    filePath: sourceFile,
    fileName,
    fileExt: ext.replace(/^\./, '') || 'txt',
    text,
  };
}
