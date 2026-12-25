import { describe, expect, it } from 'vitest';
import { INITIAL_SERVICE_ITEMS } from '../data/sampleService';
import {
  baptistHymnToScannedResult,
  buildSlidesFromScannedHymn,
  findBestHymnalMatchFromOcr,
  parseRawOcrTextToScannedHymn,
  parseScannedHymnJson,
} from './hymnAiParser';

describe('AI Hymn Photo Parser & Title Slide formatting', () => {
  it('starts every initial service slot completely clean with no prefilled placeholder words', () => {
    expect(INITIAL_SERVICE_ITEMS.length).toBeGreaterThanOrEqual(5);
    for (const item of INITIAL_SERVICE_ITEMS) {
      expect(item.slides.length).toBe(0);
    }
  });

  it('parses AI JSON output and interleaves Title -> V1 -> Chorus -> V2 -> Chorus cleanly', () => {
    const raw = `\`\`\`json
    {
      "title": "Blessed Assurance",
      "subtitle": "Key of D",
      "author": "Fanny Crosby",
      "sections": [
        { "type": "verse", "label": "V1", "lines": ["Blessed assurance, Jesus is mine!", "Oh, what a foretaste of glory divine!"] },
        { "type": "chorus", "label": "Chorus", "lines": ["This is my story, this is my song,", "Praising my Savior all the day long."] },
        { "type": "verse", "label": "V2", "lines": ["Perfect submission, perfect delight,", "Visions of rapture now burst on my sight."] }
      ]
    }
    \`\`\``;

    const parsed = parseScannedHymnJson(raw);
    expect(parsed.title).toBe('Blessed Assurance');

    const slides = buildSlidesFromScannedHymn(parsed, {
      includeTitleSlide: true,
      repeatChorusAfterEachVerse: true,
    });

    expect(slides.map((s) => s.label)).toEqual([
      'Title',
      'V1',
      'Chorus',
      'V2',
      'Chorus',
    ]);
    expect(slides[0].isTitleSlide).toBe(true);
    expect(slides[0].heading).toBe('Blessed Assurance');
  });

  it('formats raw offline OCR text into clean Title, Verse, and Chorus sections', () => {
    const ocrText = `258
Redeemed, How I Love to Proclaim It!
1. Redeemed, how I love to proclaim it!
Redeemed by the blood of the Lamb;
Chorus
Redeemed, redeemed,
Redeemed by the blood of the Lamb;
2. Redeemed, and so happy in Jesus,
No language my rapture can tell;`;

    const parsed = parseRawOcrTextToScannedHymn(ocrText);
    expect(parsed.title).toBe('Redeemed, How I Love to Proclaim It!');
    expect(parsed.sections.map((s) => s.label)).toEqual(['V1', 'Chorus', 'V2']);

    const slides = buildSlidesFromScannedHymn(parsed, {
      includeTitleSlide: true,
      repeatChorusAfterEachVerse: true,
    });
    expect(slides.map((s) => s.label)).toEqual(['Title', 'V1', 'Chorus', 'V2', 'Chorus']);
  });

  it('auto-matches offline OCR text against bundled Baptist Hymnal songs', () => {
    const sampleHymnal = [
      {
        id: 'redeemed',
        title: 'Redeemed, How I Love to Proclaim It!',
        author: 'Fanny J. Crosby',
        hymnalNumber: '#258',
        source: 'Public Domain',
        categories: ['grace' as const],
        verses: [['Redeemed, how I love to proclaim it!', 'Redeemed by the blood of the Lamb;']],
        chorus: ['Redeemed, redeemed,', 'Redeemed by the blood of the Lamb;'],
      },
    ];
    const match = findBestHymnalMatchFromOcr(
      '258 Redeemed, How I Love to Proclaim It! Moderato',
      sampleHymnal
    );
    expect(match?.id).toBe('redeemed');
    const converted = baptistHymnToScannedResult(match!);
    expect(converted.sections.map((s) => s.label)).toEqual(['V1', 'Chorus']);
  });
});
