import { app, BrowserWindow, desktopCapturer, dialog, ipcMain, net, protocol, shell } from 'electron';
import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { pathToFileURL } from 'url';
import { DisplayManager, getPreloadPath } from './displayManager';
import { importDocumentFile } from './documentImporter';
import { runOfflineWindowsOcr } from './offlineOcr';
import { importPowerPointFile } from './pptImporter';
import { PhoneRemoteServer, RemoteStatePayload } from './remoteServer';
import { DisplayAssignments, OutputRole } from './types';

// Ensure video & audio playback never gets blocked by Chromium's autoplay policy during worship
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'sanctuary-media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      bypassCSP: true,
    },
  },
]);

let operatorWindow: BrowserWindow | null = null;
let lowerThirdWindow: BrowserWindow | null = null;
let displayManager: DisplayManager | null = null;
let phoneRemoteServer: PhoneRemoteServer | null = null;
let latestLiveSnapshot: unknown = null;

const isDev = !app.isPackaged && (process.argv.includes('--dev') || Boolean(process.env.SANCTUARY_DEV_URL));
const DEV_SERVER_URL = process.env.SANCTUARY_DEV_URL || 'http://localhost:5173';

function getAppUrl(hashRoute = ''): string {
  if (isDev && !app.isPackaged) {
    return hashRoute ? `${DEV_SERVER_URL}/#${hashRoute}` : DEV_SERVER_URL;
  }
  const indexFile = path.join(__dirname, '..', 'dist', 'index.html');
  const fileUrl = pathToFileURL(indexFile).toString();
  return hashRoute ? `${fileUrl}#${hashRoute}` : fileUrl;
}

