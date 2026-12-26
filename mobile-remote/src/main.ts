import jsQR from 'jsqr';
import './styles.css';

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
  imageUrl?: string;
}

interface RemoteState {
  churchName: string;
  emergency: 'none' | 'black' | 'logo' | 'clear-text';
  isPlaying: boolean;
  choirClickerEnabled: boolean;
  activeRoute?: 'both' | 'tv' | 'monitor';
  liveItemId: string | null;
  liveSlideIndex: number;
  liveItemTitle: string;
  liveSlideLabel: string;
  liveHeading?: string;
  liveLines: string[];
  liveIsVideo: boolean;
  liveIsChoir: boolean;
  tvPreview?: ScreenPreview;
  monitorPreview?: ScreenPreview;
  activeItemSlides: Array<{ index: number; label: string; preview: string }>;
  items: Array<{ id: string; title: string; subtitle?: string; type: string; slideCount: number }>;
  program: Array<{ id: string; title: string; linkedItemId?: string }>;
}

interface SavedConnection {
  url: string;
  pin: string;
  churchName: string;
}

const STORAGE_CONN_KEY = 'sanctuary.mobile.connection.v1';
const STORAGE_RECENT_KEY = 'sanctuary.mobile.recent.v1';
const STORAGE_THEME_KEY = 'sanctuary.mobile.theme.v1';

let serverUrl = '';
let pin = '';
let connected = false;
let remoteState: RemoteState | null = null;
let activeTab: 'slides' | 'service' | 'program' = 'slides';
let connectError = '';
let connecting = false;
let scanning = false;
let pollTimer: number | null = null;
let scannerStream: MediaStream | null = null;
let scannerRaf: number | null = null;

function loadTheme(): 'dark' | 'pink' {
  const saved = localStorage.getItem(STORAGE_THEME_KEY);
  return saved === 'pink' ? 'pink' : 'dark';
}

function applyTheme(theme: 'dark' | 'pink') {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(STORAGE_THEME_KEY, theme);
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
    // If it looks like an IP address, default to http:// + :45678 if port missing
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
  render();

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
    render();
  }
}

async function fetchStateOnce(): Promise<boolean> {
  if (!serverUrl) return false;
  try {
    const resp = await fetch(
      `${serverUrl}/api/state?pin=${encodeURIComponent(pin)}`,
      { cache: 'no-store' }
    );
    if (resp.status === 401) {
      connectError = 'Incorrect 4-digit PIN. Please check the PIN shown on your Sanctuary laptop.';
      disconnect(false);
      return false;
    }
    if (!resp.ok) {
      return false;
    }
    const data = (await resp.json()) as RemoteState;
    remoteState = data;
    connected = true;
    connectError = '';
    saveRecent({ url: serverUrl, pin, churchName: data.churchName || 'Sanctuary' });
    render();
    return true;
  } catch {
    return false;
  }
}

async function connectToServer(rawUrl: string, rawPin: string) {
  const parsed = normalizeServerInput(rawUrl);
  if (!parsed.baseUrl) {
    connectError = 'Please scan the QR code or enter your Sanctuary Web Link / IP address.';
    render();
    return;
  }
  serverUrl = parsed.baseUrl;
  pin = (parsed.extractedPin ?? rawPin).trim();
  connecting = true;
  connectError = '';
  render();

  const ok = await fetchStateOnce();
  connecting = false;
  if (!ok) {
    if (!connectError) {
      connectError =
        'Could not reach Sanctuary laptop. Make sure Phone Remote is ON (or click "Create Web Link" on the laptop if using 4G/5G or hotspot).';
    }
    render();
    return;
  }

  if (pollTimer !== null) window.clearInterval(pollTimer);
  pollTimer = window.setInterval(() => {
    void fetchStateOnce();
  }, 1400);
}

function disconnect(clearError = true) {
  stopScanner();
  if (pollTimer !== null) {
    window.clearInterval(pollTimer);
    pollTimer = null;
  }
  connected = false;
  remoteState = null;
  if (clearError) connectError = '';
  render();
}

