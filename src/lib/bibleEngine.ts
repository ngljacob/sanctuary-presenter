import { ScriptureBibleMeta, ServiceItem, Slide } from '../types/presentation';

export type BibleVersionId = 'kjv' | 'hiligaynon' | 'esv' | 'niv';

export const BIBLE_VERSION_META: Record<
  BibleVersionId,
  { shortLabel: string; fullName: string; copyright: string }
> = {
  kjv: {
    shortLabel: 'KJV',
    fullName: 'King James Version',
    copyright: 'King James Version (Public Domain)',
  },
  hiligaynon: {
    shortLabel: 'HIL',
    fullName: 'Hiligaynon (Ang Pulong Sang Dios)',
    copyright: 'Ang Pulong Sang Dios (Hiligaynon) · Biblica® Libre (CC BY-SA 4.0)',
  },
  esv: {
    shortLabel: 'ESV',
    fullName: 'English Standard Version',
    copyright: 'English Standard Version (ESV) · Crossway',
  },
  niv: {
    shortLabel: 'NIV',
    fullName: 'New International Version',
    copyright: 'New International Version (NIV) · Biblica',
  },
};

export interface BibleBook {
  name: string;
  abbrev: string;
  /** chapters[chapterIndex][verseIndex] = verse text */
  chapters: string[][];
}

export interface BibleVerse {
  bookIndex: number;
  bookName: string;
  chapter: number; // 1-based
  verse: number; // 1-based
  text: string;
}

export interface ParsedReference {
  bookIndex: number;
  bookName: string;
  chapter: number; // 1-based
  startVerse?: number; // 1-based
  endVerse?: number; // 1-based
}

export interface PassageResult {
  reference: string;
  canonicalQuery: string;
  bookIndex: number;
  bookName: string;
  chapter: number;
  verses: BibleVerse[];
  version: BibleVersionId;
  copyright: string;
}

interface BookMeta {
  name: string;
  hiligaynonName: string;
  usfm: string;
  aliases: string[];
}

