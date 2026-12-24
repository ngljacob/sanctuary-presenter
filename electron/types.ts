export type OutputRole = 'tv' | 'monitor';

export interface DisplayBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DisplayInfo {
  id: number;
  index: number;
  label: string;
  isPrimary: boolean;
  bounds: DisplayBounds;
  scaleFactor: number;
}

export interface DisplayAssignments {
  tvDisplayId: number | null;
  monitorDisplayId: number | null;
  windowedPreview: boolean;
}

export interface DisplayStatus {
  displays: DisplayInfo[];
  assignments: DisplayAssignments;
  outputsActive: {
    tv: boolean;
    monitor: boolean;
  };
  isElectron: boolean;
}
