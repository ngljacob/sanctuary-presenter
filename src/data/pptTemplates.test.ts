import { describe, expect, it } from 'vitest';
import {
  instantiatePptTemplateDeck,
  PPT_TEMPLATE_DECKS,
  SINGLE_SLIDE_LAYOUT_PRESETS,
} from './pptTemplates';
import { THEME_BY_ID } from './themes';

describe('Offline Canva-Style PPT Templates', () => {
  it('provides rich offline presentation decks with valid themes and slides', () => {
    expect(PPT_TEMPLATE_DECKS.length).toBeGreaterThanOrEqual(10);

    for (const deck of PPT_TEMPLATE_DECKS) {
      expect(THEME_BY_ID[deck.defaultThemeId]).toBeDefined();
      expect(deck.slides.length).toBeGreaterThanOrEqual(3);
      for (const slide of deck.slides) {
        if (slide.themeId) {
          expect(THEME_BY_ID[slide.themeId]).toBeDefined();
        }
        expect(slide.label.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('instantiates editable ServiceItem decks with custom title & subtitle', () => {
    const first = PPT_TEMPLATE_DECKS[0];
    const item = instantiatePptTemplateDeck(first, {
      customTitle: 'Grace Upon Grace',
      customSubtitle: 'John 1:16 · Pastor Mark',
    });

    expect(item.title).toBe('Grace Upon Grace');
    expect(item.slides.length).toBe(first.slides.length);
    expect(item.slides[0].heading).toBe('Grace Upon Grace');
    expect(item.slides[0].lines).toEqual(['John 1:16 · Pastor Mark']);
    expect(SINGLE_SLIDE_LAYOUT_PRESETS.length).toBeGreaterThanOrEqual(6);
  });
});
