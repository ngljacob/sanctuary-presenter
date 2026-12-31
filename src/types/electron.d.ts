import {
  DesktopCaptureSource,
  DisplayAssignments,
  DisplayStatus,
  LiveOutputSnapshot,
  OutputRole,
  RemoteCommand,
  RemoteServerStatus,
  RemoteStatePayload,
} from './presentation';

export interface ImportedPptPayload {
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
}

export interface ImportedDocumentPayload {
  filePath: string;
  fileName: string;
  fileExt: string;
  text: string;
}

export interface SanctuaryElectronAPI {
  isElectron: boolean;
  getDisplayStatus: () => Promise<DisplayStatus>;
  setDisplayAssignments: (partial: Partial<DisplayAssignments>) => Promise<DisplayStatus>;
  swapDisplays: () => Promise<DisplayStatus>;
  setOutputsLive: (active: boolean) => Promise<DisplayStatus>;
  toggleSingleOutput: (role: OutputRole, active: boolean) => Promise<DisplayStatus>;
  identifyDisplays: () => Promise<boolean>;
  listCaptureSources: () => Promise<DesktopCaptureSource[]>;
  pickVideoFile: () => Promise<{ filePath: string; fileName: string; mediaUrl: string } | null>;
  pickLyricsFile: () => Promise<{ filePath: string; fileName: string; content: string } | null>;
  pickImageFile: () => Promise<{ filePath: string; fileName: string; mediaUrl: string } | null>;
  importPptFile: () => Promise<ImportedPptPayload | null>;
  importDocumentFile: () => Promise<ImportedDocumentPayload | null>;
  loadBundledBible: (version: string) => Promise<unknown>;
  loadBundledHymnal: () => Promise<unknown>;
  loadCustomBible: (version: string) => Promise<unknown>;
  importCustomBible: (version: string) => Promise<unknown>;
  fetchEsvPassage: (query: string, apiKey: string) => Promise<{ canonical: string; text: string }>;
  fetchNivPassage: (
    passageId: string,
    apiKey: string,
    bibleId?: string
  ) => Promise<{ bibleId: string; reference: string; text: string }>;
  openExternalUrl: (url: string) => Promise<boolean>;
  scanHymnImage: (
    filePath: string,
    apiKey: string
  ) => Promise<{ rawJsonText: string; modelUsed?: string }>;
  scanHymnImageOffline: (filePath: string) => Promise<{
    text: string;
    lines: string[];
    rotationDegrees: number;
    engine: 'windows-ocr' | 'apple-vision';
  }>;
  pickAudioFile: () => Promise<{ filePath: string; fileName: string; mediaUrl: string } | null>;
  openLowerThirdWindow: (bgMode?: string) => Promise<boolean>;
  exportServiceFile: (
    suggestedName: string,
    jsonText: string
  ) => Promise<{ filePath: string; fileName: string } | null>;
  importServiceFile: () => Promise<{
    filePath: string;
    fileName: string;
    jsonText: string;
  } | null>;
  exportBulletinPdf: (
    htmlContent: string,
    suggestedName: string,
    landscape?: boolean
  ) => Promise<string | null>;
  exportBulletinCanvaSvg: (
    outsideSvg: string,
    insideSvg: string,
    baseName: string
  ) => Promise<string | null>;
  syncState: (snapshot: LiveOutputSnapshot) => void;
  getState: () => Promise<LiveOutputSnapshot | null>;
  getRemoteStatus: () => Promise<RemoteServerStatus | null>;
  startRemoteServer: () => Promise<RemoteServerStatus | null>;
  stopRemoteServer: () => Promise<RemoteServerStatus | null>;
  setRemoteRequirePin: (requirePin: boolean) => Promise<RemoteServerStatus | null>;
  regenerateRemotePin: () => Promise<RemoteServerStatus | null>;
  selectRemoteAddress: (address: string | null) => Promise<RemoteServerStatus | null>;
  startRemoteTunnel: () => Promise<RemoteServerStatus | null>;
  stopRemoteTunnel: () => Promise<RemoteServerStatus | null>;
  allowRemoteFirewall: () => Promise<{ ok: boolean; message: string }>;
  syncRemoteState: (payload: RemoteStatePayload) => void;
  onRemoteStatusChanged: (callback: (status: RemoteServerStatus) => void) => () => void;
  onRemoteCommand: (callback: (cmd: RemoteCommand) => void) => () => void;
  onDisplayStatusChanged: (callback: (status: DisplayStatus) => void) => () => void;
  onStateUpdate: (callback: (snapshot: LiveOutputSnapshot) => void) => () => void;
}

declare global {
  interface Window {
    sanctuaryAPI?: SanctuaryElectronAPI;
  }
}

export {};
