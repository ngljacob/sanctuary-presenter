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
  const [preferWebLink, setPreferWebLink] = useState(true);
  const [fwFeedback, setFwFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const isRunning = Boolean(status?.running);
  const hasPublicLink = Boolean(status?.publicUrl && status?.tunnelStatus === 'active');
  const showingPublic = hasPublicLink && preferWebLink;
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
        setPreferWebLink(true);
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
              Phone Remote Control
            </h2>
            <p className="modal-subtitle">
              Control slides, hymns, Choir clicker, Play/Pause, Black &amp; Logo from your phone via{' '}
              <strong>USB Cable</strong>, <strong>Phone Hotspot</strong> (no Wi-Fi needed), or{' '}
              <strong>Church Wi-Fi</strong>.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body phone-remote-body">
          {/* Top Power & Status Bar */}
          <div className={`phone-remote-status-bar ${isRunning ? 'is-on' : ''}`}>
            <div className="phone-remote-status-info">
              <Wifi size={16} />
              <div>
                <strong>
                  {isRunning
                    ? `Phone Remote Active · ${status?.connectedClients ?? 0} ${
                        status?.connectedClients === 1 ? 'phone' : 'phones'
                      } connected`
                    : 'Phone Remote is Off'}
                </strong>
                <span>
                  {isRunning
                    ? 'Scan the QR code below with your phone camera, or plug in a USB cable and refresh.'
                    : 'Turn on Phone Remote to generate a QR code and local link.'}
                </span>
              </div>
            </div>

            <div className="phone-remote-status-actions">
              {isRunning && (
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  disabled={busy}
                  onClick={onRefresh}
                  title="Re-scan USB Tethering, Hotspot, and Wi-Fi connections"
                >
                  <RefreshCw size={13} />
                  Refresh Network / USB
                </button>
              )}
              <button
                type="button"
                className={`btn btn--sm ${isRunning ? 'btn--secondary' : 'btn--primary'}`}
                disabled={busy}
                onClick={isRunning ? onStop : onStart}
              >
                <Power size={13} />
                {busy ? 'Please wait...' : isRunning ? 'Turn Off' : 'Turn On Phone Remote'}
              </button>
            </div>
          </div>

          {status?.error && (
            <div className="import-error-bar">
              <span>{status.error}</span>
            </div>
          )}

          {isRunning && status && (
            <>
              {/* 1-Click Public HTTPS Web Link — Works on ANY Hotspot or Mobile Data (Zero Firewall!) */}
              <div className="phone-remote-firewall-bar">
                <div className="phone-remote-firewall-info">
                  <Globe size={15} />
                  <span>
                    {hasPublicLink ? (
                      <>
                        <strong>Web Link Active (Hotspot &amp; Mobile Data Ready):</strong> Open{' '}
                        <code>{status.publicUrl}</code> on any phone &amp; enter PIN{' '}
                        <strong>{status.pin}</strong>.
                      </>
                    ) : (
                      <>
                        <strong>Hotspot not connecting?</strong> Create a secure{' '}
                        <strong>Web Link (HTTPS)</strong> — works on any phone hotspot, 4G/5G
                        mobile data, or Wi-Fi with zero firewall setup.
                      </>
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  className={`btn btn--xs ${hasPublicLink ? 'btn--secondary' : 'btn--primary'}`}
                  disabled={tunnelBusy || status.tunnelStatus === 'starting'}
                  onClick={() => void handleToggleTunnel()}
                >
                  <Globe size={12} />
                  {tunnelBusy || status.tunnelStatus === 'starting'
                    ? 'Creating Link...'
                    : hasPublicLink
                      ? 'Turn Off Web Link'
                      : 'Create Web Link'}
                </button>
              </div>

              {status.tunnelError && (
                <div className="phone-remote-fw-msg phone-remote-fw-msg--warn">
                  {status.tunnelError}
                </div>
              )}

              {/* Windows Firewall 1-Click Unblock Bar (for local offline IP connections) */}
              {!hasPublicLink && (
                <div className="phone-remote-firewall-bar">
                  <div className="phone-remote-firewall-info">
                    <ShieldCheck size={15} />
                    <span>
                      <strong>Using offline local IP without internet?</strong> Allow port{' '}
                      {status.port} in Windows Firewall so your phone can reach this laptop locally.
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn--secondary btn--xs"
                    disabled={fwBusy}
                    onClick={() => void handleAllowFirewall()}
                  >
                    <ShieldCheck size={12} />
                    {fwBusy ? 'Allowing...' : 'Allow in Windows Firewall'}
                  </button>
                </div>
              )}

              {fwFeedback && (
                <div
                  className={`phone-remote-fw-msg ${
                    fwFeedback.ok ? 'phone-remote-fw-msg--ok' : 'phone-remote-fw-msg--warn'
                  }`}
                >
                  {fwFeedback.message}
                </div>
              )}

              <div className="phone-remote-grid">
                {/* Left: Scannable QR Code */}
                <div className="phone-remote-qr-box">
                  {hasPublicLink && (
                    <div className="bible-version-segmented" style={{ marginBottom: 6 }}>
                      <button
                        type="button"
                        className={`bible-seg-btn ${preferWebLink ? 'active' : ''}`}
                        onClick={() => setPreferWebLink(true)}
                      >
                        Web Link
                      </button>
                      <button
                        type="button"
                        className={`bible-seg-btn ${!preferWebLink ? 'active' : ''}`}
                        onClick={() => setPreferWebLink(false)}
                      >
                        Local Offline
                      </button>
                    </div>
                  )}
                  {activeQr ? (
                    <img
                      src={activeQr}
                      alt="QR code to open Sanctuary Phone Remote"
                      className="phone-remote-qr-img"
                    />
                  ) : (
                    <div className="phone-remote-qr-placeholder">Generating QR...</div>
                  )}
                  <span className="phone-remote-qr-caption">
                    {showingPublic
                      ? 'Works on any Hotspot, 4G/5G, or Wi-Fi · Add to Home Screen for app mode'
                      : 'Point your phone camera here & tap the link'}
                  </span>
                </div>

                {/* Right: Connection Adapter Selector, Direct Link, PIN security */}
                <div className="phone-remote-details">
                  {/* Detected Network Adapters (USB / Hotspot / Wi-Fi) */}
                  {status.networks && status.networks.length > 0 && (
                    <div className="phone-remote-section">
                      <div className="field-label">
                        Active Connection ({status.networks.length} detected — click to switch QR)
                      </div>
                      <div className="phone-remote-networks">
                        {status.networks.map((net) => {
                          const isSelected = status.selectedAddress === net.address;
                          return (
                            <button
                              key={net.address}
                              type="button"
                              className={`phone-remote-net-chip ${isSelected ? 'active' : ''}`}
                              onClick={() => onSelectAddress(net.address)}
                              title={`${net.interfaceName} (${net.url})`}
                            >
                              {net.kind === 'usb' ? (
                                <Cable size={12} />
                              ) : net.kind === 'hotspot' ? (
                                <Radio size={12} />
                              ) : (
                                <Wifi size={12} />
                              )}
                              <span>{getNetworkKindLabel(net.kind)}</span>
                              <code>{net.address}</code>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="phone-remote-section">
                    <div className="field-label">Or open this address on your phone browser</div>
                    <div className="phone-remote-url-row">
                      <code className="phone-remote-url">
                        {displayUrl ?? 'Connect USB, Hotspot, or Wi-Fi and click Refresh'}
                      </code>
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

                  <div className="phone-remote-section phone-remote-pin-card">
                    <div className="phone-remote-pin-head">
                      <span className="phone-remote-pin-title">
                        <KeyRound size={13} />
                        Operator PIN Protection
                      </span>
                      <label className="scanner-mini-check">
                        <input
                          type="checkbox"
                          checked={status.requirePin}
                          onChange={(e) => onTogglePin(e.target.checked)}
                        />
                        Require PIN
                      </label>
                    </div>

                    {status.requirePin ? (
                      <div className="phone-remote-pin-row">
                        <span className="phone-remote-pin-digits">{status.pin}</span>
                        <button
                          type="button"
                          className="btn btn--secondary btn--xs"
                          onClick={onRegeneratePin}
                          title="Generate a new 4-digit PIN (disconnects previous phones)"
                        >
                          <RefreshCw size={12} />
                          New PIN
                        </button>
                      </div>
                    ) : (
                      <div className="phone-remote-alt-urls">
                        Anyone connected to this link can control Sanctuary without a PIN.
                      </div>
                    )}
                    <div className="phone-remote-alt-urls">
                      Scanning the QR code fills the PIN automatically in one tap.
                    </div>
                  </div>

                  <div className="phone-remote-tips">
                    <strong>Ways to Connect (With or Without Wi-Fi):</strong>
                    <ul>
                      <li>
                        <strong>USB Cable (Zero Wi-Fi):</strong> Plug phone into laptop with a USB
                        cable &rarr; turn on <strong>USB Tethering</strong> on your phone &rarr;
                        click <strong>Refresh Network / USB</strong> &rarr; scan QR.
                      </li>
                      <li>
                        <strong>Phone Hotspot (No Church Wi-Fi, No Mobile Data needed):</strong> Turn
                        on Phone Hotspot (mobile data can be OFF) &rarr; connect laptop to it &rarr;
                        click <strong>Refresh Network / USB</strong> &rarr; scan QR.
                      </li>
                      <li>
                        <strong>Church Wi-Fi:</strong> Connect both to the same Wi-Fi. If still
                        blocked after allowing Windows Firewall, your church router has device
                        isolation &mdash; use <strong>Hotspot</strong> or <strong>USB Cable</strong>{' '}
                        instead.
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </>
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
