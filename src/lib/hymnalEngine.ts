import { sanctuaryBridge } from './bridge';
import { ServiceItem, Slide } from '../types/presentation';

export type HymnCategoryId =
  | 'opening'
  | 'worship'
  | 'offering'
  | 'easter'
  | 'christmas'
  | 'grace'
  | 'cross'
  | 'prayer'
  | 'comfort'
  | 'invitation'
  | 'thanksgiving'
  | 'missions'
  | 'heaven'
  | 'closing';

export interface HymnCategoryMeta {
  id: HymnCategoryId;
  label: string;
  shortLabel: string;
  description: string;
}

export const HYMN_CATEGORIES: HymnCategoryMeta[] = [
  {
    id: 'opening',
    label: 'Opening Hymns',
    shortLabel: 'Opening',
    description: 'Call to worship, gathering praise, and Lord’s Day opening songs',
  },
  {
    id: 'worship',
    label: 'Worship & Adoration',
    shortLabel: 'Worship',
    description: 'Praise, glory of God, majesty, Trinity, and adoration of Christ',
  },
  {
    id: 'offering',
    label: 'Offering & Stewardship',
    shortLabel: 'Offering',
    description: 'Giving, consecration, gratitude, and offering our lives to God',
  },
  {
    id: 'easter',
    label: 'Easter Sunday & Resurrection',
    shortLabel: 'Easter',
    description: 'Resurrection joy, the empty tomb, and the risen reigning Lord',
  },
  {
    id: 'christmas',
    label: 'Christmas & Advent',
    shortLabel: 'Christmas',
    description: 'Incarnation, Advent expectancy, and the birth of Christ',
  },
  {
    id: 'grace',
    label: 'Grace & Salvation',
    shortLabel: 'Grace',
    description: 'Saving grace, gospel assurance, redemption, and forgiveness',
  },
  {
    id: 'cross',
    label: 'Cross & Communion',
    shortLabel: 'Cross',
    description: 'Calvary, the blood of Christ, atonement, and the Lord’s Supper',
  },
  {
    id: 'prayer',
    label: 'Prayer & Devotion',
    shortLabel: 'Prayer',
    description: 'Communion with God, nearness to Christ, Scripture, and Spirit',
  },
  {
    id: 'comfort',
    label: 'Trust, Faith & Comfort',
    shortLabel: 'Trust & Comfort',
    description: 'God’s faithfulness, guidance through trials, and peace',
  },
  {
    id: 'invitation',
    label: 'Invitation & Commitment',
    shortLabel: 'Invitation',
    description: 'Altar call, repentance, surrender, and following Jesus',
  },
  {
    id: 'thanksgiving',
    label: 'Thanksgiving & Harvest',
    shortLabel: 'Thanksgiving',
    description: 'Gratitude, counting God’s blessings, and harvest praise',
  },
  {
    id: 'missions',
    label: 'Missions & Evangelism',
    shortLabel: 'Missions',
    description: 'World missions, sharing the Gospel, and Christian service',
  },
  {
    id: 'heaven',
    label: 'Heaven & Second Coming',
    shortLabel: 'Heaven',
    description: 'Eternal hope, Christ’s return, and our heavenly home',
  },
  {
    id: 'closing',
    label: 'Closing & Benediction',
    shortLabel: 'Closing',
    description: 'Evening hymns, parting fellowship, and benediction songs',
  },
];

export const ALPHABET_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export interface BaptistHymn {
  id: string;
  title: string;
  firstLine?: string;
  hymnalNumber?: string;
  source: string;
  author?: string;
  tune?: string;
  scripture?: string;
  categories: HymnCategoryId[];
  verses: string[][];
  chorus?: string[];
}

export interface HymnFilterOptions {
  query?: string;
  category?: HymnCategoryId | 'all';
  letter?: string | 'ALL';
}

let cachedHymnal: BaptistHymn[] | null = null;
let inflightLoad: Promise<BaptistHymn[]> | null = null;

export function getHymnStartingLetter(title: string): string {
  const cleaned = title.replace(/^[^A-Za-z]+/, '');
  const ch = cleaned.charAt(0).toUpperCase();
  return ch >= 'A' && ch <= 'Z' ? ch : '#';
}

export async function getBaptistHymnal(): Promise<BaptistHymn[]> {
  if (cachedHymnal) return cachedHymnal;
  if (!inflightLoad) {
    inflightLoad = sanctuaryBridge
      .loadBundledHymnal()
      .then((raw) => {
        const list = Array.isArray(raw) ? (raw as BaptistHymn[]) : [];
        cachedHymnal = list;
        return list;
      })
      .catch(() => {
        inflightLoad = null;
        return [];
      });
  }
  return inflightLoad;
}