export const BIBLE_BOOKS_META: BookMeta[] = [
  { name: 'Genesis', hiligaynonName: 'Genesis', usfm: 'GEN', aliases: ['gen', 'ge', 'gn'] },
  { name: 'Exodus', hiligaynonName: 'Exodo', usfm: 'EXO', aliases: ['exo', 'exod', 'ex', 'exodo'] },
  { name: 'Leviticus', hiligaynonName: 'Levitico', usfm: 'LEV', aliases: ['lev', 'le', 'lv', 'levitico'] },
  { name: 'Numbers', hiligaynonName: 'Mga Numero', usfm: 'NUM', aliases: ['num', 'nu', 'nm', 'nb', 'numeros', 'numero', 'mga numero'] },
  { name: 'Deuteronomy', hiligaynonName: 'Deuteronomio', usfm: 'DEU', aliases: ['deut', 'deu', 'dt', 'deuteronomio'] },
  { name: 'Joshua', hiligaynonName: 'Josue', usfm: 'JOS', aliases: ['josh', 'jos', 'jsh', 'josue'] },
  { name: 'Judges', hiligaynonName: 'Mga Hukom', usfm: 'JDG', aliases: ['judg', 'jdg', 'jg', 'jdgs', 'hukom', 'mga hukom'] },
  { name: 'Ruth', hiligaynonName: 'Rut', usfm: 'RUT', aliases: ['ruth', 'rth', 'ru', 'rut'] },
  { name: '1 Samuel', hiligaynonName: '1 Samuel', usfm: '1SA', aliases: ['1sam', '1sa', '1s', '1 sam', '1 sa', '1 samuel'] },
  { name: '2 Samuel', hiligaynonName: '2 Samuel', usfm: '2SA', aliases: ['2sam', '2sa', '2s', '2 sam', '2 sa', '2 samuel'] },
  { name: '1 Kings', hiligaynonName: '1 Mga Hari', usfm: '1KI', aliases: ['1kgs', '1ki', '1k', '1 kings', '1 kgs', '1 ki', '1 hari', '1 mga hari'] },
  { name: '2 Kings', hiligaynonName: '2 Mga Hari', usfm: '2KI', aliases: ['2kgs', '2ki', '2k', '2 kings', '2 kgs', '2 ki', '2 hari', '2 mga hari'] },
  { name: '1 Chronicles', hiligaynonName: '1 Mga Cronica', usfm: '1CH', aliases: ['1chr', '1ch', '1 chron', '1 chronicles', '1 chr', '1 cronica', '1 mga cronica'] },
  { name: '2 Chronicles', hiligaynonName: '2 Mga Cronica', usfm: '2CH', aliases: ['2chr', '2ch', '2 chron', '2 chronicles', '2 chr', '2 cronica', '2 mga cronica'] },
  { name: 'Ezra', hiligaynonName: 'Esdras', usfm: 'EZR', aliases: ['ezra', 'ezr', 'esdras'] },
  { name: 'Nehemiah', hiligaynonName: 'Nehemias', usfm: 'NEH', aliases: ['neh', 'ne', 'nehemias'] },
  { name: 'Esther', hiligaynonName: 'Ester', usfm: 'EST', aliases: ['est', 'esth', 'es', 'ester'] },
  { name: 'Job', hiligaynonName: 'Job', usfm: 'JOB', aliases: ['job', 'jb'] },
  { name: 'Psalms', hiligaynonName: 'Mga Salmo', usfm: 'PSA', aliases: ['ps', 'psa', 'psalm', 'psalms', 'psm', 'pss', 'salmo', 'salmos', 'mga salmo'] },
  { name: 'Proverbs', hiligaynonName: 'Mga Hulubaton', usfm: 'PRO', aliases: ['prov', 'pro', 'prv', 'pr', 'hulubaton', 'mga hulubaton'] },
  { name: 'Ecclesiastes', hiligaynonName: 'Manugwali', usfm: 'ECC', aliases: ['eccl', 'ecc', 'ec', 'qoh', 'manugwali'] },
  { name: 'Song of Solomon', hiligaynonName: 'Ambahanon ni Solomon', usfm: 'SNG', aliases: ['song', 'sos', 'so', 'cant', 'songs', 'song of songs', 'ambahanon', 'ambahanon ni solomon'] },
  { name: 'Isaiah', hiligaynonName: 'Isaias', usfm: 'ISA', aliases: ['isa', 'is', 'isaias'] },
  { name: 'Jeremiah', hiligaynonName: 'Jeremias', usfm: 'JER', aliases: ['jer', 'je', 'jr', 'jeremias'] },
  { name: 'Lamentations', hiligaynonName: 'Mga Panalabiton', usfm: 'LAM', aliases: ['lam', 'la', 'panalabiton', 'mga panalabiton'] },
  { name: 'Ezekiel', hiligaynonName: 'Ezequiel', usfm: 'EZK', aliases: ['ezek', 'eze', 'ezk', 'ezequiel'] },
  { name: 'Daniel', hiligaynonName: 'Daniel', usfm: 'DAN', aliases: ['dan', 'da', 'dn'] },
  { name: 'Hosea', hiligaynonName: 'Oseas', usfm: 'HOS', aliases: ['hos', 'ho', 'oseas'] },
  { name: 'Joel', hiligaynonName: 'Joel', usfm: 'JOL', aliases: ['joel', 'jl'] },
  { name: 'Amos', hiligaynonName: 'Amos', usfm: 'AMO', aliases: ['amos', 'am'] },
  { name: 'Obadiah', hiligaynonName: 'Abdias', usfm: 'OBA', aliases: ['obad', 'ob', 'abdias'] },
  { name: 'Jonah', hiligaynonName: 'Jonas', usfm: 'JON', aliases: ['jon', 'jnh', 'jonas'] },
  { name: 'Micah', hiligaynonName: 'Miqueas', usfm: 'MIC', aliases: ['mic', 'mc', 'miqueas'] },
  { name: 'Nahum', hiligaynonName: 'Nahum', usfm: 'NAM', aliases: ['nah', 'na'] },
  { name: 'Habakkuk', hiligaynonName: 'Habacuc', usfm: 'HAB', aliases: ['hab', 'hb', 'habacuc'] },
  { name: 'Zephaniah', hiligaynonName: 'Sofonias', usfm: 'ZEP', aliases: ['zeph', 'zep', 'zp', 'sofonias'] },
  { name: 'Haggai', hiligaynonName: 'Hageo', usfm: 'HAG', aliases: ['hag', 'hg', 'hageo'] },
  { name: 'Zechariah', hiligaynonName: 'Zacarias', usfm: 'ZEC', aliases: ['zech', 'zec', 'zc', 'zacarias'] },
  { name: 'Malachi', hiligaynonName: 'Malaquias', usfm: 'MAL', aliases: ['mal', 'ml', 'malaquias'] },
  { name: 'Matthew', hiligaynonName: 'Mateo', usfm: 'MAT', aliases: ['matt', 'mat', 'mt', 'mateo'] },
  { name: 'Mark', hiligaynonName: 'Marcos', usfm: 'MRK', aliases: ['mark', 'mrk', 'mk', 'mr', 'marcos'] },
  { name: 'Luke', hiligaynonName: 'Lucas', usfm: 'LUK', aliases: ['luke', 'luk', 'lk', 'lucas'] },
  { name: 'John', hiligaynonName: 'Juan', usfm: 'JHN', aliases: ['john', 'joh', 'jn', 'jhn', 'juan'] },
  { name: 'Acts', hiligaynonName: 'Mga Binuhatan', usfm: 'ACT', aliases: ['acts', 'act', 'ac', 'buhat', 'binuhatan', 'mga binuhatan'] },
  { name: 'Romans', hiligaynonName: 'Mga Taga-Roma', usfm: 'ROM', aliases: ['rom', 'ro', 'rm', 'roma', 'taga-roma', 'mga taga-roma', 'taga roma', 'mga taga roma'] },
  { name: '1 Corinthians', hiligaynonName: '1 Mga Taga-Corinto', usfm: '1CO', aliases: ['1cor', '1co', '1 cor', '1 co', '1 corinthians', '1 corinto', '1 taga-corinto', '1 mga taga-corinto', '1 taga corinto', '1 mga taga corinto'] },
  { name: '2 Corinthians', hiligaynonName: '2 Mga Taga-Corinto', usfm: '2CO', aliases: ['2cor', '2co', '2 cor', '2 co', '2 corinthians', '2 corinto', '2 taga-corinto', '2 mga taga-corinto', '2 taga corinto', '2 mga taga corinto'] },
  { name: 'Galatians', hiligaynonName: 'Mga Taga-Galacia', usfm: 'GAL', aliases: ['gal', 'ga', 'galacia', 'taga-galacia', 'mga taga-galacia', 'taga galacia', 'mga taga galacia'] },
  { name: 'Ephesians', hiligaynonName: 'Mga Taga-Efeso', usfm: 'EPH', aliases: ['eph', 'ep', 'efeso', 'taga-efeso', 'mga taga-efeso', 'taga efeso', 'mga taga efeso'] },
  { name: 'Philippians', hiligaynonName: 'Mga Taga-Filipos', usfm: 'PHP', aliases: ['phil', 'php', 'pp', 'filipos', 'taga-filipos', 'mga taga-filipos', 'taga filipos', 'mga taga filipos'] },
  { name: 'Colossians', hiligaynonName: 'Mga Taga-Colosas', usfm: 'COL', aliases: ['col', 'co', 'colosas', 'taga-colosas', 'mga taga-colosas', 'taga colosas', 'mga taga colosas'] },
  { name: '1 Thessalonians', hiligaynonName: '1 Mga Taga-Tesalonica', usfm: '1TH', aliases: ['1thess', '1th', '1 thess', '1 th', '1 thessalonians', '1 tesalonica', '1 taga-tesalonica', '1 mga taga-tesalonica', '1 taga tesalonica', '1 mga taga tesalonica'] },
  { name: '2 Thessalonians', hiligaynonName: '2 Mga Taga-Tesalonica', usfm: '2TH', aliases: ['2thess', '2th', '2 thess', '2 th', '2 thessalonians', '2 tesalonica', '2 taga-tesalonica', '2 mga taga-tesalonica', '2 taga tesalonica', '2 mga taga tesalonica'] },
  { name: '1 Timothy', hiligaynonName: '1 Timoteo', usfm: '1TI', aliases: ['1tim', '1ti', '1 tim', '1 ti', '1 timothy', '1 timoteo'] },
  { name: '2 Timothy', hiligaynonName: '2 Timoteo', usfm: '2TI', aliases: ['2tim', '2ti', '2 tim', '2 ti', '2 timothy', '2 timoteo'] },
  { name: 'Titus', hiligaynonName: 'Tito', usfm: 'TIT', aliases: ['titus', 'tit', 'ti', 'tito'] },
  { name: 'Philemon', hiligaynonName: 'Filemon', usfm: 'PHM', aliases: ['phlm', 'phm', 'philem', 'filemon'] },
  { name: 'Hebrews', hiligaynonName: 'Mga Hebreo', usfm: 'HEB', aliases: ['heb', 'he', 'hebreo', 'mga hebreo'] },
  { name: 'James', hiligaynonName: 'Santiago', usfm: 'JAS', aliases: ['jas', 'jam', 'jm', 'james', 'santiago'] },
  { name: '1 Peter', hiligaynonName: '1 Pedro', usfm: '1PE', aliases: ['1pet', '1pe', '1pt', '1p', '1 pet', '1 peter', '1 pedro'] },
  { name: '2 Peter', hiligaynonName: '2 Pedro', usfm: '2PE', aliases: ['2pet', '2pe', '2pt', '2p', '2 pet', '2 peter', '2 pedro'] },
  { name: '1 John', hiligaynonName: '1 Juan', usfm: '1JN', aliases: ['1jn', '1jo', '1joh', '1j', '1 john', '1 jn', '1 juan'] },
  { name: '2 John', hiligaynonName: '2 Juan', usfm: '2JN', aliases: ['2jn', '2jo', '2joh', '2j', '2 john', '2 jn', '2 juan'] },
  { name: '3 John', hiligaynonName: '3 Juan', usfm: '3JN', aliases: ['3jn', '3jo', '3joh', '3j', '3 john', '3 jn', '3 juan'] },
  { name: 'Jude', hiligaynonName: 'Judas', usfm: 'JUD', aliases: ['jude', 'jud', 'jd', 'judas'] },
  { name: 'Revelation', hiligaynonName: 'Bugna', usfm: 'REV', aliases: ['rev', 're', 'rv', 'revelations', 'pahayag', 'bugna'] },
];

