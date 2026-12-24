import React from 'react';
import { ArrowLeftRight, Eye, Image as ImageIcon, Monitor, Trash2, Tv, X } from 'lucide-react';
import { THEME_BY_ID } from '../data/themes';
import {
  DisplayAssignments,
  DisplayStatus,
  LogoDisplayMode,
  ThemeId,
} from '../types/presentation';

interface DisplaySettingsModalProps {
  status: DisplayStatus;
  themeId: ThemeId;
  churchName: string;
  logoImageUrl: string | null;
  logoImageName: string | null;
  logoDisplayMode: LogoDisplayMode;
  useLogoOnProgramCards: boolean;
  onChangeChurchName: (name: string) => void;
  onPickLogoImage: () => void;
  onRemoveLogoImage: () => void;
  onChangeLogoDisplayMode: (mode: LogoDisplayMode) => void;
  onToggleLogoOnProgramCards: (enabled: boolean) => void;
  onUpdateAssignments: (partial: Partial<DisplayAssignments>) => void;
  onSwapDisplays: () => void;
  onIdentifyDisplays: () => void;
  onClose: () => void;
}

export const DisplaySettingsModal: React.FC<DisplaySettingsModalProps> = ({
  status,
  themeId,
  churchName,
  logoImageUrl,
  logoImageName,
  logoDisplayMode,
  useLogoOnProgramCards,
  onChangeChurchName,
  onPickLogoImage,
  onRemoveLogoImage,
  onChangeLogoDisplayMode,
  onToggleLogoOnProgramCards,
  onUpdateAssignments,
  onSwapDisplays,
  onIdentifyDisplays,
  onClose,
}) => {
  const { displays, assignments, isElectron } = status;
  const theme = THEME_BY_ID[themeId];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card--wide"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="display-settings-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="display-settings-title">Screens &amp; Logo Settings</h2>
            <p className="modal-subtitle">
              Assign displays for the congregation TV and choir monitor, and customize your church
              logo screen.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {!isElectron && (
            <div className="info-banner">
              Running in browser preview mode with simulated displays. Launch via Electron (
              <code>npm run dev</code>) to detect and drive real physical monitors fullscreen.
            </div>
          )}

          {/* Church Logo & Name Section */}
          <div className="settings-section">
            <h3>Logo Screen &amp; Church Branding</h3>

            <div className="logo-settings-grid">
              <div className="logo-settings-controls">
                <label className="field">
                  <span className="field-label">Church Name (shown when LOGO is active)</span>
                  <input
                    type="text"
                    className="text-input"
                    value={churchName}
                    onChange={(e) => onChangeChurchName(e.target.value)}
                    placeholder="e.g. Redeemed Community Baptist Church"
                  />
                </label>

                <div className="field">
                  <span className="field-label">Church Logo Picture (PNG, JPG, WEBP, SVG)</span>
                  <div className="logo-picker-row">
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={onPickLogoImage}
                    >
                      <ImageIcon size={14} />
                      {logoImageUrl ? 'Change Picture' : 'Choose Logo Picture'}
                    </button>
                    {logoImageUrl && (
                      <button
                        type="button"
                        className="btn btn--danger btn--sm"
                        onClick={onRemoveLogoImage}
                      >
                        <Trash2 size={13} />
                        Remove
                      </button>
                    )}
                    {logoImageName && (
                      <span className="logo-file-name" title={logoImageName}>
                        {logoImageName}
                      </span>
                    )}
                  </div>
                </div>

                {logoImageUrl && (
                  <>
                    <div className="field">
                      <span className="field-label">Logo Display Style</span>
                      <div className="logo-style-segmented">
                        <button
                          type="button"
                          className={`target-chip ${
                            logoDisplayMode === 'emblem' ? 'target-chip--active' : ''
                          }`}
                          onClick={() => onChangeLogoDisplayMode('emblem')}
                        >
                          Emblem + Church Name
                        </button>
                        <button
                          type="button"
                          className={`target-chip ${
                            logoDisplayMode === 'fullscreen' ? 'target-chip--active' : ''
                          }`}
                          onClick={() => onChangeLogoDisplayMode('fullscreen')}
                        >
                          Full-Screen Picture
                        </button>
                      </div>
                    </div>

                    <label className="checkbox-row checkbox-row--compact">
                      <input
                        type="checkbox"
                        checked={useLogoOnProgramCards}
                        onChange={(e) => onToggleLogoOnProgramCards(e.target.checked)}
                      />
                      <span>
                        Also show logo picture on Program holding cards (e.g. Silent Meditation,
                        Opening Prayer)
                      </span>
                    </label>
                  </>
                )}
              </div>

              {/* Live miniature Logo Screen preview */}
              <div
                className="logo-live-preview-box"
                style={{
                  background: theme.backgroundCss,
                  color: theme.textColor,
                  borderColor: theme.accentColor,
                }}
              >
                {logoImageUrl && logoDisplayMode === 'fullscreen' ? (
                  <img
                    src={logoImageUrl}
                    alt={churchName}
                    className="logo-live-preview-full"
                  />
                ) : (
                  <>
                    {logoImageUrl ? (
                      <img
                        src={logoImageUrl}
                        alt={churchName}
                        className="logo-live-preview-emblem"
                      />
                    ) : (
                      <svg width="26" height="34" viewBox="0 0 80 100" fill="none" aria-hidden="true">
                        <line
                          x1="40"
                          y1="8"
                          x2="40"
                          y2="92"
                          stroke={theme.accentColor}
                          strokeWidth="7"
                          strokeLinecap="round"
                        />
                        <line
                          x1="14"
                          y1="34"
                          x2="66"
                          y2="34"
                          stroke={theme.accentColor}
                          strokeWidth="7"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}
                    <div className="logo-live-preview-title">{churchName || 'Your Church Name'}</div>
                    <div
                      className="logo-live-preview-sub"
                      style={{ color: theme.mutedTextColor }}
                    >
                      Worship · Word · Fellowship
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Detected displays strip */}
          <div className="settings-section">
            <div className="settings-section-head">
              <h3>Detected Displays ({displays.length})</h3>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={onIdentifyDisplays}
                disabled={!isElectron}
                title={
                  isElectron
                    ? 'Flash display numbers on every connected screen'
                    : 'Available in Electron desktop mode'
                }
              >
                <Eye size={14} />
                Identify Screens
              </button>
            </div>

            <div className="display-cards-grid">
              {displays.map((d) => {
                const isTv = d.id === assignments.tvDisplayId;
                const isMon = d.id === assignments.monitorDisplayId;
                return (
                  <div
                    key={d.id}
                    className={`display-chip ${isTv ? 'display-chip--tv' : ''} ${
                      isMon ? 'display-chip--monitor' : ''
                    }`}
                  >
                    <div className="display-chip-index">{d.index}</div>
                    <div className="display-chip-info">
                      <div className="display-chip-name">{d.label}</div>
                      <div className="display-chip-res">
                        {d.bounds.width} × {d.bounds.height}
                        {d.scaleFactor !== 1 ? ` · ${Math.round(d.scaleFactor * 100)}%` : ''}
                      </div>
                      <div className="display-chip-role">
                        {isTv
                          ? 'Assigned: TV (Congregation)'
                          : isMon
                            ? 'Assigned: Monitor (Choir)'
                            : d.isPrimary
                              ? 'Operator Laptop'
                              : 'Unassigned'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Assignments & one-click swap */}
          <div className="settings-section">
            <div className="settings-section-head">
              <h3>Screen Assignment</h3>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={onSwapDisplays}
              >
                <ArrowLeftRight size={14} />
                Swap TV &amp; Monitor
              </button>
            </div>

            <div className="assignment-grid">
              <label className="field">
                <span className="field-label">
                  <Tv size={14} /> TV (Congregation)
                </span>
                <select
                  className="select-input"
                  value={assignments.tvDisplayId ?? ''}
                  onChange={(e) =>
                    onUpdateAssignments({
                      tvDisplayId: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                >
                  <option value="">None (Preview window only)</option>
                  {displays.map((d) => (
                    <option key={d.id} value={d.id}>
                      Display {d.index}: {d.label} ({d.bounds.width}×{d.bounds.height})
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span className="field-label">
                  <Monitor size={14} /> Monitor (Choir)
                </span>
                <select
                  className="select-input"
                  value={assignments.monitorDisplayId ?? ''}
                  onChange={(e) =>
                    onUpdateAssignments({
                      monitorDisplayId: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                >
                  <option value="">None (Preview window only)</option>
                  {displays.map((d) => (
                    <option key={d.id} value={d.id}>
                      Display {d.index}: {d.label} ({d.bounds.width}×{d.bounds.height})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={assignments.windowedPreview}
                onChange={(e) =>
                  onUpdateAssignments({ windowedPreview: e.target.checked })
                }
              />
              <span>
                <strong>Single-screen test mode (Windowed outputs)</strong> — open TV and Monitor
                as floating 16:9 windows on this screen instead of fullscreen on external displays.
              </span>
            </label>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
