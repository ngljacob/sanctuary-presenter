import { ServiceItemType, Slide } from '../types/presentation';

export interface LyricsSlideBuildOptions {
  rawText: string;
  explicitTitle?: string;
  fallbackTitle?: string;
  itemType?: ServiceItemType;
  includeTitleSlide?: boolean;
  repeatChorusAfterEachVerse?: boolean;
  maxLinesPerSlide?: number;
}

export interface LyricsSlideBuildResult {
  title: string;
  slides: Slide[];
  sectionCount: number;
}

interface ParsedSection {
  type: 'verse' | 'chorus' | 'bridge' | 'ending' | 'other';
  label: string;
  lines: string[];
}

const SECTION_HEADER_REGEX =
  /^[\[(]?\s*(verse\s*\d*|v\s*\d+|stanza\s*\d*|chorus\s*\d*|refrain|pre-?chorus|bridge\s*\d*|tag|ending|outro|coda|intro|interlude|part\s*\d*)\s*[\])]?\s*[:.-]?\s*(.*)$/i;

function classifyHeader(rawHeader: string): {
  type: ParsedSection['type'];
  label: string;
} {
  const lower = rawHeader.trim().toLowerCase();
  if (/^(chorus|refrain)/.test(lower)) {
    const num = lower.match(/\d+/)?.[0];
    return { type: 'chorus', label: num ? `Chorus ${num}` : 'Chorus' };
  }
  if (/^pre-?chorus/.test(lower)) {
    return { type: 'other', label: 'Pre-Chorus' };
  }
  if (/^bridge/.test(lower)) {
    const num = lower.match(/\d+/)?.[0];
    return { type: 'bridge', label: num ? `Bridge ${num}` : 'Bridge' };
  }
  if (/^(ending|outro|tag|coda)/.test(lower)) {
    return { type: 'ending', label: 'Ending' };
  }
  if (/^intro/.test(lower)) {
    return { type: 'other', label: 'Intro' };
  }
  const num = lower.match(/\d+/)?.[0];
  return { type: 'verse', label: num ? `V${num}` : 'Verse' };
}

function isPageMarkerNoise(line: string): boolean {
  const trimmed = line.trim();
  return (
    /^page\s+\d+(\s+of\s+\d+)?$/i.test(trimmed) ||
    /^-+\s*\d+\s*-+$/.test(trimmed) ||
    /^\d+\s*\/\s*\d+$/.test(trimmed)
  );
}

function splitIntoChunks(lines: string[], maxLines: number): string[][] {
  if (lines.length <= maxLines) return [lines];
  const chunks: string[][] = [];
  const step = Math.max(2, Math.min(4, maxLines));
  for (let i = 0; i < lines.length; i += step) {
    chunks.push(lines.slice(i, i + step));
  }
  return chunks;
}

/**
 * Extracts a clean song title from filenames like:
 * - "Season of Light _ Baptist Music Virtual Ministry _ Ensemble.mp4" -> "Season of Light"
 * - "Goodness_of_God.docx" -> "Goodness of God"
 */
export function extractCleanSongTitleFromFilename(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^.]+$/, '').trim();
  if (!withoutExt) return '';
  // Split on common metadata dividers (" _ ", " | ", " - ") when the first part is the song title
  const primarySegment = withoutExt.split(/\s+[_|]\s+|\s+-\s+/)[0]?.trim() || withoutExt;
  return primarySegment.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Automatically turns raw lyrics text (from Word .docx/.doc, PDF, .txt, or direct typing)
 * into a clean Title slide + readable 4-line congregation slides for TV projection.
 */
