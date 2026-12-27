import { ProgramPart, ServiceItem } from '../types/presentation';

export type BulletinStyleId =
  | 'custom-inspo'
  | 'floral-blush-garden'
  | 'vintage-burgundy-filigree'
  | 'watercolor-faith'
  | 'modern-coral-bold'
  | 'pastel-lavender-bloom'
  | 'grace-monochrome'
  | 'ochre-parchment'
  | 'sanctuary-gold'
  | 'stained-glass-cathedral'
  | 'olive-sage-botanical'
  | 'royal-navy-gold'
  | 'sunburst-morning-joy'
  | 'easter-spring-lilies'
  | 'christmas-holly-crimson'
  | 'terracotta-boho-arch'
  | 'teal-still-waters';

export type BulletinArtMotif =
  | 'floral-bouquet'
  | 'vintage-filigree'
  | 'watercolor-meadow'
  | 'bold-coral'
  | 'lavender-wildflower'
  | 'grace-cross'
  | 'ochre-paper'
  | 'gold-ornament'
  | 'stained-glass'
  | 'olive-arch'
  | 'navy-stars'
  | 'sunburst-rays'
  | 'easter-lilies'
  | 'christmas-holly'
  | 'boho-arch'
  | 'still-waters';

export type BulletinFormatId =
  | 'a4-bifold'
  | 'a4-half-2up'
  | 'a4-trifold'
  | 'a4-single';

export interface BulletinFormatPreset {
  id: BulletinFormatId;
  name: string;
  shortLabel: string;
  description: string;
  landscape: boolean;
  sheetCount: 1 | 2;
  pageSizeLabel: string;
}

export const BULLETIN_FORMATS: BulletinFormatPreset[] = [
  {
    id: 'a4-bifold',
    name: 'A4 Bi-Fold Booklet (4 Sides)',
    shortLabel: 'A4 Bi-Fold (4 Sides)',
    description: 'Landscape A4 folded in half · Front/Back Cover + Inside Order & Notes',
    landscape: true,
    sheetCount: 2,
    pageSizeLabel: 'A4 Landscape · 2 Sheets (4 Folded Sides)',
  },
  {
    id: 'a4-half-2up',
    name: 'A4 2-Up Half-Sheet (Cut in Half)',
    shortLabel: '2-Up Half-Sheet',
    description: '2 identical A5 programs per A4 landscape sheet — cut down center to save paper',
    landscape: true,
    sheetCount: 1,
    pageSizeLabel: 'A4 Landscape · 1 Sheet (Cut in Half = 2 Handouts)',
  },
  {
    id: 'a4-trifold',
    name: 'A4 Tri-Fold Brochure (6 Panels)',
    shortLabel: 'A4 Tri-Fold (6 Panels)',
    description: 'Classic 3-column folded church brochure with cover, order, schedule & notes',
    landscape: true,
    sheetCount: 2,
    pageSizeLabel: 'A4 Landscape · 2 Sheets (6 Folded Panels)',
  },
  {
    id: 'a4-single',
    name: 'A4 Single-Page Bulletin (Portrait)',
    shortLabel: '1-Page Portrait',
    description: 'Full 1-page vertical worship bulletin — zero folding or cutting required',
    landscape: false,
    sheetCount: 1,
    pageSizeLabel: 'A4 Portrait · 1 Full Page (210 × 297 mm)',
  },
];

export interface BulletinStylePreset {
  id: BulletinStyleId;
  name: string;
  description: string;
  artMotif: BulletinArtMotif;
  isDark?: boolean;
  paperBg: string;
  accentBg: string;
  primaryColor: string;
  accentColor: string;
  secondaryArtColor: string;
  textColor: string;
  mutedColor: string;
  borderColor: string;
  headingFont: string;
  bodyFont: string;
}

