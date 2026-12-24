import { describe, expect, it } from 'vitest';
import { INITIAL_SERVICE_ITEMS } from '../data/sampleService';
import { buildSlidesFromScannedHymn, parseScannedHymnJson } from './hymnAiParser';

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
});
