import jsQR from 'jsqr';
import './styles.css';

type MobileTheme = 'dark' | 'light' | 'pink';

interface ScreenPreview {
  kind: string;
  badge: string;
  itemTitle: string;
  slideLabel: string;
  heading?: string;
  lines: string[];
  backgroundCss: string;
  textColor: string;
  accentColor: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
}

interface RemoteState {
  churchName: string;
  emergency: 'none' | 'black' | 'logo' | 'clear-text';
  isPlaying: boolean;
  choirClickerEnabled: boolean;
  activeRoute?: 'both' | 'tv' | 'monitor';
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
  tvPreview?: ScreenPreview;
  monitorPreview?: ScreenPreview;
  activeItemSlides: Array<{ index: number; label: string; preview: string }>;
  items: Array<{ id: string; title: string; type: string; slideCount: number; hasVideo: boolean }>;
  program: Array<{ id: string; name: string; linkedItemId: string | null; fallbackHeading: string }>;
}

interface SavedConnection {
  url: string;
  pin: string;
  churchName: string;
}

const STORAGE_CONN_KEY = 'sanctuary.mobile.connection.v1';
const STORAGE_RECENT_KEY = 'sanctuary.mobile.recent.v1';
const STORAGE_THEME_KEY = 'sanctuary.mobile.theme.v1';

const ALERT_PRESETS = [
  '5 minutes left',
  '2 minutes left',
  'Mic 2 battery low',
  'Choir please get ready',
  'Please invite congregation to stand',
];

let serverUrl = '';
let pin = '';
let connected = false;
let remoteState: RemoteState | null = null;
let lastStateHash = '';
let activeTab: 'slides' | 'service' | 'program' = 'slides';
let menuOpen = false;
let showPreviews = true;
let alertDraft = '';
let connectError = '';
let connecting = false;
let scanning = false;
let pollTimer: number | null = null;
let eventSource: EventSource | null = null;
let scannerStream: MediaStream | null = null;
let scannerRaf: number | null = null;

// Persistent phone audio player (mounted on document.body so UI re-renders never interrupt audio)
let phoneAudioEl: HTMLVideoElement | null = null;
let phoneAudioSrc = '';
let phoneAudioUnlocked = false;
let phoneAudioBlocked = false;

function getPhoneAudioEl(): HTMLVideoElement {
  if (!phoneAudioEl) {
    const el = document.createElement('video');
    el.id = 'sanctuary-phone-audio';
    el.playsInline = true;
    el.preload = 'auto';
    el.style.position = 'fixed';
    el.style.width = '1px';
    el.style.height = '1px';
    el.style.opacity = '0.001';
    el.style.pointerEvents = 'none';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    phoneAudioEl = el;
  }
  return phoneAudioEl;
}

function stopPhoneAudio() {
  if (phoneAudioEl) {
    try {
      phoneAudioEl.pause();
      phoneAudioEl.removeAttribute('src');
      phoneAudioEl.load();
    } catch {
      // ignore
    }
  }
  phoneAudioSrc = '';
  phoneAudioBlocked = false;
}

function unlockPhoneAudio() {
  phoneAudioUnlocked = true;
  phoneAudioBlocked = false;
  if (remoteState) {
    syncPhoneAudio(remoteState);
  }
  render(true);
}

