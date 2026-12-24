import { describe, expect, it } from 'vitest';
import {
  buildSlidesFromLyricsText,
  extractCleanSongTitleFromFilename,
} from './lyricsSlideBuilder';

describe('lyricsSlideBuilder (Auto-PPT from Word, PDF, TXT, or direct typing)', () => {
  it('cleans song titles from video/document filenames cleanly', () => {
    expect(
      extractCleanSongTitleFromFilename(
        'Season of Light _ Baptist Music Virtual Ministry _ Ensemble.mp4'
      )
    ).toBe('Season of Light');
    expect(extractCleanSongTitleFromFilename('Goodness_of_God.docx')).toBe('Goodness of God');
  });

  it('auto-detects title, builds Page 1 Title slide with only the song title, and splits labeled verses & chorus cleanly', () => {
    const raw = `Goodness of God

Verse 1
I love You, Lord
For Your mercy never fails me
All my days, I've been held in Your hands
From the moment that I wake up

Chorus
All my life You have been faithful
All my life You have been so, so good

Verse 2
I love Your voice
You have led me through the fire`;

    const res = buildSlidesFromLyricsText({
      rawText: raw,
      fallbackTitle: 'Fallback',
      itemType: 'choir',
      includeTitleSlide: true,
      repeatChorusAfterEachVerse: true,
    });

    expect(res.title).toBe('Goodness of God');
    expect(res.slides[0].isTitleSlide).toBe(true);
    expect(res.slides[0].heading).toBe('Goodness of God');
    expect(res.slides[0].lines).toEqual([]);
    // Title + V1 + Chorus + V2 + Chorus + End Title = 6 slides
    expect(res.slides.map((s) => s.label)).toEqual([
      'Title',
      'V1',
      'Chorus',
      'V2',
      'Chorus',
      'End Title',
    ]);
    const last = res.slides[res.slides.length - 1];
    expect(last.isTitleSlide).toBe(true);
    expect(last.heading).toBe('Goodness of God');
  });

  it('auto-splits long stanzas into readable 4-line slides and strips page numbers', () => {
    const raw = `Line one
Line two
Line three
Line four
Line five
Line six
Page 1 of 2`;

    const res = buildSlidesFromLyricsText({
      rawText: raw,
      explicitTitle: 'Long Choir Anthem',
      itemType: 'choir',
      maxLinesPerSlide: 4,
    });

    expect(res.slides.length).toBe(4); // Title + V1 (1) + V1 (2) + End Title
    expect(res.slides[1].label).toBe('V1 (1)');
    expect(res.slides[1].lines.length).toBe(4);
    expect(res.slides[2].label).toBe('V1 (2)');
    expect(res.slides[2].lines).toEqual(['Line five', 'Line six']);
    expect(res.slides[3].label).toBe('End Title');
    expect(res.slides[3].isTitleSlide).toBe(true);
    expect(res.slides[3].heading).toBe('Long Choir Anthem');
  });
});