export function getBookDisplayName(
  bookIndex: number,
  version: BibleVersionId = 'kjv',
  singular = false
): string {
  const meta = BIBLE_BOOKS_META[bookIndex];
  if (!meta) return `Book ${bookIndex + 1}`;
  if (version === 'hiligaynon') {
    if (singular && bookIndex === 18) return 'Salmo';
    return meta.hiligaynonName;
  }
  if (singular && bookIndex === 18) return 'Psalm';
  return meta.name;
}

function cleanBookQuery(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function resolveBookIndex(rawBook: string): number {
  const q = cleanBookQuery(rawBook);
  if (!q) return -1;
  const compact = q.replace(/\s+/g, '');

  for (let i = 0; i < BIBLE_BOOKS_META.length; i++) {
    const meta = BIBLE_BOOKS_META[i];
    const nameLower = meta.name.toLowerCase();
    const hilLower = meta.hiligaynonName.toLowerCase();
    if (
      nameLower === q ||
      nameLower.replace(/\s+/g, '') === compact ||
      hilLower === q ||
      hilLower.replace(/[\s-]+/g, '') === compact.replace(/-/g, '')
    ) {
      return i;
    }
    if (
      meta.aliases.some(
        (alias) =>
          alias === q || alias.replace(/[\s-]+/g, '') === compact.replace(/-/g, '')
      )
    ) {
      return i;
    }
  }

  for (let i = 0; i < BIBLE_BOOKS_META.length; i++) {
    const meta = BIBLE_BOOKS_META[i];
    const nameLower = meta.name.toLowerCase();
    const hilLower = meta.hiligaynonName.toLowerCase();
    if (
      nameLower.startsWith(q) ||
      nameLower.replace(/\s+/g, '').startsWith(compact) ||
      hilLower.startsWith(q) ||
      hilLower.replace(/[\s-]+/g, '').startsWith(compact.replace(/-/g, ''))
    ) {
      return i;
    }
  }

  return -1;
}

/**
 * Parses English & Hiligaynon short/standard Bible references with or without spaces:
 * - "john3:15-19", "jn3:16", "jn 3 16", "juan 3 16", "ps23", "salmo23", "1cor13:4-7"
 */
export function parseBibleReference(input: string): ParsedReference | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const match = trimmed.match(
    /^([1-3]?\s*[a-zA-Z][a-zA-Z\s.-]*?)\s*(\d+)(?:(?:\s*[:.,]\s*|\s+)(\d+)(?:\s*[-–]\s*(\d+))?)?$/
  );
  if (!match) return null;

  const [, rawBook, chapStr, startStr, endStr] = match;
  const bookIndex = resolveBookIndex(rawBook);
  if (bookIndex === -1) return null;

  const chapter = parseInt(chapStr, 10);
  if (!Number.isFinite(chapter) || chapter < 1) return null;

  const startVerse = startStr ? parseInt(startStr, 10) : undefined;
  const endVerse = endStr ? parseInt(endStr, 10) : startVerse;

  return {
    bookIndex,
    bookName: BIBLE_BOOKS_META[bookIndex].name,
    chapter,
    startVerse,
    endVerse:
      startVerse !== undefined && endVerse !== undefined
        ? Math.max(startVerse, endVerse)
        : undefined,
  };
}

