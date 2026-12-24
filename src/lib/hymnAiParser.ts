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
