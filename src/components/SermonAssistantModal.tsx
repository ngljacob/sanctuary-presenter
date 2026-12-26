import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Camera,
  Check,
  FileUp,
  Image as ImageIcon,
  Radio,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  BibleBook,
  BibleVersionId,
  normalizeBibleJson,
} from '../lib/bibleEngine';
import { sanctuaryBridge } from '../lib/bridge';
import {
  generateCreativeSermonDeck,
  GeneratedSermonSlide,
  SERMON_STYLE_PACKS,
  SermonStylePackId,
} from '../lib/sermonOutlineEngine';
import { THEME_BY_ID } from '../data/themes';
import { SermonElementIcon, Slide } from '../types/presentation';

interface SermonAssistantModalProps {
  churchName: string;
  onApplyDeck: (title: string, slides: Slide[], goLive: boolean) => void;
  onClose: () => void;
}

const ICON_CHOICES: Array<{ id: SermonElementIcon; label: string }> = [
  { id: 'cross', label: 'Cross' },
  { id: 'bible', label: 'Bible' },
  { id: 'dove', label: 'Dove' },
  { id: 'sunburst', label: 'Sunrise' },
  { id: 'crown', label: 'Crown' },
  { id: 'heart', label: 'Heart' },
  { id: 'olive', label: 'Olive' },
  { id: 'waves', label: 'Waves' },
];

const SAMPLE_OUTLINE = `Title: Walking in the Light
Series: Living Faith
Preacher: Pastor
Text: John 3:16-17

I. God's Grace Brings Us Out of Darkness
• Christ is the true light that shines in every heart
• Grace turns fear into lasting peace
- Romans 8:28

II. Walking Together in Love
• Encourage one another in prayer and fellowship
"A church that walks in the light shines hope into the community."

Application:
• Pray for one family this week
• Invite a friend to Sunday worship`;