function syncPhoneAudio(st: RemoteState | null) {
  if (!st || !connected || !st.audioToPhone) {
    if (phoneAudioEl && !phoneAudioEl.paused) {
      phoneAudioEl.pause();
    }
    return;
  }

  const rawVideoPath = st.tvPreview?.videoUrl || st.monitorPreview?.videoUrl || null;
  if (!rawVideoPath) {
    if (phoneAudioEl && !phoneAudioEl.paused) {
      phoneAudioEl.pause();
    }
    return;
  }

  const fullUrl = `${serverUrl}${rawVideoPath}&pin=${encodeURIComponent(pin)}`;
  const el = getPhoneAudioEl();

  if (phoneAudioSrc !== fullUrl) {
    phoneAudioSrc = fullUrl;
    el.src = fullUrl;
    el.load();
  }

  const targetVol = typeof st.volume === 'number' ? Math.max(0, Math.min(1, st.volume)) : 0.85;
  el.volume = targetVol;
  el.muted = Boolean(st.isMuted);

  if (
    typeof st.videoTime === 'number' &&
    Number.isFinite(st.videoTime) &&
    el.readyState >= 1 &&
    Math.abs((el.currentTime || 0) - st.videoTime) > 1.6
  ) {
    try {
      el.currentTime = Math.max(0, st.videoTime);
    } catch {
      // ignore seek errors before metadata ready
    }
  }

  if (st.isPlaying) {
    if (el.paused) {
      el.play()
        .then(() => {
          phoneAudioUnlocked = true;
          if (phoneAudioBlocked) {
            phoneAudioBlocked = false;
            render(false);
          }
        })
        .catch(() => {
          if (!phoneAudioBlocked) {
            phoneAudioBlocked = true;
            render(false);
          }
        });
    }
  } else if (!el.paused) {
    el.pause();
  }
}

function loadTheme(): MobileTheme {
  const saved = localStorage.getItem(STORAGE_THEME_KEY);
  if (saved === 'light' || saved === 'pink' || saved === 'dark') return saved;
  return 'dark';
}

function applyTheme(theme: MobileTheme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(STORAGE_THEME_KEY, theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute(
      'content',
      theme === 'pink' ? '#fff3f7' : theme === 'light' ? '#f4f6fa' : '#0f1116'
    );
  }
}

function loadRecent(): SavedConnection[] {
  try {
    const raw = localStorage.getItem(STORAGE_RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 4) : [];
  } catch {
    return [];
  }
}

function saveRecent(conn: SavedConnection) {
  const list = loadRecent().filter((c) => c.url !== conn.url);
  list.unshift(conn);
  localStorage.setItem(STORAGE_RECENT_KEY, JSON.stringify(list.slice(0, 4)));
  localStorage.setItem(STORAGE_CONN_KEY, JSON.stringify(conn));
}

function normalizeServerInput(raw: string): { baseUrl: string; extractedPin?: string } {
  let clean = raw.trim();
  if (!clean) return { baseUrl: '' };

  if (!/^https?:\/\//i.test(clean)) {
    if (/^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/.*)?$/.test(clean)) {
      if (!clean.includes(':')) clean = `${clean}:45678`;
      clean = `http://${clean}`;
    } else {
      clean = `https://${clean}`;
    }
  }

  try {
    const u = new URL(clean);
    const extractedPin = u.searchParams.get('pin') ?? undefined;
    return { baseUrl: `${u.protocol}//${u.host}`, extractedPin };
  } catch {
    return { baseUrl: clean.replace(/\/+$/, '') };
  }
}

function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stopScanner() {
  scanning = false;
  if (scannerRaf !== null) {
    cancelAnimationFrame(scannerRaf);
    scannerRaf = null;
  }
  if (scannerStream) {
    scannerStream.getTracks().forEach((t) => t.stop());
    scannerStream = null;
  }
}

async function startScanner() {
  connectError = '';
  scanning = true;
  render(true);

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
    scannerStream = stream;
    const video = document.getElementById('qr-video') as HTMLVideoElement | null;
    if (!video) {
      stopScanner();
      return;
    }
    video.srcObject = stream;
    await video.play();

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const tick = () => {
      if (!scanning || !video || !ctx) return;
      if (video.readyState >= 2 && video.videoWidth > 0) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height, {
          inversionAttempts: 'dontInvert',
        });
        if (code && code.data) {
          stopScanner();
          const parsed = normalizeServerInput(code.data);
          if (parsed.baseUrl) {
            serverUrl = parsed.baseUrl;
            if (parsed.extractedPin) pin = parsed.extractedPin;
            void connectToServer(serverUrl, pin);
            return;
          }
        }
      }
      scannerRaf = requestAnimationFrame(tick);
    };
    scannerRaf = requestAnimationFrame(tick);
  } catch (err) {
    stopScanner();
    connectError =
      err instanceof Error
        ? `Camera unavailable: ${err.message}. You can paste the Web Link or IP address below.`
        : 'Camera permission denied. Paste the Web Link or IP address below.';
    render(true);
  }
}

