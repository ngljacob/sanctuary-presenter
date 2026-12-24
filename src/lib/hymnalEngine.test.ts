import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  BaptistHymn,
  buildServiceItemFromBaptistHymn,
  buildSlidesFromBaptistHymn,
  filterBaptistHymns,
  getHymnStartingLetter,
  HYMN_CATEGORIES,
} from './hymnalEngine';

const HYMNAL_PATH = path.resolve(
  __dirname,
  '..',
  '..',
  'public',
  'hymnal',
  'baptist-hymnal.json'
);

const bundledHymns = JSON.parse(fs.readFileSync(HYMNAL_PATH, 'utf-8')) as BaptistHymn[];

describe('Baptist Hymnal offline dataset & engine', () => {
  it('bundles hundreds of public-domain Baptist hymns with full lyrics in alphabetical A–Z order', () => {
    expect(bundledHymns.length).toBeGreaterThanOrEqual(1400);

    // Every hymn has a title, at least one category, and at least one non-empty verse
    for (const h of bundledHymns) {
      expect(h.title.trim().length).toBeGreaterThan(0);
      expect(h.categories.length).toBeGreaterThanOrEqual(1);
      expect(h.verses.length).toBeGreaterThanOrEqual(1);
      expect(h.verses[0].length).toBeGreaterThanOrEqual(1);
    }

    // Sorted alphabetically ignoring leading quotes/apostrophes
    const normalizeSort = (title: string) => title.replace(/^['’"“”]+/, '').toLowerCase();
    for (let i = 1; i < bundledHymns.length; i++) {
      const prev = normalizeSort(bundledHymns[i - 1].title);
      const curr = normalizeSort(bundledHymns[i].title);
      expect(prev.localeCompare(curr, 'en')).toBeLessThanOrEqual(0);
    }
  });

  it('populates every worship category (Opening, Worship, Offering, Easter, Christmas, etc.)', () => {
    for (const cat of HYMN_CATEGORIES) {
      const matches = filterBaptistHymns(bundledHymns, { category: cat.id });
      expect(matches.length).toBeGreaterThanOrEqual(10);
    }

    // Spot-check classic Baptist favorites
    expect(filterBaptistHymns(bundledHymns, { query: 'Amazing Grace' }).length).toBeGreaterThan(0);
    expect(filterBaptistHymns(bundledHymns, { query: 'Blessed Assurance' }).length).toBeGreaterThan(0);
    expect(filterBaptistHymns(bundledHymns, { query: 'It Is Well with My Soul' }).length).toBeGreaterThan(0);
    expect(filterBaptistHymns(bundledHymns, { query: 'The Old Rugged Cross' }).length).toBeGreaterThan(0);
    expect(filterBaptistHymns(bundledHymns, { query: 'Christ the Lord Is Risen Today', category: 'easter' }).length).toBeGreaterThan(0);
    expect(filterBaptistHymns(bundledHymns, { query: 'We Give Thee But Thine Own', category: 'offering' }).length).toBeGreaterThan(0);
  });

  it('filters cleanly by starting letter (ignoring leading apostrophes)', () => {
    expect(getHymnStartingLetter("'Tis So Sweet to Trust in Jesus")).toBe('T');
    const bHymns = filterBaptistHymns(bundledHymns, { letter: 'B' });
    expect(bHymns.length).toBeGreaterThan(10);
    expect(bHymns.every((h) => getHymnStartingLetter(h.title) === 'B')).toBe(true);
  });

  it('builds Page 1 Title cover slide + readable lyric slides with NO default footer', () => {
    const blessed = bundledHymns.find((h) => h.title === 'Blessed Assurance');
    expect(blessed).toBeDefined();

    const slidesRepeat = buildSlidesFromBaptistHymn(blessed!, { repeatChorus: true });
    expect(slidesRepeat[0].label).toBe('Title');
    expect(slidesRepeat[0].isTitleSlide).toBe(true);
    expect(slidesRepeat[0].heading).toBe('Blessed Assurance');
    expect(slidesRepeat[0].lines).toEqual([]);
    // 1 Title + 3 Verses + 3 Choruses = 7 slides
    expect(slidesRepeat.map((s) => s.label)).toEqual([
      'Title',
      'V1',
      'Chorus',
      'V2',
      'Chorus',
      'V3',
      'Chorus',
    ]);
    for (const s of slidesRepeat) {
      expect(s.footer).toBeUndefined();
      expect(s.lines.length).toBeLessThanOrEqual(4);
    }

    const slidesOnce = buildSlidesFromBaptistHymn(blessed!, { repeatChorus: false });
    expect(slidesOnce.map((s) => s.label)).toEqual(['Title', 'V1', 'Chorus', 'V2', 'V3']);

    const item = buildServiceItemFromBaptistHymn(blessed!, { titlePrefix: 'Hymn 1' });
    expect(item.title).toBe('Hymn 1: Blessed Assurance');
    expect(item.type).toBe('hymn');
    expect(item.slides.length).toBe(7);
  });
});
