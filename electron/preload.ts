import { contextBridge, ipcRenderer } from 'electron';
import { DisplayAssignments, DisplayStatus, OutputRole } from './types';

const sanctuaryAPI = {
  isElectron: true,
  getDisplayStatus: (): Promise<DisplayStatus> =>
    ipcRenderer.invoke('sanctuary:get-display-status'),
  setDisplayAssignments: (partial: Partial<DisplayAssignments>): Promise<DisplayStatus> =>
    ipcRenderer.invoke('sanctuary:set-display-assignments', partial),
  swapDisplays: (): Promise<DisplayStatus> =>
    ipcRenderer.invoke('sanctuary:swap-displays'),
  setOutputsLive: (active: boolean): Promise<DisplayStatus> =>
    ipcRenderer.invoke('sanctuary:set-outputs-live', active),
  toggleSingleOutput: (role: OutputRole, active: boolean): Promise<DisplayStatus> =>
    ipcRenderer.invoke('sanctuary:toggle-single-output', role, active),
  identifyDisplays: (): Promise<boolean> =>
    ipcRenderer.invoke('sanctuary:identify-displays'),
  listCaptureSources: (): Promise<
    Array<{
      id: string;
      name: string;
      kind: 'window' | 'screen';
      thumbnailDataUrl: string;
      appIconDataUrl: string | null;
    }>
  > => ipcRenderer.invoke('sanctuary:list-capture-sources'),
  pickVideoFile: (): Promise<{ filePath: string; fileName: string; mediaUrl: string } | null> =>
    ipcRenderer.invoke('sanctuary:pick-video-file'),
  pickLyricsFile: (): Promise<{ filePath: string; fileName: string; content: string } | null> =>
    ipcRenderer.invoke('sanctuary:pick-lyrics-file'),
  pickImageFile: (): Promise<{ filePath: string; fileName: string; mediaUrl: string } | null> =>
    ipcRenderer.invoke('sanctuary:pick-image-file'),
  importPptFile: (): Promise<{
    fileName: string;
    mode: 'images' | 'text';
    converter: 'powerpoint' | 'libreoffice' | 'pptx-xml';
    slides: Array<{
      label: string;
      heading?: string;
      lines: string[];
      stageNotes?: string;
      imageUrl?: string;
    }>;
  } | null> => ipcRenderer.invoke('sanctuary:import-ppt-file'),
  importDocumentFile: (): Promise<{
    filePath: string;
    fileName: string;
    fileExt: string;
    text: string;
  } | null> => ipcRenderer.invoke('sanctuary:import-document-file'),
  loadBundledBible: (version: string): Promise<unknown> =>
    ipcRenderer.invoke('sanctuary:load-bundled-bible', version),
  loadBundledHymnal: (): Promise<unknown> =>
    ipcRenderer.invoke('sanctuary:load-bundled-hymnal'),
  loadCustomBible: (version: string): Promise<unknown> =>
    ipcRenderer.invoke('sanctuary:load-custom-bible', version),
  importCustomBible: (version: string): Promise<unknown> =>
    ipcRenderer.invoke('sanctuary:import-custom-bible', version),
  fetchEsvPassage: (
    query: string,
    apiKey: string
  ): Promise<{ canonical: string; text: string }> =>
    ipcRenderer.invoke('sanctuary:fetch-esv-passage', query, apiKey),
  fetchNivPassage: (
    passageId: string,
    apiKey: string,
    bibleId?: string
  ): Promise<{ bibleId: string; reference: string; text: string }> =>
    ipcRenderer.invoke('sanctuary:fetch-niv-passage', passageId, apiKey, bibleId),
  openExternalUrl: (url: string): Promise<boolean> =>
    ipcRenderer.invoke('sanctuary:open-external-url', url),
  scanHymnImage: (
    filePath: string,
    apiKey: string
  ): Promise<{ rawJsonText: string; modelUsed?: string }> =>
    ipcRenderer.invoke('sanctuary:scan-hymn-image', filePath, apiKey),
  scanHymnImageOffline: (
    filePath: string
  ): Promise<{
    text: string;
    lines: string[];
    rotationDegrees: number;
    engine: 'windows-ocr' | 'apple-vision';
  }> => ipcRenderer.invoke('sanctuary:scan-hymn-image-offline', filePath),
  pickAudioFile: (): Promise<{ filePath: string; fileName: string; mediaUrl: string } | null> =>
    ipcRenderer.invoke('sanctuary:pick-audio-file'),
  openLowerThirdWindow: (bgMode?: string): Promise<boolean> =>
    ipcRenderer.invoke('sanctuary:open-lower-third-window', bgMode),
  exportServiceFile: (
    suggestedName: string,
    jsonText: string
  ): Promise<{ filePath: string; fileName: string } | null> =>
    ipcRenderer.invoke('sanctuary:export-service-file', suggestedName, jsonText),
  importServiceFile: (): Promise<{
    filePath: string;
    fileName: string;
    jsonText: string;
  } | null> => ipcRenderer.invoke('sanctuary:import-service-file'),
  exportBulletinPdf: (
    htmlContent: string,
    suggestedName: string,
    landscape = true
  ): Promise<string | null> =>
    ipcRenderer.invoke('sanctuary:export-bulletin-pdf', htmlContent, suggestedName, landscape),
  exportBulletinCanvaSvg: (
    outsideSvg: string,
    insideSvg: string,
    baseName: string
  ): Promise<string | null> =>
    ipcRenderer.invoke('sanctuary:export-bulletin-canva-svg', outsideSvg, insideSvg, baseName),
  syncState: (snapshot: unknown): void => {
    ipcRenderer.send('sanctuary:sync-state', snapshot);
  },
  getState: <T = unknown>(): Promise<T | null> =>
    ipcRenderer.invoke('sanctuary:get-state'),
  getRemoteStatus: (): Promise<unknown> =>
    ipcRenderer.invoke('sanctuary:remote-get-status'),
  startRemoteServer: (): Promise<unknown> =>
    ipcRenderer.invoke('sanctuary:remote-start'),
  stopRemoteServer: (): Promise<unknown> =>
    ipcRenderer.invoke('sanctuary:remote-stop'),
  setRemoteRequirePin: (requirePin: boolean): Promise<unknown> =>
    ipcRenderer.invoke('sanctuary:remote-set-require-pin', requirePin),
  regenerateRemotePin: (): Promise<unknown> =>
    ipcRenderer.invoke('sanctuary:remote-regenerate-pin'),
  selectRemoteAddress: (address: string | null): Promise<unknown> =>
    ipcRenderer.invoke('sanctuary:remote-select-address', address),
  startRemoteTunnel: (): Promise<unknown> =>
    ipcRenderer.invoke('sanctuary:remote-start-tunnel'),
  stopRemoteTunnel: (): Promise<unknown> =>
    ipcRenderer.invoke('sanctuary:remote-stop-tunnel'),
  allowRemoteFirewall: (): Promise<{ ok: boolean; message: string }> =>
    ipcRenderer.invoke('sanctuary:remote-allow-firewall'),
  syncRemoteState: (payload: unknown): void => {
    ipcRenderer.send('sanctuary:remote-sync-state', payload);
  },
  onRemoteStatusChanged: (callback: (status: unknown) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, status: unknown) => callback(status);
    ipcRenderer.on('sanctuary:remote-status-changed', handler);
    return () => ipcRenderer.removeListener('sanctuary:remote-status-changed', handler);
  },
  onRemoteCommand: (callback: (cmd: unknown) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, cmd: unknown) => callback(cmd);
    ipcRenderer.on('sanctuary:remote-command', handler);
    return () => ipcRenderer.removeListener('sanctuary:remote-command', handler);
  },
  onDisplayStatusChanged: (callback: (status: DisplayStatus) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, status: DisplayStatus) => callback(status);
    ipcRenderer.on('sanctuary:display-status-changed', handler);
    return () => ipcRenderer.removeListener('sanctuary:display-status-changed', handler);
  },
  onStateUpdate: <T = unknown>(callback: (snapshot: T) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, snapshot: T) => callback(snapshot);
    ipcRenderer.on('sanctuary:state-update', handler);
    return () => ipcRenderer.removeListener('sanctuary:state-update', handler);
  },
};

contextBridge.exposeInMainWorld('sanctuaryAPI', sanctuaryAPI);
