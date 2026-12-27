import { describe, expect, it } from 'vitest';
import { computeSongLeaderCue } from './songLeaderCue';
import { ServiceItem } from '../types/presentation';

describe('Monitor-only Song Leader Cue engine', () => {
  const sampleHymn: ServiceItem = {
    id: 'hymn-1',
    title: 'Blessed Assurance',
    type: 'hymn',
    slides: [
      { id: 't', label: 'Title', isTitleSlide: true, heading: 'Blessed Assurance', lines: [] },
      { id: 'v1', label: 'V1', lines: ['Blessed assurance, Jesus is mine!'] },
      { id: 'c1', label: 'Chorus', lines: ['This is my story, this is my song'] },
      { id: 'v2', label: 'V2', lines: ['Perfect submission, perfect delight'] },
      { id: 'c2', label: 'Chorus', lines: ['This is my story, this is my song'] },
      { id: 'v3', label: 'V3', lines: ['Perfect submission, all is at rest'] },
      { id: 'c3', label: 'Chorus', lines: ['This is my story, this is my song'] },
    ],
  };

  it('announces total verses on Title, warns before Last Verse, highlights Last Verse, and marks Final Chorus', () => {
    const titleCue = computeSongLeaderCue(sampleHymn, 0, 'Responsive Reading');
    expect(titleCue?.tone).toBe('info');
    expect(titleCue?.badge).toBe('3 VERSES + CHORUS');

    const v1Cue = computeSongLeaderCue(sampleHymn, 1, 'Responsive Reading');
    expect(v1Cue?.badge).toContain('3 VERSES + CHORUS');

    const preLastCue = computeSongLeaderCue(sampleHymn, 4, 'Responsive Reading');
    expect(preLastCue?.tone).toBe('heads-up');
    expect(preLastCue?.badge).toContain('NEXT: LAST VERSE');

    const lastVerseCue = computeSongLeaderCue(sampleHymn, 5, 'Responsive Reading');
    expect(lastVerseCue?.tone).toBe('last-verse');
    expect(lastVerseCue?.badge).toBe('LAST VERSE (3 OF 3)');
    expect(lastVerseCue?.detail).toContain('Final Chorus next');

    const finalChorusCue = computeSongLeaderCue(sampleHymn, 6, 'Responsive Reading');
    expect(finalChorusCue?.tone).toBe('ending');
    expect(finalChorusCue?.badge).toBe('FINAL CHORUS · LAST SLIDE');
    expect(finalChorusCue?.detail).toContain('Responsive Reading');
  });

  it('shows "3 VERSES ONLY" for hymns without a chorus and returns undefined for non-hymns', () => {
    const noChorusHymn: ServiceItem = {
      id: 'hymn-2',
      title: 'Amazing Grace',
      type: 'hymn',
      slides: [
        { id: 't', label: 'Title', isTitleSlide: true, heading: 'Amazing Grace', lines: [] },
        { id: 'v1', label: 'V1', lines: ['Amazing grace'] },
        { id: 'v2', label: 'V2', lines: ["'Twas grace that taught"] },
        { id: 'v3', label: 'V3', lines: ['Through many dangers'] },
      ],
    };

    expect(computeSongLeaderCue(noChorusHymn, 0)?.badge).toBe('3 VERSES ONLY');
    expect(computeSongLeaderCue(noChorusHymn, 3)?.tone).toBe('last-verse');

    const sermon: ServiceItem = {
      id: 'sermon-1',
      title: 'Message',
      type: 'sermon',
      slides: [{ id: 's1', label: 'Slide 1', lines: ['Hello'] }],
    };
    expect(computeSongLeaderCue(sermon, 0)).toBeUndefined();
  });
});
