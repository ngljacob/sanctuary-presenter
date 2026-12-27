import { describe, expect, it } from 'vitest';
import {
  buildBulletinStyleFromSamples,
  contrastRatio,
  hexToRgb,
  RgbTuple,
} from './bulletinInspoExtractor';

describe('Offline Bulletin Design Inspo Extractor', () => {
  it('extracts a light floral blush palette with readable contrast from rose-cream inspo samples', () => {
    const samples: RgbTuple[] = [
      ...Array.from({ length: 40 }, (): RgbTuple => [252, 244, 246]), // soft blush cream background
      ...Array.from({ length: 20 }, (): RgbTuple => [194, 58, 108]), // vibrant rose petals
      ...Array.from({ length: 12 }, (): RgbTuple => [107, 142, 107]), // eucalyptus green leaves
    ];
    const borderSamples: RgbTuple[] = Array.from({ length: 20 }, (): RgbTuple => [252, 244, 246]);

    const res = buildBulletinStyleFromSamples(samples, borderSamples, 'Rose Inspo');
    expect(res.style.id).toBe('custom-inspo');
    expect(res.style.isDark).toBe(false);
    expect(res.style.artMotif).toBe('floral-bouquet');
    expect(
      contrastRatio(hexToRgb(res.style.primaryColor), hexToRgb(res.style.paperBg))
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(hexToRgb(res.style.textColor), hexToRgb(res.style.paperBg))
    ).toBeGreaterThanOrEqual(7);
  });

  it('extracts a royal midnight dark editorial theme from navy-and-gold inspo samples', () => {
    const samples: RgbTuple[] = [
      ...Array.from({ length: 45 }, (): RgbTuple => [18, 28, 56]), // deep navy backdrop
      ...Array.from({ length: 18 }, (): RgbTuple => [217, 164, 65]), // warm gold accent
    ];
    const borderSamples: RgbTuple[] = Array.from({ length: 20 }, (): RgbTuple => [18, 28, 56]);

    const res = buildBulletinStyleFromSamples(samples, borderSamples, 'Midnight Gold Inspo');
    expect(res.style.isDark).toBe(true);
    expect(
      contrastRatio(hexToRgb(res.style.textColor), hexToRgb(res.style.paperBg))
    ).toBeGreaterThanOrEqual(7);
  });
});
