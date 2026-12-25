import React, { useState } from 'react';
import {
  Bell,
  Clock,
  Image as ImageIcon,
  Music,
  Play,
  Plus,
  Radio,
  Square,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import { sanctuaryBridge } from '../lib/bridge';
import {
  AnnouncementLoopState,
  AnnouncementSlide,
  CountdownState,
  LowerThirdBgMode,
  StageAlertState,
} from '../types/presentation';

export type ChurchToolTab = 'countdown' | 'announcements' | 'alert' | 'livestream';

interface ChurchToolsModalProps {
  initialTab?: ChurchToolTab;
  countdown: CountdownState;
  announcementLoop: AnnouncementLoopState;
  stageAlert: StageAlertState | null;
  onUpdateCountdown: (next: CountdownState) => void;
  onUpdateAnnouncementLoop: (next: AnnouncementLoopState) => void;
  onUpdateStageAlert: (next: StageAlertState | null) => void;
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

export const ChurchToolsModal: React.FC<ChurchToolsModalProps> = ({
  initialTab = 'countdown',
  countdown,
  announcementLoop,
  stageAlert,
  onUpdateCountdown,
  onUpdateAnnouncementLoop,
  onUpdateStageAlert,
  onClose,
}) => {
  const [tab, setTab] = useState<ChurchToolTab>(initialTab);
  const [customMins, setCustomMins] = useState(() =>
    Math.max(1, Math.round((countdown.durationSeconds || 300) / 60))
  );
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [alertDraft, setAlertDraft] = useState(stageAlert?.text ?? '');
  const [lowerThirdBg, setLowerThirdBg] = useState<LowerThirdBgMode>('green');

  const startCountdown = (minutes: number) => {
    const secs = Math.max(10, Math.round(minutes * 60));
    onUpdateCountdown({
      ...countdown,
      active: true,
      durationSeconds: secs,
      endsAt: Date.now() + secs * 1000,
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
              Service Tools
            </h2>
            <p className="modal-subtitle">
              Pre-service countdown, announcements loop, private Monitor alerts, and livestream
              lower-thirds.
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
                  <strong>Start Loop on TV</strong> to rotate them seamlessly before or after
                  service.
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

          {tab === 'alert' && (
            <div className="tools-section">
              <p className="services-template-desc">
                Send a silent alert banner to the <strong>Monitor ONLY</strong> (never shown on
                the Congregation TV). Great for alerting the worship leader, choir, or pastor.
              </p>

              <div className="field">
                <span className="field-label">Private Monitor Message</span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    className="text-input"
                    value={alertDraft}
                    onChange={(e) => setAlertDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && alertDraft.trim()) {
                        onUpdateStageAlert({ text: alertDraft.trim(), active: true });
                      }
                    }}
                    placeholder="e.g. Mic 2 battery low — 5 minutes left"
                  />
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    disabled={!alertDraft.trim()}
                    onClick={() =>
                      onUpdateStageAlert({ text: alertDraft.trim(), active: true })
                    }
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
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="tools-quick-row">
                <span className="field-label">Quick Presets:</span>
                {ALERT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="btn btn--secondary btn--xs"
                    onClick={() => {
                      setAlertDraft(preset);
                      onUpdateStageAlert({ text: preset, active: true });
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
                Open a clean broadcast <strong>Lower-Third</strong> window synced live with your TV
                lyrics and Bible verses. Capture it in <strong>OBS Studio, vMix, StreamYard,</strong>{' '}
                or Facebook/YouTube Live using a Chroma Key filter.
              </p>

              <div className="tools-quick-row">
                <span className="field-label">Background Key:</span>
                {(
                  [
                    { id: 'green', label: 'Chroma Green (#00B140)' },
                    { id: 'blue', label: 'Chroma Blue (#0047BB)' },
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