function applyIncomingState(data: RemoteState) {
  const hash = JSON.stringify(data);
  const changed = hash !== lastStateHash;
  remoteState = data;
  connected = true;
  connectError = '';
  syncPhoneAudio(data);
  if (changed) {
    lastStateHash = hash;
    saveRecent({ url: serverUrl, pin, churchName: data.churchName || 'Sanctuary' });
    // Avoid disrupting typing inside the Stage Alert drawer input
    if (!menuOpen) {
      render(false);
    }
  }
}

async function fetchStateOnce(): Promise<boolean> {
  if (!serverUrl) return false;
  try {
    const resp = await fetch(`${serverUrl}/api/state?pin=${encodeURIComponent(pin)}`, {
      cache: 'no-store',
    });
    if (resp.status === 401) {
      connectError = 'Incorrect 4-digit PIN. Please check the PIN shown on your Sanctuary laptop.';
      disconnect(false);
      return false;
    }
    if (!resp.ok) return false;
    const data = (await resp.json()) as RemoteState;
    applyIncomingState(data);
    return true;
  } catch {
    return false;
  }
}

function startRealtimeStream() {
  if (eventSource) {
    eventSource.close();
    eventSource = null;
  }
  try {
    const es = new EventSource(`${serverUrl}/api/events?pin=${encodeURIComponent(pin)}`);
    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data) as RemoteState;
        applyIncomingState(data);
      } catch {
        // ignore malformed frame
      }
    };
    eventSource = es;
  } catch {
    // Fallback to polling timer
  }
}

async function connectToServer(rawUrl: string, rawPin: string) {
  const parsed = normalizeServerInput(rawUrl);
  if (!parsed.baseUrl) {
    connectError = 'Please scan the QR code or enter your Sanctuary address.';
    render(true);
    return;
  }
  serverUrl = parsed.baseUrl;
  pin = (parsed.extractedPin ?? rawPin).trim();
  connecting = true;
  connectError = '';
  render(true);

  const ok = await fetchStateOnce();
  connecting = false;
  if (!ok) {
    if (!connectError) {
      connectError =
        'Could not reach Sanctuary laptop. For offline Hotspot/Wi-Fi, click "Allow Firewall" once on the laptop (or use USB Tethering / Web Link).';
    }
    render(true);
    return;
  }

  startRealtimeStream();
  if (pollTimer !== null) window.clearInterval(pollTimer);
  pollTimer = window.setInterval(() => {
    void fetchStateOnce();
  }, 2500);
  render(true);
}

function disconnect(clearError = true) {
  stopScanner();
  stopPhoneAudio();
  if (eventSource) {
    eventSource.close();
    eventSource = null;
  }
  if (pollTimer !== null) {
    window.clearInterval(pollTimer);
    pollTimer = null;
  }
  connected = false;
  remoteState = null;
  lastStateHash = '';
  menuOpen = false;
  if (clearError) connectError = '';
  render(true);
}