export const BULLETIN_STYLES: BulletinStylePreset[] = [
  {
    id: 'floral-blush-garden',
    name: 'Floral Blush Garden',
    description: 'Lush rose & eucalyptus corner bouquets, floral wreath & warm blush cardstock',
    artMotif: 'floral-bouquet',
    paperBg: '#fff8fa',
    accentBg: '#fde8f0',
    primaryColor: '#5c1a36',
    accentColor: '#c94b78',
    secondaryArtColor: '#6d8f73',
    textColor: '#3d1928',
    mutedColor: '#7a4a5e',
    borderColor: '#e4a4bc',
    headingFont: 'Georgia, "Palatino Linotype", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'vintage-burgundy-filigree',
    name: 'Vintage Burgundy Filigree',
    description: 'Deep velvet burgundy with ornate antique gold corner filigree & vintage plaque',
    artMotif: 'vintage-filigree',
    isDark: true,
    paperBg: '#4a0f14',
    accentBg: 'rgba(232, 200, 138, 0.12)',
    primaryColor: '#f5dfb3',
    accentColor: '#e0b96e',
    secondaryArtColor: '#c59246',
    textColor: '#f8ecd5',
    mutedColor: '#d9be94',
    borderColor: '#d8b068',
    headingFont: 'Georgia, "Times New Roman", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'watercolor-faith',
    name: 'Watercolor Meadow',
    description: 'Warm parchment, golden-sepia watercolor brush wash, wild grass & star divider',
    artMotif: 'watercolor-meadow',
    paperBg: '#f9f5ee',
    accentBg: '#efe4d2',
    primaryColor: '#563c24',
    accentColor: '#8c6239',
    secondaryArtColor: '#c9a678',
    textColor: '#3e2c1c',
    mutedColor: '#7a634b',
    borderColor: '#cbb089',
    headingFont: 'Georgia, "Palatino Linotype", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'modern-coral-bold',
    name: 'Bold Coral Editorial',
    description: 'Warm peach-blush canvas, ultra-bold display titles & vivid coral highlight bars',
    artMotif: 'bold-coral',
    paperBg: '#ffefe8',
    accentBg: '#ffdfd1',
    primaryColor: '#111111',
    accentColor: '#f25c30',
    secondaryArtColor: '#ff8a65',
    textColor: '#18181b',
    mutedColor: '#52525b',
    borderColor: '#f25c30',
    headingFont: '"Segoe UI", "Arial Black", Inter, sans-serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'pastel-lavender-bloom',
    name: 'Lavender Wildflower',
    description: 'Soft lavender watercolor washes with delicate blooming wildflower sprigs',
    artMotif: 'lavender-wildflower',
    paperBg: '#faf8ff',
    accentBg: '#eee9fb',
    primaryColor: '#3b2b6b',
    accentColor: '#7c5cbf',
    secondaryArtColor: '#769a82',
    textColor: '#2d2449',
    mutedColor: '#675c89',
    borderColor: '#c5b4e8',
    headingFont: 'Georgia, "Palatino Linotype", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'grace-monochrome',
    name: 'Grace Cross Minimal',
    description: 'Moody twilight charcoal with luminous cross silhouette & crisp white elegance',
    artMotif: 'grace-cross',
    isDark: true,
    paperBg: '#1c1f24',
    accentBg: 'rgba(255, 255, 255, 0.08)',
    primaryColor: '#ffffff',
    accentColor: '#d1d5db',
    secondaryArtColor: '#9ca3af',
    textColor: '#f1f5f9',
    mutedColor: '#b0b8c5',
    borderColor: 'rgba(255, 255, 255, 0.28)',
    headingFont: 'Georgia, "Times New Roman", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'ochre-parchment',
    name: 'Warm Parchment & Ochre',
    description: 'Organic layered cream paper with bold antique ochre typography & modern lines',
    artMotif: 'ochre-paper',
    paperBg: '#f6f3eb',
    accentBg: '#ebe4d3',
    primaryColor: '#966b1d',
    accentColor: '#b48324',
    secondaryArtColor: '#d5c7a8',
    textColor: '#342c1e',
    mutedColor: '#6f624c',
    borderColor: '#c9a65d',
    headingFont: '"Segoe UI", Georgia, serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'sanctuary-gold',
    name: 'Classic Sanctuary Gold',
    description: 'Antique gold corner ornaments, cathedral cross & ivory fine cardstock',
    artMotif: 'gold-ornament',
    paperBg: '#fdfbf6',
    accentBg: '#f6efe0',
    primaryColor: '#2c241b',
    accentColor: '#b08938',
    secondaryArtColor: '#8c9c78',
    textColor: '#2d261e',
    mutedColor: '#6f6253',
    borderColor: '#d4b46a',
    headingFont: 'Georgia, "Times New Roman", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'stained-glass-cathedral',
    name: 'Stained Glass Prism',
    description: 'Pastel geometric stained-glass light shards refracting from top corners',
    artMotif: 'stained-glass',
    paperBg: '#fcfaf7',
    accentBg: '#f2eef8',
    primaryColor: '#2b2448',
    accentColor: '#7c5cbf',
    secondaryArtColor: '#e08dac',
    textColor: '#2a2638',
    mutedColor: '#635c7a',
    borderColor: '#b8a8dc',
    headingFont: 'Georgia, "Palatino Linotype", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'olive-sage-botanical',
    name: 'Olive & Sage Wreath',
    description: 'Soft sage-oat paper with hand-drawn olive branches & botanical arch',
    artMotif: 'olive-arch',
    paperBg: '#f6f8f3',
    accentBg: '#e8efe2',
    primaryColor: '#263d2b',
    accentColor: '#4f7354',
    secondaryArtColor: '#9ab08e',
    textColor: '#253328',
    mutedColor: '#5c6e5f',
    borderColor: '#a8bfa0',
    headingFont: 'Georgia, "Palatino Linotype", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'royal-navy-gold',
    name: 'Royal Navy Starlight',
    description: 'Deep midnight navy with twinkling gold stars, horizon rays & gold frame',
    artMotif: 'navy-stars',
    isDark: true,
    paperBg: '#121c33',
    accentBg: 'rgba(224, 185, 110, 0.13)',
    primaryColor: '#f7e5be',
    accentColor: '#e2b857',
    secondaryArtColor: '#7aa2e3',
    textColor: '#f1f5f9',
    mutedColor: '#b8c4db',
    borderColor: '#d4af5a',
    headingFont: 'Georgia, "Times New Roman", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'sunburst-morning-joy',
    name: 'Morning Sunburst',
    description: 'Radiant golden sunrise rays from the top arch on warm honey cream',
    artMotif: 'sunburst-rays',
    paperBg: '#fffbf0',
    accentBg: '#fef0cc',
    primaryColor: '#5c3310',
    accentColor: '#d98218',
    secondaryArtColor: '#f6c25b',
    textColor: '#3d2814',
    mutedColor: '#7d5f42',
    borderColor: '#eab866',
    headingFont: 'Georgia, "Palatino Linotype", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'easter-spring-lilies',
    name: 'Easter Lilies & Dawn',
    description: 'Blooming white & gold Easter lilies with radiant resurrection sunrise',
    artMotif: 'easter-lilies',
    paperBg: '#fffdf8',
    accentBg: '#f9f1e4',
    primaryColor: '#4a2b4f',
    accentColor: '#c28b2c',
    secondaryArtColor: '#6f9674',
    textColor: '#332438',
    mutedColor: '#6f5c75',
    borderColor: '#dfc07c',
    headingFont: 'Georgia, "Palatino Linotype", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'christmas-holly-crimson',
    name: 'Christmas Holly & Star',
    description: 'Festive holly leaves, scarlet berries & Bethlehem star in gold & crimson',
    artMotif: 'christmas-holly',
    paperBg: '#fffaf5',
    accentBg: '#f9e6e8',
    primaryColor: '#7c1826',
    accentColor: '#b88628',
    secondaryArtColor: '#2d6a4f',
    textColor: '#33171b',
    mutedColor: '#754e54',
    borderColor: '#d4a64a',
    headingFont: 'Georgia, "Times New Roman", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'terracotta-boho-arch',
    name: 'Terracotta Boho Arch',
    description: 'Modern Canva earthy terracotta & sand arches with warm minimalist sun',
    artMotif: 'boho-arch',
    paperBg: '#fbf5ef',
    accentBg: '#f3e2d3',
    primaryColor: '#7a3520',
    accentColor: '#c45d3a',
    secondaryArtColor: '#dfb08a',
    textColor: '#3e241b',
    mutedColor: '#7b584b',
    borderColor: '#d89b78',
    headingFont: '"Segoe UI", Georgia, serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'teal-still-waters',
    name: 'Still Waters & Dove',
    description: 'Calming seafoam-teal watercolor waves & peaceful dove accent',
    artMotif: 'still-waters',
    paperBg: '#f4fafb',
    accentBg: '#e1f2f5',
    primaryColor: '#124652',
    accentColor: '#1d7a8c',
    secondaryArtColor: '#7ec4cf',
    textColor: '#183740',
    mutedColor: '#4c717a',
    borderColor: '#88c5d0',
    headingFont: 'Georgia, "Palatino Linotype", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
];

export interface FormattedProgramRow {
  partName: string;
  details: string[];
  leader: string;
}

export interface BulletinData {
  formatId?: BulletinFormatId;
  styleId: BulletinStyleId;
  /** Optional custom style extracted offline from an uploaded inspiration image */
  customStyle?: BulletinStylePreset;
  /** Optional uploaded inspo image data URL softly blended onto the cover when enabled */
  inspoBackdropUrl?: string;
  churchName: string;
  serviceTitle: string;
  serviceDate: string;
  serviceTime: string;
  featuredVerse: string;
  sermonTitle: string;
  preacher: string;
  orderRows: FormattedProgramRow[];
  announcementsTitle: string;
  announcementsLines: string[];
  includeSermonNotesLines: boolean;
  backWelcomeHeading: string;
  backWelcomeText: string;
  weeklySchedule: string[];
  contactLines: string[];
  showFoldGuides: boolean;
}

function isHymnPart(part: ProgramPart, linkedItem?: ServiceItem): boolean {
  if (linkedItem?.type === 'hymn') {
    // Keep Doxology / Praise God separate unless explicitly named Hymn
    if (/praise god|doxology/i.test(part.name)) return false;
    return true;
  }
  return /^hymn\b/i.test(part.name.trim());
}

function cleanLinkedItemTitle(item: ServiceItem, partName: string): string {
  // Strip redundant prefix like "Hymn 1: Glory to His Name" -> "Glory to His Name"
  const stripped = item.title
    .replace(/^(?:Hymn\s*\d+|Opening Song|Choir|Message)\s*[:–-]\s*/i, '')
    .trim();
  if (!stripped || stripped.toLowerCase() === partName.toLowerCase()) {
    return item.title;
  }
  // Ignore empty default placeholder labels
  if (/^\(empty\)|^no slides/i.test(stripped)) return '';
  return stripped;
}

/**
 * Converts the operator's finalized Church Program & Service Order into clean bulletin rows:
 * - Groups consecutive Hymn parts (e.g., Hymn 1 + Hymn 2) under a single "Hymns" heading with
 *   both song titles listed consecutively, plus who leads them.
 */
export function buildBulletinProgramRows(
  program: ProgramPart[],
  items: ServiceItem[]
): FormattedProgramRow[] {
  const itemById = new Map(items.map((it) => [it.id, it]));
  const rows: FormattedProgramRow[] = [];

  let i = 0;
  while (i < program.length) {
    const part = program[i];
    const linked = part.linkedItemId ? itemById.get(part.linkedItemId) : undefined;

    if (isHymnPart(part, linked)) {
      const hymnGroup: Array<{ part: ProgramPart; item?: ServiceItem }> = [{ part, item: linked }];
      let j = i + 1;
      while (j < program.length) {
        const nextPart = program[j];
        const nextLinked = nextPart.linkedItemId ? itemById.get(nextPart.linkedItemId) : undefined;
        if (isHymnPart(nextPart, nextLinked)) {
          hymnGroup.push({ part: nextPart, item: nextLinked });
          j++;
        } else {
          break;
        }
      }

      if (hymnGroup.length >= 2) {
        const details = hymnGroup.map((entry, idx) => {
          const title = entry.item ? cleanLinkedItemTitle(entry.item, entry.part.name) : '';
          return title ? `${idx + 1}. “${title}”` : `${idx + 1}. ${entry.part.name}`;
        });
        const uniqueLeaders = Array.from(
          new Set(hymnGroup.map((e) => e.part.leader?.trim()).filter(Boolean))
        );
        rows.push({
          partName: 'Hymns',
          details,
          leader: uniqueLeaders.join(' / ') || 'Congregation',
        });
        i = j;
        continue;
      }
    }

    const detailTitle = linked ? cleanLinkedItemTitle(linked, part.name) : '';
    const details: string[] = [];
    if (detailTitle) {
      details.push(linked?.type === 'hymn' || linked?.type === 'choir' ? `“${detailTitle}”` : detailTitle);
    }

    rows.push({
      partName: part.name,
      details,
      leader: part.leader?.trim() || '',
    });
    i++;
  }

  return rows;
}

function escHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escXml(s: string): string {
  return escHtml(s).replace(/'/g, '&apos;');
}

/**
 * Generates rich, crisp decorative inline SVG artwork layers for each bulletin style
 * (lush corner flower bouquets, vintage gold filigree scrolls, watercolor meadow washes,
 * bold coral accent bars, wildflower sprigs, and dramatic cross backlight).
 */
function renderPanelArtOverlay(
  st: BulletinStylePreset,
  isCover = false,
  inspoBackdropUrl?: string
): string {
  const backdropHtml =
    inspoBackdropUrl && isCover
      ? `<div class="inspo-cover-backdrop" style="position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;"><img src="${inspoBackdropUrl}" alt="" style="width:100%;height:100%;object-fit:cover;opacity:${st.isDark ? 0.24 : 0.16};filter:saturate(1.05);" /><div style="position:absolute;inset:0;background:${st.paperBg};opacity:${st.isDark ? 0.45 : 0.55};"></div></div>`
      : '';
  return `${backdropHtml}${renderPanelArtOverlaySvg(st, isCover)}`;
}

function renderPanelArtOverlaySvg(st: BulletinStylePreset, isCover = false): string {
  const c1 = st.accentColor;
  const c2 = st.secondaryArtColor;

  if (st.artMotif === 'floral-bouquet' || st.artMotif === 'lavender-wildflower') {
    const petalLight = st.id === 'floral-blush-garden' ? '#f9c5d5' : '#dcd0f7';
    const cornerBouquet = `
      <svg viewBox="0 0 120 120" width="76" height="76" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 112 C18 74, 42 42, 92 18" stroke="${c2}" stroke-width="2" stroke-linecap="round" opacity="0.72"/>
        <path d="M22 96 C40 86, 54 74, 66 56" stroke="${c2}" stroke-width="1.5" stroke-linecap="round" opacity="0.65"/>
        <ellipse cx="48" cy="40" rx="14" ry="6" transform="rotate(-38 48 40)" fill="${c2}" opacity="0.32"/>
        <ellipse cx="72" cy="24" rx="13" ry="5.5" transform="rotate(-22 72 24)" fill="${c2}" opacity="0.28"/>
        <ellipse cx="26" cy="70" rx="14" ry="6" transform="rotate(-62 26 70)" fill="${c2}" opacity="0.32"/>
        <ellipse cx="56" cy="68" rx="12" ry="5" transform="rotate(-15 56 68)" fill="${c2}" opacity="0.25"/>
        <g transform="translate(26 28)">
          <circle cx="0" cy="-9" r="9" fill="${petalLight}" opacity="0.9"/>
          <circle cx="8.5" cy="-3" r="9" fill="${petalLight}" opacity="0.88"/>
          <circle cx="5.5" cy="7" r="9" fill="${c1}" opacity="0.45"/>
          <circle cx="-5.5" cy="7" r="9" fill="${petalLight}" opacity="0.88"/>
          <circle cx="-8.5" cy="-3" r="9" fill="${c1}" opacity="0.38"/>
          <circle cx="0" cy="0" r="6" fill="${c1}" opacity="0.85"/>
          <circle cx="0" cy="0" r="2.6" fill="#fff7dc"/>
        </g>
        <g transform="translate(62 18) scale(0.62)">
          <circle cx="0" cy="-9" r="9" fill="${petalLight}"/>
          <circle cx="8" cy="2" r="9" fill="${c1}" opacity="0.48"/>
          <circle cx="-8" cy="2" r="9" fill="${petalLight}"/>
          <circle cx="0" cy="0" r="5" fill="${c1}" opacity="0.85"/>
        </g>
        <g transform="translate(18 66) scale(0.56)">
          <circle cx="0" cy="-9" r="9" fill="${petalLight}"/>
          <circle cx="8" cy="2" r="9" fill="${c1}" opacity="0.48"/>
          <circle cx="-8" cy="2" r="9" fill="${petalLight}"/>
          <circle cx="0" cy="0" r="5" fill="${c1}" opacity="0.85"/>
        </g>
      </svg>`;
    return `
      <div class="art-corner art-tl">${cornerBouquet}</div>
      <div class="art-corner art-tr">${cornerBouquet}</div>
      <div class="art-corner art-bl">${cornerBouquet}</div>
      <div class="art-corner art-br">${cornerBouquet}</div>
      ${
        isCover
          ? `<div class="art-center-wreath">
              <svg viewBox="0 0 220 220" width="165" height="165" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="110" cy="110" r="94" stroke="${c2}" stroke-width="1.2" stroke-dasharray="3 4" opacity="0.45"/>
                <circle cx="110" cy="110" r="88" stroke="${c1}" stroke-width="0.9" opacity="0.35"/>
              </svg>
            </div>`
          : ''
      }`;
  }

  if (st.artMotif === 'vintage-filigree' || st.artMotif === 'gold-ornament') {
    const filigreeCorner = `
      <svg viewBox="0 0 110 110" width="68" height="68" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M6 104 V14 C6 9 9 6 14 6 H104" stroke="${c1}" stroke-width="2.2"/>
        <path d="M14 96 V20 C14 16 16 14 20 14 H96" stroke="${c1}" stroke-width="1" opacity="0.7"/>
        <path d="M14 48 C28 48 36 38 36 24 C36 18 30 14 24 18 C18 22 22 32 30 30" stroke="${c1}" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M48 14 C48 28 38 36 24 36" stroke="${c1}" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>
        <polygon points="14,14 22,18 18,22" fill="${c1}"/>
        <circle cx="58" cy="14" r="2.4" fill="${c1}"/>
        <circle cx="14" cy="58" r="2.4" fill="${c1}"/>
      </svg>`;
    const topFlourish = `
      <svg viewBox="0 0 200 24" width="130" height="16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 12 H78 C86 12 90 4 100 4 C110 4 114 12 122 12 H190" stroke="${c1}" stroke-width="1.3"/>
        <path d="M62 12 C74 12 86 20 100 20 C114 20 126 12 138 12" stroke="${c1}" stroke-width="1" opacity="0.7"/>
        <polygon points="100,6 106,12 100,18 94,12" fill="${c1}"/>
        <circle cx="10" cy="12" r="2.5" fill="${c1}"/>
        <circle cx="190" cy="12" r="2.5" fill="${c1}"/>
      </svg>`;
    return `
      <div class="art-corner art-tl">${filigreeCorner}</div>
      <div class="art-corner art-tr">${filigreeCorner}</div>
      <div class="art-corner art-bl">${filigreeCorner}</div>
      <div class="art-corner art-br">${filigreeCorner}</div>
      ${isCover ? `<div class="art-flourish-top">${topFlourish}</div><div class="art-flourish-bot">${topFlourish}</div>` : ''}`;
  }

  if (st.artMotif === 'watercolor-meadow') {
    return `
      <div class="art-watercolor-wash">
        <svg viewBox="0 0 400 220" preserveAspectRatio="none" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="wc1" cx="50%" cy="55%" r="52%">
              <stop offset="0%" stop-color="${c2}" stop-opacity="0.46"/>
              <stop offset="68%" stop-color="${c1}" stop-opacity="0.22"/>
              <stop offset="100%" stop-color="${c2}" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <ellipse cx="200" cy="125" rx="185" ry="82" fill="url(#wc1)"/>
          <path d="M24 166 Q110 138 200 154 T376 146 L376 196 Q240 205 24 192 Z" fill="${c2}" opacity="0.22"/>
          <path d="M45 182 Q52 148 56 128 M58 184 Q66 156 72 138 M74 185 Q78 162 84 148 M320 184 Q314 150 308 132 M334 182 Q328 156 322 142" stroke="${c1}" stroke-width="1.3" opacity="0.42" fill="none"/>
        </svg>
      </div>`;
  }

  if (st.artMotif === 'bold-coral') {
    return `
      <div class="art-coral-bar-top"></div>
      <div class="art-coral-accent-dot"></div>`;
  }

  if (st.artMotif === 'grace-cross') {
    return isCover
      ? `<div class="art-grace-cross-bg">
          <svg viewBox="0 0 240 320" width="180" height="240" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="cglow" cx="50%" cy="42%" r="50%">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22"/>
                <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <circle cx="120" cy="130" r="105" fill="url(#cglow)"/>
            <rect x="111" y="34" width="18" height="250" rx="2" fill="#000000" opacity="0.34"/>
            <rect x="44" y="106" width="152" height="18" rx="2" fill="#000000" opacity="0.34"/>
          </svg>
        </div>`
      : '';
  }

  if (st.artMotif === 'ochre-paper') {
    return `<div class="art-ochre-band"></div>`;
  }

  if (st.artMotif === 'stained-glass') {
    return `
      <div class="art-full-overlay">
        <svg viewBox="0 0 300 420" preserveAspectRatio="none" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <polygon points="0,0 110,0 45,95 0,68" fill="#c4b5fd" opacity="0.28"/>
          <polygon points="110,0 175,0 105,60 45,95" fill="#fbcfe8" opacity="0.26"/>
          <polygon points="300,0 195,0 245,88 300,62" fill="#93c5fd" opacity="0.26"/>
          <polygon points="300,62 245,88 300,135" fill="#fde68a" opacity="0.26"/>
          <polygon points="0,420 90,420 35,345 0,365" fill="#a7f3d0" opacity="0.24"/>
          <polygon points="300,420 210,420 265,345 300,365" fill="#fbcfe8" opacity="0.24"/>
        </svg>
      </div>`;
  }

  if (st.artMotif === 'olive-arch') {
    const oliveSprig = `
      <svg viewBox="0 0 110 110" width="70" height="70" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 102 C22 68, 48 38, 96 14" stroke="${c1}" stroke-width="1.8" stroke-linecap="round" opacity="0.72"/>
        <ellipse cx="32" cy="70" rx="13" ry="5" transform="rotate(-55 32 70)" fill="${c2}" opacity="0.55"/>
        <ellipse cx="48" cy="52" rx="13" ry="5" transform="rotate(-42 48 52)" fill="${c1}" opacity="0.35"/>
        <ellipse cx="66" cy="36" rx="12" ry="4.5" transform="rotate(-30 66 36)" fill="${c2}" opacity="0.55"/>
        <ellipse cx="82" cy="24" rx="11" ry="4" transform="rotate(-18 82 24)" fill="${c1}" opacity="0.35"/>
        <ellipse cx="22" cy="52" rx="11" ry="4.5" transform="rotate(-18 22 52)" fill="${c2}" opacity="0.45"/>
        <ellipse cx="40" cy="34" rx="11" ry="4.5" transform="rotate(-10 40 34)" fill="${c1}" opacity="0.32"/>
        <circle cx="42" cy="60" r="3.2" fill="${c1}" opacity="0.55"/>
        <circle cx="62" cy="42" r="3" fill="${c1}" opacity="0.5"/>
      </svg>`;
    return `
      <div class="art-corner art-tl">${oliveSprig}</div>
      <div class="art-corner art-br">${oliveSprig}</div>`;
  }

  if (st.artMotif === 'navy-stars') {
    return `
      <div class="art-full-overlay">
        <svg viewBox="0 0 300 420" preserveAspectRatio="none" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <circle cx="38" cy="46" r="1.8" fill="${c1}" opacity="0.75"/>
          <circle cx="92" cy="28" r="1.3" fill="${c1}" opacity="0.55"/>
          <circle cx="242" cy="40" r="2" fill="${c1}" opacity="0.8"/>
          <circle cx="268" cy="88" r="1.4" fill="${c1}" opacity="0.6"/>
          <circle cx="28" cy="368" r="1.6" fill="${c1}" opacity="0.6"/>
          <circle cx="258" cy="382" r="2" fill="${c1}" opacity="0.7"/>
          <path d="M150 20 L153 31 L164 34 L153 37 L150 48 L147 37 L136 34 L147 31 Z" fill="${c1}" opacity="0.82"/>
          <path d="M0 370 Q150 325 300 370 L300 420 L0 420 Z" fill="${c1}" opacity="0.08"/>
        </svg>
      </div>`;
  }

  if (st.artMotif === 'sunburst-rays') {
    return `
      <div class="art-full-overlay">
        <svg viewBox="0 0 300 420" preserveAspectRatio="none" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="sunr" cx="50%" cy="6%" r="55%">
              <stop offset="0%" stop-color="${c2}" stop-opacity="0.52"/>
              <stop offset="65%" stop-color="${c1}" stop-opacity="0.12"/>
              <stop offset="100%" stop-color="${c2}" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect width="300" height="240" fill="url(#sunr)"/>
          <g stroke="${c1}" stroke-width="1" opacity="0.22">
            <line x1="150" y1="0" x2="20" y2="140"/>
            <line x1="150" y1="0" x2="75" y2="175"/>
            <line x1="150" y1="0" x2="150" y2="190"/>
            <line x1="150" y1="0" x2="225" y2="175"/>
            <line x1="150" y1="0" x2="280" y2="140"/>
          </g>
        </svg>
      </div>`;
  }

  if (st.artMotif === 'easter-lilies') {
    const lilyCorner = `
      <svg viewBox="0 0 110 110" width="70" height="70" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 100 C24 70, 44 46, 78 24" stroke="${c2}" stroke-width="2" stroke-linecap="round" opacity="0.72"/>
        <ellipse cx="44" cy="64" rx="14" ry="5" transform="rotate(-48 44 64)" fill="${c2}" opacity="0.34"/>
        <ellipse cx="26" cy="48" rx="12" ry="4.5" transform="rotate(-24 26 48)" fill="${c2}" opacity="0.28"/>
        <g transform="translate(36 30) rotate(-25)">
          <path d="M0 0 C-10 -14, -4 -26, 0 -30 C4 -26, 10 -14, 0 0 Z" fill="#ffffff" stroke="${c1}" stroke-width="1.2"/>
          <path d="M0 0 C-18 -6, -24 4, -22 10 C-14 10, -4 6, 0 0 Z" fill="#ffffff" stroke="${c1}" stroke-width="1.2"/>
          <path d="M0 0 C18 -6, 24 4, 22 10 C14 10, 4 6, 0 0 Z" fill="#ffffff" stroke="${c1}" stroke-width="1.2"/>
          <circle cx="0" cy="-6" r="3" fill="${c1}"/>
        </g>
      </svg>`;
    return `
      <div class="art-corner art-tl">${lilyCorner}</div>
      <div class="art-corner art-br">${lilyCorner}</div>`;
  }

  if (st.artMotif === 'christmas-holly') {
    const hollyCorner = `
      <svg viewBox="0 0 110 110" width="70" height="70" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M14 18 C32 10, 48 16, 62 32 C44 36, 28 32, 14 18 Z" fill="${c2}" opacity="0.78"/>
        <path d="M18 14 C10 34, 16 52, 32 66 C36 46, 32 30, 18 14 Z" fill="${c2}" opacity="0.65"/>
        <circle cx="24" cy="24" r="5" fill="#b91c1c"/>
        <circle cx="34" cy="20" r="4.5" fill="#dc2626"/>
        <circle cx="22" cy="34" r="4.5" fill="#dc2626"/>
        <path d="M78 14 L80 20 L86 22 L80 24 L78 30 L76 24 L70 22 L76 20 Z" fill="${c1}" opacity="0.85"/>
      </svg>`;
    return `
      <div class="art-corner art-tl">${hollyCorner}</div>
      <div class="art-corner art-tr">${hollyCorner}</div>
      <div class="art-corner art-bl">${hollyCorner}</div>
      <div class="art-corner art-br">${hollyCorner}</div>`;
  }

  if (st.artMotif === 'boho-arch') {
    return `
      <div class="art-full-overlay">
        <svg viewBox="0 0 300 420" preserveAspectRatio="none" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <path d="M36 420 V150 C36 68 92 26 150 26 C208 26 264 68 264 150 V420" fill="${c2}" opacity="0.16"/>
          <circle cx="248" cy="64" r="24" fill="${c1}" opacity="0.18"/>
          <circle cx="52" cy="368" r="18" fill="${c1}" opacity="0.14"/>
        </svg>
      </div>`;
  }

  if (st.artMotif === 'still-waters') {
    return `
      <div class="art-full-overlay">
        <svg viewBox="0 0 300 420" preserveAspectRatio="none" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <path d="M0 355 Q75 330 150 355 T300 350 L300 420 L0 420 Z" fill="${c2}" opacity="0.26"/>
          <path d="M0 378 Q85 358 170 380 T300 374 L300 420 L0 420 Z" fill="${c1}" opacity="0.15"/>
          <path d="M0 0 L300 0 L300 42 Q150 68 0 38 Z" fill="${c2}" opacity="0.16"/>
        </svg>
      </div>`;
  }

  return '';
}

function getSharedArtCss(st: BulletinStylePreset): string {
  const darkTexture = st.isDark
    ? `background-image: radial-gradient(circle at 50% 35%, rgba(255,255,255,0.06), transparent 65%);`
    : `background-image: radial-gradient(circle at 50% 45%, rgba(255,255,255,0.55), transparent 72%);`;
  const boldHighlightCss =
    st.artMotif === 'bold-coral'
      ? `.cover-sermon, .sec-heading span:first-child { background: ${st.accentColor}; color: #ffffff !important; padding: 1.5mm 3mm; border-radius: 2px; display: inline-block; }
         .cover-church { text-transform: uppercase; letter-spacing: -0.02em; font-weight: 900 !important; }`
      : '';

  return `
  .sheet { ${darkTexture} }
  .panel-frame, .frame { position: relative; overflow: hidden; }
  .art-corner { position: absolute; pointer-events: none; z-index: 0; opacity: 0.9; }
  .art-tl { top: 2px; left: 2px; }
  .art-tr { top: 2px; right: 2px; transform: scaleX(-1); }
  .art-bl { bottom: 2px; left: 2px; transform: scaleY(-1); }
  .art-br { bottom: 2px; right: 2px; transform: scale(-1, -1); }
  .art-center-wreath { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 0; opacity: 0.55; }
  .art-flourish-top { position: absolute; top: 8mm; left: 0; right: 0; display: flex; justify-content: center; pointer-events: none; z-index: 0; opacity: 0.85; }
  .art-flourish-bot { position: absolute; bottom: 13mm; left: 0; right: 0; display: flex; justify-content: center; pointer-events: none; z-index: 0; opacity: 0.85; transform: scaleY(-1); }
  .art-watercolor-wash { position: absolute; inset: 18% 0 18% 0; pointer-events: none; z-index: 0; }
  .art-coral-bar-top { position: absolute; top: 0; left: 0; right: 0; height: 4.5mm; background: ${st.accentColor}; pointer-events: none; z-index: 0; }
  .art-coral-accent-dot { position: absolute; bottom: 6mm; right: 6mm; width: 10mm; height: 10mm; border-radius: 2px; background: ${st.accentColor}; opacity: 0.25; pointer-events: none; z-index: 0; }
  .art-grace-cross-bg { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 0; }
  .art-ochre-band { position: absolute; inset: -15% 24% -15% 24%; background: ${st.secondaryArtColor}; opacity: 0.22; transform: rotate(14deg); pointer-events: none; z-index: 0; }
  .art-full-overlay { position: absolute; inset: 0; pointer-events: none; z-index: 0; }
  ${boldHighlightCss}`;
}

/**
 * Generates a self-contained 2-page A4 Landscape Duplex HTML document ready for
 * Electron printToPDF (100% offline) or browser print (flip on short edge -> fold in half = 4 sides).
 *
 * Sheet 1 (Outside): Left = Back Cover (Side 4), Right = Front Cover (Side 1)
 * Sheet 2 (Inside):  Left = Inside Left / Order of Worship (Side 2), Right = Inside Right / Notes & Announcements (Side 3)
 */
export function renderBulletinA4Html(data: BulletinData): string {
  const formatId: BulletinFormatId = data.formatId ?? 'a4-bifold';
  const st =
    data.styleId === 'custom-inspo' && data.customStyle
      ? data.customStyle
      : BULLETIN_STYLES.find((b) => b.id === data.styleId) ?? BULLETIN_STYLES[0];
  const foldLineCss = data.showFoldGuides
    ? `border-right: 1px dashed ${st.borderColor};`
    : '';

  const orderRowsHtml = data.orderRows
    .map(
      (row) => `
        <div class="ord-row">
          <div class="ord-left">
            <div class="ord-part">${escHtml(row.partName)}</div>
            ${row.details
              .map((d) => `<div class="ord-detail">${escHtml(d)}</div>`)
              .join('')}
          </div>
          ${row.leader ? `<div class="ord-leader">${escHtml(row.leader)}</div>` : ''}
        </div>
      `
    )
    .join('');

  const announcementsHtml = data.announcementsLines
    .filter((l) => l.trim())
    .map((l) => `<li>${escHtml(l.trim())}</li>`)
    .join('');

  const scheduleHtml = data.weeklySchedule
    .filter((l) => l.trim())
    .map((l) => `<li>${escHtml(l.trim())}</li>`)
    .join('');

  const contactHtml = data.contactLines
    .filter((l) => l.trim())
    .map((l) => `<div>${escHtml(l.trim())}</div>`)
    .join('');

  const notesLinesHtml = data.includeSermonNotesLines
    ? `
      <div class="notes-block">
        <div class="sec-heading">Sermon Notes</div>
        <div class="notes-meta">${escHtml(data.sermonTitle)}${data.preacher ? ` · ${escHtml(data.preacher)}` : ''}</div>
        ${Array.from({ length: formatId === 'a4-single' ? 5 : 7 })
          .map(() => `<div class="note-line"></div>`)
          .join('')}
      </div>
    `
    : '';

  // FORMAT 2: A4 Landscape 2-Up Half-Sheet Handout (2 identical A5 programs side-by-side)
  if (formatId === 'a4-half-2up') {
    const artCss = getSharedArtCss(st);
    const panelArt = renderPanelArtOverlay(st, false);
    const halfCard = `
      <div class="panel-frame">
        ${panelArt}
        <div style="text-align:center;padding-bottom:3mm;margin-bottom:3.5mm;border-bottom:1.5px solid ${st.accentColor};z-index:1;">
          <div style="font-size:7.5pt;letter-spacing:0.2em;text-transform:uppercase;color:${st.accentColor};font-weight:700;">${escHtml(data.serviceTitle)}</div>
          <div style="font-family:${st.headingFont};font-size:14pt;font-weight:700;color:${st.primaryColor};margin:1mm 0;">${escHtml(data.churchName)}</div>
          <div style="font-size:8.2pt;color:${st.mutedColor};">${escHtml(data.serviceDate)}${data.serviceTime ? ` · ${escHtml(data.serviceTime)}` : ''}</div>
        </div>
        <div class="ord-list" style="gap:1.6mm;">${orderRowsHtml}</div>
        ${
          announcementsHtml
            ? `<div style="margin-top:auto;padding-top:3mm;border-top:1px solid ${st.borderColor};z-index:1;">
                <div style="font-family:${st.headingFont};font-size:9.5pt;font-weight:700;color:${st.primaryColor};margin-bottom:1.5mm;">${escHtml(data.announcementsTitle)}</div>
                <ul class="bullet-list" style="font-size:8pt;margin:0;line-height:1.4;">${announcementsHtml}</ul>
              </div>`
            : ''
        }
      </div>
    `;
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><title>${escHtml(data.churchName)} — 2-Up Worship Program</title>
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; background: #fff; font-family: ${st.bodyFont}; color: ${st.textColor}; }
  .sheet { width: 297mm; height: 210mm; display: grid; grid-template-columns: 1fr 1fr; background: ${st.paperBg}; overflow: hidden; }
  .panel { width: 148.5mm; height: 210mm; padding: 10mm 9mm; display: flex; flex-direction: column; overflow: hidden; }
  .panel--left { ${foldLineCss} }
  .panel-frame { flex: 1; border: 1.5px solid ${st.borderColor}; border-radius: 4px; padding: 7mm; display: flex; flex-direction: column; position: relative; background: ${st.paperBg}; }
  .ord-list { display: flex; flex-direction: column; z-index: 1; }
  .ord-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 3mm; padding-bottom: 1.4mm; border-bottom: 0.5px dotted ${st.borderColor}; }
  .ord-row:last-child { border-bottom: none; }
  .ord-part { font-weight: 700; font-size: 8.8pt; color: ${st.primaryColor}; }
  .ord-detail { font-family: ${st.headingFont}; font-style: italic; font-size: 8pt; color: ${st.textColor}; padding-left: 2mm; }
  .ord-leader { font-size: 7.8pt; font-weight: 600; color: ${st.mutedColor}; text-align: right; white-space: nowrap; }
  .bullet-list { padding-left: 4mm; }
  ${artCss}
</style></head>
<body>
  <section class="sheet">
    <div class="panel panel--left">${halfCard}</div>
    <div class="panel">${halfCard}</div>
  </section>
</body></html>`;
  }

  // FORMAT 3: A4 Landscape Tri-Fold Brochure (6 Panels across 2 sheets)
  if (formatId === 'a4-trifold') {
    const artCss = getSharedArtCss(st);
    const panelArt = renderPanelArtOverlay(st, false);
    const coverArt = renderPanelArtOverlay(st, true, data.inspoBackdropUrl);
    const mid = Math.ceil(data.orderRows.length / 2);
    const renderRowsSubset = (rows: FormattedProgramRow[]) =>
      rows
        .map(
          (row) => `
            <div class="ord-row">
              <div class="ord-left">
                <div class="ord-part">${escHtml(row.partName)}</div>
                ${row.details.map((d) => `<div class="ord-detail">${escHtml(d)}</div>`).join('')}
              </div>
              ${row.leader ? `<div class="ord-leader">${escHtml(row.leader)}</div>` : ''}
            </div>`
        )
        .join('');

    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><title>${escHtml(data.churchName)} — Tri-Fold Program</title>
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; background: #fff; font-family: ${st.bodyFont}; color: ${st.textColor}; }
  .sheet { width: 297mm; height: 210mm; display: grid; grid-template-columns: 1fr 1fr 1fr; background: ${st.paperBg}; page-break-after: always; overflow: hidden; }
  .sheet:last-child { page-break-after: auto; }
  .tri-panel { width: 99mm; height: 210mm; padding: 9mm 7.5mm; display: flex; flex-direction: column; overflow: hidden; }
  .tri-panel--cut { ${foldLineCss} }
  .panel-frame { flex: 1; border: 1.25px solid ${st.borderColor}; border-radius: 4px; padding: 6.5mm; display: flex; flex-direction: column; gap: 3mm; background: ${st.paperBg}; }
  .sec-heading { font-family: ${st.headingFont}; font-size: 11pt; font-weight: 700; color: ${st.primaryColor}; padding-bottom: 1.8mm; border-bottom: 1.5px solid ${st.accentColor}; }
  .ord-list { display: flex; flex-direction: column; gap: 2mm; }
  .ord-row { display: flex; justify-content: space-between; gap: 2.5mm; padding-bottom: 1.6mm; border-bottom: 0.5px dotted ${st.borderColor}; }
  .ord-part { font-weight: 700; font-size: 8.6pt; color: ${st.primaryColor}; }
  .ord-detail { font-family: ${st.headingFont}; font-style: italic; font-size: 7.8pt; padding-left: 1.5mm; }
  .ord-leader { font-size: 7.5pt; color: ${st.mutedColor}; text-align: right; }
  .bullet-list { margin: 0; padding-left: 4mm; font-size: 8.4pt; line-height: 1.5; }
  .note-line { height: 7mm; border-bottom: 0.75px solid ${st.borderColor}; }
  ${artCss}
</style></head>
<body>
  <!-- OUTSIDE SHEET: Left = Inside Flap (Announcements) | Center = Back Cover | Right = Front Cover -->
  <section class="sheet">
    <div class="tri-panel tri-panel--cut"><div class="panel-frame">
      ${panelArt}
      <div class="sec-heading" style="z-index:1;">${escHtml(data.announcementsTitle)}</div>
      <ul class="bullet-list" style="z-index:1;">${announcementsHtml}</ul>
      <div class="sec-heading" style="margin-top:auto;z-index:1;">Weekly Ministries</div>
      <ul class="bullet-list" style="z-index:1;">${scheduleHtml}</ul>
    </div></div>

    <div class="tri-panel tri-panel--cut"><div class="panel-frame" style="justify-content:center;text-align:center;">
      ${panelArt}
      <div class="sec-heading" style="text-align:center;z-index:1;">${escHtml(data.backWelcomeHeading)}</div>
      <p style="font-size:8.6pt;line-height:1.55;margin:2mm 0;z-index:1;">${escHtml(data.backWelcomeText)}</p>
      <div style="margin-top:auto;padding-top:3mm;border-top:1px solid ${st.borderColor};font-size:8pt;color:${st.mutedColor};z-index:1;">
        <strong style="color:${st.primaryColor};">${escHtml(data.churchName)}</strong>
        ${contactHtml}
      </div>
    </div></div>

    <div class="tri-panel"><div class="panel-frame" style="align-items:center;justify-content:center;text-align:center;gap:4mm;">
      ${coverArt}
      <div style="font-size:24pt;color:${st.accentColor};z-index:1;">✝</div>
      <div style="font-size:7.5pt;letter-spacing:0.18em;text-transform:uppercase;font-weight:700;color:${st.accentColor};background:${st.accentBg};padding:2px 10px;border-radius:999px;border:1px solid ${st.borderColor};z-index:1;">${escHtml(data.serviceTitle)}</div>
      <div class="cover-church" style="font-family:${st.headingFont};font-size:15pt;font-weight:700;color:${st.primaryColor};line-height:1.22;z-index:1;">${escHtml(data.churchName)}</div>
      <div style="width:28mm;height:1.5px;background:${st.accentColor};z-index:1;"></div>
      <div class="cover-sermon" style="font-family:${st.headingFont};font-size:12pt;font-weight:700;color:${st.primaryColor};z-index:1;">${escHtml(data.sermonTitle)}</div>
      <div style="font-size:8.5pt;color:${st.mutedColor};z-index:1;">${escHtml(data.preacher)}</div>
      ${data.featuredVerse ? `<div style="font-family:${st.headingFont};font-style:italic;font-size:8.2pt;color:${st.mutedColor};background:${st.accentBg};padding:3mm;border-left:2px solid ${st.accentColor};border-radius:4px;z-index:1;">${escHtml(data.featuredVerse)}</div>` : ''}
      <div style="margin-top:auto;width:100%;padding-top:2.5mm;border-top:1px solid ${st.borderColor};font-size:8.5pt;font-weight:600;color:${st.primaryColor};z-index:1;">${escHtml(data.serviceDate)} · ${escHtml(data.serviceTime)}</div>
    </div></div>
  </section>

  <!-- INSIDE SHEET: Left = Order Part 1 | Center = Order Part 2 | Right = Sermon Notes -->
  <section class="sheet">
    <div class="tri-panel tri-panel--cut"><div class="panel-frame">
      ${panelArt}
      <div class="sec-heading" style="z-index:1;">Order of Worship</div>
      <div class="ord-list" style="z-index:1;">${renderRowsSubset(data.orderRows.slice(0, mid))}</div>
    </div></div>

    <div class="tri-panel tri-panel--cut"><div class="panel-frame">
      ${panelArt}
      <div class="sec-heading" style="z-index:1;">Order of Worship (Cont.)</div>
      <div class="ord-list" style="z-index:1;">${renderRowsSubset(data.orderRows.slice(mid))}</div>
    </div></div>

    <div class="tri-panel"><div class="panel-frame">
      ${panelArt}
      <div class="sec-heading" style="z-index:1;">Sermon Notes</div>
      <div style="font-size:8.2pt;color:${st.mutedColor};font-style:italic;z-index:1;">${escHtml(data.sermonTitle)}${data.preacher ? ` · ${escHtml(data.preacher)}` : ''}</div>
      ${Array.from({ length: 14 }).map(() => `<div class="note-line" style="z-index:1;"></div>`).join('')}
    </div></div>
  </section>
</body></html>`;
  }

  // FORMAT 4: A4 Portrait Single-Page Full Bulletin (1 full page, zero folding/cutting)
  if (formatId === 'a4-single') {
    const artCss = getSharedArtCss(st);
    const panelArt = renderPanelArtOverlay(st, false);
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><title>${escHtml(data.churchName)} — Sunday Worship Program</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; background: #fff; font-family: ${st.bodyFont}; color: ${st.textColor}; }
  .sheet { width: 210mm; height: 297mm; padding: 13mm 14mm; background: ${st.paperBg}; display: flex; flex-direction: column; overflow: hidden; }
  .frame { flex: 1; border: 1.5px solid ${st.borderColor}; border-radius: 5px; padding: 9mm; display: flex; flex-direction: column; gap: 6mm; }
  .hero { text-align: center; padding: 5mm 6mm; background: ${st.accentBg}; border: 1px solid ${st.borderColor}; border-radius: 5px; z-index: 1; }
  .hero-badge { font-size: 8.5pt; letter-spacing: 0.2em; text-transform: uppercase; font-weight: 700; color: ${st.accentColor}; }
  .hero-church { font-family: ${st.headingFont}; font-size: 20pt; font-weight: 700; color: ${st.primaryColor}; margin: 1.5mm 0; }
  .hero-meta { font-size: 9.5pt; color: ${st.mutedColor}; font-weight: 600; }
  .hero-verse { font-family: ${st.headingFont}; font-style: italic; font-size: 9.2pt; color: ${st.mutedColor}; margin-top: 2mm; }
  .cols { flex: 1; display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 7mm; min-height: 0; z-index: 1; }
  .col { display: flex; flex-direction: column; gap: 4mm; }
  .sec-heading { font-family: ${st.headingFont}; font-size: 12.5pt; font-weight: 700; color: ${st.primaryColor}; padding-bottom: 2mm; border-bottom: 1.5px solid ${st.accentColor}; }
  .ord-list { display: flex; flex-direction: column; gap: 2.4mm; }
  .ord-row { display: flex; justify-content: space-between; gap: 3mm; padding-bottom: 1.8mm; border-bottom: 0.5px dotted ${st.borderColor}; }
  .ord-part { font-weight: 700; font-size: 9.5pt; color: ${st.primaryColor}; }
  .ord-detail { font-family: ${st.headingFont}; font-style: italic; font-size: 8.6pt; padding-left: 2mm; }
  .ord-leader { font-size: 8.2pt; font-weight: 600; color: ${st.mutedColor}; text-align: right; white-space: nowrap; }
  .bullet-list { margin: 0; padding-left: 4.5mm; font-size: 9pt; line-height: 1.55; }
  .notes-block { margin-top: auto; }
  .notes-meta { font-size: 8.4pt; color: ${st.mutedColor}; font-style: italic; margin: 1.5mm 0 2mm; }
  .note-line { height: 7.5mm; border-bottom: 0.75px solid ${st.borderColor}; }
  .footer { padding-top: 3mm; border-top: 1px solid ${st.borderColor}; text-align: center; font-size: 8.5pt; color: ${st.mutedColor}; z-index: 1; }
  ${artCss}
</style></head>
<body>
  <section class="sheet"><div class="frame">
    ${panelArt}
    <div class="hero">
      <div class="hero-badge">✝ ${escHtml(data.serviceTitle)}</div>
      <div class="hero-church">${escHtml(data.churchName)}</div>
      <div class="hero-meta">${escHtml(data.serviceDate)}${data.serviceTime ? ` · ${escHtml(data.serviceTime)}` : ''} · Message: ${escHtml(data.sermonTitle)} (${escHtml(data.preacher)})</div>
      ${data.featuredVerse ? `<div class="hero-verse">${escHtml(data.featuredVerse)}</div>` : ''}
    </div>
    <div class="cols">
      <div class="col">
        <div class="sec-heading">Order of Worship</div>
        <div class="ord-list">${orderRowsHtml}</div>
      </div>
      <div class="col">
        <div>
          <div class="sec-heading">${escHtml(data.announcementsTitle)}</div>
          <ul class="bullet-list" style="margin-top:2.5mm;">${announcementsHtml}</ul>
        </div>
        <div>
          <div class="sec-heading">Weekly Ministries</div>
          <ul class="bullet-list" style="margin-top:2.5mm;">${scheduleHtml}</ul>
        </div>
        ${notesLinesHtml}
      </div>
    </div>
    <div class="footer">${escHtml(data.backWelcomeText)} · ${escHtml(data.contactLines.join(' · '))}</div>
  </div></section>
</body></html>`;
  }

  // FORMAT 1 (Default): A4 Landscape Bi-Fold Booklet (4 Folded Sides)
  const artCss = getSharedArtCss(st);
  const panelArt = renderPanelArtOverlay(st, false);
  const coverArt = renderPanelArtOverlay(st, true, data.inspoBackdropUrl);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escHtml(data.churchName)} — Sunday Worship Program</title>
<style>
  @page {
    size: A4 landscape;
    margin: 0;
  }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    font-family: ${st.bodyFont};
    color: ${st.textColor};
  }
  .sheet {
    width: 297mm;
    height: 210mm;
    display: grid;
    grid-template-columns: 1fr 1fr;
    background: ${st.paperBg};
    page-break-after: always;
    overflow: hidden;
  }
  .sheet:last-child { page-break-after: auto; }
  .panel {
    width: 148.5mm;
    height: 210mm;
    padding: 13mm 12mm;
    position: relative;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .panel--left { ${foldLineCss} }
  .panel-frame {
    flex: 1;
    border: 1.5px solid ${st.borderColor};
    border-radius: 4px;
    padding: 9mm 8.5mm;
    display: flex;
    flex-direction: column;
    position: relative;
    background: ${st.paperBg};
  }
  .panel-frame::after {
    content: "";
    position: absolute;
    inset: 3px;
    border: 0.6px solid ${st.borderColor};
    opacity: 0.55;
    pointer-events: none;
    border-radius: 2px;
  }
  .cover-center {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 5mm;
    z-index: 1;
  }
  .cover-badge {
    font-size: 8.5pt;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    font-weight: 700;
    color: ${st.accentColor};
    padding: 3px 12px;
    border: 1px solid ${st.borderColor};
    border-radius: 999px;
    background: ${st.accentBg};
  }
  .cover-church {
    font-family: ${st.headingFont};
    font-size: 19pt;
    font-weight: 700;
    line-height: 1.22;
    color: ${st.primaryColor};
    margin: 0;
  }
  .cover-divider {
    width: 38mm;
    height: 1.5px;
    background: ${st.accentColor};
    opacity: 0.7;
  }
  .cover-sermon-label {
    font-size: 8pt;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: ${st.mutedColor};
    font-weight: 700;
  }
  .cover-sermon {
    font-family: ${st.headingFont};
    font-size: 14.5pt;
    font-weight: 700;
    color: ${st.primaryColor};
    margin: 0;
  }
  .cover-verse {
    font-family: ${st.headingFont};
    font-style: italic;
    font-size: 9.5pt;
    line-height: 1.5;
    color: ${st.mutedColor};
    max-width: 96mm;
    padding: 4mm 5mm;
    background: ${st.accentBg};
    border-left: 2.5px solid ${st.accentColor};
    border-radius: 4px;
  }
  .cover-footer {
    text-align: center;
    font-size: 9.5pt;
    font-weight: 600;
    color: ${st.primaryColor};
    z-index: 1;
    padding-top: 3mm;
    border-top: 1px solid ${st.borderColor};
  }
  .sec-heading {
    font-family: ${st.headingFont};
    font-size: 13pt;
    font-weight: 700;
    color: ${st.primaryColor};
    letter-spacing: 0.03em;
    padding-bottom: 2.5mm;
    margin-bottom: 3.5mm;
    border-bottom: 1.5px solid ${st.accentColor};
    display: flex;
    justify-content: space-between;
    align-items: baseline;
  }
  .sec-sub {
    font-family: ${st.bodyFont};
    font-size: 8pt;
    font-weight: 600;
    color: ${st.mutedColor};
    text-transform: uppercase;
    letter-spacing: 0.1em;
  }
  .ord-list {
    display: flex;
    flex-direction: column;
    gap: 2.2mm;
    z-index: 1;
  }
  .ord-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 4mm;
    padding-bottom: 1.8mm;
    border-bottom: 0.5px dotted ${st.borderColor};
  }
  .ord-row:last-child { border-bottom: none; }
  .ord-part {
    font-weight: 700;
    font-size: 9.5pt;
    color: ${st.primaryColor};
  }
  .ord-detail {
    font-family: ${st.headingFont};
    font-style: italic;
    font-size: 8.6pt;
    color: ${st.textColor};
    margin-top: 0.6mm;
    padding-left: 2mm;
  }
  .ord-leader {
    font-size: 8.3pt;
    font-weight: 600;
    color: ${st.mutedColor};
    text-align: right;
    white-space: nowrap;
  }
  .bullet-list {
    margin: 0 0 4mm;
    padding-left: 4.5mm;
    font-size: 9pt;
    line-height: 1.55;
    z-index: 1;
  }
  .bullet-list li { margin-bottom: 1.5mm; }
  .notes-block {
    margin-top: auto;
    z-index: 1;
  }
  .notes-meta {
    font-size: 8.5pt;
    color: ${st.mutedColor};
    margin-bottom: 3mm;
    font-style: italic;
  }
  .note-line {
    height: 7.5mm;
    border-bottom: 0.75px solid ${st.borderColor};
    opacity: 0.75;
  }
  .back-welcome {
    background: ${st.accentBg};
    padding: 4.5mm 5mm;
    border-radius: 5px;
    border: 1px solid ${st.borderColor};
    margin-bottom: 5mm;
    z-index: 1;
  }
  .back-welcome p {
    margin: 2mm 0 0;
    font-size: 9pt;
    line-height: 1.55;
  }
  .contact-box {
    margin-top: auto;
    padding-top: 3.5mm;
    border-top: 1px solid ${st.borderColor};
    font-size: 8.5pt;
    line-height: 1.55;
    color: ${st.mutedColor};
    text-align: center;
    z-index: 1;
  }
  ${artCss}
</style>
</head>
<body>
  <!-- SHEET 1 (OUTSIDE): Left = Back Cover (Side 4) | Right = Front Cover (Side 1) -->
  <section class="sheet">
    <div class="panel panel--left">
      <div class="panel-frame">
        ${panelArt}
        <div class="back-welcome">
          <div class="sec-heading" style="margin-bottom:1.5mm;padding-bottom:1.5mm;">
            ${escHtml(data.backWelcomeHeading)}
          </div>
          <p>${escHtml(data.backWelcomeText)}</p>
        </div>

        <div class="sec-heading">
          <span>Weekly Ministries</span>
          <span class="sec-sub">Join Us</span>
        </div>
        <ul class="bullet-list">${scheduleHtml}</ul>

        <div class="contact-box">
          <strong style="color:${st.primaryColor};font-size:9.5pt;">${escHtml(data.churchName)}</strong>
          ${contactHtml}
        </div>
      </div>
    </div>

    <div class="panel panel--right">
      <div class="panel-frame">
        ${coverArt}
        <div class="cover-center">
          <svg width="34" height="44" viewBox="0 0 34 44" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="14.5" y="2" width="5" height="40" rx="1.5" fill="${st.accentColor}"/>
            <rect x="4" y="12" width="26" height="5" rx="1.5" fill="${st.accentColor}"/>
          </svg>
          <div class="cover-badge">${escHtml(data.serviceTitle)}</div>
          <h1 class="cover-church">${escHtml(data.churchName)}</h1>
          <div class="cover-divider"></div>
          ${
            data.sermonTitle
              ? `<div>
                  <div class="cover-sermon-label">Today’s Message</div>
                  <p class="cover-sermon">${escHtml(data.sermonTitle)}</p>
                  ${data.preacher ? `<div style="font-size:9pt;color:${st.mutedColor};margin-top:1.5mm;">${escHtml(data.preacher)}</div>` : ''}
                </div>`
              : ''
          }
          ${data.featuredVerse ? `<div class="cover-verse">${escHtml(data.featuredVerse)}</div>` : ''}
        </div>
        <div class="cover-footer">
          ${escHtml(data.serviceDate)}${data.serviceTime ? ` · ${escHtml(data.serviceTime)}` : ''}
        </div>
      </div>
    </div>
  </section>

  <!-- SHEET 2 (INSIDE): Left = Order of Worship (Side 2) | Right = Announcements & Notes (Side 3) -->
  <section class="sheet">
    <div class="panel panel--left">
      <div class="panel-frame">
        ${panelArt}
        <div class="sec-heading" style="z-index:1;">
          <span>Order of Worship</span>
          <span class="sec-sub">${escHtml(data.serviceDate)}</span>
        </div>
        <div class="ord-list">${orderRowsHtml}</div>
      </div>
    </div>

    <div class="panel panel--right">
      <div class="panel-frame">
        ${panelArt}
        <div class="sec-heading" style="z-index:1;">
          <span>${escHtml(data.announcementsTitle)}</span>
          <span class="sec-sub">Church Life</span>
        </div>
        <ul class="bullet-list">${announcementsHtml}</ul>
        ${notesLinesHtml}
      </div>
    </div>
  </section>
</body>
</html>`;
}

/**
 * Generates Canva-compatible editable A4 Landscape SVG files (Outside Sheet + Inside Sheet).
 * Users can drag-and-drop these .svg files straight into Canva (Create a design -> Import / Uploads)
 * and edit every single text element, border, and color directly in Canva!
 */
export function renderBulletinCanvaSvgs(data: BulletinData): {
  outsideSvg: string;
  insideSvg: string;
} {
  const st =
    data.styleId === 'custom-inspo' && data.customStyle
      ? data.customStyle
      : BULLETIN_STYLES.find((b) => b.id === data.styleId) ?? BULLETIN_STYLES[0];
  // A4 Landscape at 96 DPI: 1122.5 x 793.7 px -> use clean 1122 x 794 viewBox (297mm x 210mm)
  const W = 1122;
  const H = 794;
  const HALF = 561;

  const scheduleLines = data.weeklySchedule
    .filter((l) => l.trim())
    .slice(0, 7)
    .map(
      (line, idx) =>
        `<text x="72" y="${335 + idx * 32}" font-size="14" fill="${st.textColor}">• ${escXml(line.trim())}</text>`
    )
    .join('\n    ');

  const contactSvg = data.contactLines
    .filter((l) => l.trim())
    .slice(0, 4)
    .map(
      (line, idx) =>
        `<text x="280" y="${650 + idx * 22}" text-anchor="middle" font-size="13" fill="${st.mutedColor}">${escXml(line.trim())}</text>`
    )
    .join('\n    ');

  const outsideSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="210mm" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${st.paperBg}" />
  ${data.showFoldGuides ? `<line x1="${HALF}" y1="0" x2="${HALF}" y2="${H}" stroke="${st.borderColor}" stroke-dasharray="6,6" stroke-width="1.5" />` : ''}

  <!-- LEFT PANEL: BACK COVER -->
  <rect x="42" y="42" width="477" height="710" rx="6" fill="none" stroke="${st.borderColor}" stroke-width="2" />
  <rect x="64" y="68" width="433" height="165" rx="6" fill="${st.accentBg}" stroke="${st.borderColor}" stroke-width="1" />
  <text x="82" y="104" font-family="Georgia, serif" font-size="20" font-weight="700" fill="${st.primaryColor}">${escXml(data.backWelcomeHeading)}</text>
  <text x="82" y="138" font-size="13.5" fill="${st.textColor}">${escXml(data.backWelcomeText.slice(0, 62))}</text>
  <text x="82" y="160" font-size="13.5" fill="${st.textColor}">${escXml(data.backWelcomeText.slice(62, 124))}</text>
  <text x="82" y="182" font-size="13.5" fill="${st.textColor}">${escXml(data.backWelcomeText.slice(124, 186))}</text>

  <text x="68" y="285" font-family="Georgia, serif" font-size="19" font-weight="700" fill="${st.primaryColor}">Weekly Ministries</text>
  <line x1="68" y1="298" x2="494" y2="298" stroke="${st.accentColor}" stroke-width="2" />
  ${scheduleLines}

  <line x1="68" y1="600" x2="494" y2="600" stroke="${st.borderColor}" stroke-width="1" />
  <text x="280" y="626" text-anchor="middle" font-family="Georgia, serif" font-size="15" font-weight="700" fill="${st.primaryColor}">${escXml(data.churchName)}</text>
  ${contactSvg}

  <!-- RIGHT PANEL: FRONT COVER -->
  <rect x="${HALF + 42}" y="42" width="477" height="710" rx="6" fill="none" stroke="${st.borderColor}" stroke-width="2" />
  <rect x="${HALF + 275}" y="135" width="10" height="76" rx="2" fill="${st.accentColor}" />
  <rect x="${HALF + 252}" y="156" width="56" height="10" rx="2" fill="${st.accentColor}" />
  <rect x="${HALF + 160}" y="236" width="240" height="30" rx="15" fill="${st.accentBg}" stroke="${st.borderColor}" stroke-width="1" />
  <text x="${HALF + 280}" y="256" text-anchor="middle" font-size="12" font-weight="700" letter-spacing="2" fill="${st.accentColor}">${escXml(data.serviceTitle.toUpperCase())}</text>
  <text x="${HALF + 280}" y="318" text-anchor="middle" font-family="Georgia, serif" font-size="28" font-weight="700" fill="${st.primaryColor}">${escXml(data.churchName)}</text>
  <line x1="${HALF + 200}" y1="348" x2="${HALF + 360}" y2="348" stroke="${st.accentColor}" stroke-width="2" />
  <text x="${HALF + 280}" y="395" text-anchor="middle" font-size="11" font-weight="700" letter-spacing="2" fill="${st.mutedColor}">TODAY'S MESSAGE</text>
  <text x="${HALF + 280}" y="430" text-anchor="middle" font-family="Georgia, serif" font-size="22" font-weight="700" fill="${st.primaryColor}">${escXml(data.sermonTitle || 'Sunday Worship')}</text>
  <text x="${HALF + 280}" y="460" text-anchor="middle" font-size="14" fill="${st.mutedColor}">${escXml(data.preacher)}</text>
  <rect x="${HALF + 86}" y="500" width="388" height="80" rx="6" fill="${st.accentBg}" />
  <text x="${HALF + 280}" y="535" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="13.5" fill="${st.mutedColor}">${escXml(data.featuredVerse.slice(0, 56))}</text>
  <text x="${HALF + 280}" y="558" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="13.5" fill="${st.mutedColor}">${escXml(data.featuredVerse.slice(56, 112))}</text>
  <line x1="${HALF + 68}" y1="684" x2="${HALF + 494}" y2="684" stroke="${st.borderColor}" stroke-width="1" />
  <text x="${HALF + 280}" y="716" text-anchor="middle" font-size="14" font-weight="600" fill="${st.primaryColor}">${escXml(data.serviceDate)}${data.serviceTime ? ` · ${escXml(data.serviceTime)}` : ''}</text>
</svg>`;

  let yCursor = 136;
  const orderSvgParts: string[] = [];
  for (const row of data.orderRows) {
    if (yCursor > 710) break;
    orderSvgParts.push(
      `<text x="68" y="${yCursor}" font-size="14" font-weight="700" fill="${st.primaryColor}">${escXml(row.partName)}</text>`
    );
    if (row.leader) {
      orderSvgParts.push(
        `<text x="494" y="${yCursor}" text-anchor="end" font-size="12.5" font-weight="600" fill="${st.mutedColor}">${escXml(row.leader)}</text>`
      );
    }
    yCursor += 20;
    for (const det of row.details) {
      if (yCursor > 715) break;
      orderSvgParts.push(
        `<text x="80" y="${yCursor}" font-family="Georgia, serif" font-style="italic" font-size="13" fill="${st.textColor}">${escXml(det)}</text>`
      );
      yCursor += 18;
    }
    orderSvgParts.push(
      `<line x1="68" y1="${yCursor - 6}" x2="494" y2="${yCursor - 6}" stroke="${st.borderColor}" stroke-dasharray="2,3" stroke-width="0.8" />`
    );
    yCursor += 14;
  }

  const annSvgLines = data.announcementsLines
    .filter((l) => l.trim())
    .slice(0, 8)
    .map(
      (line, idx) =>
        `<text x="${HALF + 72}" y="${142 + idx * 30}" font-size="13.5" fill="${st.textColor}">• ${escXml(line.trim())}</text>`
    )
    .join('\n    ');

  const noteLinesSvg = data.includeSermonNotesLines
    ? Array.from({ length: 7 })
        .map(
          (_, idx) =>
            `<line x1="${HALF + 68}" y1="${475 + idx * 36}" x2="${HALF + 494}" y2="${475 + idx * 36}" stroke="${st.borderColor}" stroke-width="1" />`
        )
        .join('\n    ')
    : '';

  const insideSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="210mm" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${st.paperBg}" />
  ${data.showFoldGuides ? `<line x1="${HALF}" y1="0" x2="${HALF}" y2="${H}" stroke="${st.borderColor}" stroke-dasharray="6,6" stroke-width="1.5" />` : ''}

  <!-- LEFT PANEL: ORDER OF WORSHIP -->
  <rect x="42" y="42" width="477" height="710" rx="6" fill="none" stroke="${st.borderColor}" stroke-width="2" />
  <text x="68" y="92" font-family="Georgia, serif" font-size="21" font-weight="700" fill="${st.primaryColor}">Order of Worship</text>
  <text x="494" y="92" text-anchor="end" font-size="12" font-weight="600" fill="${st.mutedColor}">${escXml(data.serviceDate)}</text>
  <line x1="68" y1="104" x2="494" y2="104" stroke="${st.accentColor}" stroke-width="2" />
  ${orderSvgParts.join('\n  ')}

  <!-- RIGHT PANEL: ANNOUNCEMENTS & SERMON NOTES -->
  <rect x="${HALF + 42}" y="42" width="477" height="710" rx="6" fill="none" stroke="${st.borderColor}" stroke-width="2" />
  <text x="${HALF + 68}" y="92" font-family="Georgia, serif" font-size="21" font-weight="700" fill="${st.primaryColor}">${escXml(data.announcementsTitle)}</text>
  <line x1="${HALF + 68}" y1="104" x2="${HALF + 494}" y2="104" stroke="${st.accentColor}" stroke-width="2" />
  ${annSvgLines}
  ${
    data.includeSermonNotesLines
      ? `<text x="${HALF + 68}" y="428" font-family="Georgia, serif" font-size="19" font-weight="700" fill="${st.primaryColor}">Sermon Notes</text>
  <line x1="${HALF + 68}" y1="440" x2="${HALF + 494}" y2="440" stroke="${st.accentColor}" stroke-width="2" />
  ${noteLinesSvg}`
      : ''
  }
</svg>`;

  return { outsideSvg, insideSvg };
}