export function formatReferenceLabel(
  parsed: ParsedReference,
  version: BibleVersionId = 'kjv'
): string {
  const displayBook = getBookDisplayName(parsed.bookIndex, version, true);
  if (parsed.startVerse === undefined) {
    return `${displayBook} ${parsed.chapter}`;
  }
  if (parsed.endVerse === undefined || parsed.endVerse === parsed.startVerse) {
    return `${displayBook} ${parsed.chapter}:${parsed.startVerse}`;
  }
  return `${displayBook} ${parsed.chapter}:${parsed.startVerse}–${parsed.endVerse}`;
}

/**
 * Localizes an English Bible reference string (e.g. "Psalm 2:1" or "John 3:16–20 (HIL)")
 * to its Hiligaynon book name ("Salmo 2:1" or "Juan 3:16–20 (HIL)").
 */
export function localizeReferenceToHiligaynon(raw: string): string {
  const suffixMatch = raw.match(/(\s*\([^)]+\)\s*)$/);
  const suffix = suffixMatch ? suffixMatch[1] : '';
  const core = suffix ? raw.slice(0, -suffix.length).trim() : raw.trim();
  const parsed = parseBibleReference(core);
  if (!parsed) return raw;
  return `${formatReferenceLabel(parsed, 'hiligaynon')}${suffix}`;
}