async function sendCommand(payload: Record<string, unknown>) {
  if (!serverUrl) return;
  try {
    await fetch(`${serverUrl}/api/command?pin=${encodeURIComponent(pin)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    window.setTimeout(() => void fetchStateOnce(), 150);
  } catch {
    // Ignore transient network hiccup; poll loop will resync
  }
}

function renderPreviewCard(title: string, preview?: ScreenPreview): string {
  if (!preview) {
    return `
      <div class="preview-card">
        <div class="preview-head"><span>${esc(title)}</span><span>LIVE</span></div>
        <div class="preview-screen" style="background:#0c0b10;color:#94a3b8;">
          <div class="preview-lines">Waiting for slide...</div>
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

function render() {
  const root = document.getElementById('app');
  if (!root) return;
  const theme = loadTheme();

  if (!connected || !remoteState) {
    const recents = loadRecent();
    root.innerHTML = `
      <div class="topbar">
        <div class="brand">
          <div class="brand-badge">✝</div>
          <div class="brand-text">
            <div class="brand-title">SANCTUARY REMOTE</div>
            <div class="brand-sub"><span class="dot"></span> Not connected</div>
          </div>
        </div>
        <button class="btn btn--sm" id="btn-theme">${theme === 'pink' ? 'Dark' : 'Pink'}</button>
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
              <button class="btn btn--primary btn--big" id="btn-scan">📷 Scan QR Code on Laptop</button>
              <p class="steps-hint">
                Works over <strong>4G/5G Mobile Data, Hotspot, or Church Wi-Fi</strong>:<br/>
                1. Open <strong>Sanctuary</strong> on your laptop & click <strong>Phone</strong>.<br/>
                2. Click <strong>Create Web Link</strong> (for any internet/hotspot) and scan the QR code!
              </p>
            `
        }
      </div>

      <div class="card">
        <p class="card-title">Or Connect with Link & 4-Digit PIN</p>
        ${connectError ? `<div class="error-box">${esc(connectError)}</div>` : ''}
        <div class="field">
          <label for="inp-url">Sanctuary Web Link or Local IP</label>
          <input
            id="inp-url"
            class="input"
            type="text"
            placeholder="https://xxxx.lhr.life or 10.0.0.34:45678"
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

    document.getElementById('btn-theme')?.addEventListener('click', () => {
      applyTheme(theme === 'pink' ? 'dark' : 'pink');
      render();
    });
    document.getElementById('btn-scan')?.addEventListener('click', () => void startScanner());
    document.getElementById('btn-stop-scan')?.addEventListener('click', () => {
      stopScanner();
      render();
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
        <div class="brand-badge">✝</div>
        <div class="brand-text">
          <div class="brand-title">${esc(st.churchName || 'SANCTUARY')}</div>
          <div class="brand-sub">
            <span class="dot dot--ok"></span>
            Live · ${esc(st.liveItemTitle || 'Ready')} ${st.liveSlideLabel ? `(${esc(st.liveSlideLabel)})` : ''}
          </div>
        </div>
      </div>
      <div style="display:flex;gap:6px;">
        <button class="btn btn--sm" id="btn-theme">${theme === 'pink' ? 'Dark' : 'Pink'}</button>
        <button class="btn btn--sm" id="btn-disconnect">Exit</button>
      </div>
    </div>

    <div class="previews-grid">
      ${renderPreviewCard('TV (CONGREGATION)', st.tvPreview)}
      ${renderPreviewCard('MONITOR', st.monitorPreview)}
    </div>

    <div class="nav-controls">
      <button class="btn btn--big" id="btn-prev">◀ Prev</button>
      <button class="btn btn--primary btn--big" id="btn-next">NEXT ▶</button>
    </div>

    ${
      st.liveIsVideo || st.liveIsChoir
        ? `
          <div class="nav-controls">
            <button class="btn ${st.isPlaying ? 'btn--active' : ''}" id="btn-play">
              ${st.isPlaying ? '⏸ Pause Video' : '▶ Play Video'}
            </button>
            <button class="btn ${st.choirClickerEnabled ? 'btn--active' : ''}" id="btn-clicker">
              ${st.choirClickerEnabled ? '✓ Choir Clicker ON' : 'Choir Clicker'}
            </button>
          </div>
        `
        : ''
    }

    <div class="quick-grid">
      <button class="btn btn--sm ${st.emergency === 'black' ? 'btn--danger-active' : ''}" id="btn-black">BLACK</button>
      <button class="btn btn--sm ${st.emergency === 'logo' ? 'btn--active' : ''}" id="btn-logo">LOGO</button>
      <button class="btn btn--sm ${st.emergency === 'clear-text' ? 'btn--active' : ''}" id="btn-clear">CLEAR</button>
    </div>

    <div class="quick-grid">
      <button class="btn btn--sm ${route === 'both' ? 'btn--active' : ''}" data-route="both">TV + Monitor</button>
      <button class="btn btn--sm ${route === 'tv' ? 'btn--active' : ''}" data-route="tv">TV Only</button>
      <button class="btn btn--sm ${route === 'monitor' ? 'btn--active' : ''}" data-route="monitor">Monitor Only</button>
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
                          <div class="list-item-sub">${esc(it.subtitle || `${it.slideCount} slides`)}</div>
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
                          <div class="list-item-title">${esc(pg.title)}</div>
                          <div class="list-item-sub">${pg.linkedItemId ? 'Linked to service item' : 'Program card'}</div>
                        </div>
                      </button>
                    `
                  )
                  .join('')
        }
      </div>
    </div>
  `;

  document.getElementById('btn-theme')?.addEventListener('click', () => {
    applyTheme(theme === 'pink' ? 'dark' : 'pink');
    render();
  });
  document.getElementById('btn-disconnect')?.addEventListener('click', () => disconnect(true));
  document.getElementById('btn-prev')?.addEventListener('click', () => void sendCommand({ type: 'PREV_SLIDE' }));
  document.getElementById('btn-next')?.addEventListener('click', () => void sendCommand({ type: 'NEXT_SLIDE' }));
  document.getElementById('btn-play')?.addEventListener('click', () => void sendCommand({ type: 'TOGGLE_PLAY' }));
  document.getElementById('btn-clicker')?.addEventListener('click', () => void sendCommand({ type: 'TOGGLE_CHOIR_CLICKER' }));
  document.getElementById('btn-black')?.addEventListener('click', () => void sendCommand({ type: 'TOGGLE_EMERGENCY', emergency: 'black' }));
  document.getElementById('btn-logo')?.addEventListener('click', () => void sendCommand({ type: 'TOGGLE_EMERGENCY', emergency: 'logo' }));
  document.getElementById('btn-clear')?.addEventListener('click', () => void sendCommand({ type: 'TOGGLE_EMERGENCY', emergency: 'clear-text' }));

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
        render();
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
      if (id) void sendCommand({ type: 'GO_LIVE_PROGRAM', slotId: id });
    });
  });
}

// Boot
applyTheme(loadTheme());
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
render();
