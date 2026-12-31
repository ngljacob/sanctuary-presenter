import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  Check,
  Clock,
  Image as ImageIcon,
  Keyboard,
  Music,
  Pencil,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Square,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import {
  getDefaultChurchCovenantSlides,
  hasCustomChurchCovenant,
  loadChurchCovenantSlides,
  resetChurchCovenantSlides,
  saveChurchCovenantSlides,
} from '../data/churchCovenant';
import { sanctuaryBridge } from '../lib/bridge';
import {
  AnnouncementLoopState,
  AnnouncementSlide,
  CountdownState,
  LowerThirdBgMode,
  ShortcutPreferences,
  Slide,
  StageAlertState,
} from '../types/presentation';

export type ChurchToolTab =
  | 'countdown'
  | 'announcements'
  | 'covenant'
  | 'alert'
  | 'livestream'
  | 'shortcuts';

export const DEFAULT_SHORTCUTS: ShortcutPreferences = {
  enabled: true,
  black: 'B',
  logo: 'L',
  clearText: 'C',
  announcements: 'A',
  countdown: 'T',
  covenant: 'V',
  openAlert: 'M',
  clearAlert: 'X',
  mute: 'U',
  volumeUp: ']',
  volumeDown: '[',
  restartMedia: 'R',
  toggleClicker: 'K',
  freezeTv: 'F',
  present: 'P',
  screenShare: 'S',
};

interface ChurchToolsModalProps {
  initialTab?: ChurchToolTab;
  churchName: string;
  countdown: CountdownState;
  announcementLoop: AnnouncementLoopState;
  stageAlert: StageAlertState | null;
  shortcuts: ShortcutPreferences;
  onUpdateCountdown: (next: CountdownState) => void;
  onUpdateAnnouncementLoop: (next: AnnouncementLoopState) => void;
  onUpdateStageAlert: (next: StageAlertState | null) => void;
  onUpdateShortcuts: (next: ShortcutPreferences) => void;
  onLaunchCovenant: (action: 'live' | 'add' | 'edit') => void;
  onSyncCovenantSlides?: (slides: Slide[]) => void;
  onClose: () => void;
}

const ALERT_PRESETS = [
  '5 minutes left',
  '2 minutes left — wrap up please',
  'Mic 2 battery low',
  'Choir please get ready',
  'Please invite the congregation to stand',
  'Nursery: Parent of Child #4 needed',
];

const SHORTCUT_FIELDS: Array<{
  key: keyof Omit<ShortcutPreferences, 'enabled'>;
  label: string;
  desc: string;
}> = [
  { key: 'black', label: 'Black Screen', desc: 'Toggle blackout on TV & Monitor' },
  { key: 'logo', label: 'Church Logo', desc: 'Switch screen to Church Logo' },
  { key: 'clearText', label: 'Clear Text', desc: 'Hide lyrics while keeping theme background' },
  { key: 'announcements', label: 'Announcements Loop', desc: 'Start or stop the announcements slideshow' },
  { key: 'countdown', label: 'Pre-Service Countdown', desc: 'Start or stop the countdown timer' },
  { key: 'covenant', label: 'Church Covenant', desc: 'Open and go live with the Church Covenant reading' },
  { key: 'openAlert', label: 'Open Stage Alert', desc: 'Open private Monitor stage alert composer' },
  { key: 'clearAlert', label: 'Clear Stage Alert', desc: 'Dismiss private Monitor stage alert immediately' },
  { key: 'mute', label: 'Mute / Unmute Audio', desc: 'Instantly mute or unmute video and music playback' },
  { key: 'volumeUp', label: 'Volume Up (+5%)', desc: 'Increase speaker / phone audio volume (also Ctrl + ↑)' },
  { key: 'volumeDown', label: 'Volume Down (−5%)', desc: 'Decrease speaker / phone audio volume (also Ctrl + ↓)' },
  { key: 'restartMedia', label: 'Restart Song / Slides / Video', desc: 'Jump back to Slide 1 and replay the current music or video from 0:00' },
  { key: 'toggleClicker', label: 'Allow Clicker (Entire Service)', desc: 'Toggle wireless clicker control for all slides, hymns, scripture, choir, and message PPTs' },
  { key: 'freezeTv', label: 'Freeze / Hold TV Screen', desc: 'Lock the congregation TV on the current slide while you edit or search privately' },
  { key: 'present', label: 'Present (TV & Monitor)', desc: 'Toggle full-screen presentation outputs on or off for TV and Choir Monitor' },
  { key: 'screenShare', label: 'Share Window / Screen', desc: 'Open picker to mirror Chrome, YouTube, Canva, or any window onto the TV' },
];