/**
 * Builds an API.Bible USFM passage ID (e.g. "JHN.3.16", "PSA.23", "1CO.13.4-1CO.13.7").
 */
export function buildApiBiblePassageId(parsed: ParsedReference): string {
  const usfm = BIBLE_BOOKS_META[parsed.bookIndex]?.usfm ?? 'GEN';
  if (parsed.startVerse === undefined) {
    return `${usfm}.${parsed.chapter}`;
  }
  if (parsed.endVerse === undefined || parsed.endVerse === parsed.startVerse) {
    return `${usfm}.${parsed.chapter}.${parsed.startVerse}`;
  }
  return `${usfm}.${parsed.chapter}.${parsed.startVerse}-${usfm}.${parsed.chapter}.${parsed.endVerse}`;
}

export function cleanKjvVerseText(raw: string): string {
  return raw
    .replace(/\{[^}]*\}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function lookupOfflinePassage(
  books: BibleBook[],
  parsed: ParsedReference,
  version: BibleVersionId
): PassageResult | null {
  const book = books[parsed.bookIndex];
  if (!book) return null;

  const chapterArr = book.chapters[parsed.chapter - 1];
  if (!chapterArr || chapterArr.length === 0) return null;

  const startIdx = parsed.startVerse ? Math.max(0, parsed.startVerse - 1) : 0;
  const endIdx = parsed.endVerse
    ? Math.min(chapterArr.length - 1, parsed.endVerse - 1)
    : chapterArr.length - 1;

  if (startIdx > endIdx || startIdx >= chapterArr.length) return null;

  const localizedBookName = getBookDisplayName(parsed.bookIndex, version, false);
  const verses: BibleVerse[] = [];
  for (let i = startIdx; i <= endIdx; i++) {
    const cleaned = cleanKjvVerseText(chapterArr[i] ?? '');
    if (!cleaned) continue;
    verses.push({
      bookIndex: parsed.bookIndex,
      bookName: localizedBookName,
      chapter: parsed.chapter,
      verse: i + 1,
      text: cleaned,
    });
  }

  if (verses.length === 0) return null;

  const resolvedRef: ParsedReference = {
    bookIndex: parsed.bookIndex,
    bookName: localizedBookName,
    chapter: parsed.chapter,
    startVerse: parsed.startVerse ? startIdx + 1 : undefined,
    endVerse: parsed.endVerse ? endIdx + 1 : undefined,
  };

  return {
    reference: formatReferenceLabel(resolvedRef, version),
    canonicalQuery: formatReferenceLabel(resolvedRef, 'kjv').replace('–', '-'),
    bookIndex: parsed.bookIndex,
    bookName: localizedBookName,
    chapter: parsed.chapter,
    verses,
    version,
    copyright: BIBLE_VERSION_META[version].copyright,
  };
}

export function searchOfflineBibleWords(
  books: BibleBook[],
  query: string,
  limit = 40,
  version: BibleVersionId = 'kjv'
): BibleVerse[] {
  const cleaned = query.trim().toLowerCase();
  if (cleaned.length < 2) return [];
  const terms = cleaned.split(/\s+/).filter(Boolean);
  const results: BibleVerse[] = [];

  for (let b = 0; b < books.length; b++) {
    const book = books[b];
    if (!book) continue;
    const bookName = getBookDisplayName(b, version, false);
    for (let c = 0; c < book.chapters.length; c++) {
      const chap = book.chapters[c];
      if (!chap) continue;
      for (let v = 0; v < chap.length; v++) {
        const text = cleanKjvVerseText(chap[v] ?? '');
        if (!text) continue;
        const lower = text.toLowerCase();
        if (terms.every((t) => lower.includes(t))) {
          results.push({
            bookIndex: b,
            bookName,
            chapter: c + 1,
            verse: v + 1,
            text,
          });
          if (results.length >= limit) {
            return results;
          }
        }
      }
    }
  }
  return results;
}

/**
 * Parses passage text with [16] verse markers (used by both Crossway ESV API & API.Bible text format).
 */
export function parseEsvApiPassageText(
  rawText: string,
  parsed: ParsedReference
): BibleVerse[] {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const verses: BibleVerse[] = [];
  const regex = /\[(\d+)\]\s*([^[]+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(normalized)) !== null) {
    const verseNum = parseInt(match[1], 10);
    const text = match[2].trim();
    if (text) {
      verses.push({
        bookIndex: parsed.bookIndex,
        bookName: parsed.bookName,
        chapter: parsed.chapter,
        verse: verseNum,
        text,
      });
    }
  }

  if (verses.length === 0) {
    verses.push({
      bookIndex: parsed.bookIndex,
      bookName: parsed.bookName,
      chapter: parsed.chapter,
      verse: parsed.startVerse ?? 1,
      text: normalized,
    });
  }

  return verses;
}

export type BibleSlideLayout = 'per-verse' | 'grouped';

export interface BuildPassageSlidesOptions {
  /**
   * 'per-verse' (default): puts every verse on its own clean slide/page (e.g. John 3:15-19 -> 5 slides).
   * 'grouped': combines up to 3 short verses (~250 chars) per slide.
   */
  layout?: BibleSlideLayout;
}

/**
 * Splits a Bible passage into presentation slides.
 * Defaults to 1 verse per slide/page so passages like John 3:15-19 automatically create 5 separate slides.
 */
export function buildPassageSlides(
  primary: PassageResult,
  secondary?: PassageResult | null,
  options?: BuildPassageSlidesOptions
): Slide[] {
  const displayBook = getBookDisplayName(primary.bookIndex, primary.version, true);
  const leftLabel = BIBLE_VERSION_META[primary.version].shortLabel;
  const layout: BibleSlideLayout = options?.layout ?? 'per-verse';

  if (secondary && secondary.verses.length > 0) {
    const rightLabel = BIBLE_VERSION_META[secondary.version].shortLabel;
    const secondaryBook = getBookDisplayName(secondary.bookIndex, secondary.version, true);
    const slides: Slide[] = [];
    const maxLen = Math.max(primary.verses.length, secondary.verses.length);

    if (layout === 'per-verse') {
      for (let i = 0; i < maxLen; i++) {
        const v1 = primary.verses[i];
        const v2 = secondary.verses[i];
        const verseNum = v1?.verse ?? v2?.verse ?? i + 1;
        const refHeading =
          displayBook !== secondaryBook
            ? `${displayBook} ${primary.chapter}:${verseNum} · ${secondaryBook} ${primary.chapter}:${verseNum}`
            : `${displayBook} ${primary.chapter}:${verseNum}`;
        slides.push({
          id: `bible-dual-${primary.version}-${secondary.version}-${primary.bookIndex}-${primary.chapter}-${verseNum}`,
          label: `${primary.chapter}:${verseNum}`,
          heading: refHeading,
          lines: [
            v1 ? `${v1.verse} ${v1.text}` : '',
            v2 ? `${v2.verse} ${v2.text}` : '',
          ].filter(Boolean),
          dualColumns: {
            leftVersion: leftLabel,
            leftLines: v1 ? [`${v1.verse} ${v1.text}`] : ['—'],
            rightVersion: rightLabel,
            rightLines: v2 ? [`${v2.verse} ${v2.text}`] : ['—'],
          },
        });
      }
      return slides;
    }

    // Grouped (2–3) Side-by-Side: pair 2 verses (or 3 short verses) on BOTH versions per slide,
    // automatically limiting to 1 or 2 verses when long so nothing ever crops.
    let dualBucket: Array<{ v1?: BibleVerse; v2?: BibleVerse; verseNum: number }> = [];
    let dualCharLoad = 0;

    const flushDualBucket = () => {
      if (dualBucket.length === 0) return;
      const firstV = dualBucket[0].verseNum;
      const lastV = dualBucket[dualBucket.length - 1].verseNum;
      const rangeStr = firstV === lastV ? `${firstV}` : `${firstV}–${lastV}`;
      const refHeading =
        displayBook !== secondaryBook
          ? `${displayBook} ${primary.chapter}:${rangeStr} · ${secondaryBook} ${primary.chapter}:${rangeStr}`
          : `${displayBook} ${primary.chapter}:${rangeStr}`;
      const leftLines = dualBucket
        .map((p) => (p.v1 ? `${p.v1.verse} ${p.v1.text}` : ''))
        .filter(Boolean);
      const rightLines = dualBucket
        .map((p) => (p.v2 ? `${p.v2.verse} ${p.v2.text}` : ''))
        .filter(Boolean);
      slides.push({
        id: `bible-dual-${primary.version}-${secondary.version}-${primary.bookIndex}-${primary.chapter}-${firstV}-${lastV}`,
        label: `${primary.chapter}:${rangeStr}`,
        heading: refHeading,
        lines: [...leftLines, ...rightLines],
        dualColumns: {
          leftVersion: leftLabel,
          leftLines: leftLines.length > 0 ? leftLines : ['—'],
          rightVersion: rightLabel,
          rightLines: rightLines.length > 0 ? rightLines : ['—'],
        },
      });
      dualBucket = [];
      dualCharLoad = 0;
    };

    for (let i = 0; i < maxLen; i++) {
      const v1 = primary.verses[i];
      const v2 = secondary.verses[i];
      const verseNum = v1?.verse ?? v2?.verse ?? i + 1;
      const pairMaxLen = Math.max(v1?.text.length ?? 0, v2?.text.length ?? 0);
      const projected = dualCharLoad + pairMaxLen;
      const remainingAfterThis = maxLen - 1 - i;

      if (
        dualBucket.length >= 3 ||
        (dualBucket.length === 2 && (projected > 220 || remainingAfterThis === 1)) ||
        (dualBucket.length === 1 && projected > 300)
      ) {
        flushDualBucket();
      }
      dualBucket.push({ v1, v2, verseNum });
      dualCharLoad += pairMaxLen;
    }
    flushDualBucket();
    return slides;
  }

  if (layout === 'per-verse') {
    return primary.verses.map((v) => ({
      id: `bible-${primary.version}-${primary.bookIndex}-${primary.chapter}-${v.verse}`,
      label: `${primary.chapter}:${v.verse}`,
      heading: `${displayBook} ${primary.chapter}:${v.verse}`,
      lines: [`${v.verse} ${v.text}`],
    }));
  }

  const slides: Slide[] = [];
  let bucket: BibleVerse[] = [];
  let charCount = 0;

  const flushBucket = () => {
    if (bucket.length === 0) return;
    const firstV = bucket[0].verse;
    const lastV = bucket[bucket.length - 1].verse;
    const rangeStr = firstV === lastV ? `${firstV}` : `${firstV}–${lastV}`;
    const heading = `${displayBook} ${primary.chapter}:${rangeStr}`;
    slides.push({
      id: `bible-${primary.version}-${primary.bookIndex}-${primary.chapter}-${firstV}-${lastV}`,
      label: `${primary.chapter}:${rangeStr}`,
      heading,
      lines: bucket.map((v) => `${v.verse} ${v.text}`),
    });
    bucket = [];
    charCount = 0;
  };

  for (let i = 0; i < primary.verses.length; i++) {
    const verse = primary.verses[i];
    const projected = charCount + verse.text.length;
    const remainingAfterThis = primary.verses.length - 1 - i;
    // Smart Grouped (2–3) chunking:
    // - Group up to 3 verses when total text fits comfortably (~290 chars)
    // - Limit to 2 verses when a 3rd would crowd the slide (or when 4 verses split evenly as 2 + 2)
    // - Limit to 1 verse only when 2 very long verses would exceed ~340 chars so nothing ever crops
    if (
      bucket.length >= 3 ||
      (bucket.length === 2 && (projected > 290 || remainingAfterThis === 1)) ||
      (bucket.length === 1 && projected > 340)
    ) {
      flushBucket();
    }
    bucket.push(verse);
    charCount += verse.text.length;
  }
  flushBucket();

  return slides;
}

function shortLabelToBibleVersion(label: string): BibleVersionId | null {
  const clean = label.trim().toUpperCase();
  if (clean === 'KJV') return 'kjv';
  if (clean === 'HIL' || clean === 'HILIGAYNON') return 'hiligaynon';
  if (clean === 'ESV') return 'esv';
  if (clean === 'NIV') return 'niv';
  return null;
}

export function inferScriptureMetaFromItem(item: ServiceItem): ScriptureBibleMeta | null {
  if (item.type !== 'scripture') return null;
  if (item.bibleMeta) return item.bibleMeta;

  // Fallback for previously saved scripture items: parse title like "John 3:16-19 (ESV + HIL)"
  const versionMatch = item.title.match(/\(([^)]+)\)\s*$/);
  const refPart = versionMatch
    ? item.title.slice(0, versionMatch.index).trim()
    : item.title.trim();

  const parsed = parseBibleReference(refPart);
  if (!parsed) return null;

  let primaryVersion: BibleVersionId = 'kjv';
  let secondaryVersion: BibleVersionId | null = null;

  const firstDual = item.slides.find((s) => s.dualColumns)?.dualColumns;
  if (firstDual) {
    primaryVersion = shortLabelToBibleVersion(firstDual.leftVersion) ?? 'kjv';
    secondaryVersion = shortLabelToBibleVersion(firstDual.rightVersion) ?? null;
  } else if (versionMatch) {
    const parts = versionMatch[1].split(/[+/]/).map((p) => p.trim());
    const p1 = shortLabelToBibleVersion(parts[0] ?? '');
    const p2 = parts[1] ? shortLabelToBibleVersion(parts[1]) : null;
    if (p1) primaryVersion = p1;
    if (p2 && p2 !== primaryVersion) secondaryVersion = p2;
  }

  const startVerse = parsed.startVerse ?? 1;
  const endVerse = parsed.endVerse ?? parsed.startVerse ?? Math.max(1, item.slides.length);
  const verseCount = Math.max(1, endVerse - startVerse + 1);
  const layout: 'per-verse' | 'grouped' =
    item.slides.length >= verseCount ? 'per-verse' : 'grouped';

  return {
    bookIndex: parsed.bookIndex,
    chapter: parsed.chapter,
    startVerse,
    endVerse,
    primaryVersion,
    secondaryVersion,
    layout,
  };
}

