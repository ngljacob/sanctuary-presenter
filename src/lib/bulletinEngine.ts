import { ProgramPart, ServiceItem } from '../types/presentation';

export type BulletinStyleId =
  | 'sanctuary-gold'
  | 'pastel-rose'
  | 'modern-editorial'
  | 'festive-crimson';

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
  paperBg: string;
  accentBg: string;
  primaryColor: string;
  accentColor: string;
  textColor: string;
  mutedColor: string;
  borderColor: string;
  headingFont: string;
  bodyFont: string;
}

export const BULLETIN_STYLES: BulletinStylePreset[] = [
  {
    id: 'sanctuary-gold',
    name: 'Classic Sanctuary Gold',
    description: 'Antique gold double-line border, ivory paper & timeless serif typography',
    paperBg: '#fdfbf6',
    accentBg: '#f6efe0',
    primaryColor: '#2c241b',
    accentColor: '#b08938',
    textColor: '#2d261e',
    mutedColor: '#6f6253',
    borderColor: '#d4b46a',
    headingFont: 'Georgia, "Times New Roman", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'pastel-rose',
    name: 'Pastel Rose Botanical',
    description: 'Soft rose-blush ribbons, botanical accents & warm pearl cardstock',
    paperBg: '#fff8fa',
    accentBg: '#fce8f0',
    primaryColor: '#5c1d37',
    accentColor: '#b83b68',
    textColor: '#3d1928',
    mutedColor: '#7c4c60',
    borderColor: '#e6a8bf',
    headingFont: 'Georgia, "Palatino Linotype", serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'modern-editorial',
    name: 'Modern Editorial Navy',
    description: 'Clean navy accent bars, crisp sans-serif hierarchy & balanced whitespace',
    paperBg: '#ffffff',
    accentBg: '#eef3f9',
    primaryColor: '#172554',
    accentColor: '#2563eb',
    textColor: '#1e293b',
    mutedColor: '#5b6980',
    borderColor: '#93c5fd',
    headingFont: '"Segoe UI", Inter, sans-serif',
    bodyFont: '"Segoe UI", Inter, sans-serif',
  },
  {
    id: 'festive-crimson',
    name: 'Festive Special Sunday',
    description: 'Rich burgundy-crimson & champagne gold for Christmas, Easter & Anniversaries',
    paperBg: '#fffaf7',
    accentBg: '#f8e7e9',
    primaryColor: '#7f1d2d',
    accentColor: '#b4822c',
    textColor: '#31151b',
    mutedColor: '#7a545b',
    borderColor: '#d9a441',
    headingFont: 'Georgia, "Times New Roman", serif',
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
 * Generates a self-contained 2-page A4 Landscape Duplex HTML document ready for
 * Electron printToPDF (100% offline) or browser print (flip on short edge -> fold in half = 4 sides).
 *
 * Sheet 1 (Outside): Left = Back Cover (Side 4), Right = Front Cover (Side 1)
 * Sheet 2 (Inside):  Left = Inside Left / Order of Worship (Side 2), Right = Inside Right / Notes & Announcements (Side 3)
 */
export function renderBulletinA4Html(data: BulletinData): string {
  const formatId: BulletinFormatId = data.formatId ?? 'a4-bifold';
  const st = BULLETIN_STYLES.find((b) => b.id === data.styleId) ?? BULLETIN_STYLES[0];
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
    const halfCard = `
      <div class="panel-frame">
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
</style></head>
<body>
  <!-- OUTSIDE SHEET: Left = Inside Flap (Announcements) | Center = Back Cover | Right = Front Cover -->
  <section class="sheet">
    <div class="tri-panel tri-panel--cut"><div class="panel-frame">
      <div class="sec-heading">${escHtml(data.announcementsTitle)}</div>
      <ul class="bullet-list">${announcementsHtml}</ul>
      <div class="sec-heading" style="margin-top:auto;">Weekly Ministries</div>
      <ul class="bullet-list">${scheduleHtml}</ul>
    </div></div>

    <div class="tri-panel tri-panel--cut"><div class="panel-frame" style="justify-content:center;text-align:center;">
      <div class="sec-heading" style="text-align:center;">${escHtml(data.backWelcomeHeading)}</div>
      <p style="font-size:8.6pt;line-height:1.55;margin:2mm 0;">${escHtml(data.backWelcomeText)}</p>
      <div style="margin-top:auto;padding-top:3mm;border-top:1px solid ${st.borderColor};font-size:8pt;color:${st.mutedColor};">
        <strong style="color:${st.primaryColor};">${escHtml(data.churchName)}</strong>
        ${contactHtml}
      </div>
    </div></div>

    <div class="tri-panel"><div class="panel-frame" style="align-items:center;justify-content:center;text-align:center;gap:4mm;">
      <div style="font-size:24pt;color:${st.accentColor};">✝</div>
      <div style="font-size:7.5pt;letter-spacing:0.18em;text-transform:uppercase;font-weight:700;color:${st.accentColor};background:${st.accentBg};padding:2px 10px;border-radius:999px;border:1px solid ${st.borderColor};">${escHtml(data.serviceTitle)}</div>
      <div style="font-family:${st.headingFont};font-size:15pt;font-weight:700;color:${st.primaryColor};line-height:1.22;">${escHtml(data.churchName)}</div>
      <div style="width:28mm;height:1.5px;background:${st.accentColor};"></div>
      <div style="font-family:${st.headingFont};font-size:12pt;font-weight:700;color:${st.primaryColor};">${escHtml(data.sermonTitle)}</div>
      <div style="font-size:8.5pt;color:${st.mutedColor};">${escHtml(data.preacher)}</div>
      ${data.featuredVerse ? `<div style="font-family:${st.headingFont};font-style:italic;font-size:8.2pt;color:${st.mutedColor};background:${st.accentBg};padding:3mm;border-left:2px solid ${st.accentColor};border-radius:4px;">${escHtml(data.featuredVerse)}</div>` : ''}
      <div style="margin-top:auto;width:100%;padding-top:2.5mm;border-top:1px solid ${st.borderColor};font-size:8.5pt;font-weight:600;color:${st.primaryColor};">${escHtml(data.serviceDate)} · ${escHtml(data.serviceTime)}</div>
    </div></div>
  </section>

  <!-- INSIDE SHEET: Left = Order Part 1 | Center = Order Part 2 | Right = Sermon Notes -->
  <section class="sheet">
    <div class="tri-panel tri-panel--cut"><div class="panel-frame">
      <div class="sec-heading">Order of Worship</div>
      <div class="ord-list">${renderRowsSubset(data.orderRows.slice(0, mid))}</div>
    </div></div>

    <div class="tri-panel tri-panel--cut"><div class="panel-frame">
      <div class="sec-heading">Order of Worship (Cont.)</div>
      <div class="ord-list">${renderRowsSubset(data.orderRows.slice(mid))}</div>
    </div></div>

    <div class="tri-panel"><div class="panel-frame">
      <div class="sec-heading">Sermon Notes</div>
      <div style="font-size:8.2pt;color:${st.mutedColor};font-style:italic;">${escHtml(data.sermonTitle)}${data.preacher ? ` · ${escHtml(data.preacher)}` : ''}</div>
      ${Array.from({ length: 14 }).map(() => `<div class="note-line"></div>`).join('')}
    </div></div>
  </section>
</body></html>`;
  }

  // FORMAT 4: A4 Portrait Single-Page Full Bulletin (1 full page, zero folding/cutting)
  if (formatId === 'a4-single') {
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><title>${escHtml(data.churchName)} — Sunday Worship Program</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; background: #fff; font-family: ${st.bodyFont}; color: ${st.textColor}; }
  .sheet { width: 210mm; height: 297mm; padding: 13mm 14mm; background: ${st.paperBg}; display: flex; flex-direction: column; overflow: hidden; }
  .frame { flex: 1; border: 1.5px solid ${st.borderColor}; border-radius: 5px; padding: 9mm; display: flex; flex-direction: column; gap: 6mm; }
  .hero { text-align: center; padding: 5mm 6mm; background: ${st.accentBg}; border: 1px solid ${st.borderColor}; border-radius: 5px; }
  .hero-badge { font-size: 8.5pt; letter-spacing: 0.2em; text-transform: uppercase; font-weight: 700; color: ${st.accentColor}; }
  .hero-church { font-family: ${st.headingFont}; font-size: 20pt; font-weight: 700; color: ${st.primaryColor}; margin: 1.5mm 0; }
  .hero-meta { font-size: 9.5pt; color: ${st.mutedColor}; font-weight: 600; }
  .hero-verse { font-family: ${st.headingFont}; font-style: italic; font-size: 9.2pt; color: ${st.mutedColor}; margin-top: 2mm; }
  .cols { flex: 1; display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 7mm; min-height: 0; }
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
  .footer { padding-top: 3mm; border-top: 1px solid ${st.borderColor}; text-align: center; font-size: 8.5pt; color: ${st.mutedColor}; }
</style></head>
<body>
  <section class="sheet"><div class="frame">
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
</style>
</head>
<body>
  <!-- SHEET 1 (OUTSIDE): Left = Back Cover (Side 4) | Right = Front Cover (Side 1) -->
  <section class="sheet">
    <div class="panel panel--left">
      <div class="panel-frame">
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
        <div class="sec-heading">
          <span>Order of Worship</span>
          <span class="sec-sub">${escHtml(data.serviceDate)}</span>
        </div>
        <div class="ord-list">${orderRowsHtml}</div>
      </div>
    </div>

    <div class="panel panel--right">
      <div class="panel-frame">
        <div class="sec-heading">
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
  const st = BULLETIN_STYLES.find((b) => b.id === data.styleId) ?? BULLETIN_STYLES[0];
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
