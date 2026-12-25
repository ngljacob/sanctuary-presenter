import { BaptistHymn } from './hymnalEngine';
import { Slide } from '../types/presentation';

export interface ScannedHymnSection {
  type: 'verse' | 'chorus' | 'bridge' | 'ending';
  label: string;
  lines: string[];
}

export interface ScannedHymnResult {
  title: string;
  subtitle?: string;
  author?: string;
  sections: ScannedHymnSection[];
}

/**
 * Parses Gemini's JSON text response safely (handling optional markdown code fences).
 */
export function parseScannedHymnJson(rawText: string): ScannedHymnResult {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const parsed = JSON.parse(cleaned) as Partial<ScannedHymnResult>;
  const title =
    typeof parsed.title === 'string' && parsed.title.trim()
      ? parsed.title.trim()
      : 'Untitled Hymn';

  const rawSections = Array.isArray(parsed.sections) ? parsed.sections : [];
  const sections: ScannedHymnSection[] = rawSections
    .map((sec, idx) => {
      const type: ScannedHymnSection['type'] =
        sec?.type === 'chorus' || sec?.type === 'bridge' || sec?.type === 'ending'
          ? sec.type
          : 'verse';
      const lines = Array.isArray(sec?.lines)
        ? sec.lines.map((l) => String(l ?? '').trim()).filter(Boolean)
        : [];
      const fallbackLabel =
        type === 'chorus'
          ? 'Chorus'
          : type === 'bridge'
            ? 'Bridge'
            : type === 'ending'
              ? 'Ending'
              : `V${idx + 1}`;
      return {
        type,
        label: typeof sec?.label === 'string' && sec.label.trim() ? sec.label.trim() : fallbackLabel,
        lines,
      };
    })
    .filter((s) => s.lines.length > 0);

  if (sections.length === 0) {
    throw new Error('No song lyrics could be detected in that image. Try a clearer photo.');
  }

  return {
    title,
    subtitle: typeof parsed.subtitle === 'string' && parsed.subtitle.trim() ? parsed.subtitle.trim() : undefined,
    author: typeof parsed.author === 'string' && parsed.author.trim() ? parsed.author.trim() : undefined,
    sections,
  };
}

function splitLongLines(lines: string[], maxLines = 5): string[][] {
  if (lines.length <= maxLines) return [lines];
  const chunks: string[][] = [];
  for (let i = 0; i < lines.length; i += 4) {
    chunks.push(lines.slice(i, i + 4));
  }
  return chunks;
}

/**
 * Turns scanned hymn sections into clean Sanctuary slides:
 * - Optional Title cover slide on page 1
 * - Optional automatic Verse -> Chorus -> Verse -> Chorus expansion
 * - Auto-splits overly long stanzas (>5 lines) into readable projection slides
 */
export function buildSlidesFromScannedHymn(
  scanned: ScannedHymnResult,
  options: {
    includeTitleSlide?: boolean;
    repeatChorusAfterEachVerse?: boolean;
  } = {}
): Slide[] {
  const { includeTitleSlide = true, repeatChorusAfterEachVerse = true } = options;
  const slides: Slide[] = [];
  const ts = Date.now();

  if (includeTitleSlide) {
    slides.push({
      id: `ai-title-${ts}`,
      label: 'Title',
      isTitleSlide: true,
      heading: scanned.title,
      lines: scanned.subtitle ? [scanned.subtitle] : [],
      elements: { showDivider: true, icon: 'cross', iconPosition: 'top' },
    });
  }

  const primaryChorus = scanned.sections.find((s) => s.type === 'chorus') ?? null;

  // Build ordered sequence: if repeatChorusAfterEachVerse is on and a Chorus exists,
  // place Chorus cleanly after each verse (avoiding back-to-back duplicate Choruses).
  const expandedSections: ScannedHymnSection[] = [];
  const baseSections = repeatChorusAfterEachVerse && primaryChorus
    ? scanned.sections.filter((s) => s.type !== 'chorus')
    : scanned.sections;

  if (repeatChorusAfterEachVerse && primaryChorus) {
    for (const sec of baseSections) {
      expandedSections.push(sec);
      if (sec.type === 'verse') {
        expandedSections.push(primaryChorus);
      }
    }
  } else {
    expandedSections.push(...baseSections);
  }

  let verseCounter = 0;
  expandedSections.forEach((sec, secIdx) => {
    let label = sec.label;
    if (sec.type === 'verse' && !/^v\d+/i.test(label)) {
      verseCounter += 1;
      label = `V${verseCounter}`;
    }
    const chunks = splitLongLines(sec.lines, 5);
    chunks.forEach((chunkLines, chunkIdx) => {
      slides.push({
        id: `ai-slide-${ts}-${secIdx}-${chunkIdx}`,
        label: chunks.length > 1 ? `${label} (${chunkIdx + 1})` : label,
        lines: chunkLines,
      });
    });
  });

  return slides;
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Checks whether offline OCR text from a hymnal photo matches one of Sanctuary's
 * 1,411 bundled offline Baptist Hymnal songs (by title or distinctive opening line).
 * Especially helpful for 4-part sheet music photos where musical staves interrupt lyrics.
 */
export function findBestHymnalMatchFromOcr(
  rawText: string,
  hymns: BaptistHymn[]
): BaptistHymn | null {
  if (!rawText.trim() || hymns.length === 0) return null;
  const fullNorm = normalizeForMatch(rawText);
  if (fullNorm.length < 6) return null;

  const linesNorm = rawText
    .split(/\r?\n/)
    .map((l) => normalizeForMatch(l))
    .filter((l) => l.length >= 4);

  let bestHymn: BaptistHymn | null = null;
  let bestScore = 0;

  for (const hymn of hymns) {
    const titleNorm = normalizeForMatch(hymn.title);
    if (titleNorm.length < 4) continue;

    let score = 0;
    // Exact or near-exact title match inside any OCR line or full text
    if (linesNorm.some((l) => l === titleNorm)) {
      score += 100 + titleNorm.length;
    } else if (fullNorm.includes(titleNorm)) {
      score += 75 + titleNorm.length;
    } else {
      // Token overlap against title (handles minor OCR typos on 1 character)
      const titleTokens = titleNorm.split(' ').filter((w) => w.length >= 3);
      if (titleTokens.length >= 2) {
        const matched = titleTokens.filter((tok) => fullNorm.includes(tok)).length;
        const ratio = matched / titleTokens.length;
        if (ratio >= 0.75) {
          score += Math.round(ratio * 55) + matched * 4;
        }
      }
    }

    // Bonus if the hymn's first line also appears in the OCR text
    const firstLine = normalizeForMatch(hymn.verses[0]?.[0] ?? '');
    if (firstLine.length >= 10 && fullNorm.includes(firstLine.slice(0, 18))) {
      score += 35;
    }

    if (score > bestScore) {
      bestScore = score;
      bestHymn = hymn;
    }
  }

  return bestScore >= 60 ? bestHymn : null;
}

export function baptistHymnToScannedResult(hymn: BaptistHymn): ScannedHymnResult {
  const sections: ScannedHymnSection[] = hymn.verses.map((lines, idx) => ({
    type: 'verse',
    label: `V${idx + 1}`,
    lines,
  }));
  if (hymn.chorus && hymn.chorus.length > 0) {
    sections.splice(1, 0, {
      type: 'chorus',
      label: 'Chorus',
      lines: hymn.chorus,
    });
  }
  return {
    title: hymn.title,
    subtitle: hymn.hymnalNumber || undefined,
    author: hymn.author || undefined,
    sections,
  };
}

function isOcrNoiseLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  // Drop pure numbers, page numbers, single symbols, or isolated musical chord/tempo tokens
  if (/^[\d\W_]+$/.test(trimmed)) return true;
  if (/^page\s+\d+/i.test(trimmed)) return true;
  if (/^(ccli|copyright|©|all rights reserved|moderato|andante|allegro|largo)/i.test(trimmed)) {
    return true;
  }
  const letters = (trimmed.match(/[A-Za-z]/g) ?? []).length;
  if (letters < 3) return true;
  return false;
}

