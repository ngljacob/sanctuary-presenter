import { ChildProcess, spawn } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import http, { IncomingMessage, ServerResponse } from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import QRCode from 'qrcode';

export interface RemoteSlideSummary {
  index: number;
  label: string;
  preview: string;
}

export interface RemoteItemSummary {
  id: string;
  title: string;
  type: string;
  slideCount: number;
  hasVideo: boolean;
}

export interface RemoteProgramSummary {
  id: string;
  name: string;
  linkedItemId: string | null;
  fallbackHeading: string;
}

export interface RemoteScreenPreview {
  kind:
    | 'slide'
    | 'video'
    | 'image'
    | 'logo'
    | 'black'
    | 'clear-text'
    | 'stage'
    | 'choir-video'
    | 'empty';
  badge: string;
  itemTitle: string;
  slideLabel: string;
  heading?: string;
  lines: string[];
  dualColumns?: {
    leftVersion: string;
    leftLines: string[];
    rightVersion: string;
    rightLines: string[];
  };
  backgroundCss: string;
  textColor: string;
  accentColor: string;
  mutedTextColor: string;
  headingFontCss: string;
  bodyFontCss: string;
  textShadowCss: string;
  textAlign?: 'left' | 'center' | 'right';
  bold?: boolean;
  italic?: boolean;
  uppercase?: boolean;
  imageUrl?: string | null;
  logoImageUrl?: string | null;
  logoDisplayMode?: 'emblem' | 'fullscreen';
  useLogoOnCard?: boolean;
  videoUrl?: string | null;
  videoFileName?: string | null;
  secondaryCaption?: string;
  nextPreviewText?: string;
}

export interface RemoteStatePayload {
  churchName: string;
  emergency: 'none' | 'black' | 'logo' | 'clear-text';
  isPlaying: boolean;
  choirClickerEnabled: boolean;
  screenMode?: 'same' | 'separate' | 'stage' | 'choir';
  activeRoute?: 'tv' | 'monitor' | 'both';
  videoTime?: number;
  videoDuration?: number;
  audioToPhone?: boolean;
  volume?: number;
  isMuted?: boolean;
  liveItemId: string | null;
  liveSlideIndex: number;
  liveItemTitle: string;
  liveSlideLabel: string;
  liveHeading?: string;
  liveLines: string[];
  liveIsVideo: boolean;
  liveIsChoir: boolean;
  nextLabel?: string;
  isReturnToSaved?: boolean;
  tvPreview?: RemoteScreenPreview;
  monitorPreview?: RemoteScreenPreview;
  activeItemSlides: RemoteSlideSummary[];
  items: RemoteItemSummary[];
  program: RemoteProgramSummary[];
}

export type RemoteCommand =
  | { type: 'NEXT_SLIDE' }
  | { type: 'PREV_SLIDE' }
  | { type: 'NEXT_SERVICE_ITEM' }
  | { type: 'TOGGLE_PLAY' }
  | { type: 'SEEK_RELATIVE'; deltaSeconds: number }
  | { type: 'TOGGLE_MUTE' }
  | { type: 'SET_VOLUME'; volume: number }
  | { type: 'TOGGLE_EMERGENCY'; emergency: 'black' | 'logo' | 'clear-text' }
  | { type: 'CLEAR_EMERGENCY' }
  | { type: 'GO_LIVE'; itemId: string; slideIndex: number }
  | { type: 'GO_LIVE_PROGRAM_PART'; partId: string }
  | { type: 'TOGGLE_CHOIR_CLICKER' }
  | { type: 'SET_OUTPUT_ROUTE'; route: 'tv' | 'monitor' | 'both' }
  | { type: 'TRIGGER_COVENANT' }
  | { type: 'TOGGLE_ANNOUNCEMENTS' }
  | { type: 'TOGGLE_COUNTDOWN' }
  | { type: 'SEND_STAGE_ALERT'; text: string; durationSeconds?: number }
  | { type: 'CLEAR_STAGE_ALERT' };

export interface RemoteNetworkOption {
  interfaceName: string;
  address: string;
  url: string;
  kind: 'wifi' | 'usb' | 'hotspot' | 'ethernet' | 'other';
}

export interface RemoteServerStatus {
  running: boolean;
  port: number;
  primaryUrl: string | null;
  connectUrl: string | null;
  selectedAddress: string | null;
  allUrls: string[];
  networks: RemoteNetworkOption[];
  pin: string;
  requirePin: boolean;
  connectedClients: number;
  qrDataUrl: string | null;
  publicUrl?: string | null;
  publicConnectUrl?: string | null;
  publicQrDataUrl?: string | null;
  tunnelStatus?: 'off' | 'starting' | 'active' | 'error';
  tunnelError?: string | null;
  error?: string | null;
}

function generateFourDigitPin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function scoreInterface(name: string, address: string): number {
  const lower = name.toLowerCase();
  // Deprioritize virtual / container / VPN adapters
  if (
    /vethernet|wsl|docker|virtualbox|vmware|hyper-v|vbox|loopback|tailscale|zerotier|hamachi|nordlynx/i.test(
      lower
    )
  ) {
    return 10;
  }
  let score = 50;
  if (/wi-?fi|wlan|wireless|airport/i.test(lower)) score += 40;
  else if (/ethernet|en0|eth/i.test(lower)) score += 30;

  if (address.startsWith('192.168.')) score += 20;
  else if (address.startsWith('10.')) score += 15;
  else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(address)) score += 10;

  return score;
}

function detectAdapterKind(
  name: string,
  address: string
): RemoteNetworkOption['kind'] {
  const lower = name.toLowerCase();
  if (/rndis|usb|apple mobile|tether|iphone|android/i.test(lower) || address.startsWith('192.168.42.')) {
    return 'usb';
  }
  if (
    /local area connection\*|hotspot|hosted|direct/i.test(lower) ||
    address.startsWith('192.168.137.') ||
    address.startsWith('192.168.43.') ||
    address.startsWith('172.20.10.')
  ) {
    return 'hotspot';
  }
  if (/wi-?fi|wlan|wireless|airport/i.test(lower)) {
    return 'wifi';
  }
  if (/ethernet|eth|en0/i.test(lower)) {
    return 'ethernet';
  }
  return 'other';
}

export function getLanNetworkOptions(port: number): RemoteNetworkOption[] {
  const nets = os.networkInterfaces();
  const candidates: Array<RemoteNetworkOption & { score: number }> = [];
  for (const [name, entries] of Object.entries(nets)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal && info.address) {
        const kind = detectAdapterKind(name, info.address);
        let score = scoreInterface(name, info.address);
        if (kind === 'usb') score += 25; // Direct USB tethering is ultra-reliable!
        if (kind === 'hotspot') score += 22;
        candidates.push({
          interfaceName: name,
          address: info.address,
          url: `http://${info.address}:${port}`,
          kind,
          score,
        });
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  const seen = new Set<string>();
  const unique: RemoteNetworkOption[] = [];
  for (const c of candidates) {
    if (seen.has(c.address)) continue;
    seen.add(c.address);
    unique.push({
      interfaceName: c.interfaceName,
      address: c.address,
      url: c.url,
      kind: c.kind,
    });
  }
  return unique;
}

export function getLanIpv4Addresses(): string[] {
  return getLanNetworkOptions(45678).map((n) => n.address);
}

function resolveLocalFileFromMediaUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('sanctuary-media://')) {
    try {
      const parsed = new URL(trimmed);
      const p = parsed.searchParams.get('path');
      return p ? p : null;
    } catch {
      return null;
    }
  }
  if (trimmed.startsWith('file://')) {
    try {
      return fileURLToPath(trimmed);
    } catch {
      return null;
    }
  }
  return null;
}

function getMimeTypeForFile(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const map: Record<string, string> = {
    '.mp4': 'video/mp4',
    '.m4v': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.mkv': 'video/x-matroska',
    '.ogg': 'video/ogg',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.m4a': 'audio/mp4',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
  };
  return map[ext] ?? 'application/octet-stream';
}

function buildMobileRemoteHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="theme-color" content="#0d0f13" />
<title>Sanctuary Phone Remote</title>
<style>
  :root {
    --bg: #0d0f13;
    --panel: #151922;
    --elev: #1d2330;
    --border: rgba(255,255,255,0.1);
    --text: #f1f5f9;
    --muted: #94a3b8;
    --gold: #d9a441;
    --blue: #2563eb;
    --red: #dc2626;
    --green: #16a34a;
  }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
  html, body {
    margin: 0; padding: 0; width: 100%; min-height: 100%;
    background: var(--bg); color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .app {
    max-width: 640px; margin: 0 auto;
    padding: 10px 10px calc(18px + env(safe-area-inset-bottom));
    display: flex; flex-direction: column; gap: 10px;
  }
  .topbar {
    display: flex; align-items: center; justify-content: space-between;
    padding: 8px 12px; border-radius: 12px;
    background: var(--panel); border: 1px solid var(--border);
  }
  .brand { display: flex; align-items: center; gap: 8px; font-weight: 800; letter-spacing: 0.08em; font-size: 13px; color: #f8fafc; }
  .church-sub { font-size: 11px; color: var(--muted); font-weight: 500; letter-spacing: 0; }
  .conn-pill {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 4px 10px; border-radius: 99px; font-size: 11px; font-weight: 700;
    background: rgba(22,163,74,0.15); color: #86efac; border: 1px solid rgba(34,197,94,0.35);
  }
  .conn-pill.offline { background: rgba(220,38,38,0.16); color: #fca5a5; border-color: rgba(239,68,68,0.4); }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }

  /* Dual Live Screen Preview Panel (TV + Monitor) */
  .screens-card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 14px;
    padding: 10px; display: flex; flex-direction: column; gap: 8px;
  }
  .screens-card.live-override { border-color: var(--gold); }
  .screens-toolbar {
    display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  }
  .screens-title {
    font-size: 10.5px; font-weight: 800; letter-spacing: 0.09em; color: var(--muted);
    text-transform: uppercase;
  }
  .screens-title.override { color: #fde047; }
  .view-switch {
    display: inline-flex; gap: 3px; background: var(--bg); padding: 3px;
    border-radius: 9px; border: 1px solid var(--border);
  }
  .view-btn {
    border: none; background: transparent; color: var(--muted);
    padding: 4px 9px; border-radius: 6px; font-size: 11px; font-weight: 700; cursor: pointer;
  }
  .view-btn.active { background: var(--elev); color: #fde68a; }

  .screens-grid {
    display: grid; grid-template-columns: 1fr 1fr; gap: 8px;
  }
  .screens-grid.single {
    grid-template-columns: 1fr;
  }
  .screen-unit {
    display: flex; flex-direction: column; gap: 5px; min-width: 0;
  }
  .screen-unit-head {
    display: flex; align-items: center; justify-content: space-between; gap: 6px;
    font-size: 10.5px; font-weight: 800; letter-spacing: 0.06em;
  }
  .screen-label-tv { color: #fca5a5; }
  .screen-label-mon { color: #7dd3fc; }
  .screen-badge {
    font-size: 9.5px; font-weight: 700; padding: 2px 6px; border-radius: 99px;
    background: rgba(255,255,255,0.08); color: #cbd5e1; white-space: nowrap;
    max-width: 110px; overflow: hidden; text-overflow: ellipsis;
  }
  .screen-badge.tv-live { background: rgba(220,38,38,0.22); color: #fecaca; }
  .screen-badge.mon-live { background: rgba(14,165,233,0.2); color: #bae6fd; }

  .stage-box {
    position: relative; width: 100%; aspect-ratio: 16 / 9;
    border-radius: 9px; overflow: hidden;
    border: 1px solid rgba(255,255,255,0.14);
    background: #0a0c10; cursor: pointer;
    container-type: inline-size;
  }
  .stage-box.tv-border { border-color: rgba(239,68,68,0.5); }
  .stage-box.mon-border { border-color: rgba(56,189,248,0.45); }

  .stage-video {
    position: absolute; inset: 0; width: 100%; height: 100%;
    object-fit: contain; background: #000; display: none;
  }
  .stage-video.show { display: block; }
  .stage-content {
    position: absolute; inset: 0; width: 100%; height: 100%;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 6% 7%; text-align: center; overflow: hidden;
  }
  .stage-content.hidden-layer { display: none; }
  .stage-full-img {
    width: 100%; height: 100%; object-fit: contain; display: block;
  }
  .stage-logo-emblem {
    max-width: 28%; max-height: 36%; object-fit: contain; margin-bottom: 4%;
    border-radius: 4px;
  }
  .stage-heading {
    font-weight: 700; line-height: 1.18; margin-bottom: 3%;
    font-size: clamp(10px, 6.2cqw, 24px);
    max-width: 100%; word-break: break-word;
  }
  .stage-lines {
    line-height: 1.32; font-size: clamp(8.5px, 5.1cqw, 19px);
    max-width: 100%; white-space: pre-wrap; word-break: break-word;
    overflow: hidden;
  }
  .stage-dual {
    display: grid; grid-template-columns: 1fr 1fr; gap: 4%;
    width: 100%; align-items: start; text-align: left;
  }
  .stage-dual-col {
    padding: 3% 4%; border-radius: 5px; background: rgba(0,0,0,0.16);
  }
  .stage-dual-ver {
    font-size: clamp(7px, 3.2cqw, 11px); font-weight: 800; letter-spacing: 0.08em;
    opacity: 0.85; margin-bottom: 2%;
  }
  .stage-dual-head {
    font-size: clamp(8px, 4.2cqw, 14px); font-weight: 700; margin-bottom: 2%;
  }
  .stage-dual-body {
    font-size: clamp(7.5px, 3.7cqw, 13px); line-height: 1.28; white-space: pre-wrap;
  }
  .stage-video-hud {
    position: absolute; top: 4%; left: 4%; right: 4%; z-index: 4;
    background: rgba(10,12,18,0.78); color: #f1f5f9;
    padding: 3px 7px; border-radius: 5px; font-size: clamp(8px, 3.6cqw, 12px);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    pointer-events: none;
  }
  .stage-paused-tag {
    position: absolute; bottom: 5%; left: 50%; transform: translateX(-50%); z-index: 4;
    background: rgba(0,0,0,0.78); color: #fde68a; border: 1px solid rgba(253,230,138,0.35);
    padding: 2px 8px; border-radius: 99px; font-size: 9.5px; font-weight: 800;
    pointer-events: none;
  }
  .stage-next-bar {
    position: absolute; bottom: 0; left: 0; right: 0; z-index: 3;
    background: rgba(0,0,0,0.72); color: #cbd5e1;
    padding: 3px 7px; font-size: clamp(7.5px, 3.4cqw, 11px);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: left;
  }
  .screen-caption {
    font-size: 11px; color: var(--muted); white-space: nowrap;
    overflow: hidden; text-overflow: ellipsis;
  }
  .screen-caption strong { color: var(--text); }

  /* Output target routing row: TV | Monitor | Both */
  .route-row {
    display: grid; grid-template-columns: auto 1fr 1fr 1fr; gap: 6px; align-items: center;
    padding-top: 4px; border-top: 1px solid var(--border);
  }
  .route-label { font-size: 10.5px; font-weight: 700; color: var(--muted); padding-right: 2px; }
  .route-btn {
    border: 1px solid var(--border); background: var(--bg); color: var(--muted);
    border-radius: 8px; padding: 7px 6px; font-size: 11.5px; font-weight: 700; cursor: pointer;
  }
  .route-btn.active {
    background: rgba(217,164,65,0.2); border-color: var(--gold); color: #fde68a;
  }
  .phone-audio-banner {
    margin-top: 8px; width: 100%; padding: 9px 12px; border-radius: 9px;
    border: 1px solid rgba(217,164,65,0.65); background: rgba(217,164,65,0.16);
    color: #fde68a; font-size: 12px; font-weight: 700; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 6px;
  }
  .phone-audio-banner.active {
    border-color: rgba(34,197,94,0.55); background: rgba(34,197,94,0.14); color: #86efac;
  }
  .phone-audio-banner.hidden { display: none; }

  .transport-grid {
    display: grid; grid-template-columns: 1fr 1.65fr; gap: 10px;
  }
  .btn-big {
    border: none; border-radius: 14px; padding: 18px 14px;
    font-size: 16.5px; font-weight: 800; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 8px;
    transition: transform 80ms ease, filter 120ms ease;
  }
  .btn-big:active { transform: scale(0.97); }
  .btn-prev { background: var(--elev); color: #e2e8f0; border: 1px solid var(--border); }
  .btn-next { background: linear-gradient(135deg, #2563eb, #1d4ed8); color: #ffffff; box-shadow: 0 6px 20px rgba(37,99,235,0.35); }

  .secondary-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .btn-med {
    border: 1px solid var(--border); background: var(--panel); color: #f1f5f9;
    border-radius: 11px; padding: 11px 10px; font-size: 13px; font-weight: 700;
    cursor: pointer; text-align: center;
  }
  .btn-med:active { transform: scale(0.98); }
  .btn-med.playing { background: rgba(22,163,74,0.18); border-color: rgba(34,197,94,0.5); color: #bbf7d0; }
  .btn-med.return { background: rgba(217,164,65,0.22); border-color: var(--gold); color: #fef3c7; }
  .btn-med.clicker-on { background: rgba(16,185,129,0.22); border-color: #34d399; color: #a7f3d0; }

  .slides-strip {
    display: flex; gap: 6px; overflow-x: auto; padding: 2px 0 4px;
    scrollbar-width: none;
  }
  .slides-strip::-webkit-scrollbar { display: none; }
  .slide-pill {
    flex-shrink: 0; border: 1px solid var(--border); background: var(--panel); color: #cbd5e1;
    border-radius: 9px; padding: 8px 12px; font-size: 12.5px; font-weight: 700; cursor: pointer;
  }
  .slide-pill.live { background: rgba(220,38,38,0.2); border-color: #ef4444; color: #fecaca; }

  .emerg-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .emerg-grid.with-resume { grid-template-columns: repeat(4, 1fr); }
  .btn-emerg {
    border: 1px solid var(--border); background: var(--panel); color: #e2e8f0;
    border-radius: 10px; padding: 11px 6px; font-size: 12px; font-weight: 800; cursor: pointer;
  }
  .btn-emerg.active { background: var(--red); border-color: #f87171; color: #ffffff; }
  .btn-emerg.resume { background: var(--green); border-color: #4ade80; color: #ffffff; }

  .section-tabs {
    display: grid; grid-template-columns: 1fr 1fr; gap: 6px;
    background: var(--panel); padding: 4px; border-radius: 11px; border: 1px solid var(--border);
  }
  .tab-btn {
    border: none; background: transparent; color: var(--muted);
    padding: 8px; border-radius: 8px; font-size: 12.5px; font-weight: 700; cursor: pointer;
  }
  .tab-btn.active { background: var(--elev); color: #fde68a; }

  .list-wrap { display: flex; flex-direction: column; gap: 6px; }
  .list-row {
    width: 100%; text-align: left; border: 1px solid var(--border);
    background: var(--panel); color: var(--text); border-radius: 11px;
    padding: 11px 12px; display: flex; align-items: center; justify-content: space-between; gap: 8px;
    cursor: pointer;
  }
  .list-row.live { border-color: #ef4444; background: rgba(220,38,38,0.12); }
  .list-row-main { min-width: 0; }
  .list-row-title { font-size: 13.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .list-row-sub { font-size: 11.5px; color: var(--muted); margin-top: 2px; }
  .live-chip {
    flex-shrink: 0; font-size: 10px; font-weight: 800; padding: 3px 7px;
    border-radius: 99px; background: var(--red); color: #ffffff;
  }

  .pin-overlay {
    position: fixed; inset: 0; background: rgba(10,12,16,0.96);
    display: flex; align-items: center; justify-content: center; padding: 20px; z-index: 50;
  }
  .pin-card {
    width: 100%; max-width: 340px; background: var(--panel);
    border: 1px solid var(--border); border-radius: 16px; padding: 22px 18px;
    display: flex; flex-direction: column; gap: 12px; text-align: center;
  }
  .pin-input {
    width: 100%; padding: 14px; font-size: 24px; letter-spacing: 0.4em; text-align: center;
    border-radius: 10px; border: 1px solid var(--border); background: #0b0d12; color: #fff;
  }
  .pin-err { color: #fca5a5; font-size: 12px; min-height: 16px; }
  .hidden { display: none !important; }
</style>
</head>
<body>
  <div id="pinOverlay" class="pin-overlay hidden">
    <form id="pinForm" class="pin-card">
      <div style="font-size:18px;font-weight:800;color:#fde68a;">Sanctuary Phone Remote</div>
      <div style="font-size:13px;color:#94a3b8;">Enter the 4-digit PIN shown on the Sanctuary laptop screen</div>
      <input id="pinInput" class="pin-input" type="tel" inputmode="numeric" maxlength="6" placeholder="••••" autocomplete="off" />
      <div id="pinErr" class="pin-err"></div>
      <button type="submit" class="btn-big btn-next" style="padding:14px;">Connect</button>
    </form>
  </div>

  <div class="app">
    <div class="topbar">
      <div>
        <div class="brand">✝ SANCTUARY REMOTE</div>
        <div id="churchName" class="church-sub">Connecting...</div>
      </div>
      <div id="connPill" class="conn-pill offline"><span class="dot"></span><span id="connText">Connecting</span></div>
    </div>

    <!-- Live Visual TV & Monitor Previews -->
    <div id="screensCard" class="screens-card">
      <div class="screens-toolbar">
        <span id="screensTitle" class="screens-title">LIVE SCREENS (TAP TO EXPAND)</span>
        <div class="view-switch" role="group" aria-label="Preview Layout">
          <button id="viewBoth" type="button" class="view-btn active" onclick="setScreenView('both')">Both</button>
          <button id="viewTv" type="button" class="view-btn" onclick="setScreenView('tv')">TV</button>
          <button id="viewMon" type="button" class="view-btn" onclick="setScreenView('monitor')">Monitor</button>
        </div>
      </div>

      <div id="screensGrid" class="screens-grid">
        <!-- TV Screen Unit -->
        <div id="tvUnit" class="screen-unit">
          <div class="screen-unit-head">
            <span class="screen-label-tv">● TV (CONGREGATION)</span>
            <span id="tvBadge" class="screen-badge tv-live">LIVE</span>
          </div>
          <div id="tvStageBox" class="stage-box tv-border" onclick="toggleExpandScreen('tv')">
            <video id="tvVideo" class="stage-video" muted playsinline preload="auto"></video>
            <div id="tvHud" class="stage-video-hud hidden"></div>
            <div id="tvPaused" class="stage-paused-tag hidden">PAUSED</div>
            <div id="tvContent" class="stage-content"></div>
          </div>
          <div id="tvCaption" class="screen-caption">Waiting for Sanctuary...</div>
        </div>

        <!-- Monitor Screen Unit -->
        <div id="monUnit" class="screen-unit">
          <div class="screen-unit-head">
            <span class="screen-label-mon">● MONITOR</span>
            <span id="monBadge" class="screen-badge mon-live">Same as TV</span>
          </div>
          <div id="monStageBox" class="stage-box mon-border" onclick="toggleExpandScreen('monitor')">
            <video id="monVideo" class="stage-video" muted playsinline preload="auto"></video>
            <div id="monHud" class="stage-video-hud hidden"></div>
            <div id="monPaused" class="stage-paused-tag hidden">PAUSED</div>
            <div id="monContent" class="stage-content"></div>
          </div>
          <div id="monCaption" class="screen-caption">Waiting for Sanctuary...</div>
        </div>
      </div>

      <div class="route-row">
        <span class="route-label">Send to:</span>
        <button id="routeTv" type="button" class="route-btn" onclick="sendCmd({type:'SET_OUTPUT_ROUTE',route:'tv'})">TV</button>
        <button id="routeMon" type="button" class="route-btn" onclick="sendCmd({type:'SET_OUTPUT_ROUTE',route:'monitor'})">Monitor</button>
        <button id="routeBoth" type="button" class="route-btn active" onclick="sendCmd({type:'SET_OUTPUT_ROUTE',route:'both'})">Both</button>
      </div>
      <button id="phoneAudioBanner" type="button" class="phone-audio-banner hidden" onclick="unlockPhoneAudio()">
        Tap to Enable Phone Speaker / Earphone Audio
      </button>
    </div>

    <div class="transport-grid">
      <button type="button" class="btn-big btn-prev" onclick="sendCmd({type:'PREV_SLIDE'})">◀ PREV</button>
      <button type="button" class="btn-big btn-next" onclick="sendCmd({type:'NEXT_SLIDE'})">NEXT ▶</button>
    </div>

    <div class="secondary-row">
      <button id="playBtn" type="button" class="btn-med" onclick="sendCmd({type:'TOGGLE_PLAY'})">▶ Play / Pause</button>
      <button id="advanceBtn" type="button" class="btn-med" onclick="sendCmd({type:'NEXT_SERVICE_ITEM'})">Advance →</button>
    </div>

    <button id="choirClickerBtn" type="button" class="btn-med hidden" onclick="sendCmd({type:'TOGGLE_CHOIR_CLICKER'})">
      Choir Clicker Mode
    </button>

    <div id="slidesStrip" class="slides-strip"></div>

    <div id="emergGrid" class="emerg-grid">
      <button id="btnResume" type="button" class="btn-emerg resume hidden" onclick="sendCmd({type:'CLEAR_EMERGENCY'})">RESUME</button>
      <button id="btnBlack" type="button" class="btn-emerg" onclick="sendCmd({type:'TOGGLE_EMERGENCY',emergency:'black'})">BLACK</button>
      <button id="btnLogo" type="button" class="btn-emerg" onclick="sendCmd({type:'TOGGLE_EMERGENCY',emergency:'logo'})">LOGO</button>
      <button id="btnClear" type="button" class="btn-emerg" onclick="sendCmd({type:'TOGGLE_EMERGENCY',emergency:'clear-text'})">CLEAR</button>
    </div>

    <div class="section-tabs">
      <button id="tabService" type="button" class="tab-btn active" onclick="setListTab('service')">Service Order</button>
      <button id="tabProgram" type="button" class="tab-btn" onclick="setListTab('program')">Church Program</button>
    </div>

    <div id="listWrap" class="list-wrap"></div>
  </div>

<script>
  const params = new URLSearchParams(location.search);
  let pin = params.get('pin') || localStorage.getItem('sanctuary:remote-pin') || '';
  if (params.get('pin')) {
    try { localStorage.setItem('sanctuary:remote-pin', pin); } catch {}
  }
  let currentState = null;
  let activeTab = 'service';
  let screenView = 'both';
  let eventSource = null;
  let phoneAudioUnlocked = false;
  let phoneAudioBlocked = false;

  function unlockPhoneAudio() {
    phoneAudioUnlocked = true;
    phoneAudioBlocked = false;
    if (currentState) renderState(currentState);
  }

  function updatePhoneAudioBanner(s) {
    const banner = document.getElementById('phoneAudioBanner');
    if (!banner) return;
    if (!s || !s.audioToPhone) {
      banner.className = 'phone-audio-banner hidden';
      return;
    }
    if (s.isMuted) {
      banner.className = 'phone-audio-banner';
      banner.textContent = 'Phone Audio Selected (Muted on Laptop)';
      return;
    }
    if (phoneAudioBlocked || !phoneAudioUnlocked) {
      banner.className = 'phone-audio-banner';
      banner.textContent = 'Tap Here to Enable Audio on Phone Speaker / Earphones';
    } else {
      banner.className = 'phone-audio-banner active';
      banner.textContent = 'Playing Audio on Phone Speaker / Earphones (' + Math.round(s.volume ?? 80) + '%)';
    }
  }

  function mediaUrlWithPin(url) {
    if (!url) return '';
    if (url.startsWith('/api/media?')) {
      return url + '&pin=' + encodeURIComponent(pin);
    }
    return url;
  }

  function setScreenView(mode) {
    screenView = mode;
    document.getElementById('viewBoth').className = 'view-btn' + (mode === 'both' ? ' active' : '');
    document.getElementById('viewTv').className = 'view-btn' + (mode === 'tv' ? ' active' : '');
    document.getElementById('viewMon').className = 'view-btn' + (mode === 'monitor' ? ' active' : '');
    const grid = document.getElementById('screensGrid');
    const tvUnit = document.getElementById('tvUnit');
    const monUnit = document.getElementById('monUnit');
    if (mode === 'both') {
      grid.className = 'screens-grid';
      tvUnit.classList.remove('hidden');
      monUnit.classList.remove('hidden');
    } else if (mode === 'tv') {
      grid.className = 'screens-grid single';
      tvUnit.classList.remove('hidden');
      monUnit.classList.add('hidden');
    } else {
      grid.className = 'screens-grid single';
      tvUnit.classList.add('hidden');
      monUnit.classList.remove('hidden');
    }
  }

  function toggleExpandScreen(which) {
    setScreenView(screenView === which ? 'both' : which);
  }

  function setConn(online, label) {
    const pill = document.getElementById('connPill');
    const txt = document.getElementById('connText');
    pill.className = 'conn-pill' + (online ? '' : ' offline');
    txt.textContent = label || (online ? 'Connected' : 'Offline');
  }

  function showPinPrompt(msg) {
    document.getElementById('pinErr').textContent = msg || '';
    document.getElementById('pinOverlay').classList.remove('hidden');
    setTimeout(() => document.getElementById('pinInput').focus(), 60);
  }

  function hidePinPrompt() {
    document.getElementById('pinOverlay').classList.add('hidden');
  }

  document.getElementById('pinForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    pin = (document.getElementById('pinInput').value || '').trim();
    try { localStorage.setItem('sanctuary:remote-pin', pin); } catch {}
    await connectAll();
  });

  function setListTab(tab) {
    activeTab = tab;
    document.getElementById('tabService').className = 'tab-btn' + (tab === 'service' ? ' active' : '');
    document.getElementById('tabProgram').className = 'tab-btn' + (tab === 'program' ? ' active' : '');
    renderList();
  }

  async function sendCmd(cmd) {
    try {
      const resp = await fetch('/api/command?pin=' + encodeURIComponent(pin), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cmd),
      });
      if (resp.status === 401) {
        showPinPrompt('Incorrect PIN. Check the laptop screen.');
        return;
      }
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch {} }
    } catch {
      setConn(false, 'Reconnecting...');
    }
  }

  function syncVideoEl(videoEl, rawUrl, isPlaying, targetTime, audioCfg) {
    const fullUrl = mediaUrlWithPin(rawUrl);
    if (!fullUrl) {
      if (videoEl.dataset.srcKey) {
        videoEl.pause();
        videoEl.removeAttribute('src');
        videoEl.dataset.srcKey = '';
        videoEl.load();
      }
      videoEl.muted = true;
      videoEl.classList.remove('show');
      return;
    }

    const wantAudio = Boolean(audioCfg && audioCfg.playAudio);
    const vol = Math.max(0, Math.min(1, ((audioCfg && typeof audioCfg.volume === 'number' ? audioCfg.volume : 80) / 100)));
    videoEl.volume = vol;

    const tryPlayWithAudio = () => {
      if (wantAudio && phoneAudioUnlocked) {
        videoEl.muted = false;
        const p = videoEl.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            phoneAudioBlocked = true;
            videoEl.muted = true;
            videoEl.play().catch(() => {});
            updatePhoneAudioBanner(currentState);
          });
        }
      } else {
        videoEl.muted = true;
        if (wantAudio) phoneAudioBlocked = true;
        videoEl.play().catch(() => {});
      }
    };

    videoEl.classList.add('show');
    if (videoEl.dataset.srcKey !== fullUrl) {
      videoEl.dataset.srcKey = fullUrl;
      videoEl.src = fullUrl;
      videoEl.muted = !(wantAudio && phoneAudioUnlocked);
      videoEl.playsInline = true;
      videoEl.onloadedmetadata = () => {
        if (typeof targetTime === 'number' && Number.isFinite(targetTime) && targetTime > 0) {
          try {
            videoEl.currentTime = Math.min(targetTime, videoEl.duration || targetTime);
          } catch {}
        }
        if (isPlaying) {
          tryPlayWithAudio();
        }
      };
    } else if (
      typeof targetTime === 'number' &&
      Number.isFinite(targetTime) &&
      videoEl.readyState >= 1 &&
      Math.abs((videoEl.currentTime || 0) - targetTime) > 2.5
    ) {
      try {
        videoEl.currentTime = Math.min(targetTime, videoEl.duration || targetTime);
      } catch {}
    }

    if (isPlaying) {
      if (videoEl.paused || (wantAudio && phoneAudioUnlocked && videoEl.muted) || (!wantAudio && !videoEl.muted)) {
        tryPlayWithAudio();
      }
    } else {
      videoEl.muted = !(wantAudio && phoneAudioUnlocked);
      if (!videoEl.paused) videoEl.pause();
    }
  }

  function renderPreviewUnit(prefix, preview, state) {
    const badgeEl = document.getElementById(prefix + 'Badge');
    const videoEl = document.getElementById(prefix + 'Video');
    const hudEl = document.getElementById(prefix + 'Hud');
    const pausedEl = document.getElementById(prefix + 'Paused');
    const contentEl = document.getElementById(prefix + 'Content');
    const captionEl = document.getElementById(prefix + 'Caption');

    if (!preview) {
      syncVideoEl(videoEl, null, false, 0);
      hudEl.classList.add('hidden');
      pausedEl.classList.add('hidden');
      contentEl.className = 'stage-content';
      contentEl.style.cssText = 'background:#0d111a;color:#94a3b8;';
      contentEl.textContent = 'Ready';
      captionEl.textContent = 'Ready';
      return;
    }

    badgeEl.textContent = preview.badge || (prefix === 'tv' ? 'LIVE' : 'MONITOR');
    const capTitle = preview.itemTitle || 'Ready';
    const capSlide = preview.slideLabel ? ' · ' + preview.slideLabel : '';
    captionEl.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = capTitle;
    captionEl.appendChild(strong);
    if (capSlide) captionEl.appendChild(document.createTextNode(capSlide));

    // Video or Choir Video mode
    if ((preview.kind === 'video' || preview.kind === 'choir-video') && preview.videoUrl) {
      const tvHasVideo = Boolean(
        state.tvPreview &&
          (state.tvPreview.kind === 'video' || state.tvPreview.kind === 'choir-video') &&
          state.tvPreview.videoUrl
      );
      const playAudioHere = Boolean(
        state.audioToPhone && !state.isMuted && (prefix === 'tv' ? tvHasVideo : !tvHasVideo)
      );
      syncVideoEl(videoEl, preview.videoUrl, state.isPlaying, state.videoTime, {
        playAudio: playAudioHere,
        volume: state.volume,
      });
      contentEl.className = 'stage-content hidden-layer';
      contentEl.innerHTML = '';

      if (preview.secondaryCaption) {
        hudEl.textContent = preview.secondaryCaption;
        hudEl.classList.remove('hidden');
      } else {
        hudEl.classList.add('hidden');
      }

      if (!state.isPlaying) {
        pausedEl.textContent = 'PAUSED';
        pausedEl.classList.remove('hidden');
      } else {
        pausedEl.classList.add('hidden');
      }
      return;
    }

    // Non-video mode
    syncVideoEl(videoEl, null, false, 0);
    hudEl.classList.add('hidden');
    pausedEl.classList.add('hidden');
    contentEl.className = 'stage-content';
    contentEl.innerHTML = '';

    if (preview.kind === 'black') {
      contentEl.style.cssText = 'background:#000000;color:#475569;';
      const lbl = document.createElement('div');
      lbl.style.cssText = 'font-size:10px;font-weight:800;letter-spacing:0.14em;';
      lbl.textContent = 'BLACK SCREEN';
      contentEl.appendChild(lbl);
      return;
    }

    contentEl.style.background = preview.backgroundCss || '#0f172a';
    contentEl.style.color = preview.textColor || '#f8fafc';
    contentEl.style.fontFamily = preview.bodyFontCss || 'sans-serif';
    contentEl.style.textShadow = preview.textShadowCss || 'none';
    const align = preview.textAlign || 'center';
    contentEl.style.textAlign = align;
    contentEl.style.alignItems = align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center';

    if (preview.kind === 'clear-text') {
      return;
    }

    if (preview.kind === 'logo') {
      contentEl.style.textAlign = 'center';
      contentEl.style.alignItems = 'center';
      if (preview.logoImageUrl && preview.logoDisplayMode === 'fullscreen') {
        contentEl.style.padding = '0';
        const img = document.createElement('img');
        img.className = 'stage-full-img';
        img.src = mediaUrlWithPin(preview.logoImageUrl);
        img.alt = state.churchName || 'Logo';
        contentEl.appendChild(img);
      } else {
        if (preview.logoImageUrl) {
          const img = document.createElement('img');
          img.className = 'stage-logo-emblem';
          img.src = mediaUrlWithPin(preview.logoImageUrl);
          img.alt = state.churchName || 'Logo';
          contentEl.appendChild(img);
        } else {
          const cross = document.createElement('div');
          cross.style.cssText = 'font-size:clamp(16px,10cqw,34px);line-height:1;margin-bottom:4%;color:' + (preview.accentColor || '#d9a441') + ';';
          cross.textContent = '✝';
          contentEl.appendChild(cross);
        }
        const church = document.createElement('div');
        church.className = 'stage-heading';
        church.style.fontFamily = preview.headingFontCss || 'Georgia, serif';
        church.textContent = state.churchName || 'Sanctuary';
        contentEl.appendChild(church);
      }
      return;
    }

    if (preview.kind === 'image' && preview.imageUrl) {
      contentEl.style.padding = '0';
      contentEl.style.background = '#000000';
      const img = document.createElement('img');
      img.className = 'stage-full-img';
      img.src = mediaUrlWithPin(preview.imageUrl);
      img.alt = preview.slideLabel || 'Slide';
      contentEl.appendChild(img);
      return;
    }

    if (preview.kind === 'stage') {
      contentEl.style.background = '#0b0e14';
      contentEl.style.color = '#f8fafc';
      contentEl.style.textAlign = 'center';
      contentEl.style.alignItems = 'center';
      if (preview.heading) {
        const h = document.createElement('div');
        h.className = 'stage-heading';
        h.style.color = '#fde68a';
        h.textContent = preview.heading;
        contentEl.appendChild(h);
      }
      const l = document.createElement('div');
      l.className = 'stage-lines';
      l.textContent = (preview.lines || []).join('\\n') || preview.itemTitle || 'Stage Display';
      contentEl.appendChild(l);
      if (preview.nextPreviewText) {
        const nb = document.createElement('div');
        nb.className = 'stage-next-bar';
        nb.textContent = 'NEXT: ' + preview.nextPreviewText;
        contentEl.appendChild(nb);
      }
      return;
    }

    // Standard Slide / Dual-Column Bible / Holding Card
    if (preview.useLogoOnCard && preview.logoImageUrl) {
      const img = document.createElement('img');
      img.className = 'stage-logo-emblem';
      img.src = mediaUrlWithPin(preview.logoImageUrl);
      img.alt = 'Logo';
      contentEl.appendChild(img);
    }

    if (preview.dualColumns) {
      if (preview.heading) {
        const mh = document.createElement('div');
        mh.className = 'stage-heading';
        mh.style.color = preview.accentColor || '#d9a441';
        mh.style.fontFamily = preview.headingFontCss || 'Georgia, serif';
        mh.textContent = preview.heading;
        contentEl.appendChild(mh);
      }
      const dc = preview.dualColumns;
      const wrap = document.createElement('div');
      wrap.className = 'stage-dual';
      [
        { ver: dc.leftVersion, lines: dc.leftLines },
        { ver: dc.rightVersion, lines: dc.rightLines },
      ].forEach((col) => {
        const box = document.createElement('div');
        box.className = 'stage-dual-col';
        const v = document.createElement('div');
        v.className = 'stage-dual-ver';
        v.style.color = preview.accentColor || '#d9a441';
        v.textContent = col.ver;
        const b = document.createElement('div');
        b.className = 'stage-dual-body';
        b.textContent = (col.lines || []).join('\\n');
        box.appendChild(v);
        box.appendChild(b);
        wrap.appendChild(box);
      });
      contentEl.appendChild(wrap);
      return;
    }

    if (preview.heading) {
      const h = document.createElement('div');
      h.className = 'stage-heading';
      h.style.color = preview.accentColor || '#d9a441';
      h.style.fontFamily = preview.headingFontCss || 'Georgia, serif';
      h.textContent = preview.heading;
      contentEl.appendChild(h);
    }

    if (Array.isArray(preview.lines) && preview.lines.length > 0) {
      const l = document.createElement('div');
      l.className = 'stage-lines';
      if (preview.bold) l.style.fontWeight = '700';
      if (preview.italic) l.style.fontStyle = 'italic';
      if (preview.uppercase) l.style.textTransform = 'uppercase';
      l.textContent = preview.lines.join('\\n');
      contentEl.appendChild(l);
    } else if (!preview.heading) {
      const empty = document.createElement('div');
      empty.className = 'stage-lines';
      empty.style.opacity = '0.65';
      empty.textContent = preview.itemTitle || 'Ready';
      contentEl.appendChild(empty);
    }
  }

  function buildFallbackPreview(s) {
    return {
      kind: s.emergency === 'black' ? 'black' : s.emergency === 'logo' ? 'logo' : 'slide',
      badge: s.liveSlideLabel || 'LIVE',
      itemTitle: s.liveItemTitle || 'Ready',
      slideLabel: s.liveSlideLabel || '',
      heading: s.liveHeading,
      lines: s.liveLines || [],
      backgroundCss: 'linear-gradient(145deg, #101626, #1c2438)',
      textColor: '#f8fafc',
      accentColor: '#d9a441',
      mutedTextColor: '#94a3b8',
      headingFontCss: 'Georgia, serif',
      bodyFontCss: 'sans-serif',
      textShadowCss: 'none',
    };
  }

  function renderState(s) {
    if (!s) return;
    currentState = s;
    document.getElementById('churchName').textContent = s.churchName || 'Sanctuary';

    const screensCard = document.getElementById('screensCard');
    const screensTitle = document.getElementById('screensTitle');
    if (s.emergency && s.emergency !== 'none') {
      screensCard.className = 'screens-card live-override';
      screensTitle.className = 'screens-title override';
      screensTitle.textContent = '● OVERRIDE: ' + s.emergency.toUpperCase();
    } else {
      screensCard.className = 'screens-card';
      screensTitle.className = 'screens-title';
      screensTitle.textContent = 'LIVE SCREENS (TAP TO EXPAND)';
    }

    const tvPrev = s.tvPreview || buildFallbackPreview(s);
    const monPrev = s.monitorPreview || tvPrev;
    renderPreviewUnit('tv', tvPrev, s);
    renderPreviewUnit('mon', monPrev, s);
    updatePhoneAudioBanner(s);

    const route = s.activeRoute || 'both';
    document.getElementById('routeTv').className = 'route-btn' + (route === 'tv' ? ' active' : '');
    document.getElementById('routeMon').className = 'route-btn' + (route === 'monitor' ? ' active' : '');
    document.getElementById('routeBoth').className = 'route-btn' + (route === 'both' ? ' active' : '');

    const playBtn = document.getElementById('playBtn');
    playBtn.textContent = s.isPlaying ? '⏸ Pause Video' : '▶ Play Video';
    playBtn.className = 'btn-med' + (s.isPlaying ? ' playing' : '');

    const advBtn = document.getElementById('advanceBtn');
    if (s.isReturnToSaved) {
      advBtn.textContent = 'Return → ' + (s.nextLabel || 'Message');
      advBtn.className = 'btn-med return';
    } else if (s.nextLabel) {
      advBtn.textContent = 'Advance → ' + s.nextLabel;
      advBtn.className = 'btn-med';
    } else {
      advBtn.textContent = 'Logo →';
      advBtn.className = 'btn-med';
    }

    const choirBtn = document.getElementById('choirClickerBtn');
    if (s.liveIsChoir) {
      choirBtn.classList.remove('hidden');
      choirBtn.textContent = s.choirClickerEnabled
        ? '✓ Choir Clicker ON (TV Slides Only · Music Locked)'
        : 'Enable Choir Clicker (Keep Music Playing)';
      choirBtn.className = 'btn-med' + (s.choirClickerEnabled ? ' clicker-on' : '');
    } else {
      choirBtn.classList.add('hidden');
    }

    const emergGrid = document.getElementById('emergGrid');
    const btnResume = document.getElementById('btnResume');
    if (s.emergency && s.emergency !== 'none') {
      emergGrid.className = 'emerg-grid with-resume';
      btnResume.classList.remove('hidden');
    } else {
      emergGrid.className = 'emerg-grid';
      btnResume.classList.add('hidden');
    }
    document.getElementById('btnBlack').className = 'btn-emerg' + (s.emergency === 'black' ? ' active' : '');
    document.getElementById('btnLogo').className = 'btn-emerg' + (s.emergency === 'logo' ? ' active' : '');
    document.getElementById('btnClear').className = 'btn-emerg' + (s.emergency === 'clear-text' ? ' active' : '');

    // Slides strip for current item
    const strip = document.getElementById('slidesStrip');
    strip.innerHTML = '';
    if (s.liveItemId && Array.isArray(s.activeItemSlides) && s.activeItemSlides.length > 0) {
      for (const sl of s.activeItemSlides) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'slide-pill' + (sl.index === s.liveSlideIndex ? ' live' : '');
        b.textContent = sl.label;
        b.onclick = () => sendCmd({ type: 'GO_LIVE', itemId: s.liveItemId, slideIndex: sl.index });
        strip.appendChild(b);
      }
    }

    renderList();
  }

  function renderList() {
    const wrap = document.getElementById('listWrap');
    wrap.innerHTML = '';
    if (!currentState) return;

    if (activeTab === 'service') {
      for (const item of currentState.items || []) {
        const isLive = currentState.liveItemId === item.id;
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'list-row' + (isLive ? ' live' : '');
        row.onclick = () => sendCmd({ type: 'GO_LIVE', itemId: item.id, slideIndex: 0 });
        row.innerHTML =
          '<div class="list-row-main"><div class="list-row-title"></div><div class="list-row-sub"></div></div>' +
          (isLive ? '<span class="live-chip">LIVE</span>' : '');
        row.querySelector('.list-row-title').textContent = item.title;
        row.querySelector('.list-row-sub').textContent = item.hasVideo
          ? 'Video'
          : item.slideCount > 0
            ? item.slideCount + (item.slideCount === 1 ? ' slide' : ' slides')
            : 'Holding Title Card';
        wrap.appendChild(row);
      }
    } else {
      for (const part of currentState.program || []) {
        const isLive =
          currentState.liveItemId === 'program:' + part.id ||
          (part.linkedItemId && currentState.liveItemId === part.linkedItemId);
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'list-row' + (isLive ? ' live' : '');
        row.onclick = () => sendCmd({ type: 'GO_LIVE_PROGRAM_PART', partId: part.id });
        row.innerHTML =
          '<div class="list-row-main"><div class="list-row-title"></div><div class="list-row-sub"></div></div>' +
          (isLive ? '<span class="live-chip">LIVE</span>' : '');
        row.querySelector('.list-row-title').textContent = part.name;
        row.querySelector('.list-row-sub').textContent = part.linkedItemId
          ? 'Linked slides'
          : 'Holding: ' + (part.fallbackHeading || part.name);
        wrap.appendChild(row);
      }
    }
  }

  async function connectAll() {
    if (eventSource) {
      try { eventSource.close(); } catch {}
      eventSource = null;
    }
    try {
      const resp = await fetch('/api/state?pin=' + encodeURIComponent(pin));
      if (resp.status === 401) {
        setConn(false, 'PIN Required');
        showPinPrompt(pin ? 'Incorrect PIN. Please try again.' : '');
        return;
      }
      hidePinPrompt();
      const data = await resp.json();
      renderState(data);
      setConn(true, 'Connected');

      eventSource = new EventSource('/api/events?pin=' + encodeURIComponent(pin));
      eventSource.onmessage = (ev) => {
        try {
          renderState(JSON.parse(ev.data));
          setConn(true, 'Connected');
        } catch {}
      };
      eventSource.onerror = () => {
        setConn(false, 'Reconnecting...');
      };
    } catch {
      setConn(false, 'Offline');
      setTimeout(connectAll, 2500);
    }
  }

  connectAll();
</script>
</body>
</html>`;
}

export class PhoneRemoteServer {
  private server: http.Server | null = null;
  private sseClients = new Set<ServerResponse>();
  private latestState: RemoteStatePayload | null = null;
  private allowedMediaById = new Map<string, string>();
  private port = 45678;
  private pin = generateFourDigitPin();
  private requirePin = true;
  private preferredAddress: string | null = null;
  private lastError: string | null = null;
  private tunnelProc: ChildProcess | null = null;
  private publicUrl: string | null = null;
  private tunnelStatus: 'off' | 'starting' | 'active' | 'error' = 'off';
  private tunnelError: string | null = null;
  private readonly onCommand: (cmd: RemoteCommand) => void;
  private readonly onStatusChange: (status: RemoteServerStatus) => void;
  private readonly mobileHtml = buildMobileRemoteHtml();

  constructor(options: {
    onCommand: (cmd: RemoteCommand) => void;
    onStatusChange: (status: RemoteServerStatus) => void;
  }) {
    this.onCommand = options.onCommand;
    this.onStatusChange = options.onStatusChange;
  }

  private registerMediaUrl(rawUrl?: string | null): string | null | undefined {
    if (!rawUrl) return rawUrl;
    const localPath = resolveLocalFileFromMediaUrl(rawUrl);
    if (!localPath) return rawUrl; // data:, http:, https: pass through unchanged
    const id = crypto.createHash('sha1').update(localPath).digest('hex').slice(0, 16);
    this.allowedMediaById.set(id, localPath);
    return `/api/media?id=${id}`;
  }

  private rewritePreviewMedia(preview?: RemoteScreenPreview): RemoteScreenPreview | undefined {
    if (!preview) return undefined;
    return {
      ...preview,
      imageUrl: this.registerMediaUrl(preview.imageUrl),
      logoImageUrl: this.registerMediaUrl(preview.logoImageUrl),
      videoUrl: this.registerMediaUrl(preview.videoUrl),
    };
  }

  private isAuthorized(reqUrl: URL): boolean {
    if (!this.requirePin) return true;
    const supplied = (reqUrl.searchParams.get('pin') ?? '').trim();
    return supplied === this.pin;
  }

  async getStatus(): Promise<RemoteServerStatus> {
    const running = Boolean(this.server && this.server.listening);
    const networks = running ? getLanNetworkOptions(this.port) : [];
    const allUrls = networks.map((n) => n.url);
    const matchedPreferred =
      this.preferredAddress && networks.find((n) => n.address === this.preferredAddress);
    const chosen = matchedPreferred || networks[0] || null;
    const primaryUrl = chosen?.url ?? (running ? `http://localhost:${this.port}` : null);
    const connectUrl =
      primaryUrl && this.requirePin
        ? `${primaryUrl}/?pin=${encodeURIComponent(this.pin)}`
        : primaryUrl;

    let qrDataUrl: string | null = null;
    if (connectUrl) {
      try {
        qrDataUrl = await QRCode.toDataURL(connectUrl, {
          width: 240,
          margin: 2,
          color: { dark: '#0f172a', light: '#ffffff' },
        });
      } catch {
        qrDataUrl = null;
      }
    }

    const publicConnectUrl =
      this.publicUrl && this.requirePin
        ? `${this.publicUrl}/?pin=${encodeURIComponent(this.pin)}`
        : this.publicUrl;

    let publicQrDataUrl: string | null = null;
    if (publicConnectUrl) {
      try {
        publicQrDataUrl = await QRCode.toDataURL(publicConnectUrl, {
          width: 240,
          margin: 2,
          color: { dark: '#0f172a', light: '#ffffff' },
        });
      } catch {
        publicQrDataUrl = null;
      }
    }

    return {
      running,
      port: this.port,
      primaryUrl,
      connectUrl,
      selectedAddress: chosen?.address ?? null,
      allUrls,
      networks,
      pin: this.pin,
      requirePin: this.requirePin,
      connectedClients: this.sseClients.size,
      qrDataUrl,
      publicUrl: this.publicUrl,
      publicConnectUrl,
      publicQrDataUrl,
      tunnelStatus: this.tunnelStatus,
      tunnelError: this.tunnelError,
      error: this.lastError,
    };
  }

  async startPublicTunnel(): Promise<RemoteServerStatus> {
    if (!this.server || !this.server.listening) {
      await this.start();
    }
    this.killTunnelProcess();
    this.publicUrl = null;
    this.tunnelError = null;
    this.tunnelStatus = 'starting';
    this.emitStatus();

    const sshBin =
      process.platform === 'win32'
        ? 'C:\\Windows\\System32\\OpenSSH\\ssh.exe'
        : '/usr/bin/ssh';
    const nullHosts = process.platform === 'win32' ? 'NUL' : '/dev/null';

    return new Promise<RemoteServerStatus>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        void this.getStatus().then((st) => {
          this.onStatusChange(st);
          resolve(st);
        });
      };

      const timeoutId = setTimeout(() => {
        if (this.tunnelStatus === 'starting') {
          this.tunnelStatus = 'error';
          this.tunnelError =
            'Timed out creating Web Link. Make sure your laptop has internet access (mobile data or Wi-Fi).';
          this.killTunnelProcess();
          finish();
        }
      }, 15_000);

      try {
        const proc = spawn(
          sshBin,
          [
            '-o',
            'StrictHostKeyChecking=no',
            '-o',
            `UserKnownHostsFile=${nullHosts}`,
            '-o',
            'ServerAliveInterval=30',
            '-o',
            'BatchMode=yes',
            '-o',
            'ConnectTimeout=10',
            '-R',
            `80:127.0.0.1:${this.port}`,
            'nokey@localhost.run',
          ],
          { windowsHide: true }
        );
        this.tunnelProc = proc;

        const handleOutput = (chunk: Buffer) => {
          const text = chunk.toString('utf8');
          const match = text.match(/https:\/\/[a-z0-9.-]+\.lhr\.life/i);
          if (match && !this.publicUrl) {
            clearTimeout(timeoutId);
            this.publicUrl = match[0];
            this.tunnelStatus = 'active';
            this.tunnelError = null;
            finish();
          }
        };

        proc.stdout?.on('data', handleOutput);
        proc.stderr?.on('data', handleOutput);

        proc.on('error', (err) => {
          clearTimeout(timeoutId);
          this.tunnelProc = null;
          this.publicUrl = null;
          this.tunnelStatus = 'error';
          this.tunnelError = `Could not start Web Link tunnel: ${err.message}`;
          finish();
        });

        proc.on('exit', () => {
          clearTimeout(timeoutId);
          if (this.tunnelProc === proc) {
            this.tunnelProc = null;
            if (this.tunnelStatus === 'starting') {
              this.tunnelStatus = 'error';
              this.tunnelError =
                'Web Link could not connect. Check that your laptop has internet access.';
              finish();
            } else if (this.tunnelStatus === 'active') {
              this.publicUrl = null;
              this.tunnelStatus = 'off';
              this.emitStatus();
            }
          }
        });
      } catch (err) {
        clearTimeout(timeoutId);
        this.tunnelStatus = 'error';
        this.tunnelError =
          err instanceof Error ? err.message : 'Failed to launch Web Link tunnel.';
        finish();
      }
    });
  }

  private killTunnelProcess(): void {
    if (this.tunnelProc) {
      try {
        this.tunnelProc.kill();
      } catch {
        // Ignore
      }
      this.tunnelProc = null;
    }
  }

  async stopPublicTunnel(): Promise<RemoteServerStatus> {
    this.killTunnelProcess();
    this.publicUrl = null;
    this.tunnelStatus = 'off';
    this.tunnelError = null;
    const status = await this.getStatus();
    this.onStatusChange(status);
    return status;
  }

  async selectAddress(address: string | null): Promise<RemoteServerStatus> {
    this.preferredAddress = address;
    const status = await this.getStatus();
    this.onStatusChange(status);
    return status;
  }

  private emitStatus(): void {
    void this.getStatus().then((status) => this.onStatusChange(status));
  }

  updateState(state: RemoteStatePayload): void {
    const rewritten: RemoteStatePayload = {
      ...state,
      tvPreview: this.rewritePreviewMedia(state.tvPreview),
      monitorPreview: this.rewritePreviewMedia(state.monitorPreview),
    };
    this.latestState = rewritten;
    if (this.sseClients.size === 0) return;
    const payload = `data: ${JSON.stringify(rewritten)}\n\n`;
    for (const res of Array.from(this.sseClients)) {
      try {
        res.write(payload);
      } catch {
        this.sseClients.delete(res);
      }
    }
  }

  async setRequirePin(requirePin: boolean): Promise<RemoteServerStatus> {
    this.requirePin = requirePin;
    const status = await this.getStatus();
    this.onStatusChange(status);
    return status;
  }

  async regeneratePin(): Promise<RemoteServerStatus> {
    this.pin = generateFourDigitPin();
    // Disconnect existing clients so old PIN sessions re-authenticate
    for (const res of Array.from(this.sseClients)) {
      try {
        res.end();
      } catch {
        // Ignore
      }
    }
    this.sseClients.clear();
    const status = await this.getStatus();
    this.onStatusChange(status);
    return status;
  }

  async start(preferredPort = 45678): Promise<RemoteServerStatus> {
    if (this.server && this.server.listening) {
      return this.getStatus();
    }
    this.lastError = null;

    const tryListen = (portToTry: number): Promise<number> =>
      new Promise((resolve, reject) => {
        const srv = http.createServer((req, res) => this.handleRequest(req, res));
        srv.once('error', (err: NodeJS.ErrnoException) => {
          srv.close();
          reject(err);
        });
        srv.listen(portToTry, '0.0.0.0', () => {
          const addr = srv.address();
          const boundPort = typeof addr === 'object' && addr ? addr.port : portToTry;
          this.server = srv;
          resolve(boundPort);
        });
      });

    try {
      this.port = await tryListen(preferredPort);
    } catch {
      try {
        this.port = await tryListen(0);
      } catch (err) {
        this.lastError =
          err instanceof Error ? err.message : 'Could not start local Phone Remote server.';
      }
    }

    const status = await this.getStatus();
    this.onStatusChange(status);
    return status;
  }

  async stop(): Promise<RemoteServerStatus> {
    this.killTunnelProcess();
    this.publicUrl = null;
    this.tunnelStatus = 'off';
    this.tunnelError = null;

    for (const res of Array.from(this.sseClients)) {
      try {
        res.end();
      } catch {
        // Ignore
      }
    }
    this.sseClients.clear();

    if (this.server) {
      const srv = this.server;
      this.server = null;
      await new Promise<void>((resolve) => srv.close(() => resolve()));
    }

    const status = await this.getStatus();
    this.onStatusChange(status);
    return status;
  }

  private handleRequest(req: IncomingMessage, res: ServerResponse): void {
    const url = new URL(req.url ?? '/', `http://localhost:${this.port}`);

    // Allow the dedicated Sanctuary Remote mobile app (Capacitor / Android / iOS) to call the API
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/ping') {
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      });
      res.end(
        JSON.stringify({
          ok: true,
          app: 'Sanctuary',
          requirePin: this.requirePin,
          churchName: this.latestState?.churchName ?? 'Sanctuary',
        })
      );
      return;
    }

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(this.mobileHtml);
      return;
    }

    if (req.method === 'GET' && url.pathname === '/manifest.json') {
      res.writeHead(200, {
        'Content-Type': 'application/manifest+json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(
        JSON.stringify({
          name: 'Sanctuary Phone Remote',
          short_name: 'Sanctuary',
          start_url: '/',
          display: 'standalone',
          background_color: '#0f1115',
          theme_color: '#0f1115',
        })
      );
      return;
    }

    if ((req.method === 'GET' || req.method === 'HEAD') && url.pathname === '/api/media') {
      if (!this.isAuthorized(url)) {
        res.writeHead(401, { 'Content-Type': 'text/plain' });
        res.end('PIN required');
        return;
      }
      const mediaId = (url.searchParams.get('id') ?? '').trim();
      const filePath = mediaId ? this.allowedMediaById.get(mediaId) : undefined;
      if (!filePath || !fs.existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Media not found');
        return;
      }
      try {
        const stat = fs.statSync(filePath);
        const fileSize = stat.size;
        const contentType = getMimeTypeForFile(filePath);
        const rangeHeader = req.headers.range;

        if (req.method === 'HEAD') {
          res.writeHead(200, {
            'Content-Type': contentType,
            'Content-Length': String(fileSize),
            'Accept-Ranges': 'bytes',
            'Cache-Control': 'private, max-age=60',
          });
          res.end();
          return;
        }

        if (rangeHeader) {
          const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
          if (!match) {
            res.writeHead(416, { 'Content-Range': `bytes */${fileSize}` });
            res.end();
            return;
          }
          const start = match[1]
            ? parseInt(match[1], 10)
            : Math.max(0, fileSize - parseInt(match[2] || '0', 10));
          const end = match[2] && match[1] ? parseInt(match[2], 10) : fileSize - 1;
          const safeStart = Math.max(0, Math.min(start, fileSize - 1));
          const safeEnd = Math.max(safeStart, Math.min(end, fileSize - 1));
          const chunkSize = safeEnd - safeStart + 1;

          res.writeHead(206, {
            'Content-Type': contentType,
            'Content-Length': String(chunkSize),
            'Content-Range': `bytes ${safeStart}-${safeEnd}/${fileSize}`,
            'Accept-Ranges': 'bytes',
            'Cache-Control': 'no-store',
          });
          fs.createReadStream(filePath, { start: safeStart, end: safeEnd }).pipe(res);
          return;
        }

        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Length': String(fileSize),
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'private, max-age=60',
        });
        fs.createReadStream(filePath).pipe(res);
      } catch {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Could not read media file');
      }
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/state') {
      if (!this.isAuthorized(url)) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'PIN required' }));
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      });
      res.end(
        JSON.stringify(
          this.latestState ?? {
            churchName: 'Sanctuary',
            emergency: 'none',
            isPlaying: false,
            choirClickerEnabled: false,
            liveItemId: null,
            liveSlideIndex: 0,
            liveItemTitle: 'Ready',
            liveSlideLabel: '',
            liveLines: [],
            liveIsVideo: false,
            liveIsChoir: false,
            activeItemSlides: [],
            items: [],
            program: [],
          }
        )
      );
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/events') {
      if (!this.isAuthorized(url)) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'PIN required' }));
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });
      res.write('\n');
      if (this.latestState) {
        res.write(`data: ${JSON.stringify(this.latestState)}\n\n`);
      }
      this.sseClients.add(res);
      this.emitStatus();

      req.on('close', () => {
        this.sseClients.delete(res);
        this.emitStatus();
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/command') {
      if (!this.isAuthorized(url)) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'PIN required' }));
        return;
      }
      let rawBody = '';
      req.on('data', (chunk) => {
        rawBody += String(chunk);
        if (rawBody.length > 16384) {
          res.writeHead(413);
          res.end();
        }
      });
      req.on('end', () => {
        try {
          const parsed = JSON.parse(rawBody) as RemoteCommand;
          if (!parsed || typeof parsed.type !== 'string') {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Invalid command' }));
            return;
          }
          this.onCommand(parsed);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true }));
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Malformed JSON' }));
        }
      });
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
}