export const ChurchToolsModal: React.FC<ChurchToolsModalProps> = ({
  initialTab = 'countdown',
  churchName,
  countdown,
  announcementLoop,
  stageAlert,
  shortcuts,
  onUpdateCountdown,
  onUpdateAnnouncementLoop,
  onUpdateStageAlert,
  onUpdateShortcuts,
  onLaunchCovenant,
  onSyncCovenantSlides,
  onClose,
}) => {
  const [tab, setTab] = useState<ChurchToolTab>(initialTab);
  const [covenantSlides, setCovenantSlides] = useState<Slide[]>(() =>
    loadChurchCovenantSlides(churchName)
  );
  const [covenantCustomized, setCovenantCustomized] = useState<boolean>(() =>
    hasCustomChurchCovenant()
  );
  const [editingCovenantId, setEditingCovenantId] = useState<string | null>(null);
  const [covDraftLabel, setCovDraftLabel] = useState('');
  const [covDraftHeading, setCovDraftHeading] = useState('');
  const [covDraftBody, setCovDraftBody] = useState('');
  const [customMins, setCustomMins] = useState(() =>
    Math.max(1, Math.round((countdown.durationSeconds || 300) / 60))
  );
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [alertDraft, setAlertDraft] = useState(stageAlert?.text ?? '');
  const [alertDuration, setAlertDuration] = useState<number>(stageAlert?.durationSeconds ?? 5);
  const [lowerThirdBg, setLowerThirdBg] = useState<LowerThirdBgMode>('green');
  const [capturingKey, setCapturingKey] = useState<keyof Omit<ShortcutPreferences, 'enabled'> | null>(
    null
  );

  const startCountdown = (minutes: number) => {
    const secs = Math.max(10, Math.round(minutes * 60));
    onUpdateCountdown({
      ...countdown,
      active: true,
      durationSeconds: secs,
      endsAt: Date.now() + secs * 1000,
    });
  };

  const sendStageAlert = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    onUpdateStageAlert({
      text: clean,
      active: true,
      durationSeconds: alertDuration,
      expiresAt: alertDuration > 0 ? Date.now() + alertDuration * 1000 : null,
    });
  };

  const handlePickAudio = async () => {
    const picked = await sanctuaryBridge.pickAudioFile();
    if (!picked) return;
    onUpdateCountdown({
      ...countdown,
      audioUrl: picked.mediaUrl,
      audioFileName: picked.fileName,
    });
  };

  const handleAddTextAnnouncement = () => {
    const cleanTitle = annTitle.trim();
    if (!cleanTitle) return;
    const nextSlide: AnnouncementSlide = {
      id: `ann-${Date.now()}`,
      title: cleanTitle,
      body: annBody.trim() || undefined,
    };
    onUpdateAnnouncementLoop({
      ...announcementLoop,
      slides: [...announcementLoop.slides, nextSlide],
    });
    setAnnTitle('');
    setAnnBody('');
  };

  const handleAddPhotoAnnouncement = async () => {
    const picked = await sanctuaryBridge.pickImageFile();
    if (!picked) return;
    const cleanName = picked.fileName.replace(/\.[^.]+$/, '');
    const nextSlide: AnnouncementSlide = {
      id: `ann-img-${Date.now()}`,
      title: cleanName,
      imageUrl: picked.mediaUrl,
      fileName: picked.fileName,
    };
    onUpdateAnnouncementLoop({
      ...announcementLoop,
      slides: [...announcementLoop.slides, nextSlide],
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card--tools"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="church-tools-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="church-tools-title" className="gallery-title">
              Service Tools &amp; Shortcuts
            </h2>
            <p className="modal-subtitle">
              Countdown timer, announcements loop, private Monitor alerts, livestream setup, and
              customizable keyboard shortcuts.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close tools">
            <X size={18} />
          </button>
        </div>

        <div className="tools-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'countdown'}
            className={`tools-tab ${tab === 'countdown' ? 'active' : ''}`}
            onClick={() => setTab('countdown')}
          >
            <Clock size={14} />
            <span>Countdown</span>
            {countdown.active && <span className="tools-live-dot" />}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'announcements'}
            className={`tools-tab ${tab === 'announcements' ? 'active' : ''}`}
            onClick={() => setTab('announcements')}
          >
            <Tv size={14} />
            <span>Announcements ({announcementLoop.slides.length})</span>
            {announcementLoop.active && <span className="tools-live-dot" />}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'covenant'}
            className={`tools-tab ${tab === 'covenant' ? 'active' : ''}`}
            onClick={() => setTab('covenant')}
          >
            <BookOpen size={14} />
            <span>Covenant</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'alert'}
            className={`tools-tab ${tab === 'alert' ? 'active' : ''}`}
            onClick={() => setTab('alert')}
          >
            <Bell size={14} />
            <span>Stage Alert</span>
            {stageAlert?.active && <span className="tools-live-dot" />}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'livestream'}
            className={`tools-tab ${tab === 'livestream' ? 'active' : ''}`}
            onClick={() => setTab('livestream')}
          >
            <Radio size={14} />
            <span>Livestream</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'shortcuts'}
            className={`tools-tab ${tab === 'shortcuts' ? 'active' : ''}`}
            onClick={() => setTab('shortcuts')}
          >
            <Keyboard size={14} />
            <span>Shortcuts</span>
          </button>
        </div>

        <div className="tools-body">
          {tab === 'countdown' && (
            <div className="tools-section">
              <div className="assignment-grid">
                <label className="field">
                  <span className="field-label">Countdown Heading</span>
                  <input
                    type="text"
                    className="text-input"
                    value={countdown.label}
                    onChange={(e) =>
                      onUpdateCountdown({ ...countdown, label: e.target.value })
                    }
                    placeholder="Service Begins In"
                  />
                </label>

                <label className="field">
                  <span className="field-label">Custom Minutes</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      className="text-input"
                      value={customMins}
                      onChange={(e) =>
                        setCustomMins(Math.max(1, Math.min(120, Number(e.target.value) || 5)))
                      }
                    />
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={() => startCountdown(customMins)}
                    >
                      <Play size={13} />
                      Start
                    </button>
                  </div>
                </label>
              </div>

              <div className="tools-quick-row">
                <span className="field-label">Quick Presets:</span>
                {[3, 5, 10, 15].map((m) => (
                  <button
                    key={m}
                    type="button"
                    className="btn btn--secondary btn--xs"
                    onClick={() => {
                      setCustomMins(m);
                      startCountdown(m);
                    }}
                  >
                    {m} min
                  </button>
                ))}
                {countdown.active && (
                  <button
                    type="button"
                    className="btn btn--danger btn--xs"
                    onClick={() =>
                      onUpdateCountdown({ ...countdown, active: false, endsAt: null })
                    }
                  >
                    <Square size={12} />
                    Stop Countdown
                  </button>
                )}
              </div>

              <label className="scanner-mini-check">
                <input
                  type="checkbox"
                  checked={countdown.showChurchLogo}
                  onChange={(e) =>
                    onUpdateCountdown({ ...countdown, showChurchLogo: e.target.checked })
                  }
                />
                Show Church Logo / Church Name above countdown digits
              </label>

              <div className="tools-audio-box">
                <div className="tools-audio-info">
                  <Music size={14} />
                  <span>
                    {countdown.audioFileName
                      ? `Background Music: ${countdown.audioFileName} (auto-fades out when service starts)`
                      : 'Optional Background Music (.mp3 / .wav / .m4a) — fades out smoothly when timer ends'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn--secondary btn--xs"
                    onClick={() => void handlePickAudio()}
                  >
                    {countdown.audioFileName ? 'Change Music' : 'Choose Music'}
                  </button>
                  {countdown.audioUrl && (
                    <button
                      type="button"
                      className="btn btn--danger btn--xs"
                      onClick={() =>
                        onUpdateCountdown({
                          ...countdown,
                          audioUrl: undefined,
                          audioFileName: undefined,
                        })
                      }
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'announcements' && (
            <div className="tools-section">
              <div className="tools-quick-row">
                <span className="field-label">Auto-Advance Interval:</span>
                {[5, 8, 10, 15].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    className={`target-chip ${
                      announcementLoop.intervalSeconds === sec ? 'target-chip--active' : ''
                    }`}
                    onClick={() =>
                      onUpdateAnnouncementLoop({ ...announcementLoop, intervalSeconds: sec })
                    }
                  >
                    {sec}s
                  </button>
                ))}
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                  {announcementLoop.active ? (
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      onClick={() =>
                        onUpdateAnnouncementLoop({ ...announcementLoop, active: false })
                      }
                    >
                      <Square size={12} />
                      Stop Loop
                      {shortcuts.enabled && shortcuts.announcements && (
                        <kbd style={{ marginLeft: 4 }}>{shortcuts.announcements}</kbd>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      disabled={announcementLoop.slides.length === 0}
                      onClick={() =>
                        onUpdateAnnouncementLoop({
                          ...announcementLoop,
                          active: true,
                          currentIndex: 0,
                        })
                      }
                    >
                      <Play size={12} />
                      Start Loop on TV
                      {shortcuts.enabled && shortcuts.announcements && (
                        <kbd style={{ marginLeft: 4 }}>{shortcuts.announcements}</kbd>
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div className="tools-ann-add-box">
                <div className="assignment-grid">
                  <label className="field">
                    <span className="field-label">Announcement Title</span>
                    <input
                      type="text"
                      className="text-input"
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="e.g. Wednesday Prayer Meeting · 7:00 PM"
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Details (optional)</span>
                    <input
                      type="text"
                      className="text-input"
                      value={annBody}
                      onChange={(e) => setAnnBody(e.target.value)}
                      placeholder="e.g. Fellowship Hall — All are welcome!"
                    />
                  </label>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn--secondary btn--xs"
                    disabled={!annTitle.trim()}
                    onClick={handleAddTextAnnouncement}
                  >
                    <Plus size={12} />
                    Add Text Slide
                  </button>
                  <button
                    type="button"
                    className="btn btn--secondary btn--xs"
                    onClick={() => void handleAddPhotoAnnouncement()}
                  >
                    <ImageIcon size={12} />
                    Add Photo Slide (.png / .jpg)
                  </button>
                </div>
              </div>

              {announcementLoop.slides.length === 0 ? (
                <div className="resource-drawer-empty">
                  Add announcement slides or church event photos above, then click{' '}
                  <strong>Start Loop on TV</strong> (or press{' '}
                  <strong>{shortcuts.announcements || 'A'}</strong> anytime) to rotate them
                  seamlessly before or after service.
                </div>
              ) : (
                <div className="tools-ann-list">
                  {announcementLoop.slides.map((sl, idx) => (
                    <div key={sl.id} className="tools-ann-row">
                      <span className="tools-ann-num">{idx + 1}</span>
                      <div className="tools-ann-meta">
                        <strong>{sl.title}</strong>
                        <small>{sl.imageUrl ? `Photo: ${sl.fileName}` : sl.body || 'Text slide'}</small>
                      </div>
                      <button
                        type="button"
                        className="icon-btn icon-btn--danger"
                        onClick={() => {
                          const remaining = announcementLoop.slides.filter((s) => s.id !== sl.id);
                          onUpdateAnnouncementLoop({
                            ...announcementLoop,
                            slides: remaining,
                            active: remaining.length > 0 ? announcementLoop.active : false,
                            currentIndex: 0,
                          });
                        }}
                        aria-label={`Remove ${sl.title}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'covenant' && (
            <div className="tools-section">
              <p className="services-template-desc">
                Ready whenever you need it (e.g., Communion Sunday) without cluttering your weekly
                Service Order. Press{' '}
                <strong>{shortcuts.enabled && shortcuts.covenant ? shortcuts.covenant : 'V'}</strong>{' '}
                anytime or click <strong>Edit</strong> on any box below to edit the text directly.
              </p>

              <div className="tools-quick-row">
                <button
                  type="button"
                  className="btn btn--live-send btn--sm"
                  onClick={() => {
                    onLaunchCovenant('live');
                    onClose();
                  }}
                >
                  <Radio size={13} />
                  Live Now
                  {shortcuts.enabled && shortcuts.covenant && (
                    <kbd style={{ marginLeft: 5 }}>{shortcuts.covenant}</kbd>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => {
                    onLaunchCovenant('add');
                    onClose();
                  }}
                >
                  <Plus size={13} />
                  Add to Service Order
                </button>
                {covenantCustomized && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--xs"
                    style={{ marginLeft: 'auto' }}
                    onClick={() => {
                      resetChurchCovenantSlides();
                      const defaults = getDefaultChurchCovenantSlides(churchName);
                      setCovenantSlides(defaults);
                      setCovenantCustomized(false);
                      setEditingCovenantId(null);
                      onSyncCovenantSlides?.(defaults);
                    }}
                  >
                    <RotateCcw size={12} />
                    Reset Default
                  </button>
                )}
              </div>

              <div className="bible-slides-list">
                {covenantSlides.map((sl) => {
                  const isEditing = editingCovenantId === sl.id;
                  return (
                    <div key={sl.id} className="bible-slide-preview-card">
                      <div className="bible-slide-preview-head">
                        <span className="slide-card-label">{sl.label}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {sl.isTitleSlide && <span className="meta-pill">Title Cover</span>}
                          {!isEditing && (
                            <button
                              type="button"
                              className="btn btn--secondary btn--xs"
                              onClick={() => {
                                setEditingCovenantId(sl.id);
                                setCovDraftLabel(sl.label);
                                setCovDraftHeading(sl.heading ?? '');
                                setCovDraftBody(sl.lines.join('\n'));
                              }}
                            >
                              <Pencil size={11} />
                              Edit
                            </button>
                          )}
                        </div>
                      </div>

                      {isEditing ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <input
                              type="text"
                              className="text-input"
                              style={{ width: 120, fontSize: 12 }}
                              value={covDraftLabel}
                              onChange={(e) => setCovDraftLabel(e.target.value)}
                              placeholder="Part label"
                              aria-label="Slide label"
                            />
                            {sl.isTitleSlide && (
                              <input
                                type="text"
                                className="text-input"
                                style={{ flex: 1, fontSize: 12 }}
                                value={covDraftHeading}
                                onChange={(e) => setCovDraftHeading(e.target.value)}
                                placeholder="Slide title"
                                aria-label="Slide title"
                              />
                            )}
                          </div>
                          <textarea
                            className="text-input"
                            rows={sl.isTitleSlide ? 2 : 4}
                            style={{ width: '100%', fontSize: 12.5, lineHeight: 1.5, resize: 'vertical', padding: '8px 10px' }}
                            value={covDraftBody}
                            onChange={(e) => setCovDraftBody(e.target.value)}
                            placeholder="Type covenant lines (one line per row)..."
                            autoFocus
                          />
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              className="btn btn--secondary btn--xs"
                              onClick={() => setEditingCovenantId(null)}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              className="btn btn--primary btn--xs"
                              onClick={() => {
                                const cleanedLines = covDraftBody
                                  .split(/\r?\n/)
                                  .map((l) => l.trim())
                                  .filter(Boolean);
                                const updated = covenantSlides.map((item) =>
                                  item.id === sl.id
                                    ? {
                                        ...item,
                                        label: covDraftLabel.trim() || item.label,
                                        heading: sl.isTitleSlide
                                          ? covDraftHeading.trim() || item.heading
                                          : item.heading,
                                        lines: cleanedLines.length > 0 ? cleanedLines : [''],
                                      }
                                    : item
                                );
                                setCovenantSlides(updated);
                                saveChurchCovenantSlides(updated);
                                setCovenantCustomized(true);
                                setEditingCovenantId(null);
                                onSyncCovenantSlides?.(updated);
                              }}
                            >
                              <Check size={12} />
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="bible-slide-preview-lines">
                          {sl.heading && sl.isTitleSlide && <strong>{sl.heading}</strong>}
                          {sl.lines.map((line, i) => (
                            <p key={i}>{line}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'alert' && (
            <div className="tools-section">
              <p className="services-template-desc">
                Send a silent alert banner to the <strong>Monitor ONLY</strong> (never shown on
                the Congregation TV). Automatically hides after your chosen timer, or clear it
                manually anytime.
              </p>

              <div className="tools-quick-row">
                <span className="field-label">Auto-Hide Timer:</span>
                {[
                  { sec: 5, label: '5 sec (Default)' },
                  { sec: 10, label: '10 sec' },
                  { sec: 15, label: '15 sec' },
                  { sec: 30, label: '30 sec' },
                  { sec: 0, label: 'Manual (Stay until cleared)' },
                ].map((opt) => (
                  <button
                    key={opt.sec}
                    type="button"
                    className={`target-chip ${
                      alertDuration === opt.sec ? 'target-chip--active' : ''
                    }`}
                    onClick={() => setAlertDuration(opt.sec)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="field">
                <span className="field-label">Private Monitor Message</span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    className="text-input"
                    autoFocus={tab === 'alert'}
                    value={alertDraft}
                    onChange={(e) => setAlertDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && alertDraft.trim()) {
                        sendStageAlert(alertDraft);
                      }
                    }}
                    placeholder="e.g. Mic 2 battery low — 5 minutes left"
                  />
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    disabled={!alertDraft.trim()}
                    onClick={() => sendStageAlert(alertDraft)}
                  >
                    Send to Monitor
                  </button>
                  {stageAlert?.active && (
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      onClick={() => {
                        onUpdateStageAlert(null);
                        setAlertDraft('');
                      }}
                    >
                      Clear Now
                    </button>
                  )}
                </div>
              </div>

              <div className="tools-quick-row">
                <span className="field-label">Quick Presets (1-Click Send):</span>
                {ALERT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="btn btn--secondary btn--xs"
                    onClick={() => {
                      setAlertDraft(preset);
                      sendStageAlert(preset);
                    }}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'livestream' && (
            <div className="tools-section">
              <p className="services-template-desc">
                Show live song lyrics and Bible verses as a clean broadcast bar at the bottom of
                your <strong>Facebook Live</strong> or <strong>YouTube Live</strong> camera feed.
              </p>

              <div className="tools-livestream-steps">
                <div className="tools-step-item">
                  <span className="tools-ann-num">1</span>
                  <div>
                    <strong>Open the Lower-Third Window below</strong>
                    <small>
                      Keep <strong>Chroma Green</strong> selected (recommended for OBS Studio,
                      vMix, and StreamYard).
                    </small>
                  </div>
                </div>
                <div className="tools-step-item">
                  <span className="tools-ann-num">2</span>
                  <div>
                    <strong>Add it to OBS Studio (connected to Facebook / YouTube Live)</strong>
                    <small>
                      In OBS → <strong>Sources</strong> → click <strong>+</strong> →{' '}
                      <strong>Window Capture</strong> → choose{' '}
                      <code>Sanctuary — Livestream Lower-Third</code>.
                    </small>
                  </div>
                </div>
                <div className="tools-step-item">
                  <span className="tools-ann-num">3</span>
                  <div>
                    <strong>Remove the green background in 1 click</strong>
                    <small>
                      Right-click the Window Capture source → <strong>Filters</strong> →{' '}
                      <strong>+</strong> → <strong>Chroma Key</strong> (Key Color: Green). Your
                      lyrics &amp; verses now float cleanly over your live church camera!
                    </small>
                  </div>
                </div>
              </div>

              <div className="tools-quick-row">
                <span className="field-label">Background Key:</span>
                {(
                  [
                    { id: 'green', label: 'Chroma Green (Recommended)' },
                    { id: 'blue', label: 'Chroma Blue' },
                    { id: 'transparent', label: 'Transparent' },
                  ] as Array<{ id: LowerThirdBgMode; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`target-chip ${lowerThirdBg === opt.id ? 'target-chip--active' : ''}`}
                    onClick={() => setLowerThirdBg(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => void sanctuaryBridge.openLowerThirdWindow(lowerThirdBg)}
                >
                  <Radio size={14} />
                  Open Livestream Lower-Third Window
                </button>
              </div>
            </div>
          )}

          {tab === 'shortcuts' && (
            <div className="tools-section">
              <div className="tools-shortcuts-header">
                <label className="scanner-mini-check" style={{ fontSize: 13, fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={shortcuts.enabled}
                    onChange={(e) =>
                      onUpdateShortcuts({ ...shortcuts, enabled: e.target.checked })
                    }
                  />
                  Enable Single-Key Operator Shortcuts
                </label>
                <button
                  type="button"
                  className="btn btn--secondary btn--xs"
                  onClick={() => {
                    setCapturingKey(null);
                    onUpdateShortcuts(DEFAULT_SHORTCUTS);
                  }}
                >
                  <RotateCcw size={12} />
                  Reset Defaults
                </button>
              </div>

              <p className="services-template-desc">
                Click any key button below and press a new letter to customize it (or press{' '}
                <strong>Backspace</strong> to turn off that shortcut). Uncheck above to turn off
                all single-key shortcuts.
              </p>

              <div className="tools-shortcuts-list">
                {SHORTCUT_FIELDS.map((field) => {
                  const isCapturing = capturingKey === field.key;
                  const val = shortcuts[field.key];
                  return (
                    <div key={field.key} className="tools-shortcut-row">
                      <div className="tools-ann-meta">
                        <strong>{field.label}</strong>
                        <small>{field.desc}</small>
                      </div>
                      <button
                        type="button"
                        className={`shortcut-key-btn ${isCapturing ? 'capturing' : ''}`}
                        disabled={!shortcuts.enabled}
                        onClick={() => setCapturingKey(isCapturing ? null : field.key)}
                        onKeyDown={(e) => {
                          if (!isCapturing) return;
                          e.preventDefault();
                          e.stopPropagation();
                          if (e.key === 'Escape') {
                            setCapturingKey(null);
                            return;
                          }
                          if (e.key === 'Backspace' || e.key === 'Delete') {
                            onUpdateShortcuts({ ...shortcuts, [field.key]: '' });
                            setCapturingKey(null);
                            return;
                          }
                          if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                            onUpdateShortcuts({
                              ...shortcuts,
                              [field.key]: e.key.toUpperCase(),
                            });
                            setCapturingKey(null);
                          }
                        }}
                      >
                        {isCapturing ? 'Press a key...' : val || 'Off'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="tools-nav-guide">
                <span className="field-label">Standard Presentation Navigation (Always Ready):</span>
                <div className="tools-nav-chips">
                  <span><kbd>→</kbd> / <kbd>PgDn</kbd> Next Slide</span>
                  <span><kbd>←</kbd> / <kbd>PgUp</kbd> Previous Slide</span>
                  <span><kbd>Space</kbd> Play / Pause</span>
                  <span><kbd>Enter</kbd> Send Live</span>
                  <span><kbd>Ctrl+F</kbd> Quick Search</span>
                  <span><kbd>Ctrl++</kbd> / <kbd>Ctrl+-</kbd> Live Text Size</span>
                  <span><kbd>Ctrl+0</kbd> Reset Text Size</span>
                  <span><kbd>Ctrl+↑</kbd> / <kbd>Ctrl+↓</kbd> Volume</span>
                  <span><kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Y</kbd> Undo / Redo</span>
                  <span><kbd>Esc</kbd> Close Modal</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
