import { describe, expect, it } from 'vitest';
import { INITIAL_SERVICE_ITEMS } from './sampleService';
import { THEME_BY_ID, THEME_FAMILIES, WORSHIP_THEMES } from './themes';

describe('Sanctuary Worship Theme Studio & readability rules', () => {
  it('provides all 31 themes across Classic (5), Pastel (11), and Creative & Designed (15) with valid CSS gradients', () => {
    expect(WORSHIP_THEMES.length).toBe(31);
    expect(THEME_FAMILIES.length).toBe(3);

    const names = WORSHIP_THEMES.map((t) => t.name);
    for (const requiredName of [
      'Grace Ivory',
      'Pastel Dawn',
      'Still Waters',
      'Calvary',
      'Evergreen',
      'Starlight',
      // 6 new high-design themes
      'Pastel Rose Quartz',
      'Pastel Matcha & Oat',
      'Pastel Periwinkle Cloud',
      'Stained Glass Prism',
      'Sanctuary Cross Glow',
      'Botanical Gold Frame',
      // 4 Christmas themes
      'Crimson Christmas Glory',
      'Christmas Eve Candlelight',
      'Bethlehem Star & Snow',
      'Pastel Winter Holly',
      // 4 Easter Sunday themes
      'Resurrection Sunrise',
      'Empty Tomb Glory',
      'Risen King Purple & Gold',
      'Pastel Easter Lilies',
    ]) {
      expect(names).toContain(requiredName);
    }

    expect(WORSHIP_THEMES.filter((t) => t.family === 'pastel').length).toBe(11);
    expect(WORSHIP_THEMES.filter((t) => t.family === 'creative').length).toBe(15);
    expect(WORSHIP_THEMES.filter((t) => t.family === 'classic').length).toBe(5);

    for (const theme of WORSHIP_THEMES) {
      expect(THEME_BY_ID[theme.id]).toBe(theme);
      expect(theme.textColor).toBeTruthy();
      expect(theme.accentColor).toBeTruthy();
      // Every theme uses valid layered multi-stop gradients (never invalid `circle <percent>`)
      expect(theme.backgroundCss).toContain('radial-gradient');
      expect(theme.backgroundCss).toContain('linear-gradient');
      expect(theme.backgroundCss).not.toMatch(/circle\s+\d+%/);
      // Every theme includes texture, motion type, drop shadow, typography pairing, and tags
      expect(theme.texture).toBeTruthy();
      expect(theme.motionType).toBeTruthy();
      expect(theme.textShadowCss).toBeTruthy();
      expect(theme.headingFontCss).toContain('serif');
      expect(theme.bodyFontCss).toContain('sans-serif');
      expect(theme.tags.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('leaves initial service slots clean (no prefilled sample words) until operator adds content', () => {
    expect(INITIAL_SERVICE_ITEMS.length).toBeGreaterThanOrEqual(5);
    for (const item of INITIAL_SERVICE_ITEMS) {
      expect(item.slides.length).toBe(0);
    }
  });
});
