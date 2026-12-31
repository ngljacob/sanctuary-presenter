import {
  DesktopCaptureSource,
  DisplayAssignments,
  DisplayStatus,
  LiveOutputSnapshot,
  OutputRole,
  RemoteCommand,
  RemoteServerStatus,
  RemoteStatePayload,
} from '../types/presentation';

const CHANNEL_NAME = 'sanctuary-live-sync';
const STORAGE_KEY = 'sanctuary:last-snapshot';

let browserChannel: BroadcastChannel | null = null;

function getBrowserChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!browserChannel) {
    browserChannel = new BroadcastChannel(CHANNEL_NAME);
  }
  return browserChannel;
}

// Simulated browser display status when running purely in a browser (outside Electron)
let mockStatus: DisplayStatus = {
  displays: [
    {
      id: 1,
      index: 1,
      label: 'Laptop Screen (Primary)',
      isPrimary: true,
      bounds: { x: 0, y: 0, width: 1920, height: 1080 },
      scaleFactor: 1,
    },
    {
      id: 2,
      index: 2,
      label: 'Sanctuary TV (Simulated)',
      isPrimary: false,
      bounds: { x: 1920, y: 0, width: 1920, height: 1080 },
      scaleFactor: 1,
    },
    {
      id: 3,
      index: 3,
      label: 'Choir Monitor (Simulated)',
      isPrimary: false,
      bounds: { x: 3840, y: 0, width: 1920, height: 1080 },
      scaleFactor: 1,
    },
  ],
  assignments: {
    tvDisplayId: 2,
    monitorDisplayId: 3,
    windowedPreview: true,
  },
  outputsActive: {
    tv: false,
    monitor: false,
  },
  isElectron: false,
};

const browserPopups: Record<OutputRole, Window | null> = {
  tv: null,
  monitor: null,
};

const mockListeners = new Set<(status: DisplayStatus) => void>();

function emitMockStatus(): void {
  const clone: DisplayStatus = {
    ...mockStatus,
    assignments: { ...mockStatus.assignments },
    outputsActive: {
      tv: Boolean(browserPopups.tv && !browserPopups.tv.closed),
      monitor: Boolean(browserPopups.monitor && !browserPopups.monitor.closed),
    },
  };
  mockStatus = clone;
  mockListeners.forEach((cb) => cb(clone));
}

function openBrowserPopup(role: OutputRole): void {
  const existing = browserPopups[role];
  if (existing && !existing.closed) {
    existing.focus();
    return;
  }
  const url = `${window.location.origin}${window.location.pathname}#/output/${role}`;
  const popup = window.open(
    url,
    `sanctuary-output-${role}`,
    'width=720,height=405,menubar=no,toolbar=no,location=no,status=no'
  );
  browserPopups[role] = popup;
  if (popup) {
    const watcher = window.setInterval(() => {
      if (popup.closed) {
        window.clearInterval(watcher);
        browserPopups[role] = null;
        emitMockStatus();
      }
    }, 600);
  }
}

