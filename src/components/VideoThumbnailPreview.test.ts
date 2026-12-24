import { describe, expect, it } from 'vitest';
import {
  buildTimelineMarkers,
  formatDurationLong,
  formatTimeSec,
  parseTimestampInput,
} from './VideoThumbnailPreview';

describe('Video timeline formatting & timestamp navigation helpers', () => {
  it('formats song length accurately (e.g. 2m 13s -> 2:13)', () => {
    expect(formatTimeSec(133)).toBe('2:13');
    expect(formatDurationLong(133)).toBe('2m 13s');
    expect(formatTimeSec(3665)).toBe('1:01:05');
    expect(formatDurationLong(3665)).toBe('1h 1m 5s');
  });

  it('parses MM:SS, human, and raw-second timestamp inputs', () => {
    expect(parseTimestampInput('2:13')).toBe(133);
    expect(parseTimestampInput('0:45')).toBe(45);
    expect(parseTimestampInput('1:02:10')).toBe(3730);
    expect(parseTimestampInput('2m 13s')).toBe(133);
    expect(parseTimestampInput('90')).toBe(90);
    expect(parseTimestampInput('invalid')).toBeNull();
  });

  it('builds clickable markers spanning the entire song from 0:00 to full duration', () => {
    const markers = buildTimelineMarkers(133, 5);
    expect(markers[0]).toBe(0);
    expect(markers[markers.length - 1]).toBe(133);
    expect(markers.length).toBe(5);
  });
});
