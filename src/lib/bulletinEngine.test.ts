import { describe, expect, it } from 'vitest';
import { INITIAL_CHURCH_PROGRAM } from '../data/sampleProgram';
import {
  buildBulletinProgramRows,
  renderBulletinA4Html,
  renderBulletinCanvaSvgs,
} from './bulletinEngine';
import { ServiceItem } from '../types/presentation';

describe('A4 Bi-Fold Church Program / Bulletin Engine', () => {
  it('groups consecutive hymns under "Hymns" with consecutive titles and includes Responsive Reading', () => {
    const items: ServiceItem[] = [
      {
        id: 'svc-hymn-1',
        title: 'Hymn 1: Glory to His Name',
        type: 'hymn',
        slides: [],
      },
      {
        id: 'svc-hymn-2',
        title: 'Hymn 2: Blessed Assurance',
        type: 'hymn',
        slides: [],
      },
      {
        id: 'svc-message',
        title: 'Message: Walking in the Light',
        type: 'sermon',
        slides: [],
      },
    ];

    const rows = buildBulletinProgramRows(INITIAL_CHURCH_PROGRAM, items);
    const hymnsRow = rows.find((r) => r.partName === 'Hymns');
    expect(hymnsRow).toBeDefined();
    expect(hymnsRow?.details).toEqual([
      '1. “Glory to His Name”',
      '2. “Blessed Assurance”',
    ]);

    const responsiveIdx = rows.findIndex((r) => r.partName === 'Responsive Reading');
    const hymnsIdx = rows.findIndex((r) => r.partName === 'Hymns');
    expect(responsiveIdx).toBe(hymnsIdx + 1);
  });

  it('renders 2-page A4 landscape duplex HTML and Canva-editable SVG sheets', () => {
    const rows = buildBulletinProgramRows(INITIAL_CHURCH_PROGRAM, []);
    const data = {
      styleId: 'sanctuary-gold' as const,
      churchName: 'Redeemed Community Baptist Church',
      serviceTitle: 'Sunday Morning Worship',
      serviceDate: 'December 27, 2026',
      serviceTime: '9:30 AM',
      featuredVerse: '“The Lord is my shepherd; I shall not want.” — Psalm 23:1',
      sermonTitle: 'Walking in the Light',
      preacher: 'Pastor',
      orderRows: rows,
      announcementsTitle: 'Announcements',
      announcementsLines: ['Midweek Prayer Meeting — Wednesday 6:30 PM'],
      includeSermonNotesLines: true,
      backWelcomeHeading: 'Welcome Home',
      backWelcomeText: 'We are glad you are worshiping with us today.',
      weeklySchedule: ['Sunday School — 8:30 AM', 'Worship Service — 9:30 AM'],
      contactLines: ['Redeemed Community Baptist Church'],
      showFoldGuides: true,
    };

    const html = renderBulletinA4Html(data);
    expect(html).toContain('size: A4 landscape');
    expect(html).toContain('Order of Worship');
    expect(html).toContain('Responsive Reading');

    // Verify all 4 paper formats render cleanly
    expect(renderBulletinA4Html({ ...data, formatId: 'a4-half-2up' })).toContain('2-Up Worship Program');
    expect(renderBulletinA4Html({ ...data, formatId: 'a4-trifold' })).toContain('Tri-Fold Program');
    expect(renderBulletinA4Html({ ...data, formatId: 'a4-single' })).toContain('size: A4 portrait');

    const { outsideSvg, insideSvg } = renderBulletinCanvaSvgs(data);
    expect(outsideSvg).toContain('width="297mm" height="210mm"');
    expect(insideSvg).toContain('Order of Worship');
  });
});
