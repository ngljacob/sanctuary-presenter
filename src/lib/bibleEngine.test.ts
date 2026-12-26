import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  buildApiBiblePassageId,
  buildPassageSlides,
  formatReferenceLabel,
  getBookDisplayName,
  localizeReferenceToHiligaynon,
  lookupOfflinePassage,
  normalizeBibleJson,
  parseBibleReference,
  parseEsvApiPassageText,
  searchOfflineBibleWords,
} from './bibleEngine';

const kjvPath = path.resolve(__dirname, '../../public/bibles/kjv.json');
const rawKjv = JSON.parse(fs.readFileSync(kjvPath, 'utf-8').replace(/^\uFEFF/, ''));
const kjvBooks = normalizeBibleJson(rawKjv)!;

const hilPath = path.resolve(__dirname, '../../public/bibles/hiligaynon.json');
const rawHil = JSON.parse(fs.readFileSync(hilPath, 'utf-8').replace(/^\uFEFF/, ''));
const hilBooks = normalizeBibleJson(rawHil)!;

const esvPath = path.resolve(__dirname, '../../public/bibles/esv.json');
const rawEsv = JSON.parse(fs.readFileSync(esvPath, 'utf-8').replace(/^\uFEFF/, ''));
const esvBooks = normalizeBibleJson(rawEsv)!;

const nivPath = path.resolve(__dirname, '../../public/bibles/niv.json');
const rawNiv = JSON.parse(fs.readFileSync(nivPath, 'utf-8').replace(/^\uFEFF/, ''));
const nivBooks = normalizeBibleJson(rawNiv)!;