function createOperatorWindow(): void {
  const iconCandidate = path.join(__dirname, '..', 'build', 'icon.png');
  operatorWindow = new BrowserWindow({
    width: 1380,
    height: 860,
    minWidth: 1080,
    minHeight: 680,
    title: 'Sanctuary — Operator Console',
    icon: fs.existsSync(iconCandidate) ? iconCandidate : undefined,
    backgroundColor: '#0F1115',
    autoHideMenuBar: true,
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  operatorWindow.on('closed', () => {
    operatorWindow = null;
    if (lowerThirdWindow && !lowerThirdWindow.isDestroyed()) {
      lowerThirdWindow.close();
    }
    lowerThirdWindow = null;
    displayManager?.dispose();
    void phoneRemoteServer?.stop();
  });

  void operatorWindow.loadURL(getAppUrl(''));
}

function registerIpcHandlers(): void {
  ipcMain.handle('sanctuary:get-display-status', () => {
    return displayManager?.getStatus() ?? null;
  });

  ipcMain.handle(
    'sanctuary:set-display-assignments',
    (_event, partial: Partial<DisplayAssignments>) => {
      return displayManager?.setAssignments(partial) ?? null;
    }
  );

  ipcMain.handle('sanctuary:swap-displays', () => {
    return displayManager?.swapDisplays() ?? null;
  });

  ipcMain.handle('sanctuary:set-outputs-live', (_event, active: boolean) => {
    const status = displayManager?.setOutputsLive(active) ?? null;
    if (active && latestLiveSnapshot) {
      // Push state right after creation as well (output windows also pull on mount)
      setTimeout(() => {
        displayManager?.broadcastToOutputs('sanctuary:state-update', latestLiveSnapshot);
      }, 250);
    }
    return status;
  });

  ipcMain.handle(
    'sanctuary:toggle-single-output',
    (_event, role: OutputRole, active: boolean) => {
      const status = displayManager?.toggleSingleOutput(role, active) ?? null;
      if (active && latestLiveSnapshot) {
        setTimeout(() => {
          displayManager?.broadcastToOutputs('sanctuary:state-update', latestLiveSnapshot);
        }, 250);
      }
      return status;
    }
  );

  ipcMain.handle('sanctuary:identify-displays', () => {
    displayManager?.identifyDisplays();
    return true;
  });

  ipcMain.handle('sanctuary:list-capture-sources', async () => {
    const sources = await desktopCapturer.getSources({
      types: ['window', 'screen'],
      thumbnailSize: { width: 480, height: 270 },
      fetchWindowIcons: true,
    });
    return sources
      .filter((src) => !src.name.startsWith('Sanctuary — '))
      .map((src) => ({
        id: src.id,
        name: src.name,
        kind: src.id.startsWith('screen:') ? 'screen' : 'window',
        thumbnailDataUrl: src.thumbnail.toDataURL(),
        appIconDataUrl:
          src.appIcon && !src.appIcon.isEmpty() ? src.appIcon.toDataURL() : null,
      }));
  });

  ipcMain.on('sanctuary:sync-state', (_event, snapshot: unknown) => {
    latestLiveSnapshot = snapshot;
    displayManager?.broadcastToOutputs('sanctuary:state-update', snapshot);
    if (lowerThirdWindow && !lowerThirdWindow.isDestroyed()) {
      lowerThirdWindow.webContents.send('sanctuary:state-update', snapshot);
    }
  });

  ipcMain.handle('sanctuary:get-state', () => {
    return latestLiveSnapshot;
  });

  ipcMain.handle('sanctuary:remote-get-status', async () => {
    return phoneRemoteServer?.getStatus() ?? null;
  });

  ipcMain.handle('sanctuary:remote-start', async () => {
    return phoneRemoteServer?.start() ?? null;
  });

  ipcMain.handle('sanctuary:remote-stop', async () => {
    return phoneRemoteServer?.stop() ?? null;
  });

  ipcMain.handle('sanctuary:remote-set-require-pin', async (_event, requirePin: boolean) => {
    return phoneRemoteServer?.setRequirePin(requirePin) ?? null;
  });

  ipcMain.handle('sanctuary:remote-regenerate-pin', async () => {
    return phoneRemoteServer?.regeneratePin() ?? null;
  });

  ipcMain.handle('sanctuary:remote-select-address', async (_event, address: string | null) => {
    return phoneRemoteServer?.selectAddress(address) ?? null;
  });

  ipcMain.handle('sanctuary:remote-start-tunnel', async () => {
    return phoneRemoteServer?.startPublicTunnel() ?? null;
  });

  ipcMain.handle('sanctuary:remote-stop-tunnel', async () => {
    return phoneRemoteServer?.stopPublicTunnel() ?? null;
  });

  ipcMain.handle('sanctuary:remote-allow-firewall', async () => {
    const status = await phoneRemoteServer?.getStatus();
    const port = status?.port ?? 45678;
    if (process.platform !== 'win32') {
      return { ok: true, message: 'No Windows Firewall rule needed on this OS.' };
    }
    const ruleName = 'Sanctuary Phone Remote';
    // Use official Windows UAC elevation prompt to add an inbound TCP rule for Sanctuary's port
    const psCmd = [
      `netsh advfirewall firewall delete rule name="${ruleName}" | Out-Null;`,
      `netsh advfirewall firewall add rule name="${ruleName}" dir=in action=allow protocol=TCP localport=${port} profile=any`,
    ].join(' ');
    return new Promise<{ ok: boolean; message: string }>((resolve) => {
      execFile(
        'powershell.exe',
        [
          '-NoProfile',
          '-ExecutionPolicy',
          'Bypass',
          '-Command',
          `Start-Process powershell.exe -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList '-NoProfile -ExecutionPolicy Bypass -Command ${psCmd.replace(/'/g, "''")}'`,
        ],
        (err) => {
          if (err) {
            resolve({
              ok: false,
              message:
                'Windows Firewall permission was cancelled. Click "Allow in Windows Firewall" and choose Yes on the Windows prompt.',
            });
            return;
          }
          resolve({
            ok: true,
            message: `Windows Firewall now allows incoming phone connections on TCP port ${port} (Wi-Fi, Hotspot & USB).`,
          });
        }
      );
    });
  });

  ipcMain.on('sanctuary:remote-sync-state', (_event, payload: RemoteStatePayload) => {
    phoneRemoteServer?.updateState(payload);
  });

  ipcMain.handle('sanctuary:pick-video-file', async () => {
    const win = operatorWindow ?? BrowserWindow.getFocusedWindow();
    const options: Electron.OpenDialogOptions = {
      title: 'Choose Video File',
      properties: ['openFile'],
      filters: [
        { name: 'Video Files', extensions: ['mp4', 'webm', 'mov', 'm4v', 'mkv'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    };
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) return null;
    const filePath = result.filePaths[0];
    const encoded = encodeURIComponent(filePath);
    return {
      filePath,
      fileName: path.basename(filePath),
      mediaUrl: `sanctuary-media://local/?path=${encoded}`,
    };
  });

  ipcMain.handle('sanctuary:pick-lyrics-file', async () => {
    const win = operatorWindow ?? BrowserWindow.getFocusedWindow();
    const options: Electron.OpenDialogOptions = {
      title: 'Import Song Lyrics (.txt)',
      properties: ['openFile'],
      filters: [
        { name: 'Text Files', extensions: ['txt', 'md'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    };
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) return null;
    const filePath = result.filePaths[0];
    const content = fs.readFileSync(filePath, 'utf-8');
    return {
      filePath,
      fileName: path.basename(filePath, path.extname(filePath)),
      content,
    };
  });

  ipcMain.handle('sanctuary:pick-image-file', async () => {
    const win = operatorWindow ?? BrowserWindow.getFocusedWindow();
    const options: Electron.OpenDialogOptions = {
      title: 'Choose Logo Picture',
      properties: ['openFile'],
      filters: [
        { name: 'Image Files', extensions: ['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    };
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) return null;
    const filePath = result.filePaths[0];
    const encoded = encodeURIComponent(filePath);
    return {
      filePath,
      fileName: path.basename(filePath),
      mediaUrl: `sanctuary-media://local/?path=${encoded}`,
    };
  });

  ipcMain.handle('sanctuary:import-ppt-file', async () => {
    const win = operatorWindow ?? BrowserWindow.getFocusedWindow();
    const options: Electron.OpenDialogOptions = {
      title: 'Import PowerPoint Presentation (.pptx / .ppt)',
      properties: ['openFile'],
      filters: [
        { name: 'PowerPoint Files', extensions: ['pptx', 'ppt'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    };
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) return null;
    const filePath = result.filePaths[0];
    return importPowerPointFile(filePath, app.getPath('userData'));
  });

  ipcMain.handle('sanctuary:import-document-file', async () => {
    const win = operatorWindow ?? BrowserWindow.getFocusedWindow();
    const options: Electron.OpenDialogOptions = {
      title: 'Import Song Lyrics from Word, PDF, or Text (.docx, .doc, .pdf, .txt)',
      properties: ['openFile'],
      filters: [
        {
          name: 'Lyrics Documents (Word, PDF, Text)',
          extensions: ['docx', 'doc', 'pdf', 'txt', 'md'],
        },
        { name: 'Word Documents', extensions: ['docx', 'doc'] },
        { name: 'PDF Files', extensions: ['pdf'] },
        { name: 'Text Files', extensions: ['txt', 'md'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    };
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) return null;
    const filePath = result.filePaths[0];
    return importDocumentFile(filePath);
  });

  ipcMain.handle('sanctuary:load-bundled-bible', async (_event, version: string) => {
    const safeVersion = version.replace(/[^a-z0-9_-]/gi, '').toLowerCase();
    const candidates = [
      path.join(__dirname, '..', 'dist', 'bibles', `${safeVersion}.json`),
      path.join(__dirname, '..', 'public', 'bibles', `${safeVersion}.json`),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        const raw = fs.readFileSync(candidate, 'utf-8').replace(/^\uFEFF/, '');
        return JSON.parse(raw);
      }
    }
    return null;
  });

  ipcMain.handle('sanctuary:load-bundled-hymnal', async () => {
    const candidates = [
      path.join(__dirname, '..', 'dist', 'hymnal', 'baptist-hymnal.json'),
      path.join(__dirname, '..', 'public', 'hymnal', 'baptist-hymnal.json'),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        const raw = fs.readFileSync(candidate, 'utf-8').replace(/^\uFEFF/, '');
        return JSON.parse(raw);
      }
    }
    return [];
  });

  ipcMain.handle('sanctuary:load-custom-bible', async (_event, version: string) => {
    const safeVersion = version.replace(/[^a-z0-9_-]/gi, '').toLowerCase();
    const filePath = path.join(app.getPath('userData'), 'custom-bibles', `${safeVersion}.json`);
    if (!fs.existsSync(filePath)) return null;
    try {
      const raw = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, '');
      return JSON.parse(raw);
    } catch {
      return null;
    }
  });

  ipcMain.handle('sanctuary:import-custom-bible', async (_event, version: string) => {
    const win = operatorWindow ?? BrowserWindow.getFocusedWindow();
    const options: Electron.OpenDialogOptions = {
      title: `Import Local ${version.toUpperCase()} Bible (.json)`,
      properties: ['openFile'],
      filters: [
        { name: 'Bible JSON Files', extensions: ['json'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    };
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) return null;

    const raw = fs.readFileSync(result.filePaths[0], 'utf-8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(raw);
    const safeVersion = version.replace(/[^a-z0-9_-]/gi, '').toLowerCase();
    const dir = path.join(app.getPath('userData'), 'custom-bibles');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${safeVersion}.json`), JSON.stringify(parsed), 'utf-8');
    return parsed;
  });

  ipcMain.handle(
    'sanctuary:fetch-esv-passage',
    async (_event, query: string, apiKey: string) => {
      const cleanKey = apiKey.trim();
      if (!cleanKey) {
        throw new Error('Add your free Crossway ESV API token (api.esv.org) in ESV Settings first.');
      }
      const params = new URLSearchParams({
        q: query,
        'include-passage-references': 'false',
        'include-verse-numbers': 'true',
        'include-first-verse-numbers': 'true',
        'include-footnotes': 'false',
        'include-footnote-body': 'false',
        'include-headings': 'false',
        'include-short-copyright': 'false',
        'include-copyright': 'false',
        'indent-paragraphs': '0',
      });
      const resp = await net.fetch(`https://api.esv.org/v3/passage/text/?${params.toString()}`, {
        headers: {
          Authorization: `Token ${cleanKey}`,
        },
      });
      if (!resp.ok) {
        if (resp.status === 401 || resp.status === 403) {
          throw new Error('ESV API token was rejected. Please verify your token from api.esv.org.');
        }
        throw new Error(`ESV API request failed (HTTP ${resp.status}).`);
      }
      const data = (await resp.json()) as { canonical?: string; passages?: string[] };
      return {
        canonical: data.canonical ?? query,
        text: Array.isArray(data.passages) ? data.passages.join('\n').trim() : '',
      };
    }
  );

  let cachedNivBibleId: string | null = null;

  ipcMain.handle(
    'sanctuary:fetch-niv-passage',
    async (_event, passageId: string, apiKey: string, explicitBibleId?: string) => {
      const cleanKey = apiKey.trim();
      if (!cleanKey) {
        throw new Error(
          'Add your API.Bible key (scripture.api.bible) or import a local NIV JSON file in Bible Setup.'
        );
      }

      let bibleId = explicitBibleId?.trim() || cachedNivBibleId;
      if (!bibleId) {
        const listResp = await net.fetch(
          'https://api.scripture.api.bible/v1/bibles?abbreviation=NIV',
          {
            headers: {
              'api-key': cleanKey,
              Accept: 'application/json',
            },
          }
        );
        if (!listResp.ok) {
          if (listResp.status === 401 || listResp.status === 403) {
            throw new Error(
              'API.Bible key was rejected. Please verify your key from scripture.api.bible.'
            );
          }
          throw new Error(`Could not list Bibles on API.Bible (HTTP ${listResp.status}).`);
        }
        const listJson = (await listResp.json()) as {
          data?: Array<{ id: string; abbreviation?: string; name?: string }>;
        };
        const found = listJson.data?.[0];
        if (!found?.id) {
          throw new Error(
            'Your API.Bible account does not currently have NIV enabled. Enable NIV in your API.Bible dashboard, paste its Bible ID, or import a local NIV JSON file.'
          );
        }
        bibleId = found.id;
        cachedNivBibleId = bibleId;
      }

      const params = new URLSearchParams({
        'content-type': 'text',
        'include-notes': 'false',
        'include-titles': 'false',
        'include-chapter-numbers': 'false',
        'include-verse-numbers': 'true',
      });
      const passageResp = await net.fetch(
        `https://api.scripture.api.bible/v1/bibles/${encodeURIComponent(bibleId)}/passages/${encodeURIComponent(passageId)}?${params.toString()}`,
        {
          headers: {
            'api-key': cleanKey,
            Accept: 'application/json',
          },
        }
      );
      if (!passageResp.ok) {
        throw new Error(`NIV passage lookup failed (HTTP ${passageResp.status}).`);
      }
      const passageData = (await passageResp.json()) as {
        data?: { reference?: string; content?: string };
      };
      return {
        bibleId,
        reference: passageData.data?.reference ?? passageId,
        text: passageData.data?.content ?? '',
      };
    }
  );

  ipcMain.handle('sanctuary:open-external-url', async (_event, url: string) => {
    const allowed = [
      'https://api.esv.org',
      'https://scripture.api.bible',
      'https://aistudio.google.com',
    ];
    if (allowed.some((prefix) => url.startsWith(prefix))) {
      await shell.openExternal(url);
      return true;
    }
    return false;
  });

  ipcMain.handle(
    'sanctuary:scan-hymn-image-offline',
    async (_event, filePath: string) => {
      return runOfflineWindowsOcr(filePath);
    }
  );

  let cachedWorkingGeminiModel: string | null = null;

  const discoverGeminiVisionModels = async (cleanKey: string): Promise<string[]> => {
    try {
      const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cleanKey)}`;
      const resp = await net.fetch(listUrl);
      if (!resp.ok) return [];
      const data = (await resp.json()) as {
        models?: Array<{
          name?: string;
          supportedGenerationMethods?: string[];
        }>;
      };
      const candidates = (data.models ?? [])
        .filter((m) => {
          const name = (m.name ?? '').toLowerCase();
          const methods = m.supportedGenerationMethods ?? [];
          if (!methods.includes('generateContent')) return false;
          if (!name.includes('gemini')) return false;
          if (
            name.includes('embedding') ||
            name.includes('imagen') ||
            name.includes('veo') ||
            name.includes('tts') ||
            name.includes('audio') ||
            name.includes('robotics') ||
            name.includes('computer-use')
          ) {
            return false;
          }
          return true;
        })
        .map((m) => (m.name ?? '').replace(/^models\//, ''))
        .filter(Boolean);

      // Rank newest Flash models first, then Pro models
      const scoreModel = (name: string): number => {
        let s = 0;
        if (name.includes('flash')) s += 50;
        if (name.includes('pro')) s += 30;
        if (name.includes('lite')) s += 10;
        if (name.includes('3')) s += 40;
        else if (name.includes('2.5')) s += 30;
        else if (name.includes('2.0')) s += 20;
        if (name.includes('latest')) s += 25;
        if (name.includes('exp') || name.includes('preview')) s -= 5;
        return s;
      };

      return candidates.sort((a, b) => scoreModel(b) - scoreModel(a));
    } catch {
      return [];
    }
  };

  ipcMain.handle(
    'sanctuary:scan-hymn-image',
    async (_event, filePath: string, apiKey: string) => {
      const cleanKey = apiKey.trim();
      if (!cleanKey) {
        throw new Error('Please paste your free Gemini API key (aistudio.google.com/apikey) first.');
      }
      if (!fs.existsSync(filePath)) {
        throw new Error('Selected song image file could not be found.');
      }

      const ext = path.extname(filePath).toLowerCase();
      const mimeType =
        ext === '.png'
          ? 'image/png'
          : ext === '.webp'
            ? 'image/webp'
            : ext === '.gif'
              ? 'image/gif'
              : 'image/jpeg';

      const base64Data = fs.readFileSync(filePath).toString('base64');

      const prompt = `You are a church presentation assistant. Transcribe the Christian hymn or worship song shown in this photo into clean JSON for projection slides.
Rules:
1. The photo may be rotated sideways (90 degrees). Read it in its natural upright orientation.
2. Ignore musical staff notation, chord symbols (like G, C, Am7), tempo marks, and page numbers.
3. Extract the song title, optional hymn number/key subtitle, and optional author.
4. Organize lyrics cleanly into sections with type "verse", "chorus", "bridge", or "ending".
5. Keep lines clean, properly capitalized, and natural to sing (4 lines per stanza where natural).
6. Return ONLY valid JSON matching this exact shape:
{
  "title": "Song Title",
  "subtitle": "Optional hymn # or key",
  "author": "Optional author",
  "sections": [
    { "type": "verse", "label": "V1", "lines": ["line 1", "line 2", "line 3", "line 4"] },
    { "type": "chorus", "label": "Chorus", "lines": ["line 1", "line 2"] }
  ]
}`;

      const requestBody = JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inlineData: { mimeType, data: base64Data } },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      });

      const tryModel = async (modelName: string) => {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(cleanKey)}`;
        const resp = await net.fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
        });
        return resp;
      };

      // Build ordered list of models to try: cached working model -> discovered live models -> sensible defaults
      const initialCandidates = cachedWorkingGeminiModel
        ? [cachedWorkingGeminiModel]
        : ['gemini-flash-latest', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];

      let discovered: string[] | null = null;
      const tried = new Set<string>();
      let lastErrorStatus = 0;
      let lastErrorBody = '';

      const queue = [...initialCandidates];

      while (queue.length > 0) {
        const modelName = queue.shift()!;
        if (tried.has(modelName)) continue;
        tried.add(modelName);

        const resp = await tryModel(modelName);

        if (resp.ok) {
          cachedWorkingGeminiModel = modelName;
          const payload = (await resp.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ text?: string }> };
            }>;
          };
          const text =
            payload.candidates?.[0]?.content?.parts
              ?.map((p) => p.text ?? '')
              .join('')
              .trim() ?? '';

          if (!text) {
            throw new Error('AI returned an empty response. Try a clearer photo of the lyrics.');
          }

          return { rawJsonText: text, modelUsed: modelName };
        }

        lastErrorStatus = resp.status;
        lastErrorBody = await resp.text().catch(() => '');

        // Auth/key errors: fail fast with a clear message
        if (resp.status === 401 || resp.status === 403) {
          throw new Error(
            'Gemini API key was rejected or invalid. Please verify your key from aistudio.google.com/apikey (or switch to Offline Scan).'
          );
        }

        // Model unavailable/deprecated (404) or quota/rate limit (429): auto-discover active models for this key!
        if ((resp.status === 404 || resp.status === 429 || resp.status === 400) && discovered === null) {
          discovered = await discoverGeminiVisionModels(cleanKey);
          for (const m of discovered) {
            if (!tried.has(m)) queue.push(m);
          }
        }
      }

      throw new Error(
        `Gemini AI scan failed (HTTP ${lastErrorStatus}): ${lastErrorBody.slice(0, 140)} — Tip: Switch to "Offline Scan" above to scan without internet or an API key.`
      );
    }
  );

  ipcMain.handle('sanctuary:pick-audio-file', async () => {
    const win = operatorWindow ?? BrowserWindow.getFocusedWindow();
    const options: Electron.OpenDialogOptions = {
      title: 'Choose Background Music File',
      properties: ['openFile'],
      filters: [
        { name: 'Audio Files', extensions: ['mp3', 'wav', 'm4a', 'ogg', 'aac', 'flac'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    };
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) return null;
    const filePath = result.filePaths[0];
    return {
      filePath,
      fileName: path.basename(filePath),
      mediaUrl: `sanctuary-media://local/?path=${encodeURIComponent(filePath)}`,
    };
  });

  ipcMain.handle('sanctuary:open-lower-third-window', (_event, bgMode = 'green') => {
    const safeBg = bgMode === 'blue' || bgMode === 'transparent' ? bgMode : 'green';
    const route = `/output/lower-third?bg=${safeBg}`;
    if (lowerThirdWindow && !lowerThirdWindow.isDestroyed()) {
      void lowerThirdWindow.loadURL(getAppUrl(route));
      lowerThirdWindow.focus();
      if (latestLiveSnapshot) {
        setTimeout(() => {
          lowerThirdWindow?.webContents.send('sanctuary:state-update', latestLiveSnapshot);
        }, 250);
      }
      return true;
    }

    const iconCandidate = path.join(__dirname, '..', 'build', 'icon.png');
    lowerThirdWindow = new BrowserWindow({
      width: 1280,
      height: 720,
      title: 'Sanctuary — Livestream Lower-Third',
      icon: fs.existsSync(iconCandidate) ? iconCandidate : undefined,
      transparent: safeBg === 'transparent',
      backgroundColor: safeBg === 'transparent' ? '#00000000' : safeBg === 'blue' ? '#0047BB' : '#00B140',
      autoHideMenuBar: true,
      webPreferences: {
        preload: getPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    lowerThirdWindow.on('closed', () => {
      lowerThirdWindow = null;
    });

    void lowerThirdWindow.loadURL(getAppUrl(route));
    lowerThirdWindow.webContents.once('did-finish-load', () => {
      if (latestLiveSnapshot && lowerThirdWindow && !lowerThirdWindow.isDestroyed()) {
        lowerThirdWindow.webContents.send('sanctuary:state-update', latestLiveSnapshot);
      }
    });
    return true;
  });

  ipcMain.handle(
    'sanctuary:export-service-file',
    async (_event, suggestedName: string, jsonText: string) => {
      const win = operatorWindow ?? BrowserWindow.getFocusedWindow();
      const safeName = (suggestedName || 'Sunday-Service')
        .replace(/[<>:"/\\|?*]+/g, '-')
        .trim();
      const options: Electron.SaveDialogOptions = {
        title: 'Export Sunday Service (.sanctuary)',
        defaultPath: `${safeName}.sanctuary`,
        filters: [
          { name: 'Sanctuary Service File', extensions: ['sanctuary'] },
          { name: 'JSON File', extensions: ['json'] },
        ],
      };
      const result = win
        ? await dialog.showSaveDialog(win, options)
        : await dialog.showSaveDialog(options);
      if (result.canceled || !result.filePath) return null;
      fs.writeFileSync(result.filePath, jsonText, 'utf8');
      return { filePath: result.filePath, fileName: path.basename(result.filePath) };
    }
  );

  ipcMain.handle('sanctuary:import-service-file', async () => {
    const win = operatorWindow ?? BrowserWindow.getFocusedWindow();
    const options: Electron.OpenDialogOptions = {
      title: 'Import Sunday Service (.sanctuary)',
      properties: ['openFile'],
      filters: [
        { name: 'Sanctuary Service File', extensions: ['sanctuary', 'json'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    };
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) return null;
    const filePath = result.filePaths[0];
    const jsonText = fs.readFileSync(filePath, 'utf8');
    return { filePath, fileName: path.basename(filePath), jsonText };
  });

  ipcMain.handle(
    'sanctuary:export-bulletin-pdf',
    async (_event, htmlContent: string, suggestedName: string, landscape = true) => {
      const win = operatorWindow ?? BrowserWindow.getFocusedWindow();
      const safeName = (suggestedName || 'Church-Program.pdf')
        .replace(/[<>:"/\\|?*]+/g, '-')
        .trim();
      const saveOpts: Electron.SaveDialogOptions = {
        title: `Export A4 ${landscape ? 'Landscape' : 'Portrait'} Church Program (PDF)`,
        defaultPath: safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`,
        filters: [{ name: 'PDF Document (Print & Canva)', extensions: ['pdf'] }],
      };
      const result = win
        ? await dialog.showSaveDialog(win, saveOpts)
        : await dialog.showSaveDialog(saveOpts);
      if (result.canceled || !result.filePath) return null;

      const printWin = new BrowserWindow({
        show: false,
        width: landscape ? 1122 : 794,
        height: landscape ? 794 : 1122,
        webPreferences: {
          sandbox: true,
          contextIsolation: true,
        },
      });
      try {
        await printWin.loadURL(
          `data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`
        );
        const pdfBuffer = await printWin.webContents.printToPDF({
          landscape: Boolean(landscape),
          pageSize: 'A4',
          printBackground: true,
          margins: { top: 0, bottom: 0, left: 0, right: 0 },
        });
        fs.writeFileSync(result.filePath, pdfBuffer);
        return result.filePath;
      } finally {
        if (!printWin.isDestroyed()) printWin.destroy();
      }
    }
  );

  ipcMain.handle(
    'sanctuary:export-bulletin-canva-svg',
    async (_event, outsideSvg: string, insideSvg: string, baseName: string) => {
      const win = operatorWindow ?? BrowserWindow.getFocusedWindow();
      const safeBase = (baseName || 'Church-Program')
        .replace(/[<>:"/\\|?*]+/g, '-')
        .replace(/\.svg$/i, '')
        .trim();
      const saveOpts: Electron.SaveDialogOptions = {
        title: 'Save Canva-Editable SVG Sheets (Outside + Inside)',
        defaultPath: `${safeBase}-Outside-Cover.svg`,
        filters: [{ name: 'Canva Vector SVG', extensions: ['svg'] }],
      };
      const result = win
        ? await dialog.showSaveDialog(win, saveOpts)
        : await dialog.showSaveDialog(saveOpts);
      if (result.canceled || !result.filePath) return null;

      const outPath = result.filePath;
      const dir = path.dirname(outPath);
      const baseNoExt = path.basename(outPath, path.extname(outPath)).replace(/-Outside-Cover$/i, '');
      const outsidePath = path.join(dir, `${baseNoExt}-Outside-Cover.svg`);
      const insidePath = path.join(dir, `${baseNoExt}-Inside-Program.svg`);
      fs.writeFileSync(outsidePath, outsideSvg, 'utf8');
      fs.writeFileSync(insidePath, insideSvg, 'utf8');
      return `${path.basename(outsidePath)} & ${path.basename(insidePath)}`;
    }
  );
}

app.whenReady().then(() => {
  // Serve user-selected local video/media files with full HTTP 206 byte-range support
  // so <video> always reports the exact full song duration and seeks instantaneously to any timestamp.
  protocol.handle('sanctuary-media', (request) => {
    try {
      const url = new URL(request.url);
      const rawPath = url.searchParams.get('path');
      if (!rawPath || !fs.existsSync(rawPath)) {
        return new Response('Media file not found', { status: 404 });
      }

      const stat = fs.statSync(rawPath);
      const fileSize = stat.size;
      const ext = path.extname(rawPath).toLowerCase();
      const mimeMap: Record<string, string> = {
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
      const contentType = mimeMap[ext] ?? 'application/octet-stream';

      const rangeHeader = request.headers.get('range');
      if (rangeHeader) {
        const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
        if (!match) {
          return new Response('Invalid Range header', {
            status: 416,
            headers: { 'Content-Range': `bytes */${fileSize}` },
          });
        }

        const start = match[1] ? parseInt(match[1], 10) : Math.max(0, fileSize - parseInt(match[2] || '0', 10));
        const end = match[2] && match[1] ? parseInt(match[2], 10) : fileSize - 1;
        const safeStart = Math.max(0, Math.min(start, fileSize - 1));
        const safeEnd = Math.max(safeStart, Math.min(end, fileSize - 1));
        const chunkSize = safeEnd - safeStart + 1;

        const nodeStream = fs.createReadStream(rawPath, { start: safeStart, end: safeEnd });
        const webStream = Readable.toWeb(nodeStream) as ReadableStream;
        return new Response(webStream, {
          status: 206,
          headers: {
            'Content-Type': contentType,
            'Content-Length': String(chunkSize),
            'Content-Range': `bytes ${safeStart}-${safeEnd}/${fileSize}`,
            'Accept-Ranges': 'bytes',
            'Cache-Control': 'no-store',
          },
        });
      }

      if (request.method === 'HEAD') {
        return new Response(null, {
          status: 200,
          headers: {
            'Content-Type': contentType,
            'Content-Length': String(fileSize),
            'Accept-Ranges': 'bytes',
          },
        });
      }

      const nodeStream = fs.createReadStream(rawPath);
      const webStream = Readable.toWeb(nodeStream) as ReadableStream;
      return new Response(webStream, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Length': String(fileSize),
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'no-store',
        },
      });
    } catch {
      return new Response('Invalid media path', { status: 400 });
    }
  });

  displayManager = new DisplayManager({
    preloadPath: getPreloadPath(),
    getOutputUrl: (role) => getAppUrl(`/output/${role}`),
    onStatusChange: (status) => {
      if (operatorWindow && !operatorWindow.isDestroyed()) {
        operatorWindow.webContents.send('sanctuary:display-status-changed', status);
      }
    },
  });

  phoneRemoteServer = new PhoneRemoteServer({
    onCommand: (cmd) => {
      if (operatorWindow && !operatorWindow.isDestroyed()) {
        operatorWindow.webContents.send('sanctuary:remote-command', cmd);
      }
    },
    onStatusChange: (status) => {
      if (operatorWindow && !operatorWindow.isDestroyed()) {
        operatorWindow.webContents.send('sanctuary:remote-status-changed', status);
      }
    },
  });

  registerIpcHandlers();
  createOperatorWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createOperatorWindow();
    }
  });
});

app.on('window-all-closed', () => {
  displayManager?.dispose();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
