import { BulletinArtMotif, BulletinStylePreset } from './bulletinEngine';

export type RgbTuple = [number, number, number];

export interface InspoExtractionResult {
  style: BulletinStylePreset;
  detectedMood: string;
  extractedPalette: string[];
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function rgbToHex([r, g, b]: RgbTuple): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => clampByte(v).toString(16).padStart(2, '0'))
      .join('')
  );
}

export function hexToRgb(hex: string): RgbTuple {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHsl([r, g, b]: RgbTuple): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return [h * 360, s, l];
}

function relativeLuminance([r, g, b]: RgbTuple): number {
  const toLin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

export function contrastRatio(a: RgbTuple, b: RgbTuple): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

function mixRgb(a: RgbTuple, b: RgbTuple, t: number): RgbTuple {
  return [
    clampByte(a[0] + (b[0] - a[0]) * t),
    clampByte(a[1] + (b[1] - a[1]) * t),
    clampByte(a[2] + (b[2] - a[2]) * t),
  ];
}

function colorDistance(a: RgbTuple, b: RgbTuple): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function ensureReadableContrast(fg: RgbTuple, bg: RgbTuple, minRatio: number): RgbTuple {
  if (contrastRatio(fg, bg) >= minRatio) return fg;
  const bgLum = relativeLuminance(bg);
  const target: RgbTuple = bgLum > 0.45 ? [18, 22, 30] : [250, 248, 244];
  let cur = fg;
  for (let step = 1; step <= 12; step++) {
    cur = mixRgb(fg, target, step / 12);
    if (contrastRatio(cur, bg) >= minRatio) return cur;
  }
  return target;
}

function detectMotifAndMood(
  primary: RgbTuple,
  accent: RgbTuple,
  isDark: boolean
): { artMotif: BulletinArtMotif; mood: string; serif: boolean } {
  const [h, s, l] = rgbToHsl(primary);
  const [, accS] = rgbToHsl(accent);

  if (s < 0.14 && accS < 0.16) {
    return {
      artMotif: 'grace-cross',
      mood: isDark ? 'Minimalist Midnight Editorial' : 'Minimalist Classic Editorial',
      serif: true,
    };
  }
  if (isDark && h >= 200 && h <= 265) {
    return { artMotif: 'navy-stars', mood: 'Royal Midnight & Gold', serif: true };
  }
  if ((h >= 315 || h < 12) && l > 0.36) {
    return { artMotif: 'floral-bouquet', mood: 'Blush Floral Garden', serif: true };
  }
  if ((h >= 330 || h < 16) && l <= 0.36) {
    return { artMotif: 'vintage-filigree', mood: 'Vintage Burgundy Filigree', serif: true };
  }
  if (h >= 12 && h < 38) {
    return { artMotif: 'boho-arch', mood: 'Warm Terracotta & Boho Arch', serif: false };
  }
  if (h >= 38 && h < 68) {
    return { artMotif: 'sunburst-rays', mood: 'Golden Sunburst & Warmth', serif: true };
  }
  if (h >= 68 && h < 155) {
    return { artMotif: 'olive-arch', mood: 'Botanical Sage & Olive', serif: true };
  }
  if (h >= 155 && h < 210) {
    return { artMotif: 'still-waters', mood: 'Peaceful Teal & Still Waters', serif: false };
  }
  if (h >= 210 && h < 265) {
    return { artMotif: 'watercolor-meadow', mood: 'Soft Watercolor & Sky', serif: true };
  }
  if (h >= 265 && h < 315) {
    return { artMotif: 'lavender-wildflower', mood: 'Lavender Botanical Bloom', serif: true };
  }
  return { artMotif: 'gold-ornament', mood: 'Classic Sanctuary Editorial', serif: true };
}

/**
 * Pure offline palette & bulletin style generator from sampled RGB pixels.
 * Automatically preserves print readability and picks a matching Canva-style vector motif.
 */
export function buildBulletinStyleFromSamples(
  allSamples: RgbTuple[],
  borderSamples: RgbTuple[],
  customName = 'Custom Inspo Design'
): InspoExtractionResult {
  const fallbackRgb: RgbTuple = [92, 26, 54];
  if (allSamples.length === 0) {
    return {
      detectedMood: 'Blush Floral Garden',
      extractedPalette: ['#fff8fa', '#5c1a36', '#c2185b', '#6b8e6b'],
      style: {
        id: 'custom-inspo',
        name: customName,
        description: 'Custom design generated offline from your uploaded inspiration image',
        artMotif: 'floral-bouquet',
        isDark: false,
        paperBg: '#fff8fa',
        accentBg: '#fde8f0',
        primaryColor: '#5c1a36',
        accentColor: '#c2185b',
        secondaryArtColor: '#6b8e6b',
        textColor: '#2d1a22',
        mutedColor: '#7a5464',
        borderColor: '#e8b4c8',
        headingFont: "Georgia, 'Times New Roman', serif",
        bodyFont: "'Segoe UI', system-ui, sans-serif",
      },
    };
  }

  // Quantize samples into 24-step buckets to find dominant distinct colors
  const buckets = new Map<string, { sum: [number, number, number]; count: number }>();
  for (const [r, g, b] of allSamples) {
    const key = `${Math.floor(r / 24)},${Math.floor(g / 24)},${Math.floor(b / 24)}`;
    const entry = buckets.get(key);
    if (entry) {
      entry.sum[0] += r;
      entry.sum[1] += g;
      entry.sum[2] += b;
      entry.count += 1;
    } else {
      buckets.set(key, { sum: [r, g, b], count: 1 });
    }
  }

  const ranked = Array.from(buckets.values())
    .map((b) => ({
      rgb: [
        Math.round(b.sum[0] / b.count),
        Math.round(b.sum[1] / b.count),
        Math.round(b.sum[2] / b.count),
      ] as RgbTuple,
      count: b.count,
    }))
    .sort((a, b) => b.count - a.count);

  // Deduplicate close clusters so we get genuinely distinct palette colors
  const distinct: Array<{ rgb: RgbTuple; count: number; hsl: [number, number, number] }> = [];
  for (const item of ranked) {
    if (distinct.every((d) => colorDistance(d.rgb, item.rgb) > 42)) {
      distinct.push({ ...item, hsl: rgbToHsl(item.rgb) });
    }
    if (distinct.length >= 10) break;
  }

  // Determine whether the inspiration image is dark-themed or light-paper-themed from its border pixels
  const edgePool = borderSamples.length > 0 ? borderSamples : allSamples;
  const darkEdgeCount = edgePool.filter((c) => relativeLuminance(c) < 0.22).length;
  const isDark = darkEdgeCount / edgePool.length > 0.55;

  // Average edge color to gently tint the paper background with the inspo's exact warmth/coolness
  const avgEdge: RgbTuple = [
    Math.round(edgePool.reduce((acc, c) => acc + c[0], 0) / edgePool.length),
    Math.round(edgePool.reduce((acc, c) => acc + c[1], 0) / edgePool.length),
    Math.round(edgePool.reduce((acc, c) => acc + c[2], 0) / edgePool.length),
  ];

  const paperRgb: RgbTuple = isDark
    ? mixRgb([15, 21, 34], avgEdge, 0.35)
    : mixRgb([255, 253, 250], avgEdge, 0.18);

  // Pick richest chromatic colors for Primary & Accent
  const chromatic = distinct
    .filter((d) => d.hsl[1] >= 0.16 && d.hsl[2] >= 0.1 && d.hsl[2] <= 0.88)
    .sort((a, b) => b.hsl[1] * Math.sqrt(b.count) - a.hsl[1] * Math.sqrt(a.count));

  const rawPrimary = chromatic[0]?.rgb ?? distinct[0]?.rgb ?? fallbackRgb;
  const rawAccent =
    chromatic.find((c) => colorDistance(c.rgb, rawPrimary) > 55)?.rgb ??
    distinct.find((c) => colorDistance(c.rgb, rawPrimary) > 55)?.rgb ??
    mixRgb(rawPrimary, [201, 154, 46], 0.55);

  const rawSecondaryArt =
    chromatic.find(
      (c) =>
        colorDistance(c.rgb, rawPrimary) > 50 && colorDistance(c.rgb, rawAccent) > 50
    )?.rgb ?? mixRgb(rawAccent, [107, 142, 107], 0.45);

  const primaryRgb = ensureReadableContrast(rawPrimary, paperRgb, 4.8);
  const accentRgb = ensureReadableContrast(rawAccent, paperRgb, 3.2);
  const textRgb: RgbTuple = isDark
    ? mixRgb([246, 244, 240], paperRgb, 0.05)
    : ensureReadableContrast(mixRgb([30, 30, 34], rawPrimary, 0.22), paperRgb, 8.0);
  const mutedRgb: RgbTuple = isDark
    ? mixRgb([180, 186, 198], accentRgb, 0.18)
    : ensureReadableContrast(mixRgb([102, 106, 114], rawPrimary, 0.24), paperRgb, 4.2);

  const accentBgRgb: RgbTuple = isDark
    ? mixRgb(paperRgb, [255, 255, 255], 0.08)
    : mixRgb(paperRgb, rawAccent, 0.12);

  const borderRgb: RgbTuple = isDark
    ? mixRgb(paperRgb, accentRgb, 0.45)
    : mixRgb(paperRgb, rawAccent, 0.34);

  const { artMotif, mood, serif } = detectMotifAndMood(rawPrimary, rawAccent, isDark);

  const style: BulletinStylePreset = {
    id: 'custom-inspo',
    name: customName,
    description: `Inspired by your uploaded design · ${mood}`,
    artMotif,
    isDark,
    paperBg: rgbToHex(paperRgb),
    accentBg: rgbToHex(accentBgRgb),
    primaryColor: rgbToHex(primaryRgb),
    accentColor: rgbToHex(accentRgb),
    secondaryArtColor: rgbToHex(rawSecondaryArt),
    textColor: rgbToHex(textRgb),
    mutedColor: rgbToHex(mutedRgb),
    borderColor: rgbToHex(borderRgb),
    headingFont: serif
      ? "Georgia, 'Times New Roman', serif"
      : "'Segoe UI', system-ui, sans-serif",
    bodyFont: "'Segoe UI', system-ui, sans-serif",
  };

  return {
    style,
    detectedMood: mood,
    extractedPalette: [
      style.paperBg,
      style.primaryColor,
      style.accentColor,
      style.secondaryArtColor,
    ],
  };
}

/**
 * Loads an uploaded image data URL onto an offscreen canvas (100% offline)
 * and extracts a complete print-ready BulletinStylePreset from it.
 */
export async function extractBulletinStyleFromImage(
  imageDataUrl: string,
  customName = 'Custom Inspo Design'
): Promise<InspoExtractionResult> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(buildBulletinStyleFromSamples([], [], customName));
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        const allSamples: RgbTuple[] = [];
        const borderSamples: RgbTuple[] = [];

        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const idx = (y * size + x) * 4;
            const a = data[idx + 3];
            if (a < 180) continue;
            const rgb: RgbTuple = [data[idx], data[idx + 1], data[idx + 2]];
            allSamples.push(rgb);
            if (x < 6 || x >= size - 6 || y < 6 || y >= size - 6) {
              borderSamples.push(rgb);
            }
          }
        }

        resolve(buildBulletinStyleFromSamples(allSamples, borderSamples, customName));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Could not read the uploaded inspiration image.'));
    img.src = imageDataUrl;
  });
}