describe('Sanctuary Bible Engine (Full KJV + Full ESV + Full NIV + Full Hiligaynon)', () => {
  it('loads all 66 books of KJV, ESV, NIV, and Hiligaynon offline', () => {
    expect(kjvBooks.length).toBe(66);
    const kjvVerses = kjvBooks.reduce(
      (sum, book) => sum + book.chapters.reduce((cSum, ch) => cSum + ch.length, 0),
      0
    );
    expect(kjvVerses).toBe(31102);

    expect(esvBooks.length).toBe(66);
    const esvVerses = esvBooks.reduce(
      (sum, book) =>
        sum + book.chapters.reduce((cSum, ch) => cSum + ch.filter(Boolean).length, 0),
      0
    );
    expect(esvVerses).toBeGreaterThan(31000);
    const esvJohn316 = lookupOfflinePassage(esvBooks, parseBibleReference('john3:16')!, 'esv')!;
    expect(esvJohn316.verses[0].text).toContain('For God so loved the world');

    expect(nivBooks.length).toBe(66);
    const nivVerses = nivBooks.reduce(
      (sum, book) =>
        sum + book.chapters.reduce((cSum, ch) => cSum + ch.filter(Boolean).length, 0),
      0
    );
    expect(nivVerses).toBeGreaterThan(31000);
    const nivJohn316 = lookupOfflinePassage(nivBooks, parseBibleReference('john3:16')!, 'niv')!;
    expect(nivJohn316.verses[0].text).toContain('one and only Son');
    const nivRevEnd = lookupOfflinePassage(nivBooks, parseBibleReference('revelation 22:21')!, 'niv')!;
    expect(nivRevEnd.verses[0].text).not.toContain('`');
    expect(nivRevEnd.verses[0].text).toContain('God’s people');

    expect(hilBooks.length).toBe(66);
    const hilVerses = hilBooks.reduce(
      (sum, book) =>
        sum + book.chapters.reduce((cSum, ch) => cSum + ch.filter(Boolean).length, 0),
      0
    );
    expect(hilVerses).toBeGreaterThan(30000);
  });

  it('parses both English and Hiligaynon Bible references and builds API.Bible USFM IDs', () => {
    const jn = parseBibleReference('juan 3 16');
    expect(jn).toMatchObject({
      bookIndex: 42,
      bookName: 'John',
      chapter: 3,
      startVerse: 16,
      endVerse: 16,
    });
    expect(formatReferenceLabel(jn!)).toBe('John 3:16');
    expect(buildApiBiblePassageId(jn!)).toBe('JHN.3.16');

    const salmo = parseBibleReference('salmo 23');
    expect(salmo).toMatchObject({
      bookIndex: 18,
      bookName: 'Psalms',
      chapter: 23,
    });
    expect(buildApiBiblePassageId(salmo!)).toBe('PSA.23');

    const cor = parseBibleReference('1 cor 13 4-7');
    expect(buildApiBiblePassageId(cor!)).toBe('1CO.13.4-1CO.13.7');
  });

  it('parses compact no-space Bible references like john3:15-19, 1cor13:4-7, and salmo23', () => {
    const johnRange = parseBibleReference('john3:15-19');
    expect(johnRange).toMatchObject({
      bookIndex: 42,
      bookName: 'John',
      chapter: 3,
      startVerse: 15,
      endVerse: 19,
    });
    expect(formatReferenceLabel(johnRange!)).toBe('John 3:15–19');

    expect(parseBibleReference('jn3:16')).toMatchObject({
      bookIndex: 42,
      chapter: 3,
      startVerse: 16,
      endVerse: 16,
    });

    expect(parseBibleReference('1cor13:4-7')).toMatchObject({
      bookIndex: 45,
      bookName: '1 Corinthians',
      chapter: 13,
      startVerse: 4,
      endVerse: 7,
    });

    expect(parseBibleReference('salmo23')).toMatchObject({
      bookIndex: 18,
      bookName: 'Psalms',
      chapter: 23,
      startVerse: undefined,
      endVerse: undefined,
    });

    // Non-Bible queries should still return null
    expect(parseBibleReference('hymn 1')).toBeNull();
  });

  it('defaults to 1 verse per slide/page (john3:15-19 -> 5 slides) while preserving grouped option', () => {
    const ref = parseBibleReference('john3:15-19')!;
    const kjv = lookupOfflinePassage(kjvBooks, ref, 'kjv')!;

    const perVerseSlides = buildPassageSlides(kjv);
    expect(perVerseSlides.length).toBe(5);
    expect(perVerseSlides.map((s) => s.label)).toEqual(['3:15', '3:16', '3:17', '3:18', '3:19']);
    expect(perVerseSlides.map((s) => s.heading)).toEqual([
      'John 3:15',
      'John 3:16',
      'John 3:17',
      'John 3:18',
      'John 3:19',
    ]);
    expect(perVerseSlides[1].lines[0]).toContain('For God so loved the world');

    const groupedSlides = buildPassageSlides(kjv, null, { layout: 'grouped' });
    expect(groupedSlides.length).toBeLessThan(5);

    // Grouped (2-3) Side-by-Side groups 2+ verses on BOTH versions per slide
    const hil = lookupOfflinePassage(hilBooks, ref, 'hiligaynon')!;
    const groupedDualSlides = buildPassageSlides(kjv, hil, { layout: 'grouped' });
    expect(groupedDualSlides.length).toBeLessThan(5);
    expect(groupedDualSlides[0].dualColumns?.leftLines.length).toBeGreaterThanOrEqual(2);
    expect(groupedDualSlides[0].dualColumns?.rightLines.length).toBeGreaterThanOrEqual(2);
  });

  it('looks up Hiligaynon passages with Hiligaynon book names and builds KJV + Hiligaynon side-by-side slides', () => {
    const ref = parseBibleReference('jn 3 16')!;
    const kjv = lookupOfflinePassage(kjvBooks, ref, 'kjv')!;
    const hil = lookupOfflinePassage(hilBooks, ref, 'hiligaynon')!;

    expect(hil.bookName).toBe('Juan');
    expect(hil.reference).toBe('Juan 3:16');
    expect(hil.verses[0].text).toContain('ginahigugma');

    const hilSlides = buildPassageSlides(hil);
    expect(hilSlides[0].heading).toBe('Juan 3:16');

    const psRef = parseBibleReference('psalm 2:1-3')!;
    const hilPs = lookupOfflinePassage(hilBooks, psRef, 'hiligaynon')!;
    expect(hilPs.reference).toBe('Salmo 2:1–3');
    expect(buildPassageSlides(hilPs).map((s) => s.heading)).toEqual([
      'Salmo 2:1',
      'Salmo 2:2',
      'Salmo 2:3',
    ]);

    expect(parseBibleReference('Mga Taga-Roma 8:28')).toMatchObject({
      bookIndex: 44,
      chapter: 8,
      startVerse: 28,
    });
    expect(getBookDisplayName(44, 'hiligaynon')).toBe('Mga Taga-Roma');
    expect(getBookDisplayName(65, 'hiligaynon')).toBe('Bugna');
    expect(localizeReferenceToHiligaynon('Psalm 2:1–3 (HIL)')).toBe('Salmo 2:1–3 (HIL)');

    const hilMatches = searchOfflineBibleWords(hilBooks, 'manugbantay', 40, 'hiligaynon');
    expect(hilMatches.some((v) => v.bookName === 'Mga Salmo' && v.chapter === 23)).toBe(true);

    const dualSlides = buildPassageSlides(kjv, hil);
    expect(dualSlides.length).toBe(1);
    expect(dualSlides[0].heading).toBe('John 3:16 · Juan 3:16');
    expect(dualSlides[0].dualColumns?.leftVersion).toBe('KJV');
    expect(dualSlides[0].dualColumns?.rightVersion).toBe('HIL');
  });

  it('parses Crossway ESV / API.Bible NIV text and builds KJV + ESV dual slides', () => {
    const ref = parseBibleReference('jn 3 16')!;
    const kjv = lookupOfflinePassage(kjvBooks, ref, 'kjv')!;
    const esvVerses = parseEsvApiPassageText(
      '[16] “For God so loved the world, that he gave his only Son.”',
      ref
    );
    expect(esvVerses.length).toBe(1);
    expect(esvVerses[0].verse).toBe(16);

    const esvPassage = {
      ...kjv,
      version: 'esv' as const,
      verses: esvVerses,
      copyright: 'English Standard Version (ESV) · Crossway',
    };

    const dualSlides = buildPassageSlides(kjv, esvPassage);
    expect(dualSlides.length).toBe(1);
    expect(dualSlides[0].dualColumns?.leftVersion).toBe('KJV');
    expect(dualSlides[0].dualColumns?.rightVersion).toBe('ESV');
  });
});
