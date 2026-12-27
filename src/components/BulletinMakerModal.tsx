import React, { useMemo, useRef, useState } from 'react';
import {
  FileDown,
  FileImage,
  Layout,
  Printer,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  buildBulletinProgramRows,
  BULLETIN_FORMATS,
  BULLETIN_STYLES,
  BulletinArtMotif,
  BulletinData,
  BulletinFormatId,
  BulletinStyleId,
  BulletinStylePreset,
  renderBulletinA4Html,
  renderBulletinCanvaSvgs,
} from '../lib/bulletinEngine';
import { extractBulletinStyleFromImage } from '../lib/bulletinInspoExtractor';
import { sanctuaryBridge } from '../lib/bridge';
import { AnnouncementSlide, ProgramPart, ServiceItem } from '../types/presentation';

const CUSTOM_INSPO_STORAGE_KEY = 'sanctuary:bulletin-custom-inspo-v1';

const MOTIF_OPTIONS: Array<{ id: BulletinArtMotif; label: string }> = [
  { id: 'floral-bouquet', label: 'Floral Rose Bouquet' },
  { id: 'vintage-filigree', label: 'Vintage Filigree Frame' },
  { id: 'watercolor-meadow', label: 'Watercolor Meadow' },
  { id: 'lavender-wildflower', label: 'Lavender Wildflower' },
  { id: 'olive-arch', label: 'Olive & Sage Botanical' },
  { id: 'boho-arch', label: 'Terracotta Boho Arch' },
  { id: 'still-waters', label: 'Still Waters & Dove' },
  { id: 'grace-cross', label: 'Minimal Grace Cross' },
  { id: 'gold-ornament', label: 'Classic Gold Ornament' },
  { id: 'sunburst-rays', label: 'Morning Sunburst Rays' },
  { id: 'navy-stars', label: 'Royal Starlight' },
  { id: 'stained-glass', label: 'Stained Glass Prism' },
  { id: 'easter-lilies', label: 'Easter Spring Lilies' },
  { id: 'christmas-holly', label: 'Christmas Holly & Star' },
];

interface SavedInspoDesign {
  imageDataUrl: string;
  fileName: string;
  mood: string;
  blendOnCover: boolean;
  style: BulletinStylePreset;
}

interface BulletinMakerModalProps {
  churchName: string;
  serviceDate?: string;
  program: ProgramPart[];
  items: ServiceItem[];
  announcements: AnnouncementSlide[];
  onClose: () => void;
}