export const sanctuaryBridge = {
  isElectron(): boolean {
    return Boolean(window.sanctuaryAPI?.isElectron);
  },

  async getDisplayStatus(): Promise<DisplayStatus> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.getDisplayStatus();
    }
    return mockStatus;
  },

  async setDisplayAssignments(partial: Partial<DisplayAssignments>): Promise<DisplayStatus> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.setDisplayAssignments(partial);
    }
    mockStatus = {
      ...mockStatus,
      assignments: { ...mockStatus.assignments, ...partial },
    };
    emitMockStatus();
    return mockStatus;
  },

  async swapDisplays(): Promise<DisplayStatus> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.swapDisplays();
    }
    const prevTv = mockStatus.assignments.tvDisplayId;
    mockStatus = {
      ...mockStatus,
      assignments: {
        ...mockStatus.assignments,
        tvDisplayId: mockStatus.assignments.monitorDisplayId,
        monitorDisplayId: prevTv,
      },
    };
    emitMockStatus();
    return mockStatus;
  },

  async setOutputsLive(active: boolean): Promise<DisplayStatus> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.setOutputsLive(active);
    }
    if (active) {
      openBrowserPopup('tv');
      openBrowserPopup('monitor');
    } else {
      browserPopups.tv?.close();
      browserPopups.monitor?.close();
      browserPopups.tv = null;
      browserPopups.monitor = null;
    }
    emitMockStatus();
    return mockStatus;
  },

  async toggleSingleOutput(role: OutputRole, active: boolean): Promise<DisplayStatus> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.toggleSingleOutput(role, active);
    }
    if (active) {
      openBrowserPopup(role);
    } else {
      browserPopups[role]?.close();
      browserPopups[role] = null;
    }
    emitMockStatus();
    return mockStatus;
  },

  async identifyDisplays(): Promise<boolean> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.identifyDisplays();
    }
    return false;
  },

  async listCaptureSources(): Promise<DesktopCaptureSource[]> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.listCaptureSources();
    }
    return [];
  },

  async pickVideoFile(): Promise<{ filePath: string; fileName: string; mediaUrl: string } | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.pickVideoFile();
    }
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'video/*';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        resolve({
          filePath: file.name,
          fileName: file.name,
          mediaUrl: URL.createObjectURL(file),
        });
      };
      input.click();
    });
  },

  async pickLyricsFile(): Promise<{ filePath: string; fileName: string; content: string } | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.pickLyricsFile();
    }
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.txt,.md,text/plain';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        const content = await file.text();
        resolve({
          filePath: file.name,
          fileName: file.name.replace(/\.[^.]+$/, ''),
          content,
        });
      };
      input.click();
    });
  },

  async pickImageFile(): Promise<{ filePath: string; fileName: string; mediaUrl: string } | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.pickImageFile();
    }
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          resolve({
            filePath: file.name,
            fileName: file.name,
            mediaUrl: typeof reader.result === 'string' ? reader.result : URL.createObjectURL(file),
          });
        };
        reader.readAsDataURL(file);
      };
      input.click();
    });
  },

  async importPptFile() {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.importPptFile();
    }
    return null;
  },

  async importDocumentFile(): Promise<{
    filePath: string;
    fileName: string;
    fileExt: string;
    text: string;
  } | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.importDocumentFile();
    }
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.txt,.md,text/plain';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        const text = await file.text();
        const ext = file.name.split('.').pop()?.toLowerCase() ?? 'txt';
        resolve({
          filePath: file.name,
          fileName: file.name.replace(/\.[^.]+$/, ''),
          fileExt: ext,
          text,
        });
      };
      input.click();
    });
  },

  async loadBundledBible(version: string): Promise<unknown> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.loadBundledBible(version);
    }
    try {
      const resp = await fetch(`./bibles/${version}.json`);
      if (!resp.ok) return null;
      return resp.json();
    } catch {
      return null;
    }
  },

  async loadBundledHymnal(): Promise<unknown> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.loadBundledHymnal();
    }
    try {
      const resp = await fetch('./hymnal/baptist-hymnal.json');
      if (!resp.ok) return [];
      return resp.json();
    } catch {
      return [];
    }
  },

  async loadCustomBible(version: string): Promise<unknown> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.loadCustomBible(version);
    }
    return null;
  },

  async importCustomBible(version: string): Promise<unknown> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.importCustomBible(version);
    }
    return null;
  },

  async fetchEsvPassage(
    query: string,
    apiKey: string
  ): Promise<{ canonical: string; text: string }> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.fetchEsvPassage(query, apiKey);
    }
    throw new Error('ESV API lookup requires the Sanctuary Electron desktop app.');
  },

  async fetchNivPassage(
    passageId: string,
    apiKey: string,
    bibleId?: string
  ): Promise<{ bibleId: string; reference: string; text: string }> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.fetchNivPassage(passageId, apiKey, bibleId);
    }
    throw new Error('NIV API lookup requires the Sanctuary Electron desktop app.');
  },

  async openExternalUrl(url: string): Promise<boolean> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.openExternalUrl(url);
    }
    window.open(url, '_blank', 'noopener,noreferrer');
    return true;
  },

  async scanHymnImage(
    filePath: string,
    apiKey: string
  ): Promise<{ rawJsonText: string; modelUsed?: string }> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.scanHymnImage(filePath, apiKey);
    }
    throw new Error('AI Song Photo Scanner requires the Sanctuary Electron desktop app.');
  },

  async scanHymnImageOffline(filePath: string): Promise<{
    text: string;
    lines: string[];
    rotationDegrees: number;
    engine: 'windows-ocr' | 'apple-vision';
  }> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.scanHymnImageOffline(filePath);
    }
    throw new Error('Offline Song Photo Scanner requires the Sanctuary Electron desktop app.');
  },

  async pickAudioFile(): Promise<{ filePath: string; fileName: string; mediaUrl: string } | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.pickAudioFile();
    }
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'audio/*';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        resolve({
          filePath: file.name,
          fileName: file.name,
          mediaUrl: URL.createObjectURL(file),
        });
      };
      input.click();
    });
  },

  async openLowerThirdWindow(bgMode: 'green' | 'blue' | 'transparent' = 'green'): Promise<boolean> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.openLowerThirdWindow(bgMode);
    }
    const url = `${window.location.origin}${window.location.pathname}#/output/lower-third?bg=${bgMode}`;
    window.open(url, 'sanctuary-lower-third', 'width=1280,height=720,menubar=no,toolbar=no');
    return true;
  },

  async exportServiceFile(
    suggestedName: string,
    jsonText: string
  ): Promise<{ filePath: string; fileName: string } | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.exportServiceFile(suggestedName, jsonText);
    }
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${suggestedName || 'Sunday-Service'}.sanctuary`;
    a.click();
    URL.revokeObjectURL(url);
    return { filePath: a.download, fileName: a.download };
  },

  async importServiceFile(): Promise<{
    filePath: string;
    fileName: string;
    jsonText: string;
  } | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.importServiceFile();
    }
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.sanctuary,.json,application/json';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        const jsonText = await file.text();
        resolve({ filePath: file.name, fileName: file.name, jsonText });
      };
      input.click();
    });
  },

  syncState(snapshot: LiveOutputSnapshot): void {
    if (window.sanctuaryAPI) {
      window.sanctuaryAPI.syncState(snapshot);
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors
    }
    getBrowserChannel()?.postMessage(snapshot);
  },

  async getState(): Promise<LiveOutputSnapshot | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.getState();
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as LiveOutputSnapshot) : null;
    } catch {
      return null;
    }
  },

  async getRemoteStatus(): Promise<RemoteServerStatus | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.getRemoteStatus();
    }
    return null;
  },

  async startRemoteServer(): Promise<RemoteServerStatus | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.startRemoteServer();
    }
    return null;
  },

  async stopRemoteServer(): Promise<RemoteServerStatus | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.stopRemoteServer();
    }
    return null;
  },

  async setRemoteRequirePin(requirePin: boolean): Promise<RemoteServerStatus | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.setRemoteRequirePin(requirePin);
    }
    return null;
  },

  async regenerateRemotePin(): Promise<RemoteServerStatus | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.regenerateRemotePin();
    }
    return null;
  },

  async selectRemoteAddress(address: string | null): Promise<RemoteServerStatus | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.selectRemoteAddress(address);
    }
    return null;
  },

  async startRemoteTunnel(): Promise<RemoteServerStatus | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.startRemoteTunnel();
    }
    return null;
  },

  async stopRemoteTunnel(): Promise<RemoteServerStatus | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.stopRemoteTunnel();
    }
    return null;
  },

  async allowRemoteFirewall(): Promise<{ ok: boolean; message: string }> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.allowRemoteFirewall();
    }
    return { ok: false, message: 'Requires the Sanctuary Electron desktop app.' };
  },

  async exportBulletinPdf(
    htmlContent: string,
    suggestedName: string,
    landscape = true
  ): Promise<string | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.exportBulletinPdf(htmlContent, suggestedName, landscape);
    }
    const win = window.open('', '_blank', landscape ? 'width=1122,height=794' : 'width=794,height=1122');
    if (win) {
      win.document.open();
      win.document.write(htmlContent);
      win.document.close();
      win.focus();
      win.print();
      return suggestedName;
    }
    return null;
  },

  async exportBulletinCanvaSvg(
    outsideSvg: string,
    insideSvg: string,
    baseName: string
  ): Promise<string | null> {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.exportBulletinCanvaSvg(outsideSvg, insideSvg, baseName);
    }
    const triggerDownload = (content: string, fileName: string) => {
      const blob = new Blob([content], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    };
    triggerDownload(outsideSvg, `${baseName}-Outside-Cover.svg`);
    triggerDownload(insideSvg, `${baseName}-Inside-Program.svg`);
    return `${baseName}-Outside-Cover.svg & ${baseName}-Inside-Program.svg`;
  },

  syncRemoteState(payload: RemoteStatePayload): void {
    if (window.sanctuaryAPI) {
      window.sanctuaryAPI.syncRemoteState(payload);
    }
  },

  onRemoteStatusChanged(callback: (status: RemoteServerStatus) => void): () => void {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.onRemoteStatusChanged(callback);
    }
    return () => {};
  },

  onRemoteCommand(callback: (cmd: RemoteCommand) => void): () => void {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.onRemoteCommand(callback);
    }
    return () => {};
  },

  onDisplayStatusChanged(callback: (status: DisplayStatus) => void): () => void {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.onDisplayStatusChanged(callback);
    }
    mockListeners.add(callback);
    return () => {
      mockListeners.delete(callback);
    };
  },

  onStateUpdate(callback: (snapshot: LiveOutputSnapshot) => void): () => void {
    if (window.sanctuaryAPI) {
      return window.sanctuaryAPI.onStateUpdate(callback);
    }
    const ch = getBrowserChannel();
    const onMessage = (event: MessageEvent<LiveOutputSnapshot>) => {
      callback(event.data);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          callback(JSON.parse(event.newValue) as LiveOutputSnapshot);
        } catch {
          // Ignore malformed JSON
        }
      }
    };
    ch?.addEventListener('message', onMessage);
    window.addEventListener('storage', onStorage);
    return () => {
      ch?.removeEventListener('message', onMessage);
      window.removeEventListener('storage', onStorage);
    };
  },
};
