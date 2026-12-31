import React, { useCallback, useEffect, useState } from 'react';
import {
  AppWindow,
  Check,
  Monitor,
  MonitorUp,
  RefreshCw,
  Scissors,
  Square,
  Tv,
  X,
} from 'lucide-react';
import { sanctuaryBridge } from '../lib/bridge';
import { DesktopCaptureSource, ScreenShareState } from '../types/presentation';

interface ScreenShareModalProps {
  screenShare: ScreenShareState;
  isElectron: boolean;
  onStartShare: (next: ScreenShareState) => void;
  onUpdateShare: (patch: Partial<ScreenShareState>) => void;
  onStopShare: () => void;
  onClose: () => void;
}

export const ScreenShareModal: React.FC<ScreenShareModalProps> = ({
  screenShare,
  isElectron,
  onStartShare,
  onUpdateShare,
  onStopShare,
  onClose,
}) => {
  const [sources, setSources] = useState<DesktopCaptureSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<'window' | 'screen'>('window');
  const [target, setTarget] = useState<'tv' | 'both'>(screenShare.target);
  const [hideBrowserBar, setHideBrowserBar] = useState<boolean>(screenShare.cropTopPct > 0);

  const loadSources = useCallback(async () => {
    if (!isElectron) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await sanctuaryBridge.listCaptureSources();
      setSources(list);
      const hasWindows = list.some((s) => s.kind === 'window');
      if (!hasWindows && list.some((s) => s.kind === 'screen')) {
        setFilterTab('screen');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not list open windows. Make sure Sanctuary has screen capture permission.'
      );
    } finally {
      setLoading(false);
    }
  }, [isElectron]);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  const windows = sources.filter((s) => s.kind === 'window');
  const screens = sources.filter((s) => s.kind === 'screen');
  const visibleSources = filterTab === 'window' ? windows : screens;

  const handleSelectSource = (src: DesktopCaptureSource) => {
    onStartShare({
      active: true,
      sourceId: src.id,
      sourceName: src.name,
      sourceKind: src.kind,
      target,
      cropTopPct: hideBrowserBar ? 11 : 0,
    });
    onClose();
  };

  const handleToggleTarget = (nextTarget: 'tv' | 'both') => {
    setTarget(nextTarget);
    if (screenShare.active) {
      onUpdateShare({ target: nextTarget });
    }
  };

  const handleToggleCrop = () => {
    const next = !hideBrowserBar;
    setHideBrowserBar(next);
    if (screenShare.active) {
      onUpdateShare({ cropTopPct: next ? 11 : 0 });
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card--wide screen-share-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="screen-share-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="screen-share-title">Share Window or Screen</h2>
            <p className="modal-subtitle">
              Mirror Chrome, YouTube, Canva, Zoom, or any open window directly onto the church TV
              — while Black (B) and Logo (L) stay ready.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {!isElectron && (
            <div className="info-banner">
              Window &amp; screen sharing requires the Sanctuary desktop app (Electron).
            </div>
          )}

          {screenShare.active && (
            <div className="screen-share-live-banner">
              <div className="screen-share-live-info">
                <span className="screen-share-live-dot" />
                <div>
                  <strong>Currently Sharing: {screenShare.sourceName}</strong>
                  <small>
                    Showing on {screenShare.target === 'both' ? 'TV & Choir Monitor' : 'TV Only'}
                    {screenShare.cropTopPct > 0 ? ' · Browser bar hidden' : ''}
                  </small>
                </div>
              </div>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                onClick={() => {
                  onStopShare();
                  onClose();
                }}
              >
                <Square size={12} />
                Stop Sharing
              </button>
            </div>
          )}

          {/* Output routing & crop controls */}
          <div className="screen-share-controls-row">
            <div className="screen-share-control-group">
              <span className="screen-share-control-label">Send to:</span>
              <div className="screen-share-segmented">
                <button
                  type="button"
                  className={`screen-share-seg-btn ${target === 'tv' ? 'screen-share-seg-btn--active' : ''}`}
                  onClick={() => handleToggleTarget('tv')}
                >
                  <Tv size={13} />
                  TV Only
                </button>
                <button
                  type="button"
                  className={`screen-share-seg-btn ${target === 'both' ? 'screen-share-seg-btn--active' : ''}`}
                  onClick={() => handleToggleTarget('both')}
                >
                  <Monitor size={13} />
                  TV + Monitor
                </button>
              </div>
            </div>

            <button
              type="button"
              className={`screen-share-crop-toggle ${hideBrowserBar ? 'screen-share-crop-toggle--active' : ''}`}
              onClick={handleToggleCrop}
              title="Trim the top 11% of the captured window to hide Chrome tabs and address bar"
            >
              <Scissors size={13} />
              <span>Hide Browser Bar</span>
              {hideBrowserBar && <Check size={13} />}
            </button>
          </div>

          {/* Tabs + Refresh */}
          <div className="screen-share-tabs-row">
            <div className="screen-share-tabs">
              <button
                type="button"
                className={`screen-share-tab ${filterTab === 'window' ? 'screen-share-tab--active' : ''}`}
                onClick={() => setFilterTab('window')}
              >
                <AppWindow size={14} />
                <span>Open Windows ({windows.length})</span>
              </button>
              <button
                type="button"
                className={`screen-share-tab ${filterTab === 'screen' ? 'screen-share-tab--active' : ''}`}
                onClick={() => setFilterTab('screen')}
              >
                <MonitorUp size={14} />
                <span>Entire Screens ({screens.length})</span>
              </button>
            </div>

            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => void loadSources()}
              disabled={loading || !isElectron}
            >
              <RefreshCw size={13} className={loading ? 'spin' : ''} />
              Refresh
            </button>
          </div>

          {error && <div className="info-banner">{error}</div>}

          {loading ? (
            <div className="screen-share-empty">Loading open windows and screens…</div>
          ) : visibleSources.length === 0 ? (
            <div className="screen-share-empty">
              {filterTab === 'window'
                ? 'No open windows found. Open Chrome or another app, then click Refresh.'
                : 'No screens available to capture.'}
            </div>
          ) : (
            <div className="screen-share-grid">
              {visibleSources.map((src) => {
                const isSelected = screenShare.active && screenShare.sourceId === src.id;
                return (
                  <button
                    key={src.id}
                    type="button"
                    className={`screen-share-card ${isSelected ? 'screen-share-card--active' : ''}`}
                    onClick={() => handleSelectSource(src)}
                  >
                    <div className="screen-share-thumb-wrap">
                      <img
                        src={src.thumbnailDataUrl}
                        alt={src.name}
                        className="screen-share-thumb"
                      />
                      {isSelected && <span className="screen-share-live-pill">LIVE</span>}
                    </div>
                    <div className="screen-share-card-footer">
                      {src.appIconDataUrl ? (
                        <img src={src.appIconDataUrl} alt="" className="screen-share-app-icon" />
                      ) : src.kind === 'screen' ? (
                        <Monitor size={14} className="screen-share-fallback-icon" />
                      ) : (
                        <AppWindow size={14} className="screen-share-fallback-icon" />
                      )}
                      <span className="screen-share-card-name" title={src.name}>
                        {src.name}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <p className="screen-share-tip">
            Tip: To share a single Chrome tab cleanly, drag that tab into its own Chrome window,
            click <strong>Refresh</strong>, and enable <strong>Hide Browser Bar</strong>.
          </p>
        </div>
      </div>
    </div>
  );
};