export const SermonAssistantModal: React.FC<SermonAssistantModalProps> = ({
  churchName,
  onApplyDeck,
  onClose,
}) => {
  const [outlineText, setOutlineText] = useState('');
  const [stylePackId, setStylePackId] = useState<SermonStylePackId>('editorial-gold');
  const [autoFetchVerses, setAutoFetchVerses] = useState(true);
  const [primaryVersion, setPrimaryVersion] = useState<BibleVersionId>('kjv');
  const [sideBySide, setSideBySide] = useState(false);
  const [secondaryVersion, setSecondaryVersion] = useState<BibleVersionId>('hiligaynon');

  const [booksByVersion, setBooksByVersion] = useState<Partial<Record<BibleVersionId, BibleBook[]>>>({});
  const [scanBusy, setScanBusy] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  // Per-slide user overrides for attached photos and chosen built-in icons (keyed by slide index)
  const [photoOverrides, setPhotoOverrides] = useState<Record<number, { url: string; name: string }>>({});
  const [iconOverrides, setIconOverrides] = useState<Record<number, SermonElementIcon>>({});

  // Load bundled offline Bibles on demand
  useEffect(() => {
    let active = true;
    const needed: BibleVersionId[] = [primaryVersion];
    if (sideBySide && secondaryVersion !== primaryVersion) {
      needed.push(secondaryVersion);
    }

    const loadMissing = async () => {
      for (const ver of needed) {
        if (booksByVersion[ver]) continue;
        try {
          const raw = await sanctuaryBridge.loadBundledBible(ver);
          const norm = normalizeBibleJson(raw);
          if (active && norm) {
            setBooksByVersion((prev) => ({ ...prev, [ver]: norm }));
          }
        } catch {
          // ignore if unavailable
        }
      }
    };
    void loadMissing();
    return () => {
      active = false;
    };
  }, [primaryVersion, secondaryVersion, sideBySide, booksByVersion]);

  const generated = useMemo(() => {
    const source = outlineText.trim();
    if (!source) return { title: 'Sunday Message', slides: [] as GeneratedSermonSlide[] };
    return generateCreativeSermonDeck({
      rawOutline: source,
      stylePackId,
      churchName,
      autoFetchVerses,
      primaryVersion,
      secondaryVersion: sideBySide ? secondaryVersion : null,
      primaryBooks: booksByVersion[primaryVersion] ?? null,
      secondaryBooks: sideBySide ? booksByVersion[secondaryVersion] ?? null : null,
    });
  }, [
    outlineText,
    stylePackId,
    churchName,
    autoFetchVerses,
    primaryVersion,
    sideBySide,
    secondaryVersion,
    booksByVersion,
  ]);

  const finalSlides: Slide[] = useMemo(() => {
    return generated.slides.map((entry, idx) => {
      const photo = photoOverrides[idx];
      const iconOverride = iconOverrides[idx];
      return {
        ...entry.slide,
        backgroundImageUrl: photo ? photo.url : entry.slide.backgroundImageUrl,
        backgroundDim: photo ? 48 : entry.slide.backgroundDim,
        style: photo
          ? {
              ...entry.slide.style,
              textColor: '#ffffff',
              accentColor: '#fde68a',
              textShadow: true,
            }
          : entry.slide.style,
        elements: {
          ...entry.slide.elements,
          icon: iconOverride ?? entry.slide.elements?.icon,
        },
      };
    });
  }, [generated.slides, photoOverrides, iconOverrides]);

  const handleScanOutlinePhoto = async () => {
    setScanBusy(true);
    setScanMessage(null);
    try {
      const picked = await sanctuaryBridge.pickImageFile();
      if (!picked || !picked.filePath) {
        setScanBusy(false);
        return;
      }
      setScanMessage(`Scanning "${picked.fileName}" offline...`);
      const ocr = await sanctuaryBridge.scanHymnImageOffline(picked.filePath);
      if (ocr?.text?.trim()) {
        setOutlineText((prev) => (prev.trim() ? `${prev.trim()}\n\n${ocr.text.trim()}` : ocr.text.trim()));
        setScanMessage(`Scanned "${picked.fileName}" offline (${ocr.engine}). Review & customize below.`);
      } else {
        setScanMessage('No readable text detected in that photo. Try a clearer, well-lit photo.');
      }
    } catch (err) {
      setScanMessage(err instanceof Error ? err.message : 'Offline photo scan failed.');
    } finally {
      setScanBusy(false);
    }
  };

  const handleImportDocOutline = async () => {
    setScanMessage(null);
    try {
      const doc = await sanctuaryBridge.importDocumentFile();
      if (!doc || !doc.text?.trim()) return;
      setOutlineText(doc.text.trim());
      setScanMessage(`Imported outline from "${doc.fileName}".`);
    } catch (err) {
      setScanMessage(err instanceof Error ? err.message : 'Could not import outline file.');
    }
  };

  const handleAttachPhotoToSlide = async (slideIndex: number) => {
    try {
      const picked = await sanctuaryBridge.pickImageFile();
      if (!picked) return;
      setPhotoOverrides((prev) => ({
        ...prev,
        [slideIndex]: { url: picked.mediaUrl, name: picked.fileName },
      }));
    } catch {
      // ignore cancelled picker
    }
  };

  const handleApply = (goLive: boolean) => {
    if (finalSlides.length === 0) return;
    onApplyDeck(generated.title, finalSlides, goLive);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card--bible"
        style={{ maxWidth: 1020, height: '90vh' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sermon-assistant-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="sermon-assistant-title" className="gallery-title">
              <Sparkles size={17} className="gallery-title-icon" />
              Offline Sermon Outline → Creative PPT Assistant
            </h2>
            <p className="modal-subtitle">
              Paste a bulleted outline, import Word/PDF/TXT, or scan a photo of notes offline — Sanctuary builds a styled deck with auto-pulled scriptures &amp; picture spots.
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
            gridTemplateColumns: 'minmax(320px, 1fr) minmax(360px, 1.15fr)',
            gap: 16,
            overflow: 'hidden',
          }}
        >
          {/* Left Column: Outline Input, OCR Photo Scanner, Style Pack & Bible Options */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, overflowY: 'auto', paddingRight: 4 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn--primary btn--xs"
                disabled={scanBusy}
                onClick={() => void handleScanOutlinePhoto()}
              >
                <Camera size={12} />
                {scanBusy ? 'Scanning Photo...' : 'Scan Outline Photo (Offline)'}
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--xs"
                onClick={() => void handleImportDocOutline()}
              >
                <FileUp size={12} />
                Import Word / PDF / TXT
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--xs"
                onClick={() => {
                  setOutlineText(SAMPLE_OUTLINE);
                  setPhotoOverrides({});
                  setIconOverrides({});
                }}
              >
                Load Sample Outline
              </button>
            </div>

            {scanMessage && (
              <div className="scanner-success-bar" style={{ fontSize: 11.5 }}>
                {scanMessage}
              </div>
            )}

            <label className="field" style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 190 }}>
              <span className="field-label">
                Sermon Outline (Supports I. / 1. / • / - bullets, &ldquo;Quotes&rdquo;, and Bible verses)
              </span>
              <textarea
                className="textarea-input"
                style={{
                  flex: 1,
                  minHeight: 175,
                  fontFamily: 'inherit',
                  fontSize: 12.5,
                  lineHeight: 1.5,
                  resize: 'vertical',
                }}
                value={outlineText}
                onChange={(e) => setOutlineText(e.target.value)}
                placeholder={
                  'Title: Walking in the Light\nText: John 3:16-17\n\nI. Main Point One\n• Bullet point A\n• Bullet point B\n- Romans 8:28\n\nApplication:\n• Weekly takeaway...'
                }
              />
            </label>

            {/* Creative Style Packs */}
            <div className="field">
              <span className="field-label">Creative Design Style</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', gap: 6 }}>
                {SERMON_STYLE_PACKS.map((pack) => {
                  const active = pack.id === stylePackId;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      className={`btn btn--xs ${active ? 'btn--primary' : 'btn--secondary'}`}
                      style={{
                        justifyContent: 'flex-start',
                        padding: '7px 9px',
                        textAlign: 'left',
                      }}
                      onClick={() => setStylePackId(pack.id)}
                      title={pack.description}
                    >
                      <span
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: 4,
                          background: pack.swatch,
                          flexShrink: 0,
                          border: '1px solid rgba(255,255,255,0.35)',
                        }}
                      />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {pack.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Auto-Pull Offline Bible Verses */}
            <div
              style={{
                padding: '9px 11px',
                borderRadius: 9,
                border: '1px solid var(--border)',
                background: 'var(--bg-elevated)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <label className="scanner-mini-check" style={{ margin: 0 }}>
                <input
                  type="checkbox"
                  checked={autoFetchVerses}
                  onChange={(e) => setAutoFetchVerses(e.target.checked)}
                />
                <BookOpen size={13} />
                <span>Auto-pull offline Bible verses found in outline</span>
              </label>

              {autoFetchVerses && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <select
                    className="select-input"
                    style={{ width: 120, fontSize: 12 }}
                    value={primaryVersion}
                    onChange={(e) => setPrimaryVersion(e.target.value as BibleVersionId)}
                  >
                    <option value="kjv">KJV</option>
                    <option value="esv">ESV</option>
                    <option value="niv">NIV</option>
                    <option value="hiligaynon">Hiligaynon</option>
                  </select>

                  <label className="scanner-mini-check" style={{ margin: 0 }}>
                    <input
                      type="checkbox"
                      checked={sideBySide}
                      onChange={(e) => setSideBySide(e.target.checked)}
                    />
                    <span>Side-by-Side</span>
                  </label>

                  {sideBySide && (
                    <select
                      className="select-input"
                      style={{ width: 120, fontSize: 12 }}
                      value={secondaryVersion}
                      onChange={(e) => setSecondaryVersion(e.target.value as BibleVersionId)}
                    >
                      <option value="hiligaynon">Hiligaynon</option>
                      <option value="kjv">KJV</option>
                      <option value="esv">ESV</option>
                      <option value="niv">NIV</option>
                    </select>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live Slide Blueprint + Picture Suggestion Spots */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, overflowY: 'auto', paddingRight: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="field-label">
                Generated Creative Slides ({finalSlides.length})
              </span>
              {finalSlides.length > 0 && (
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Click &ldquo;Add Photo&rdquo; on any suggested picture spot
                </span>
              )}
            </div>

            {finalSlides.length === 0 ? (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  padding: 24,
                  borderRadius: 12,
                  border: '1px dashed var(--border-strong)',
                  color: 'var(--text-muted)',
                  gap: 8,
                }}
              >
                <Sparkles size={26} style={{ opacity: 0.6 }} />
                <strong style={{ color: 'var(--text-primary)' }}>
                  Paste a Sermon Outline or Scan a Photo
                </strong>
                <span style={{ fontSize: 12, maxWidth: 320, lineHeight: 1.5 }}>
                  Sanctuary will automatically build a styled cover, point dividers, bulleted slides, auto-pulled offline scriptures, quote callouts, and picture spots.
                </span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {generated.slides.map((entry, idx) => {
                  const slide = finalSlides[idx];
                  const theme = slide.themeId ? THEME_BY_ID[slide.themeId] : null;
                  const photo = photoOverrides[idx];
                  const activeIcon = slide.elements?.icon ?? 'cross';

                  return (
                    <div
                      key={slide.id}
                      className="bible-slide-preview-card"
                      style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                    >
                      <div className="bible-slide-preview-head">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className="slide-card-label">
                            {idx + 1}. {slide.label}
                          </span>
                          {slide.elements?.badgeText && (
                            <span className="meta-pill">{slide.elements.badgeText}</span>
                          )}
                        </div>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {theme?.name ?? 'Theme'}
                        </span>
                      </div>

                      {/* Mini Visual Preview Card */}
                      <div
                        style={{
                          borderRadius: 8,
                          padding: '12px 14px',
                          background: photo
                            ? `linear-gradient(rgba(0,0,0,0.52), rgba(0,0,0,0.58)), url("${photo.url}") center/cover`
                            : theme?.backgroundCss ?? '#1a1d26',
                          color: photo ? '#ffffff' : theme?.textColor ?? '#ffffff',
                          border: '1px solid var(--border)',
                        }}
                      >
                        {slide.heading && (
                          <div
                            style={{
                              fontWeight: 700,
                              fontSize: slide.isTitleSlide ? 15 : 13,
                              color: photo
                                ? '#fde68a'
                                : slide.isTitleSlide
                                  ? theme?.textColor
                                  : theme?.accentColor,
                              marginBottom: slide.lines.length > 0 ? 5 : 0,
                            }}
                          >
                            {slide.heading}
                          </div>
                        )}
                        {slide.dualColumns ? (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 11 }}>
                            <div>
                              <strong>{slide.dualColumns.leftVersion}:</strong>{' '}
                              {slide.dualColumns.leftLines.join(' ')}
                            </div>
                            <div>
                              <strong>{slide.dualColumns.rightVersion}:</strong>{' '}
                              {slide.dualColumns.rightLines.join(' ')}
                            </div>
                          </div>
                        ) : (
                          slide.lines.map((line, lIdx) => (
                            <div key={lIdx} style={{ fontSize: 11.5, lineHeight: 1.4 }}>
                              {line}
                            </div>
                          ))
                        )}
                      </div>

                      {/* Suggested Picture Spot + Built-in Icon Picker */}
                      {entry.photoSuggestion && (
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 6,
                            padding: '7px 9px',
                            borderRadius: 8,
                            background: 'var(--bg-elevated)',
                            border: '1px dashed var(--border-strong)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.35 }}>
                              <strong>Picture Spot ({entry.photoSuggestion.topic}):</strong>{' '}
                              {photo ? `Attached: ${photo.name}` : entry.photoSuggestion.prompt}
                            </div>
                            <div style={{ display: 'flex', gap: 5 }}>
                              <button
                                type="button"
                                className="btn btn--secondary btn--xs"
                                onClick={() => void handleAttachPhotoToSlide(idx)}
                              >
                                <ImageIcon size={11} />
                                {photo ? 'Change Photo' : 'Add Photo'}
                              </button>
                              {photo && (
                                <button
                                  type="button"
                                  className="icon-btn icon-btn--danger"
                                  title="Remove attached photo"
                                  onClick={() =>
                                    setPhotoOverrides((prev) => {
                                      const next = { ...prev };
                                      delete next[idx];
                                      return next;
                                    })
                                  }
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 10.5, color: 'var(--text-muted)', marginRight: 2 }}>
                              Emblem:
                            </span>
                            {ICON_CHOICES.map((ic) => (
                              <button
                                key={ic.id}
                                type="button"
                                className={`target-chip ${activeIcon === ic.id ? 'target-chip--active' : ''}`}
                                style={{ fontSize: 10.5, padding: '2px 6px' }}
                                onClick={() =>
                                  setIconOverrides((prev) => ({ ...prev, [idx]: ic.id }))
                                }
                              >
                                {ic.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={finalSlides.length === 0}
            onClick={() => handleApply(false)}
          >
            <Check size={14} />
            Apply to Message ({finalSlides.length} Slides)
          </button>
          <button
            type="button"
            className="btn btn--live-send"
            disabled={finalSlides.length === 0}
            onClick={() => handleApply(true)}
          >
            <Radio size={14} />
            Apply &amp; Go Live
          </button>
        </div>
      </div>
    </div>
  );
};