async function sendCommand(payload: Record<string, unknown>) {
  if (!serverUrl) return;
  try {
    if (navigator.vibrate) navigator.vibrate(12);
    await fetch(`${serverUrl}/api/command?pin=${encodeURIComponent(pin)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    window.setTimeout(() => void fetchStateOnce(), 90);
  } catch {
    // ignore transient blip
  }
}

function renderPreviewCard(title: string, preview?: ScreenPreview): string {
  if (!preview) {
    return `
      <div class="preview-card">
        <div class="preview-head"><span>${esc(title)}</span><span>LIVE</span></div>
        <div class="preview-screen" style="background:#0c0b10;color:#94a3b8;">
          <div class="preview-lines">Waiting...</div>
        </div>
      </div>
    `;
  }
  const imgHtml = preview.imageUrl
    ? `<img src="${esc(`${serverUrl}${preview.imageUrl}&pin=${encodeURIComponent(pin)}`)}" alt="${esc(preview.slideLabel)}" />`
    : `
      ${preview.heading ? `<div class="preview-heading" style="color:${esc(preview.accentColor)}">${esc(preview.heading)}</div>` : ''}
      <div class="preview-lines" style="color:${esc(preview.textColor)}">${preview.lines.slice(0, 3).map((l) => esc(l)).join('<br/>')}</div>
    `;

  return `
    <div class="preview-card">
      <div class="preview-head">
        <span>${esc(title)}</span>
        <span>${esc(preview.badge || preview.slideLabel || 'LIVE')}</span>
      </div>
      <div class="preview-screen" style="background:${esc(preview.backgroundCss || '#000')};">
        ${imgHtml}
      </div>
    </div>
  `;
}

function render(force = false) {
  const root = document.getElementById('app');
  if (!root) return;
  const theme = loadTheme();

  // Preserve list scroll position across live updates
  const prevList = root.querySelector('.list') as HTMLElement | null;
  const savedScrollTop = !force && prevList ? prevList.scrollTop : 0;

  if (!connected || !remoteState) {
    const recents = loadRecent();
    root.innerHTML = `
      <div class="topbar">
        <div class="brand">
          <img src="/sanctuary-logo.png" alt="Sanctuary" class="brand-logo" />
          <div class="brand-text">
            <div class="brand-title">SANCTUARY REMOTE</div>
            <div class="brand-sub"><span class="dot"></span> Ready to pair</div>
          </div>
        </div>
        <div style="display:flex;gap:5px;">
          <button class="btn btn--sm ${theme === 'dark' ? 'btn--active' : ''}" data-set-theme="dark">Dark</button>
          <button class="btn btn--sm ${theme === 'light' ? 'btn--active' : ''}" data-set-theme="light">Light</button>
          <button class="btn btn--sm ${theme === 'pink' ? 'btn--active' : ''}" data-set-theme="pink">Pink</button>
        </div>
      </div>

      <div class="card">
        <p class="card-title">1-Tap QR Code Connect</p>
        ${
          scanning
            ? `
              <div class="scanner-box">
                <video id="qr-video" class="scanner-video" playsinline muted></video>
                <div class="scanner-frame"></div>
                <div class="scanner-hint">Point camera at the QR code on your Sanctuary laptop</div>
              </div>
              <button class="btn" id="btn-stop-scan">Cancel Camera</button>
            `
            : `
              <button class="btn btn--primary btn--big" id="btn-scan">Scan QR Code on Laptop</button>
              <p class="steps-hint">
                <strong>Offline (No Internet Needed):</strong> Plug in USB Cable (USB Tethering) or use your Phone Hotspot (click <em>Allow Firewall</em> once on the laptop).<br/>
                <strong>Any Network (4G/5G):</strong> Click <em>Web Link</em> in Sanctuary &amp; scan the QR code.
              </p>
            `
        }
      </div>

      <div class="card">
        <p class="card-title">Or Connect with Address &amp; PIN</p>
        ${connectError ? `<div class="error-box">${esc(connectError)}</div>` : ''}
        <div class="field">
          <label for="inp-url">Local IP or HTTPS Web Link</label>
          <input
            id="inp-url"
            class="input"
            type="text"
            placeholder="10.0.0.34:45678 or https://xxxx.lhr.life"
            value="${esc(serverUrl)}"
          />
        </div>
        <div class="field">
          <label for="inp-pin">4-Digit Operator PIN</label>
          <input
            id="inp-pin"
            class="input pin-input"
            type="tel"
            maxlength="6"
            placeholder="1234"
            value="${esc(pin)}"
          />
        </div>
        <button class="btn btn--primary" id="btn-connect" ${connecting ? 'disabled' : ''}>
          ${connecting ? 'Connecting...' : 'Connect to Sanctuary'}
        </button>

        ${
          recents.length > 0
            ? `
              <div class="field">
                <label>Saved Church Laptops</label>
                <div class="recent-row">
                  ${recents
                    .map(
                      (r, i) => `
                        <button class="btn btn--sm" data-recent="${i}">
                          ${esc(r.churchName)} (${esc(r.url.replace(/^https?:\/\//, ''))})
                        </button>
                      `
                    )
                    .join('')}
                </div>
              </div>
            `
            : ''
        }
      </div>
    `;

    root.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyTheme(btn.dataset.setTheme as MobileTheme);
        render(true);
      });
    });
    document.getElementById('btn-scan')?.addEventListener('click', () => void startScanner());
    document.getElementById('btn-stop-scan')?.addEventListener('click', () => {
      stopScanner();
      render(true);
    });
    document.getElementById('btn-connect')?.addEventListener('click', () => {
      const urlVal = (document.getElementById('inp-url') as HTMLInputElement)?.value ?? '';
      const pinVal = (document.getElementById('inp-pin') as HTMLInputElement)?.value ?? '';
      void connectToServer(urlVal, pinVal);
    });
    root.querySelectorAll<HTMLButtonElement>('[data-recent]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.recent);
        const rec = recents[idx];
        if (rec) {
          serverUrl = rec.url;
          pin = rec.pin;
          void connectToServer(rec.url, rec.pin);
        }
      });
    });
    return;
  }

  // Connected Live Control UI
  const st = remoteState;
  const route = st.activeRoute ?? 'both';

  root.innerHTML = `
    <div class="topbar">
      <div class="brand">
        <img src="/sanctuary-logo.png" alt="Sanctuary" class="brand-logo" />
        <div class="brand-text">
          <div class="brand-title">${esc(st.churchName || 'SANCTUARY')}</div>
          <div class="brand-sub">
            <span class="dot dot--ok"></span>
            ${esc(st.liveItemTitle || 'Ready')} ${st.liveSlideLabel ? `· ${esc(st.liveSlideLabel)}` : ''}
          </div>
        </div>
      </div>
      <div style="display:flex;gap:6px;">
        <button class="btn btn--sm" id="btn-toggle-previews" title="Show/hide live screen previews">
          ${showPreviews ? 'Hide TV' : 'Show TV'}
        </button>
        <button class="btn btn--icon ${menuOpen ? 'btn--active' : ''}" id="btn-menu" aria-label="Open menu">
          ☰
        </button>
      </div>
    </div>

    ${
      st.audioToPhone
        ? `
          <button
            class="btn btn--sm ${phoneAudioBlocked || !phoneAudioUnlocked ? 'btn--primary' : 'btn--active'}"
            id="btn-phone-audio"
            style="width:100%;"
          >
            ${
              phoneAudioBlocked || !phoneAudioUnlocked
                ? '🔊 Tap to Enable Phone Speaker / Earphone Audio'
                : st.isMuted
                  ? '🔇 Phone Audio Muted (Tap to Unmute)'
                  : '🔊 Phone Speaker / Earphone Audio Active'
            }
          </button>
        `
        : ''
    }

    ${
      showPreviews
        ? `
          <div class="previews-grid">
            ${renderPreviewCard('TV (CONGREGATION)', st.tvPreview)}
            ${renderPreviewCard('MONITOR', st.monitorPreview)}
          </div>
        `
        : ''
    }

    <div class="nav-controls">
      <button class="btn btn--big" id="btn-prev">◀ Prev</button>
      <button class="btn btn--primary btn--big" id="btn-next">NEXT ▶</button>
    </div>

    <div style="display:grid;grid-template-columns:1fr auto;gap:8px;">
      <button class="btn btn--sm" id="btn-advance">
        Advance Next Part ⏭ ${st.nextLabel ? `(${esc(st.nextLabel.slice(0, 18))})` : ''}
      </button>
      <button class="btn btn--sm ${st.choirClickerEnabled ? 'btn--active' : ''}" id="btn-clicker">
        ${st.choirClickerEnabled ? '✓ Clicker' : 'Clicker'}
      </button>
    </div>

    ${
      st.liveIsVideo || st.liveIsChoir
        ? `
          <div class="media-row">
            <button class="btn btn--sm ${st.isPlaying ? 'btn--active' : ''}" id="btn-play">
              ${st.isPlaying ? '⏸ Pause' : '▶ Play'}
            </button>
            <button class="btn btn--sm" id="btn-rew">-10s</button>
            <button class="btn btn--sm" id="btn-fwd">+10s</button>
            <button class="btn btn--sm" id="btn-mute">Mute</button>
          </div>
        `
        : ''
    }

    <div class="quick-grid">
      <button class="btn btn--sm ${st.emergency === 'black' ? 'btn--danger-active' : ''}" id="btn-black">BLACK</button>
      <button class="btn btn--sm ${st.emergency === 'logo' ? 'btn--active' : ''}" id="btn-logo">LOGO</button>
      <button class="btn btn--sm ${st.emergency === 'clear-text' ? 'btn--active' : ''}" id="btn-clear">CLEAR</button>
    </div>

    <div class="card">
      <div class="tabs">
        <button class="btn btn--sm ${activeTab === 'slides' ? 'btn--active' : ''}" data-tab="slides">
          Slides (${st.activeItemSlides.length})
        </button>
        <button class="btn btn--sm ${activeTab === 'service' ? 'btn--active' : ''}" data-tab="service">
          Service (${st.items.length})
        </button>
        <button class="btn btn--sm ${activeTab === 'program' ? 'btn--active' : ''}" data-tab="program">
          Program (${st.program.length})
        </button>
      </div>

      <div class="list">
        ${
          activeTab === 'slides'
            ? st.activeItemSlides.length > 0
              ? st.activeItemSlides
                  .map(
                    (sl) => `
                      <button class="list-item ${sl.index === st.liveSlideIndex ? 'list-item--live' : ''}" data-slide="${sl.index}">
                        <div class="list-item-main">
                          <div class="list-item-title">${esc(sl.label)}</div>
                          <div class="list-item-sub">${esc(sl.preview || '')}</div>
                        </div>
                        ${sl.index === st.liveSlideIndex ? '<span class="pill">LIVE</span>' : ''}
                      </button>
                    `
                  )
                  .join('')
              : '<p class="steps-hint">No slides in current item.</p>'
            : activeTab === 'service'
              ? st.items
                  .map(
                    (it) => `
                      <button class="list-item ${it.id === st.liveItemId ? 'list-item--live' : ''}" data-item="${esc(it.id)}">
                        <div class="list-item-main">
                          <div class="list-item-title">${esc(it.title)}</div>
                          <div class="list-item-sub">${it.hasVideo ? 'Video · ' : ''}${it.slideCount} slides</div>
                        </div>
                        ${it.id === st.liveItemId ? '<span class="pill">LIVE</span>' : ''}
                      </button>
                    `
                  )
                  .join('')
              : st.program
                  .map(
                    (pg) => `
                      <button class="list-item" data-program="${esc(pg.id)}">
                        <div class="list-item-main">
                          <div class="list-item-title">${esc(pg.name)}</div>
                          <div class="list-item-sub">${pg.linkedItemId ? 'Linked item' : esc(pg.fallbackHeading || 'Program card')}</div>
                        </div>
                      </button>
                    `
                  )
                  .join('')
        }
      </div>
    </div>

    ${
      menuOpen
        ? `
          <div class="drawer-backdrop" id="drawer-backdrop">
            <div class="drawer-panel" id="drawer-panel">
              <div class="drawer-head">
                <div class="brand">
                  <img src="/sanctuary-logo.png" alt="Sanctuary" class="brand-logo" style="width:28px;height:28px;" />
                  <strong style="font-size:14px;">Operator Menu</strong>
                </div>
                <button class="btn btn--sm" id="btn-close-menu">✕</button>
              </div>

              <div class="drawer-section">
                <p class="card-title">Output Routing</p>
                <div class="quick-grid">
                  <button class="btn btn--sm ${route === 'both' ? 'btn--active' : ''}" data-route="both">Both</button>
                  <button class="btn btn--sm ${route === 'tv' ? 'btn--active' : ''}" data-route="tv">TV Only</button>
                  <button class="btn btn--sm ${route === 'monitor' ? 'btn--active' : ''}" data-route="monitor">Monitor</button>
                </div>
              </div>

              <div class="drawer-section">
                <p class="card-title">Service Tools</p>
                <button class="btn btn--sm" id="btn-tool-covenant">Church Covenant (Go Live)</button>
                <div class="nav-controls">
                  <button class="btn btn--sm" id="btn-tool-countdown">Countdown</button>
                  <button class="btn btn--sm" id="btn-tool-announcements">Announcements</button>
                </div>
              </div>

              <div class="drawer-section">
                <p class="card-title">Stage Alert (Monitor Only)</p>
                <input
                  id="inp-alert"
                  class="input"
                  type="text"
                  placeholder="Silent message to Monitor..."
                  value="${esc(alertDraft)}"
                />
                <div class="nav-controls">
                  <button class="btn btn--primary btn--sm" id="btn-send-alert">Send (5s)</button>
                  <button class="btn btn--sm" id="btn-clear-alert">Clear Alert</button>
                </div>
                <div class="preset-chips">
                  ${ALERT_PRESETS.map(
                    (p) => `<button class="btn btn--sm" data-alert-preset="${esc(p)}">${esc(p)}</button>`
                  ).join('')}
                </div>
              </div>

              <div class="drawer-section">
                <p class="card-title">Appearance</p>
                <div class="quick-grid">
                  <button class="btn btn--sm ${theme === 'dark' ? 'btn--active' : ''}" data-set-theme="dark">Dark</button>
                  <button class="btn btn--sm ${theme === 'light' ? 'btn--active' : ''}" data-set-theme="light">Light</button>
                  <button class="btn btn--sm ${theme === 'pink' ? 'btn--active' : ''}" data-set-theme="pink">Pink</button>
                </div>
              </div>

              <div class="drawer-section" style="margin-top:auto;padding-top:10px;border-top:1px solid var(--border);">
                <span class="steps-hint" style="font-size:11px;">Connected to ${esc(serverUrl)}</span>
                <button class="btn btn--sm" id="btn-disconnect">Disconnect Laptop</button>
              </div>
            </div>
          </div>
        `
        : ''
    }
  `;

  // Restore scroll position
  const nextList = root.querySelector('.list') as HTMLElement | null;
  if (nextList && savedScrollTop > 0) {
    nextList.scrollTop = savedScrollTop;
  }

  document.getElementById('btn-phone-audio')?.addEventListener('click', () => {
    if (phoneAudioBlocked || !phoneAudioUnlocked) {
      unlockPhoneAudio();
    } else if (st.isMuted) {
      void sendCommand({ type: 'TOGGLE_MUTE' });
    } else {
      syncPhoneAudio(st);
    }
  });
  document.getElementById('btn-toggle-previews')?.addEventListener('click', () => {
    showPreviews = !showPreviews;
    render(true);
  });
  document.getElementById('btn-menu')?.addEventListener('click', () => {
    menuOpen = !menuOpen;
    render(true);
  });
  document.getElementById('btn-close-menu')?.addEventListener('click', () => {
    menuOpen = false;
    render(true);
  });
  document.getElementById('drawer-backdrop')?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement)?.id === 'drawer-backdrop') {
      menuOpen = false;
      render(true);
    }
  });

  document.getElementById('btn-prev')?.addEventListener('click', () => void sendCommand({ type: 'PREV_SLIDE' }));
  document.getElementById('btn-next')?.addEventListener('click', () => void sendCommand({ type: 'NEXT_SLIDE' }));
  document.getElementById('btn-advance')?.addEventListener('click', () => void sendCommand({ type: 'NEXT_SERVICE_ITEM' }));
  document.getElementById('btn-play')?.addEventListener('click', () => void sendCommand({ type: 'TOGGLE_PLAY' }));
  document.getElementById('btn-rew')?.addEventListener('click', () => void sendCommand({ type: 'SEEK_RELATIVE', deltaSeconds: -10 }));
  document.getElementById('btn-fwd')?.addEventListener('click', () => void sendCommand({ type: 'SEEK_RELATIVE', deltaSeconds: 10 }));
  document.getElementById('btn-mute')?.addEventListener('click', () => void sendCommand({ type: 'TOGGLE_MUTE' }));
  document.getElementById('btn-clicker')?.addEventListener('click', () => void sendCommand({ type: 'TOGGLE_CHOIR_CLICKER' }));
  document.getElementById('btn-black')?.addEventListener('click', () => void sendCommand({ type: 'TOGGLE_EMERGENCY', emergency: 'black' }));
  document.getElementById('btn-logo')?.addEventListener('click', () => void sendCommand({ type: 'TOGGLE_EMERGENCY', emergency: 'logo' }));
  document.getElementById('btn-clear')?.addEventListener('click', () => void sendCommand({ type: 'TOGGLE_EMERGENCY', emergency: 'clear-text' }));

  document.getElementById('btn-tool-covenant')?.addEventListener('click', () => {
    void sendCommand({ type: 'TRIGGER_COVENANT' });
    menuOpen = false;
    render(true);
  });
  document.getElementById('btn-tool-countdown')?.addEventListener('click', () => {
    void sendCommand({ type: 'TOGGLE_COUNTDOWN' });
    menuOpen = false;
    render(true);
  });
  document.getElementById('btn-tool-announcements')?.addEventListener('click', () => {
    void sendCommand({ type: 'TOGGLE_ANNOUNCEMENTS' });
    menuOpen = false;
    render(true);
  });

  const alertInput = document.getElementById('inp-alert') as HTMLInputElement | null;
  alertInput?.addEventListener('input', () => {
    alertDraft = alertInput.value;
  });
  document.getElementById('btn-send-alert')?.addEventListener('click', () => {
    const txt = (alertInput?.value ?? alertDraft).trim();
    if (txt) {
      void sendCommand({ type: 'SEND_STAGE_ALERT', text: txt, durationSeconds: 5 });
      alertDraft = '';
      menuOpen = false;
      render(true);
    }
  });
  document.getElementById('btn-clear-alert')?.addEventListener('click', () => {
    void sendCommand({ type: 'CLEAR_STAGE_ALERT' });
    menuOpen = false;
    render(true);
  });
  root.querySelectorAll<HTMLButtonElement>('[data-alert-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const txt = btn.dataset.alertPreset;
      if (txt) {
        void sendCommand({ type: 'SEND_STAGE_ALERT', text: txt, durationSeconds: 5 });
        menuOpen = false;
        render(true);
      }
    });
  });

  document.getElementById('btn-disconnect')?.addEventListener('click', () => disconnect(true));

  root.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyTheme(btn.dataset.setTheme as MobileTheme);
      render(true);
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-route]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = btn.dataset.route;
      if (r) void sendCommand({ type: 'SET_OUTPUT_ROUTE', route: r });
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.tab as 'slides' | 'service' | 'program';
      if (t) {
        activeTab = t;
        render(true);
      }
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-slide]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.slide);
      if (st.liveItemId) {
        void sendCommand({ type: 'GO_LIVE', itemId: st.liveItemId, slideIndex: idx });
      }
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.item;
      if (id) void sendCommand({ type: 'GO_LIVE', itemId: id, slideIndex: 0 });
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-program]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.program;
      if (id) void sendCommand({ type: 'GO_LIVE_PROGRAM_PART', partId: id });
    });
  });
}

// Boot
applyTheme(loadTheme());
// Unlock Android WebView audio on first user tap anywhere in the app
window.addEventListener(
  'pointerdown',
  () => {
    if (!phoneAudioUnlocked) {
      phoneAudioUnlocked = true;
      if (remoteState?.audioToPhone) {
        syncPhoneAudio(remoteState);
      }
    }
  },
  { passive: true }
);
try {
  const saved = localStorage.getItem(STORAGE_CONN_KEY);
  if (saved) {
    const parsed = JSON.parse(saved) as SavedConnection;
    serverUrl = parsed.url || '';
    pin = parsed.pin || '';
  }
} catch {
  // ignore
}
render(true);