export function buildBibleServiceItem(
  primary: PassageResult,
  secondary?: PassageResult | null,
  options?: BuildPassageSlidesOptions
): ServiceItem {
  const slides = buildPassageSlides(primary, secondary, options);
  const leftLabel = BIBLE_VERSION_META[primary.version].shortLabel;
  const versionLabel = secondary
    ? `${leftLabel} + ${BIBLE_VERSION_META[secondary.version].shortLabel}`
    : leftLabel;

  const parsedRef = parseBibleReference(primary.reference);
  const firstVerseNum = primary.verses[0]?.verse ?? parsedRef?.startVerse ?? 1;
  const lastVerseNum =
    primary.verses[primary.verses.length - 1]?.verse ?? parsedRef?.endVerse ?? firstVerseNum;
  const bibleMeta: ScriptureBibleMeta | undefined = parsedRef
    ? {
        bookIndex: parsedRef.bookIndex,
        chapter: parsedRef.chapter,
        startVerse: firstVerseNum,
        endVerse: lastVerseNum,
        primaryVersion: primary.version,
        secondaryVersion: secondary ? secondary.version : null,
        layout: options?.layout ?? 'per-verse',
      }
    : undefined;

  return {
    id: `bible-item-${Date.now()}`,
    title: `${primary.reference} (${versionLabel})`,
    subtitle: `${slides.length} slide${slides.length === 1 ? '' : 's'} · ${versionLabel}`,
    type: 'scripture',
    bibleMeta,
    slides,
  };
}

export function normalizeBibleJson(raw: unknown): BibleBook[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;

  const normalized: BibleBook[] = [];
  for (let i = 0; i < raw.length; i++) {
    const entry = raw[i] as Record<string, unknown>;
    if (!entry || !Array.isArray(entry.chapters)) return null;
    const chapters = (entry.chapters as unknown[]).map((chap) =>
      Array.isArray(chap) ? chap.map((v) => String(v ?? '')) : []
    );
    normalized.push({
      name:
        typeof entry.name === 'string' && entry.name.trim()
          ? entry.name.trim()
          : BIBLE_BOOKS_META[i]?.name ?? `Book ${i + 1}`,
      abbrev:
        typeof entry.abbrev === 'string'
          ? entry.abbrev
          : (BIBLE_BOOKS_META[i]?.aliases[0] ?? `b${i + 1}`),
      chapters,
    });
  }

  return normalized.length >= 1 ? normalized : null;
}