export function buildSlidesFromLyricsText(
  options: LyricsSlideBuildOptions
): LyricsSlideBuildResult {
  const {
    rawText,
    explicitTitle,
    fallbackTitle = '',
    itemType = 'choir',
    includeTitleSlide = true,
    repeatChorusAfterEachVerse = false,
    maxLinesPerSlide = 4,
  } = options;

  const normalized = rawText
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  const cleanFallback = extractCleanSongTitleFromFilename(fallbackTitle);

  if (!normalized) {
    return {
      title: explicitTitle?.trim() || cleanFallback || 'Untitled Song',
      slides: [],
      sectionCount: 0,
    };
  }

  // Split into raw blocks separated by one or more blank lines
  const rawBlocks = normalized
    .split(/\n\s*\n+/)
    .map((block) =>
      block
        .split('\n')
        .map((l) => l.replace(/\s+/g, ' ').trim())
        .filter((l) => l.length > 0 && !isPageMarkerNoise(l))
    )
    .filter((lines) => lines.length > 0);

  // Detect optional song title from explicit "Title: ..." line or first single-line block
  let detectedTitle = explicitTitle?.trim() || '';
  let contentBlocks = rawBlocks;

  if (!detectedTitle && rawBlocks.length > 0) {
    const firstLine = rawBlocks[0][0] ?? '';
    const explicitTitleLine = firstLine.match(/^title\s*[:\-]\s*(.+)$/i);
    if (explicitTitleLine) {
      detectedTitle = explicitTitleLine[1].trim();
      const restOfFirstBlock = rawBlocks[0].slice(1);
      contentBlocks =
        restOfFirstBlock.length > 0
          ? [restOfFirstBlock, ...rawBlocks.slice(1)]
          : rawBlocks.slice(1);
    } else if (
      rawBlocks.length >= 2 &&
      rawBlocks[0].length === 1 &&
      firstLine.length <= 72 &&
      !SECTION_HEADER_REGEX.test(firstLine) &&
      !/[.,;!?]$/.test(firstLine)
    ) {
      detectedTitle = firstLine;
      contentBlocks = rawBlocks.slice(1);
    }
  }

  const finalTitle = detectedTitle || cleanFallback || 'Untitled Song';

  // Parse blocks into labeled sections (handling both blank-line separation and inline headers like "Verse 1" / "Chorus:")
  const sections: ParsedSection[] = [];
  let autoVerseNum = 0;

  for (const block of contentBlocks) {
    let current: ParsedSection | null = null;

    for (const line of block) {
      const headerMatch = line.match(SECTION_HEADER_REGEX);
      // Treat as a section header only if the matched keyword is followed by empty text or a colon/bracket
      const looksLikeHeader =
        headerMatch &&
        (headerMatch[2].trim().length === 0 ||
          /^[\[(]?\s*(verse\s*\d*|v\s*\d+|stanza\s*\d*|chorus\s*\d*|refrain|pre-?chorus|bridge\s*\d*|tag|ending|outro|coda|intro|part\s*\d*)\s*[\])]?\s*[:]/i.test(
            line
          ));

      if (looksLikeHeader && headerMatch) {
        if (current && current.lines.length > 0) {
          sections.push(current);
        }
        const meta = classifyHeader(headerMatch[1]);
        let label = meta.label;
        if (meta.type === 'verse' && label === 'Verse') {
          autoVerseNum += 1;
          label = `V${autoVerseNum}`;
        } else if (meta.type === 'verse') {
          const parsedNum = parseInt(label.replace(/\D+/g, ''), 10);
          if (Number.isFinite(parsedNum)) autoVerseNum = Math.max(autoVerseNum, parsedNum);
        }
        current = {
          type: meta.type,
          label,
          lines: headerMatch[2].trim() ? [headerMatch[2].trim()] : [],
        };
        continue;
      }

      // Check for numbered verse prefix like "1. Amazing grace..."
      const numberedMatch: RegExpMatchArray | null = !current ? line.match(/^(\d+)[.)]\s+(.+)$/) : null;
      if (numberedMatch) {
        const num = parseInt(numberedMatch[1], 10);
        autoVerseNum = Math.max(autoVerseNum, num);
        current = {
          type: 'verse',
          label: `V${num}`,
          lines: [numberedMatch[2].trim()],
        };
        continue;
      }

      if (!current) {
        autoVerseNum += 1;
        current = {
          type: 'verse',
          label: itemType === 'sermon' ? `Slide ${autoVerseNum}` : `V${autoVerseNum}`,
          lines: [],
        };
      }
      current.lines.push(line);
    }

    if (current && current.lines.length > 0) {
      sections.push(current);
    }
  }

  // Optional Chorus auto-repeat after each verse
  const primaryChorus = sections.find((s) => s.type === 'chorus') ?? null;
  let orderedSections = sections;
  if (repeatChorusAfterEachVerse && primaryChorus) {
    const nonChorus = sections.filter((s) => s.type !== 'chorus');
    const expanded: ParsedSection[] = [];
    for (const sec of nonChorus) {
      expanded.push(sec);
      if (sec.type === 'verse') {
        expanded.push(primaryChorus);
      }
    }
    orderedSections = expanded;
  }

  const ts = Date.now();
  const slides: Slide[] = [];

  if (includeTitleSlide) {
    slides.push({
      id: `doc-title-${ts}`,
      label: 'Title',
      isTitleSlide: true,
      heading: finalTitle,
      lines: [],
      elements: {
        showDivider: true,
        icon: itemType === 'choir' ? 'crown' : 'cross',
        iconPosition: 'top',
      },
    });
  }

  orderedSections.forEach((sec, secIdx) => {
    const chunks = splitIntoChunks(sec.lines, maxLinesPerSlide);
    chunks.forEach((chunkLines, chunkIdx) => {
      slides.push({
        id: `doc-slide-${ts}-${secIdx}-${chunkIdx}`,
        label: chunks.length > 1 ? `${sec.label} (${chunkIdx + 1})` : sec.label,
        lines: chunkLines,
      });
    });
  });

  // Choir songs also end on a closing Title slide so the congregation sees the song title again
  // before advancing to the next part of the service (e.g., Message).
  if (includeTitleSlide && itemType === 'choir' && orderedSections.length > 0) {
    slides.push({
      id: `doc-end-title-${ts}`,
      label: 'End Title',
      isTitleSlide: true,
      heading: finalTitle,
      lines: [],
      elements: {
        showDivider: true,
        icon: 'crown',
        iconPosition: 'top',
      },
    });
  }

  return {
    title: finalTitle,
    slides,
    sectionCount: orderedSections.length,
  };
}
