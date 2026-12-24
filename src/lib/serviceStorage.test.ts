import { describe, expect, it } from 'vitest';
import {
  createInitialPresentationState,
  presentationReducer,
} from '../state/presentationReducer';
import {
  defaultServiceNameForDate,
  formatServiceDateBadge,
  formatShortDateChip,
  getNextSundayDateString,
} from './serviceStorage';

describe('Sunday Services & Template Manager', () => {
  it('computes the upcoming Sunday date and formats clean date labels', () => {
    // Thursday Dec 24, 2026 -> Sunday Dec 27, 2026
    const thu = new Date(2026, 11, 24);
    expect(getNextSundayDateString(thu)).toBe('2026-12-27');
    expect(formatServiceDateBadge('2026-12-27')).toBe('Dec 27, 2026');
    expect(formatShortDateChip('2026-12-27')).toBe('Dec 27');
    expect(defaultServiceNameForDate('2026-12-27')).toBe('Sunday Worship — Dec 27, 2026');
  });

  it('loads a saved Sunday plan and resets cleanly back to template while preserving church logo & name', () => {
    let state = createInitialPresentationState();
    state = presentationReducer(state, {
      type: 'SET_LOGO_SETTINGS',
      patch: { logoImageUrl: 'sanctuary-media://local/?path=church-logo.png', logoImageName: 'church-logo.png' },
    });

    const dec27Plan = {
      id: 'svc-plan-dec27',
      name: 'Sunday Worship — Dec 27, 2026',
      serviceDate: '2026-12-27',
      program: state.program,
      items: [
        {
          id: 'dec27-hymn',
          title: 'Dec 27 Special Hymn',
          type: 'hymn' as const,
          slides: [{ id: 's1', label: 'V1', lines: ['Praise the Lord!'] }],
        },
      ],
      themeId: 'pastel-rose-quartz' as const,
      subtleMotion: false,
      viewerAdjust: state.viewerAdjust,
    };

    const loaded = presentationReducer(state, { type: 'LOAD_SERVICE_PLAN', plan: dec27Plan });
    expect(loaded.activeServiceId).toBe('svc-plan-dec27');
    expect(loaded.activeServiceDate).toBe('2026-12-27');
    expect(loaded.themeId).toBe('pastel-rose-quartz');
    expect(loaded.items[0].title).toBe('Dec 27 Special Hymn');
    // Church logo & name remain intact
    expect(loaded.logoImageUrl).toBe('sanctuary-media://local/?path=church-logo.png');
    expect(loaded.churchName).toBe('Redeemed Community Baptist Church');

    // Resetting back to clean template clears activeServiceId and restores clean items while keeping church logo
    const reset = presentationReducer(loaded, { type: 'RESET_TO_TEMPLATE', customTemplate: null });
    expect(reset.activeServiceId).toBeNull();
    expect(reset.activeServiceDate).toBeNull();
    expect(reset.themeId).toBe('grace-ivory');
    expect(reset.items.some((i) => i.id === 'svc-opening-song')).toBe(true);
    expect(reset.logoImageUrl).toBe('sanctuary-media://local/?path=church-logo.png');
  });
});
