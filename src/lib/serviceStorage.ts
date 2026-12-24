import {
  ProgramPart,
  ServiceItem,
  ThemeId,
  ViewerAdjustments,
} from '../types/presentation';

const SAVED_SERVICES_KEY = 'sanctuary:saved-services-v1';
const CUSTOM_TEMPLATE_KEY = 'sanctuary:custom-template-v1';

export interface SavedServicePlan {
  id: string;
  name: string;
  /** ISO date YYYY-MM-DD (e.g. "2026-12-27") */
  serviceDate: string;
  updatedAt: string;
  program: ProgramPart[];
  items: ServiceItem[];
  themeId: ThemeId;
  subtleMotion: boolean;
  viewerAdjust: ViewerAdjustments;
}

export interface SavedServiceTemplate {
  updatedAt: string;
  program: ProgramPart[];
  items: ServiceItem[];
  themeId: ThemeId;
  subtleMotion: boolean;
  viewerAdjust: ViewerAdjustments;
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function toIsoDateLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Returns the upcoming Sunday (or today if today is Sunday) as YYYY-MM-DD.
 */
export function getNextSundayDateString(fromDate = new Date()): string {
  const d = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  const dayOfWeek = d.getDay(); // 0 = Sunday
  const daysUntilSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
  d.setDate(d.getDate() + daysUntilSunday);
  return toIsoDateLocal(d);
}

/**
 * Formats "2026-12-27" into "Dec 27, 2026" cleanly without timezone off-by-one shifts.
 */
export function formatServiceDateBadge(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return dateStr;
  const year = parseInt(match[1], 10);
  const monthIdx = parseInt(match[2], 10) - 1;
  const day = parseInt(match[3], 10);
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const monthName = months[monthIdx];
  if (!monthName) return dateStr;
  return `${monthName} ${day}, ${year}`;
}

export function defaultServiceNameForDate(dateStr: string): string {
  return `Sunday Worship — ${formatServiceDateBadge(dateStr)}`;
}

export function formatShortDateChip(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return dateStr;
  const monthIdx = parseInt(match[2], 10) - 1;
  const day = parseInt(match[3], 10);
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return months[monthIdx] ? `${months[monthIdx]} ${day}` : dateStr;
}

function sortServices(list: SavedServicePlan[]): SavedServicePlan[] {
  return [...list].sort((a, b) => {
    if (a.serviceDate !== b.serviceDate) {
      return b.serviceDate.localeCompare(a.serviceDate);
    }
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function loadSavedServices(): SavedServicePlan[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(SAVED_SERVICES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortServices(parsed as SavedServicePlan[]);
  } catch {
    return [];
  }
}

function persistSavedServices(list: SavedServicePlan[]): SavedServicePlan[] {
  const sorted = sortServices(list);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(SAVED_SERVICES_KEY, JSON.stringify(sorted));
    } catch {
      // Ignore storage quota errors
    }
  }
  return sorted;
}

export function upsertSavedService(plan: SavedServicePlan): SavedServicePlan[] {
  const existing = loadSavedServices();
  const cloned = deepClone(plan);
  const idx = existing.findIndex((s) => s.id === cloned.id);
  if (idx >= 0) {
    existing[idx] = cloned;
  } else {
    existing.push(cloned);
  }
  return persistSavedServices(existing);
}

export function deleteSavedService(id: string): SavedServicePlan[] {
  const existing = loadSavedServices();
  return persistSavedServices(existing.filter((s) => s.id !== id));
}

export function duplicateSavedService(
  sourceId: string,
  newDate: string,
  newName?: string
): { list: SavedServicePlan[]; created: SavedServicePlan | null } {
  const existing = loadSavedServices();
  const found = existing.find((s) => s.id === sourceId);
  if (!found) return { list: existing, created: null };

  const copy: SavedServicePlan = {
    ...deepClone(found),
    id: `svc-plan-${Date.now()}`,
    serviceDate: newDate,
    name: newName?.trim() || defaultServiceNameForDate(newDate),
    updatedAt: new Date().toISOString(),
  };
  const list = persistSavedServices([...existing, copy]);
  return { list, created: copy };
}

export function loadCustomTemplate(): SavedServiceTemplate | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(CUSTOM_TEMPLATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedServiceTemplate;
    if (!Array.isArray(parsed.program) || !Array.isArray(parsed.items)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveCustomTemplate(template: SavedServiceTemplate): SavedServiceTemplate {
  const cloned = deepClone(template);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(CUSTOM_TEMPLATE_KEY, JSON.stringify(cloned));
    } catch {
      // Ignore storage quota errors
    }
  }
  return cloned;
}

export function clearCustomTemplate(): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(CUSTOM_TEMPLATE_KEY);
    } catch {
      // Ignore
    }
  }
}
