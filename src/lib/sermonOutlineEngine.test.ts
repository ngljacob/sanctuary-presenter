import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { normalizeBibleJson } from './bibleEngine';
import {
  extractBibleRefFromLine,
  generateCreativeSermonDeck,
  suggestVisualForText,
} from './sermonOutlineEngine';

const kjvPath = path.resolve(__dirname, '../../public/bibles/kjv.json');
const kjvBooks = normalizeBibleJson(
  JSON.parse(fs.readFileSync(kjvPath, 'utf-8').replace(/^\uFEFF/, ''))
)!;

describe('Offline Sermon Outline -> Creative PPT Engine', () => {
  it('parses bulleted sermon outlines, builds varied creative slides, auto-fetches offline Bible verses, and suggests photos', () => {
    const outline = `
Title: Walking in the Light
Series: Living Faith
Preacher: Pastor Jacob
Text: John 3:16

I. God's Grace Saves Us
• We were once in darkness
• The cross brings forgiveness and new life
- Romans 8:28

II. Walking Together in Love
• Encourage one another in prayer
"Grace changes how we see every storm."

Application:
• Share Christ's love with one neighbor this week
`;

    const deck = generateCreativeSermonDeck({
      rawOutline: outline,
      stylePackId: 'editorial-gold',
      churchName: 'Redeemed Community Baptist Church',
      autoFetchVerses: true,
      primaryVersion: 'kjv',
      primaryBooks: kjvBooks,
    });

    expect(deck.title).toBe('Walking in the Light');
    expect(deck.slides.length).toBeGreaterThanOrEqual(7);
    expect(deck.slides[0].role).toBe('cover');
    expect(deck.slides[0].slide.heading).toBe('Walking in the Light');
    expect(deck.slides[0].photoSuggestion?.recommendedIcon).toBe('sunburst');

    // Auto-fetched offline John 3:16 and Romans 8:28 slides
    const scriptureSlides = deck.slides.filter((s) => s.role === 'scripture');
    expect(scriptureSlides.length).toBe(2);
    expect(scriptureSlides[0].slide.lines[0]).toContain('For God so loved the world');
    expect(scriptureSlides[1].slide.lines[0]).toContain('all things work together for good');

    // Point dividers, bullets, quote, and application all created
    expect(deck.slides.some((s) => s.role === 'divider' && s.slide.heading === "God's Grace Saves Us")).toBe(true);
    expect(deck.slides.some((s) => s.role === 'quote')).toBe(true);
    expect(deck.slides.some((s) => s.role === 'application')).toBe(true);
  });

  it('extracts inline Bible references and suggests relevant church visuals', () => {
    expect(extractBibleRefFromLine('Read Psalm 23:1-3 together')).toBe('Psalm 23:1-3');
    expect(suggestVisualForText('The Cross of Calvary').recommendedIcon).toBe('cross');
    expect(suggestVisualForText('Peace in the Storm').recommendedIcon).toBe('dove');
  });
});