/**
 * Formats raw 100% offline OCR text from a printed lyric sheet or hymnal photo
 * into structured Title + Verse / Chorus sections.
 */
export function parseRawOcrTextToScannedHymn(
  rawText: string,
  fallbackTitle = 'Scanned Song'
): ScannedHymnResult {
  const rawLines = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => !isOcrNoiseLine(l));

  if (rawLines.length === 0) {
    throw new Error(
      'No readable song lyrics were found in this photo. Try a closer, well-lit photo of the lyrics.'
    );
  }

  // First short non-header line is usually the song title
  let title = fallbackTitle;
  let startIdx = 0;
  const first = rawLines[0];
  if (
    rawLines.length >= 2 &&
    first.length <= 68 &&
    !/^(verse|v\s*\d|chorus|refrain|bridge|\d+[.)])/i.test(first)
  ) {
    title = first.replace(/^\d+\s+/, '').trim() || fallbackTitle;
    startIdx = 1;
  }

  const sections: ScannedHymnSection[] = [];
  let current: ScannedHymnSection | null = null;
  let verseNum = 0;

  const pushCurrent = () => {
    if (current && current.lines.length > 0) {
      sections.push(current);
    }
    current = null;
  };

  for (let i = startIdx; i < rawLines.length; i++) {
    const line = rawLines[i];

    const chorusMatch = line.match(/^(?:chorus|refrain)\s*[:.-]?\s*(.*)$/i);
    if (chorusMatch) {
      pushCurrent();
      current = {
        type: 'chorus',
        label: 'Chorus',
        lines: chorusMatch[1].trim() ? [chorusMatch[1].trim()] : [],
      };
      continue;
    }

    const bridgeMatch = line.match(/^bridge\s*\d*\s*[:.-]?\s*(.*)$/i);
    if (bridgeMatch) {
      pushCurrent();
      current = {
        type: 'bridge',
        label: 'Bridge',
        lines: bridgeMatch[1].trim() ? [bridgeMatch[1].trim()] : [],
      };
      continue;
    }

    const verseHeader = line.match(/^(?:verse|stanza|v)\s*(\d*)\s*[:.-]?\s*(.*)$/i);
    if (verseHeader) {
      pushCurrent();
      verseNum = verseHeader[1] ? parseInt(verseHeader[1], 10) : verseNum + 1;
      current = {
        type: 'verse',
        label: `V${verseNum}`,
        lines: verseHeader[2].trim() ? [verseHeader[2].trim()] : [],
      };
      continue;
    }

    const numberedStart = line.match(/^(\d+)[.)]\s+(.+)$/);
    if (numberedStart) {
      pushCurrent();
      verseNum = parseInt(numberedStart[1], 10);
      current = {
        type: 'verse',
        label: `V${verseNum}`,
        lines: [numberedStart[2].trim()],
      };
      continue;
    }

    if (!current) {
      verseNum += 1;
      current = { type: 'verse', label: `V${verseNum}`, lines: [] };
    }
    current.lines.push(line);

    // Split long uninterrupted OCR streams into clean 4-line stanzas
    if (current.type === 'verse' && current.lines.length >= 4) {
      pushCurrent();
    }
  }
  pushCurrent();

  if (sections.length === 0) {
    sections.push({
      type: 'verse',
      label: 'V1',
      lines: rawLines,
    });
  }

  return {
    title,
    sections,
  };
}
