import React, { useState } from 'react';
import {
  Cable,
  Check,
  Copy,
  Globe,
  KeyRound,
  Power,
  Radio,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Wifi,
  X,
} from 'lucide-react';
import { RemoteNetworkOption, RemoteServerStatus } from '../types/presentation';

interface PhoneRemoteModalProps {
  status: RemoteServerStatus | null;
  busy: boolean;
  onStart: () => void;
  onStop: () => void;
  onRefresh: () => void;
  onSelectAddress: (address: string) => void;
  onAllowFirewall: () => Promise<{ ok: boolean; message: string }>;
  onStartTunnel: () => Promise<void>;
  onStopTunnel: () => Promise<void>;
  onTogglePin: (requirePin: boolean) => void;
  onRegeneratePin: () => void;
  onClose: () => void;
}

function getNetworkKindLabel(kind: RemoteNetworkOption['kind']): string {
  switch (kind) {
    case 'usb':
      return 'USB Cable';
    case 'hotspot':
      return 'Hotspot';
    case 'wifi':
      return 'Wi-Fi';
    case 'ethernet':
      return 'Ethernet';
    default:
      return 'Network';
  }
}

export const PhoneRemoteModal: React.FC<PhoneRemoteModalProps> = ({
  status,
  busy,
  onStart,
  onStop,
  onRefresh,
  onSelectAddress,
  onAllowFirewall,
  onStartTunnel,
  onStopTunnel,
  onTogglePin,
  onRegeneratePin,
  onClose,
}) => {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [fwBusy, setFwBusy] = useState(false);
  const [tunnelBusy, setTunnelBusy] = useState(false);
  const [modeTab, setModeTab] = useState<'offline' | 'internet'>(() =>
    status?.tunnelStatus === 'active' ? 'internet' : 'offline'
  );
  const [fwFeedback, setFwFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const isRunning = Boolean(status?.running);
  const hasPublicLink = Boolean(status?.publicUrl && status?.tunnelStatus === 'active');
  const showingPublic = modeTab === 'internet' && hasPublicLink;
  const displayUrl = showingPublic ? status?.publicUrl ?? null : status?.primaryUrl ?? null;
  const activeQr = showingPublic ? status?.publicQrDataUrl ?? null : status?.qrDataUrl ?? null;

  const handleCopyUrl = async () => {
    const target = showingPublic
      ? status?.publicConnectUrl || status?.publicUrl
      : status?.connectUrl || status?.primaryUrl;
    if (!target) return;
    try {
      await navigator.clipboard.writeText(target);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleToggleTunnel = async () => {
    setTunnelBusy(true);
    try {
      if (hasPublicLink) {
        await onStopTunnel();
      } else {
        setModeTab('internet');
        await onStartTunnel();
      }
    } finally {
      setTunnelBusy(false);
    }
  };

  const handleAllowFirewall = async () => {
    setFwBusy(true);
    setFwFeedback(null);
    try {
      const res = await onAllowFirewall();
      setFwFeedback(res);
    } catch (err) {
      setFwFeedback({
        ok: false,
        message: err instanceof Error ? err.message : 'Could not update Windows Firewall.',
      });
    } finally {
      setFwBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card phone-remote-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="phone-remote-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="phone-remote-title" className="gallery-title">
              <Smartphone size={17} className="gallery-title-icon" />
              Phone Remote
            </h2>
            <p className="modal-subtitle">
              Pair the Sanctuary Remote mobile app or phone browser to control slides, audio, and stage alerts.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body phone-remote-body">
          {/* Clean, Minimal Status Strip */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'var(--bg-elevated)',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 999,
                  background: isRunning ? '#22c55e' : 'var(--text-muted)',
                  boxShadow: isRunning ? '0 0 8px rgba(34,197,94,0.55)' : 'none',
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                {isRunning
                  ? `Active · ${status?.connectedClients ?? 0} ${
                      status?.connectedClients === 1 ? 'phone' : 'phones'
                    } connected`
                  : 'Remote Server Off'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {isRunning && (
                <button
                  type="button"
                  className="btn btn--secondary btn--xs"
                  disabled={busy}
                  onClick={onRefresh}
                  title="Re-scan USB Tethering, Hotspot, and Wi-Fi connections"
                >
                  <RefreshCw size={12} />
                  Refresh
                </button>
              )}
              <button
                type="button"
                className={`btn btn--xs ${isRunning ? 'btn--secondary' : 'btn--primary'}`}
                disabled={busy}
                onClick={isRunning ? onStop : onStart}
              >
                <Power size={12} />
                {busy ? 'Please wait...' : isRunning ? 'Turn Off' : 'Turn On'}
              </button>
            </div>
          </div>

          {status?.error && (
            <div className="import-error-bar">
              <span>{status.error}</span>
            </div>
          )}

          {isRunning && status && (
            <div className="phone-remote-grid">
              {/* Left: Clean QR Code + 4-Digit PIN */}
              <div className="phone-remote-qr-box">
                {activeQr ? (
                  <img
                    src={activeQr}
                    alt="QR code to connect Sanctuary Phone Remote"
                    className="phone-remote-qr-img"
                  />
                ) : (
                  <div className="phone-remote-qr-placeholder">Generating QR...</div>
                )}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    gap: 6,
                    marginTop: 4,
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-elevated)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <KeyRound size={13} style={{ color: 'var(--accent)' }} />
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)' }}>
                      PIN
                    </span>
                    <strong
                      style={{
                        fontSize: 15,
                        letterSpacing: '0.18em',
                        color: status.requirePin ? 'var(--text-primary)' : 'var(--text-muted)',
                      }}
                    >
                      {status.requirePin ? status.pin : 'OFF'}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button
                      type="button"
                      className="btn btn--secondary btn--xs"
                      onClick={() => onTogglePin(!status.requirePin)}
                      title="Toggle PIN requirement"
                    >
                      {status.requirePin ? 'On' : 'Off'}
                    </button>
                    {status.requirePin && (
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={onRegeneratePin}
                        title="Generate new 4-digit PIN"
                        aria-label="Regenerate PIN"
                      >
                        <RefreshCw size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Clean Connection Mode Switcher */}
              <div className="phone-remote-details">
                <div className="bible-version-segmented" role="tablist" style={{ width: '100%' }}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modeTab === 'offline'}
                    className={`bible-seg-btn ${modeTab === 'offline' ? 'active' : ''}`}
                    style={{ flex: 1 }}
                    onClick={() => setModeTab('offline')}
                  >
                    <Wifi size={12} style={{ marginRight: 5 }} />
                    Offline (Local / USB)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modeTab === 'internet'}
                    className={`bible-seg-btn ${modeTab === 'internet' ? 'active' : ''}`}
                    style={{ flex: 1 }}
                    onClick={() => setModeTab('internet')}
                  >
                    <Globe size={12} style={{ marginRight: 5 }} />
                    Web Link (4G/5G)
                  </button>
                </div>

                {modeTab === 'offline' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="phone-remote-field">
                      <span className="field-label">
                        Detected Connections ({status.networks.length})
                      </span>
                      <div className="phone-remote-net-chips">
                        {status.networks.map((net) => {
                          const isSelected = net.address === status.selectedAddress;
                          return (
                            <button
                              key={net.address}
                              type="button"
                              className={`phone-remote-net-chip ${isSelected ? 'is-active' : ''}`}
                              onClick={() => onSelectAddress(net.address)}
                            >
                              {net.kind === 'usb' ? (
                                <Cable size={12} />
                              ) : net.kind === 'hotspot' ? (
                                <Radio size={12} />
                              ) : (
                                <Wifi size={12} />
                              )}
                              <span>
                                {getNetworkKindLabel(net.kind)} {net.address}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="phone-remote-field">
                      <span className="field-label">Local Address</span>
                      <div className="phone-remote-url-row">
                        <code className="phone-remote-url">{displayUrl ?? 'Not detected'}</code>
                        <button
                          type="button"
                          className="btn btn--secondary btn--xs"
                          onClick={() => void handleCopyUrl()}
                          disabled={!displayUrl}
                        >
                          {copiedUrl ? <Check size={12} /> : <Copy size={12} />}
                          {copiedUrl ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        paddingTop: 4,
                        borderTop: '1px solid var(--border)',
                      }}
                    >
                      <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        First time on Hotspot or Wi-Fi?
                      </span>
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        disabled={fwBusy}
                        onClick={() => void handleAllowFirewall()}
                      >
                        <ShieldCheck size={12} />
                        {fwBusy ? 'Allowing...' : 'Allow Firewall'}
                      </button>
                    </div>

                    {fwFeedback && (
                      <div
                        className={`phone-remote-fw-msg ${
                          fwFeedback.ok ? 'phone-remote-fw-msg--ok' : 'phone-remote-fw-msg--warn'
                        }`}
                      >
                        {fwFeedback.message}
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      Connect over any 4G/5G mobile data, hotspot, or separate Wi-Fi with zero firewall setup.
                    </p>

                    <button
                      type="button"
                      className={`btn btn--sm ${hasPublicLink ? 'btn--secondary' : 'btn--primary'}`}
                      disabled={tunnelBusy || status.tunnelStatus === 'starting'}
                      onClick={() => void handleToggleTunnel()}
                    >
                      <Globe size={13} />
                      {tunnelBusy || status.tunnelStatus === 'starting'
                        ? 'Creating Web Link...'
                        : hasPublicLink
                          ? 'Turn Off Web Link'
                          : 'Create Web Link'}
                    </button>

                    {hasPublicLink && status.publicUrl && (
                      <div className="phone-remote-field">
                        <span className="field-label">Active HTTPS Link</span>
                        <div className="phone-remote-url-row">
                          <code className="phone-remote-url">{status.publicUrl}</code>
                          <button
                            type="button"
                            className="btn btn--secondary btn--xs"
                            onClick={() => void handleCopyUrl()}
                          >
                            {copiedUrl ? <Check size={12} /> : <Copy size={12} />}
                            {copiedUrl ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </div>
                    )}

                    {status.tunnelError && (
                      <div className="phone-remote-fw-msg phone-remote-fw-msg--warn">
                        {status.tunnelError}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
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