export function getCachedBaptistHymnal(): BaptistHymn[] {
  return cachedHymnal ?? [];
}

export function filterBaptistHymns(
  hymns: BaptistHymn[],
  options: HymnFilterOptions
): BaptistHymn[] {
  const query = (options.query ?? '').trim().toLowerCase();
  const category = options.category ?? 'all';
  const letter = (options.letter ?? 'ALL').toUpperCase();

  return hymns.filter((hymn) => {
    if (category !== 'all' && !hymn.categories.includes(category)) {
      return false;
    }
    if (letter !== 'ALL' && getHymnStartingLetter(hymn.title) !== letter) {
      return false;
    }
    if (!query) return true;

    if (hymn.title.toLowerCase().includes(query)) return true;
    if (hymn.firstLine && hymn.firstLine.toLowerCase().includes(query)) return true;
    if (hymn.author && hymn.author.toLowerCase().includes(query)) return true;
    if (hymn.hymnalNumber && hymn.hymnalNumber.toLowerCase().includes(query)) return true;
    if (hymn.tune && hymn.tune.toLowerCase().includes(query)) return true;
    if (hymn.scripture && hymn.scripture.toLowerCase().includes(query)) return true;

    for (const verse of hymn.verses) {
      if (verse.some((line) => line.toLowerCase().includes(query))) return true;
    }
    if (hymn.chorus && hymn.chorus.some((line) => line.toLowerCase().includes(query))) {
      return true;
    }
    return false;
  });
}

function splitLongStanza(lines: string[], maxLines = 4): string[][] {
  if (lines.length <= maxLines) return [lines];
  // Balance evenly when 6 lines (3+3) or 8 lines (4+4), or chunk by 4
  if (lines.length === 6) {
    return [lines.slice(0, 3), lines.slice(3)];
  }
  const chunks: string[][] = [];
  for (let i = 0; i < lines.length; i += maxLines) {
    chunks.push(lines.slice(i, i + maxLines));
  }
  return chunks;
}

export function buildSlidesFromBaptistHymn(
  hymn: BaptistHymn,
  options?: { repeatChorus?: boolean; idPrefix?: string }
): Slide[] {
  const repeatChorus = options?.repeatChorus ?? true;
  const prefix = options?.idPrefix ?? `hymn-${hymn.id}-${Date.now()}`;
  const slides: Slide[] = [
    {
      id: `${prefix}-title`,
      label: 'Title',
      isTitleSlide: true,
      heading: hymn.title,
      lines: [],
      elements: { showDivider: true, icon: 'cross', iconPosition: 'top' },
    },
  ];

  const chorusChunks =
    hymn.chorus && hymn.chorus.length > 0 ? splitLongStanza(hymn.chorus, 4) : [];

  hymn.verses.forEach((verseLines, verseIdx) => {
    const verseNum = verseIdx + 1;
    const chunks = splitLongStanza(verseLines, 4);
    chunks.forEach((chunk, chunkIdx) => {
      const label =
        chunks.length > 1
          ? `V${verseNum}${String.fromCharCode(97 + chunkIdx)}`
          : `V${verseNum}`;
      slides.push({
        id: `${prefix}-v${verseNum}-${chunkIdx}`,
        label,
        lines: chunk,
      });
    });

    if (chorusChunks.length > 0 && (repeatChorus || verseIdx === 0)) {
      chorusChunks.forEach((cChunk, cIdx) => {
        slides.push({
          id: `${prefix}-c-after-v${verseNum}-${cIdx}`,
          label: chorusChunks.length > 1 ? `Chorus ${cIdx + 1}` : 'Chorus',
          lines: cChunk,
        });
      });
    }
  });

  return slides;
}

export function buildServiceItemFromBaptistHymn(
  hymn: BaptistHymn,
  options?: {
    repeatChorus?: boolean;
    itemId?: string;
    titlePrefix?: string;
  }
): ServiceItem {
  const itemId = options?.itemId ?? `hymn-${hymn.id}-${Date.now()}`;
  const slides = buildSlidesFromBaptistHymn(hymn, {
    repeatChorus: options?.repeatChorus ?? true,
    idPrefix: itemId,
  });
  const title = options?.titlePrefix ? `${options.titlePrefix}: ${hymn.title}` : hymn.title;
  const verseCount = hymn.verses.length;
  const parts = [
    `${verseCount} ${verseCount === 1 ? 'verse' : 'verses'}${hymn.chorus ? ' + Chorus' : ''}`,
    hymn.hymnalNumber,
  ].filter(Boolean);

  return {
    id: itemId,
    title,
    subtitle: parts.join(' · '),
    type: 'hymn',
    author: hymn.author ? `${hymn.author} · Public Domain` : 'Public Domain',
    slides,
  };
}
