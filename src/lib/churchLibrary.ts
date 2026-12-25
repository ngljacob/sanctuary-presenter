import { ServiceItem } from '../types/presentation';

const CHURCH_LIBRARY_KEY = 'sanctuary:church-library-v1';

export type ChurchLibraryCategory = 'hymns' | 'slides' | 'media';

export interface ChurchLibrary {
  hymns: ServiceItem[];
  slides: ServiceItem[];
  media: ServiceItem[];
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

export function createEmptyChurchLibrary(): ChurchLibrary {
  return { hymns: [], slides: [], media: [] };
}

export function loadChurchLibrary(): ChurchLibrary {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createEmptyChurchLibrary();
  }
  try {
    const raw = window.localStorage.getItem(CHURCH_LIBRARY_KEY);
    if (!raw) return createEmptyChurchLibrary();
    const parsed = JSON.parse(raw) as Partial<ChurchLibrary>;
    return {
      hymns: Array.isArray(parsed.hymns) ? parsed.hymns : [],
      slides: Array.isArray(parsed.slides) ? parsed.slides : [],
      media: Array.isArray(parsed.media) ? parsed.media : [],
    };
  } catch {
    return createEmptyChurchLibrary();
  }
}

function persistChurchLibrary(lib: ChurchLibrary): ChurchLibrary {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(CHURCH_LIBRARY_KEY, JSON.stringify(lib));
    } catch {
      // Ignore quota errors
    }
  }
  return lib;
}

/**
 * Detects untouched built-in sample items so they don't clutter the user's
 * personal Hymns, Slides, or Media library before the user actually adds their own.
 */
export function isUntouchedSampleItem(item: ServiceItem): boolean {
  if (item.id === 'svc-opening-song' && !item.videoUrl) return true;
  if (
    item.id === 'svc-hymn-1' &&
    item.title === 'Hymn 1: Amazing Grace' &&
    item.slides.some((s) => s.id === 'ag-v1') &&
    !item.videoUrl
  ) {
    return true;
  }
  if (
    item.id === 'svc-hymn-2' &&
    item.title === 'Hymn 2: It Is Well with My Soul' &&
    item.slides.some((s) => s.id === 'iiw-v1') &&
    !item.videoUrl
  ) {
    return true;
  }
  if (
    item.id === 'svc-message' &&
    item.title === 'Message: Walking in the Light' &&
    item.slides.some((s) => s.id === 'sermon-1')
  ) {
    return true;
  }
  if (
    item.id === 'svc-praise-god' &&
    item.title === 'Praise God (Doxology)' &&
    item.slides.some((s) => s.id === 'dox-1') &&
    !item.videoUrl
  ) {
    return true;
  }
  if (item.id === 'svc-choir' && item.slides.length === 0 && !item.choirVideoUrl) {
    return true;
  }
  return false;
}

function normalizeMatchKey(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

function upsertIntoBucket(bucket: ServiceItem[], entry: ServiceItem, matchByVideoUrl = false): ServiceItem[] {
  const cloned = deepClone(entry);
  const key = matchByVideoUrl && cloned.videoUrl ? cloned.videoUrl : normalizeMatchKey(cloned.title);
  const existingIdx = bucket.findIndex((existing) =>
    matchByVideoUrl && existing.videoUrl
      ? existing.videoUrl === key
      : normalizeMatchKey(existing.title) === key
  );

  const next = [...bucket];
  if (existingIdx >= 0) {
    next[existingIdx] = { ...cloned, id: bucket[existingIdx].id };
  } else {
    next.unshift({
      ...cloned,
      id: `lib-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    });
  }
  return next;
}

/**
 * Adds or updates a prepared item in the appropriate Church Library bucket(s):
 * - Videos -> Media
 * - Hymns / Choir songs -> Hymns (and any attached choir video -> Media)
 * - Sermons / Custom slide decks / PPTs -> Slides
 */
export function recordItemInLibrary(
  item: ServiceItem,
  currentLibrary?: ChurchLibrary
): ChurchLibrary {
  const base = currentLibrary ? deepClone(currentLibrary) : loadChurchLibrary();
  if (isUntouchedSampleItem(item)) {
    return base;
  }

  let { hymns, slides, media } = base;

  // Record main attached video into Media
  if (item.videoUrl) {
    const mediaTitle = item.videoFileName
      ? item.videoFileName.replace(/\.[^.]+$/, '')
      : item.title;
    const mediaEntry: ServiceItem = {
      id: item.id,
      title: mediaTitle,
      subtitle: `Video: ${item.videoFileName ?? mediaTitle}`,
      type: 'media',
      videoUrl: item.videoUrl,
      videoFileName: item.videoFileName,
      videoStartTime: item.videoStartTime,
      slides: [
        {
          id: `media-slide-${Date.now()}`,
          label: 'Video',
          heading: mediaTitle,
          lines: [item.videoFileName ?? mediaTitle],
        },
      ],
    };
    media = upsertIntoBucket(media, mediaEntry, true);
  }

  // Record attached Choir Notes Video into Media as well
  if (item.choirVideoUrl) {
    const choirVidTitle = item.choirVideoFileName
      ? item.choirVideoFileName.replace(/\.[^.]+$/, '')
      : `${item.title} (Video)`;
    const mediaEntry: ServiceItem = {
      id: `${item.id}-choir-vid`,
      title: choirVidTitle,
      subtitle: `Video: ${item.choirVideoFileName ?? choirVidTitle}`,
      type: 'media',
      videoUrl: item.choirVideoUrl,
      videoFileName: item.choirVideoFileName,
      videoStartTime: item.choirVideoStartTime,
      slides: [
        {
          id: `media-choir-slide-${Date.now()}`,
          label: 'Video',
          heading: choirVidTitle,
          lines: [item.choirVideoFileName ?? choirVidTitle],
        },
      ],
    };
    media = upsertIntoBucket(media, mediaEntry, true);
  }

  // Record Hymns & Choir songs (when they have lyric slides)
  if ((item.type === 'hymn' || item.type === 'choir') && item.slides.length > 0 && !item.videoUrl) {
    hymns = upsertIntoBucket(hymns, item);
  }

  // Record Sermons, Welcome decks, custom slide presentations, AND any imported Word/PDF/TXT/PPT files
  const isImportedDocOrPpt = Boolean(
    item.subtitle &&
      /(auto-built from|ppt:|\((pdf|docx|doc|txt|pptx|ppt)\))/i.test(item.subtitle)
  );
  if (
    (item.type === 'sermon' || item.type === 'welcome' || isImportedDocOrPpt) &&
    item.slides.length > 0 &&
    !item.videoUrl
  ) {
    slides = upsertIntoBucket(slides, item);
  }

  return persistChurchLibrary({ hymns, slides, media });
}

export function recordServiceItemsInLibrary(
  items: ServiceItem[],
  currentLibrary?: ChurchLibrary
): ChurchLibrary {
  let lib = currentLibrary ? deepClone(currentLibrary) : loadChurchLibrary();
  for (const item of items) {
    lib = recordItemInLibrary(item, lib);
  }
  return lib;
}

export function removeFromChurchLibrary(
  category: ChurchLibraryCategory,
  id: string
): ChurchLibrary {
  const lib = loadChurchLibrary();
  const next: ChurchLibrary = {
    ...lib,
    [category]: lib[category].filter((item) => item.id !== id),
  };
  return persistChurchLibrary(next);
}