export const BulletinMakerModal: React.FC<BulletinMakerModalProps> = ({
  churchName,
  serviceDate,
  program,
  items,
  announcements,
  onClose,
}) => {
  const autoRows = useMemo(
    () => buildBulletinProgramRows(program, items),
    [program, items]
  );

  const defaultSermonTitle = useMemo(() => {
    const msg = items.find((i) => i.type === 'sermon');
    if (!msg) return 'Sunday Message';
    const cleaned = msg.title.replace(/^Message\s*[:–-]\s*/i, '').trim();
    return cleaned || 'Sunday Message';
  }, [items]);

  const defaultDateLabel = useMemo(() => {
    if (serviceDate) {
      const parsed = new Date(`${serviceDate}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        });
      }
    }
    return new Date().toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, [serviceDate]);

  const [formatId, setFormatId] = useState<BulletinFormatId>('a4-bifold');
  const [savedInspo, setSavedInspo] = useState<SavedInspoDesign | null>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_INSPO_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as SavedInspoDesign;
    } catch {
      // Ignore storage errors
    }
    return null;
  });
  const [styleId, setStyleId] = useState<BulletinStyleId>(() =>
    savedInspo ? 'custom-inspo' : 'floral-blush-garden'
  );
  const [inspoBusy, setInspoBusy] = useState(false);
  const [inspoError, setInspoError] = useState<string | null>(null);
  const inspoInputRef = useRef<HTMLInputElement>(null);

  const persistInspo = (next: SavedInspoDesign | null) => {
    setSavedInspo(next);
    try {
      if (next) {
        localStorage.setItem(CUSTOM_INSPO_STORAGE_KEY, JSON.stringify(next));
      } else {
        localStorage.removeItem(CUSTOM_INSPO_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors for large images
    }
  };

  const handleUploadInspo = async (file: File) => {
    setInspoBusy(true);
    setInspoError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });
      const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 28) || 'Custom Inspo';
      const extracted = await extractBulletinStyleFromImage(dataUrl, `Inspo: ${cleanName}`);
      const nextInspo: SavedInspoDesign = {
        imageDataUrl: dataUrl,
        fileName: file.name,
        mood: extracted.detectedMood,
        blendOnCover: true,
        style: extracted.style,
      };
      persistInspo(nextInspo);
      setStyleId('custom-inspo');
    } catch (err) {
      setInspoError(err instanceof Error ? err.message : 'Could not analyze that image.');
    } finally {
      setInspoBusy(false);
    }
  };

  const updateInspoStyle = (patch: Partial<BulletinStylePreset>) => {
    if (!savedInspo) return;
    persistInspo({
      ...savedInspo,
      style: { ...savedInspo.style, ...patch },
    });
    setStyleId('custom-inspo');
  };
  const [serviceTitle, setServiceTitle] = useState('Sunday Morning Worship');
  const [dateText, setDateText] = useState(defaultDateLabel);
  const [timeText, setTimeText] = useState('9:30 AM');
  const [sermonTitle, setSermonTitle] = useState(defaultSermonTitle);
  const [preacher, setPreacher] = useState('Pastor');
  const [featuredVerse, setFeaturedVerse] = useState(
    '“Be still, and know that I am God.” — Psalm 46:10'
  );
  const [announcementsText, setAnnouncementsText] = useState(() => {
    const fromLoop = announcements
      .map((a) => (a.body ? `${a.title} — ${a.body}` : a.title))
      .filter(Boolean);
    return fromLoop.length > 0
      ? fromLoop.join('\n')
      : 'Midweek Prayer & Bible Study — Wednesday, 6:30 PM\nChoir Practice — Saturday, 3:00 PM\nYouth Fellowship — Sunday Afternoon';
  });
  const [includeNotes, setIncludeNotes] = useState(true);
  const [welcomeText, setWelcomeText] = useState(
    'We are honored to worship with you today. May the Word of God encourage your heart and strengthen your family.'
  );
  const [scheduleText, setScheduleText] = useState(
    'Sunday School — 8:30 AM\nMorning Worship — 9:30 AM\nMidweek Prayer Meeting — Wednesday 6:30 PM\nChoir Rehearsal — Saturday 3:00 PM'
  );
  const [contactText, setContactText] = useState(
    'Join us every Sunday as we worship Christ together.'
  );
  const [showFoldGuides, setShowFoldGuides] = useState(true);
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [exportBusy, setExportBusy] = useState(false);

  const bulletinData: BulletinData = useMemo(
    () => ({
      formatId,
      styleId,
      customStyle: styleId === 'custom-inspo' && savedInspo ? savedInspo.style : undefined,
      inspoBackdropUrl:
        styleId === 'custom-inspo' && savedInspo && savedInspo.blendOnCover
          ? savedInspo.imageDataUrl
          : undefined,
      churchName,
      serviceTitle,
      serviceDate: dateText,
      serviceTime: timeText,
      featuredVerse,
      sermonTitle,
      preacher,
      orderRows: autoRows,
      announcementsTitle: 'Announcements',
      announcementsLines: announcementsText.split(/\r?\n/).filter((l) => l.trim()),
      includeSermonNotesLines: includeNotes,
      backWelcomeHeading: 'Welcome to Our Church',
      backWelcomeText: welcomeText,
      weeklySchedule: scheduleText.split(/\r?\n/).filter((l) => l.trim()),
      contactLines: contactText.split(/\r?\n/).filter((l) => l.trim()),
      showFoldGuides,
    }),
    [
      formatId,
      styleId,
      savedInspo,
      churchName,
      serviceTitle,
      dateText,
      timeText,
      featuredVerse,
      sermonTitle,
      preacher,
      autoRows,
      announcementsText,
      includeNotes,
      welcomeText,
      scheduleText,
      contactText,
      showFoldGuides,
    ]
  );

  const htmlPreview = useMemo(() => renderBulletinA4Html(bulletinData), [bulletinData]);
  const activeFormat = BULLETIN_FORMATS.find((f) => f.id === formatId) ?? BULLETIN_FORMATS[0];

  const handleExportPdf = async () => {
    setExportBusy(true);
    setExportMsg(null);
    try {
      const safeDate = (serviceDate || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, '');
      const saved = await sanctuaryBridge.exportBulletinPdf(
        htmlPreview,
        `Church-Program-${formatId}-${safeDate}.pdf`,
        activeFormat.landscape
      );
      if (saved) {
        setExportMsg(
          `Saved ${activeFormat.name} PDF to ${saved}. Ready to print or import directly into Canva!`
        );
      }
    } catch (err) {
      setExportMsg(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setExportBusy(false);
    }
  };

  const handleExportCanvaSvg = async () => {
    setExportBusy(true);
    setExportMsg(null);
    try {
      const { outsideSvg, insideSvg } = renderBulletinCanvaSvgs(bulletinData);
      const safeDate = (serviceDate || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, '');
      const saved = await sanctuaryBridge.exportBulletinCanvaSvg(
        outsideSvg,
        insideSvg,
        `Church-Program-${safeDate}`
      );
      if (saved) {
        setExportMsg(
          `Saved Canva-editable SVG sheets (${saved}). Drag both .svg files into Canva (Create a design -> Import / Uploads) to edit every text & color!`
        );
      }
    } catch (err) {
      setExportMsg(err instanceof Error ? err.message : 'Canva SVG export failed.');
    } finally {
      setExportBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card--bible"
        style={{ maxWidth: 1080, height: '92vh' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulletin-maker-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="bulletin-maker-title" className="gallery-title">
              <Layout size={17} className="gallery-title-icon" />
              Church Program / Bulletin Maker
            </h2>
            <p className="modal-subtitle">
              Auto-built from your finalized Church Program (groups consecutive hymns automatically · 4 printable formats · exports Print PDF &amp; Canva-editable SVG).
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div
          className="modal-body"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(300px, 0.92fr) minmax(420px, 1.35fr)',
            gap: 16,
            overflow: 'hidden',
          }}
        >
          {/* Left: Editable 4-Side Content & Creative Styles */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, overflowY: 'auto', paddingRight: 4 }}>
            <div className="field">
              <span className="field-label">Paper Format &amp; Fold Layout</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {BULLETIN_FORMATS.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    className={`btn btn--xs ${fmt.id === formatId ? 'btn--primary' : 'btn--secondary'}`}
                    style={{ justifyContent: 'flex-start', padding: '7px 9px' }}
                    onClick={() => setFormatId(fmt.id)}
                    title={fmt.description}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {fmt.shortLabel}
                    </span>
                  </button>
                ))}
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {activeFormat.description}
              </span>
            </div>

            <div className="field">
              <span className="field-label">
                Create Custom Design from Your Inspo (100% Offline)
              </span>
              <input
                ref={inspoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void handleUploadInspo(f);
                }}
              />
              {!savedInspo ? (
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  style={{ width: '100%', justifyContent: 'center', gap: 7, padding: '9px 12px' }}
                  disabled={inspoBusy}
                  onClick={() => inspoInputRef.current?.click()}
                >
                  <Sparkles size={14} />
                  <span>
                    {inspoBusy
                      ? 'Analyzing Inspo Palette & Style...'
                      : 'Upload Design Inspo Image (PNG / JPG)'}
                  </span>
                </button>
              ) : (
                <div
                  style={{
                    border:
                      styleId === 'custom-inspo'
                        ? '1.5px solid var(--accent-gold)'
                        : '1px solid var(--border-subtle)',
                    borderRadius: 8,
                    padding: 8,
                    background: 'var(--bg-elevated)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 7,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <img
                      src={savedInspo.imageDataUrl}
                      alt="Uploaded design inspiration"
                      style={{
                        width: 44,
                        height: 44,
                        objectFit: 'cover',
                        borderRadius: 6,
                        border: '1px solid var(--border-subtle)',
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {savedInspo.style.name}
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        Detected: {savedInspo.mood}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`btn btn--xs ${
                        styleId === 'custom-inspo' ? 'btn--primary' : 'btn--secondary'
                      }`}
                      onClick={() => setStyleId('custom-inspo')}
                    >
                      {styleId === 'custom-inspo' ? 'Active ✓' : 'Use'}
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--xs"
                      onClick={() => inspoInputRef.current?.click()}
                      title="Upload a different inspiration image"
                    >
                      <Upload size={12} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--xs"
                      onClick={() => {
                        persistInspo(null);
                        if (styleId === 'custom-inspo') setStyleId('floral-blush-garden');
                      }}
                      title="Remove uploaded inspo design"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    {(
                      [
                        { key: 'paperBg', label: 'Paper' },
                        { key: 'primaryColor', label: 'Primary' },
                        { key: 'accentColor', label: 'Accent' },
                        { key: 'secondaryArtColor', label: 'Art' },
                      ] as const
                    ).map((sw) => (
                      <label
                        key={sw.key}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 10.5,
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                        }}
                        title={`Click to fine-tune ${sw.label} color`}
                      >
                        <input
                          type="color"
                          value={savedInspo.style[sw.key]}
                          onChange={(e) => updateInspoStyle({ [sw.key]: e.target.value })}
                          style={{
                            width: 18,
                            height: 18,
                            padding: 0,
                            border: 'none',
                            background: 'transparent',
                            cursor: 'pointer',
                          }}
                        />
                        <span>{sw.label}</span>
                      </label>
                    ))}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <select
                      className="select-input"
                      style={{
                        flex: 1,
                        minWidth: 140,
                        height: 32,
                        padding: '4px 8px',
                        lineHeight: 1.25,
                        fontSize: 11.5,
                      }}
                      value={savedInspo.style.artMotif}
                      onChange={(e) =>
                        updateInspoStyle({ artMotif: e.target.value as BulletinArtMotif })
                      }
                      aria-label="Decorative art motif for inspo design"
                    >
                      {MOTIF_OPTIONS.map((m) => (
                        <option key={m.id} value={m.id}>
                          Art: {m.label}
                        </option>
                      ))}
                    </select>
                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11,
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={savedInspo.blendOnCover}
                        onChange={(e) => {
                          persistInspo({ ...savedInspo, blendOnCover: e.target.checked });
                          setStyleId('custom-inspo');
                        }}
                      />
                      <span>Blend on cover</span>
                    </label>
                  </div>
                </div>
              )}
              {inspoError && (
                <span style={{ fontSize: 11, color: '#ef4444' }}>{inspoError}</span>
              )}
            </div>

            <div className="field">
              <span className="field-label">
                Bulletin Design Style ({BULLETIN_STYLES.length} Curated Designs)
              </span>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 6,
                }}
              >
                {BULLETIN_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    className={`btn btn--xs ${st.id === styleId ? 'btn--primary' : 'btn--secondary'}`}
                    style={{ justifyContent: 'flex-start', padding: '7px 9px' }}
                    onClick={() => setStyleId(st.id)}
                    title={st.description}
                  >
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: 4,
                        background: `linear-gradient(135deg, ${st.paperBg} 0%, ${st.accentColor} 65%, ${st.secondaryArtColor} 100%)`,
                        border: `1.5px solid ${st.borderColor}`,
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {st.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="assignment-grid">
              <label className="field">
                <span className="field-label">Service Title (Cover)</span>
                <input
                  type="text"
                  className="text-input"
                  value={serviceTitle}
                  onChange={(e) => setServiceTitle(e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">Date &amp; Time</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="text"
                    className="text-input"
                    style={{ flex: 1 }}
                    value={dateText}
                    onChange={(e) => setDateText(e.target.value)}
                  />
                  <input
                    type="text"
                    className="text-input"
                    style={{ width: 82 }}
                    value={timeText}
                    onChange={(e) => setTimeText(e.target.value)}
                  />
                </div>
              </label>
            </div>

            <div className="assignment-grid">
              <label className="field">
                <span className="field-label">Message Title</span>
                <input
                  type="text"
                  className="text-input"
                  value={sermonTitle}
                  onChange={(e) => setSermonTitle(e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">Speaker / Preacher</span>
                <input
                  type="text"
                  className="text-input"
                  value={preacher}
                  onChange={(e) => setPreacher(e.target.value)}
                />
              </label>
            </div>

            <label className="field">
              <span className="field-label">Cover Scripture Verse</span>
              <input
                type="text"
                className="text-input"
                value={featuredVerse}
                onChange={(e) => setFeaturedVerse(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Inside Right — Announcements (one per line)</span>
              <textarea
                className="textarea-input"
                rows={3}
                value={announcementsText}
                onChange={(e) => setAnnouncementsText(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Back Cover — Welcome Note</span>
              <textarea
                className="textarea-input"
                rows={2}
                value={welcomeText}
                onChange={(e) => setWelcomeText(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Back Cover — Weekly Schedule (one per line)</span>
              <textarea
                className="textarea-input"
                rows={3}
                value={scheduleText}
                onChange={(e) => setScheduleText(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Back Cover — Contact / Church Info</span>
              <input
                type="text"
                className="text-input"
                value={contactText}
                onChange={(e) => setContactText(e.target.value)}
              />
            </label>

            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              <label className="scanner-mini-check" style={{ margin: 0 }}>
                <input
                  type="checkbox"
                  checked={includeNotes}
                  onChange={(e) => setIncludeNotes(e.target.checked)}
                />
                <span>Include Sermon Notes lines</span>
              </label>
              <label className="scanner-mini-check" style={{ margin: 0 }}>
                <input
                  type="checkbox"
                  checked={showFoldGuides}
                  onChange={(e) => setShowFoldGuides(e.target.checked)}
                />
                <span>Show center fold guide</span>
              </label>
            </div>
          </div>

          {/* Right: Live Print-Exact Preview (All 4 Formats) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <strong style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
                Live Print Preview · {activeFormat.name}
              </strong>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {activeFormat.pageSizeLabel}
              </span>
            </div>

            <div
              style={{
                flex: 1,
                minHeight: 0,
                borderRadius: 10,
                border: '1px solid var(--border-strong)',
                background: '#d8dce4',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <iframe
                title="Live Church Program Print Preview"
                srcDoc={htmlPreview.replace(
                  '</body>',
                  `<style>
                    html, body { background: #d8dce4; padding: 14px; display: flex; flex-direction: column; align-items: center; gap: 14px; }
                    .sheet { box-shadow: 0 8px 26px rgba(0,0,0,0.22); transform-origin: top center; zoom: 0.56; }
                  </style></body>`
                )}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  background: '#d8dce4',
                }}
              />
            </div>

            {exportMsg && (
              <div className="scanner-success-bar" style={{ fontSize: 11.5 }}>
                {exportMsg}
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="btn btn--secondary"
            disabled={exportBusy}
            onClick={() => void handleExportCanvaSvg()}
            title="Exports 2 A4 landscape vector .svg sheets that you can drag & drop directly into Canva with editable text and colors"
          >
            <FileImage size={14} />
            Export Canva Vector (.svg)
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={exportBusy}
            onClick={() => void handleExportPdf()}
            title="Exports a print-ready 2-page A4 landscape PDF (also editable when imported into Canva!)"
          >
            {exportBusy ? <Printer size={14} /> : <FileDown size={14} />}
            {exportBusy ? 'Exporting...' : 'Export A4 PDF (Print & Canva)'}
          </button>
        </div>
      </div>
    </div>
  );
};
