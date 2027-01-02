import { INITIAL_CHURCH_PROGRAM } from '../data/sampleProgram';
import { INITIAL_SERVICE_ITEMS } from '../data/sampleService';
import { computeSongLeaderCue } from '../lib/songLeaderCue';
import { localizeReferenceToHiligaynon } from '../lib/bibleEngine';
import { extractCleanSongTitleFromFilename } from '../lib/lyricsSlideBuilder';
import {
  EmergencyState,
  LiveOutputSnapshot,
  LogoDisplayMode,
  ProgramPart,
  ResolvedSlide,
  ScreenMode,
  SeparateTarget,
  ServiceItem,
  Slide,
  SlideRef,
  ThemeId,
  VideoSeekCommand,
  ViewerAdjustments,
} from '../types/presentation';

export const PROGRAM_REF_PREFIX = 'program:';
const PERSIST_KEY = 'sanctuary:workspace-v2';

export function makeProgramItemId(partId: string): string {
  return `${PROGRAM_REF_PREFIX}${partId}`;
}

export function parseProgramPartId(itemId: string): string | null {
  return itemId.startsWith(PROGRAM_REF_PREFIX)
    ? itemId.slice(PROGRAM_REF_PREFIX.length)
    : null;
}

export interface PresentationState {
  churchName: string;
  logoImageUrl: string | null;
  logoImageName: string | null;
  logoDisplayMode: LogoDisplayMode;
  useLogoOnProgramCards: boolean;
  viewerAdjust: ViewerAdjustments;
  program: ProgramPart[];
  selectedProgramPartId: string | null;
  items: ServiceItem[];
  selectedItemId: string;
  previewSlideIndex: number;
  liveTv: SlideRef | null;
  liveMonitor: SlideRef | null;
  mode: ScreenMode;
  separateTarget: SeparateTarget;
  emergency: EmergencyState;
  themeId: ThemeId;
  subtleMotion: boolean;
  /** Currently loaded saved Sunday/event ID, or null when working on the clean Template */
  activeServiceId: string | null;
  activeServiceName: string | null;
  activeServiceDate: string | null;
  /** One-time migration flag so initial default footers are cleared once while keeping future user-typed footers */
  footerDefaultsCleared?: boolean;
  /** When ON during Choir, clicker & Next/Prev keys advance only TV slides while keeping Choir music & Monitor video playing uninterrupted */
  choirClickerEnabled: boolean;
  /**
   * When a Bible verse is added/presented mid-sermon (e.g. interrupting the pastor's Message PPT),
   * tracks the exact slide where the pastor left off so pressing Next after the last verse
   * automatically returns to that exact slide!
   */
  resumeAfterInterrupt: { interruptItemId: string; returnRef: SlideRef } | null;
  isPlaying: boolean;
  videoSeek: VideoSeekCommand | null;
  volume: number;
  isMuted: boolean;
}

export type PresentationAction =
  | { type: 'SELECT_ITEM'; itemId: string }
  | { type: 'PREVIEW_SLIDE'; itemId: string; slideIndex: number }
  | { type: 'GO_LIVE'; itemId: string; slideIndex: number; target?: SeparateTarget }
  | { type: 'SEND_PREVIEW_LIVE' }
  | { type: 'NEXT_SLIDE' }
  | { type: 'PREV_SLIDE' }
  | { type: 'NEXT_SERVICE_ITEM' }
  | { type: 'SET_MODE'; mode: ScreenMode }
  | { type: 'SET_SEPARATE_TARGET'; target: SeparateTarget }
  | { type: 'TOGGLE_EMERGENCY'; emergency: Exclude<EmergencyState, 'none'> }
  | { type: 'CLEAR_EMERGENCY' }
  | { type: 'SET_THEME'; themeId: ThemeId }
  | { type: 'SET_SUBTLE_MOTION'; enabled: boolean }
  | { type: 'TOGGLE_SUBTLE_MOTION' }
  | { type: 'SET_SLIDE_THEME'; itemId: string; slideIndex: number; themeId?: ThemeId }
  | { type: 'SET_CHURCH_NAME'; churchName: string }
  | {
      type: 'SET_LOGO_SETTINGS';
      patch: Partial<
        Pick<
          PresentationState,
          'logoImageUrl' | 'logoImageName' | 'logoDisplayMode' | 'useLogoOnProgramCards'
        >
      >;
    }
  | { type: 'TOGGLE_PLAY' }
  | { type: 'RESTART_MEDIA' }
  | { type: 'SEEK_VIDEO'; time: number }
  | { type: 'SET_VIEWER_ADJUST'; patch: Partial<ViewerAdjustments> }
  | { type: 'RESET_VIEWER_ADJUST' }
  | { type: 'SET_VOLUME'; volume: number }
  | { type: 'TOGGLE_MUTE' }
  | { type: 'TOGGLE_CHOIR_CLICKER' }
  | { type: 'SET_CHOIR_CLICKER'; enabled: boolean }
  | {
      type: 'ADD_ITEM';
      item: ServiceItem;
      selectImmediately?: boolean;
      goLiveImmediately?: boolean;
      attachToProgramPartId?: string | null;
    }
  | { type: 'UPDATE_ITEM'; itemId: string; patch: Partial<ServiceItem> }
  | { type: 'UPDATE_SLIDE'; itemId: string; slideIndex: number; patch: Partial<Slide> }
  | {
      type: 'UPDATE_ALL_SLIDES_STYLE';
      itemId: string;
      stylePatch: Partial<NonNullable<Slide['style']>>;
    }
  | {
      type: 'APPLY_STYLE_TO_ALL_SLIDES';
      itemId: string;
      style?: Slide['style'];
      elements?: Slide['elements'];
      themeId?: ThemeId;
    }
  | { type: 'ADD_SLIDE_TO_ITEM'; itemId: string; slide: Slide; afterIndex?: number }
  | { type: 'DELETE_SLIDE_FROM_ITEM'; itemId: string; slideIndex: number }
  | { type: 'MOVE_SLIDE_IN_ITEM'; itemId: string; fromIndex: number; toIndex: number }
  | { type: 'REMOVE_ITEM'; itemId: string }
  | { type: 'MOVE_ITEM'; fromIndex: number; toIndex: number }
  | { type: 'SELECT_PROGRAM_PART'; partId: string }
  | { type: 'GO_LIVE_PROGRAM_PART'; partId: string; target?: SeparateTarget }
  | { type: 'ADD_PROGRAM_PART'; part: ProgramPart; selectImmediately?: boolean }
  | { type: 'UPDATE_PROGRAM_PART'; partId: string; patch: Partial<ProgramPart> }
  | { type: 'REMOVE_PROGRAM_PART'; partId: string }
  | { type: 'MOVE_PROGRAM_PART'; fromIndex: number; toIndex: number }
  | { type: 'RESET_DEFAULT_PROGRAM' }
  | {
      type: 'LOAD_SERVICE_PLAN';
      plan: {
        id: string;
        name: string;
        serviceDate: string;
        program: ProgramPart[];
        items: ServiceItem[];
        themeId: ThemeId;
        subtleMotion: boolean;
        viewerAdjust: ViewerAdjustments;
      };
    }
  | {
      type: 'SET_ACTIVE_SERVICE_META';
      id: string | null;
      name: string | null;
      serviceDate: string | null;
    }
  | {
      type: 'RESET_TO_TEMPLATE';
      customTemplate?: {
        program: ProgramPart[];
        items: ServiceItem[];
        themeId: ThemeId;
        subtleMotion: boolean;
        viewerAdjust: ViewerAdjustments;
      } | null;
    };

export const DEFAULT_CHURCH_NAME = 'Redeemed Community Baptist Church';

export const DEFAULT_VIEWER_ADJUST: ViewerAdjustments = {
  textScale: 100,
  verticalAlign: 'center',
  bgDim: 0,
  margins: 'standard',
};

export function createInitialPresentationState(): PresentationState {
  const firstItem = INITIAL_SERVICE_ITEMS[0];
  return {
    churchName: DEFAULT_CHURCH_NAME,
    logoImageUrl: null,
    logoImageName: null,
    logoDisplayMode: 'emblem',
    useLogoOnProgramCards: true,
    viewerAdjust: { ...DEFAULT_VIEWER_ADJUST },
    program: INITIAL_CHURCH_PROGRAM,
    selectedProgramPartId: INITIAL_CHURCH_PROGRAM[0]?.id ?? null,
    items: INITIAL_SERVICE_ITEMS,
    selectedItemId: firstItem.id,
    previewSlideIndex: 0,
    liveTv: { itemId: firstItem.id, slideIndex: 0 },
    liveMonitor: { itemId: firstItem.id, slideIndex: 0 },
    mode: 'same',
    separateTarget: 'both',
    emergency: 'none',
    themeId: 'grace-ivory',
    subtleMotion: true,
    activeServiceId: null,
    activeServiceName: null,
    activeServiceDate: null,
    footerDefaultsCleared: true,
    choirClickerEnabled: false,
    resumeAfterInterrupt: null,
    isPlaying: false,
    videoSeek: null,
    volume: 80,
    isMuted: false,
  };
}

export function loadPersistedPresentationState(): PresentationState {
  const fallback = createInitialPresentationState();
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(PERSIST_KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Partial<PresentationState>;
    if (!Array.isArray(saved.items) || saved.items.length === 0) return fallback;
    const rawProgram =
      Array.isArray(saved.program) && saved.program.length > 0
        ? saved.program
        : fallback.program;

    // One-time migration: insert "Responsive Reading" right after "Hymn 2" for existing saved programs
    let program = rawProgram;
    const RESPONSIVE_MIGRATION_KEY = 'sanctuary:migrated-responsive-reading-v1';
    const hasResponsiveAlready = rawProgram.some(
      (p) =>
        p.id === 'prog-responsive-reading' ||
        p.name.trim().toLowerCase() === 'responsive reading'
    );
    if (!hasResponsiveAlready && !window.localStorage.getItem(RESPONSIVE_MIGRATION_KEY)) {
      const responsiveDefault = fallback.program.find((p) => p.id === 'prog-responsive-reading');
      if (responsiveDefault) {
        const hymn2Idx = rawProgram.findIndex(
          (p) => p.id === 'prog-hymn-2' || p.name.trim().toLowerCase() === 'hymn 2'
        );
        if (hymn2Idx >= 0) {
          program = [
            ...rawProgram.slice(0, hymn2Idx + 1),
            { ...responsiveDefault },
            ...rawProgram.slice(hymn2Idx + 1),
          ];
        }
      }
      try {
        window.localStorage.setItem(RESPONSIVE_MIGRATION_KEY, '1');
      } catch {
        // ignore storage quota errors
      }
    }

    // One-time migration: add "Responsive Reading" to Service Order right after "Hymn 2"
    // and link the Church Program "Responsive Reading" part to it if unlinked.
    const SVC_RESPONSIVE_MIGRATION_KEY = 'sanctuary:migrated-svc-responsive-reading-v1';
    let rawItems = saved.items;
    const hasSvcResponsive = rawItems.some(
      (i) =>
        i.id === 'svc-responsive-reading' ||
        i.title.trim().toLowerCase().startsWith('responsive reading')
    );
    if (!hasSvcResponsive && !window.localStorage.getItem(SVC_RESPONSIVE_MIGRATION_KEY)) {
      const responsiveItemDefault = fallback.items.find((i) => i.id === 'svc-responsive-reading');
      if (responsiveItemDefault) {
        const hymn2ItemIdx = rawItems.findIndex(
          (i) => i.id === 'svc-hymn-2' || i.title.trim().toLowerCase().startsWith('hymn 2')
        );
        if (hymn2ItemIdx >= 0) {
          rawItems = [
            ...rawItems.slice(0, hymn2ItemIdx + 1),
            { ...responsiveItemDefault },
            ...rawItems.slice(hymn2ItemIdx + 1),
          ];
        } else {
          rawItems = [...rawItems, { ...responsiveItemDefault }];
        }
        program = program.map((p) =>
          (p.id === 'prog-responsive-reading' ||
            p.name.trim().toLowerCase() === 'responsive reading') &&
          !p.linkedItemId
            ? { ...p, linkedItemId: 'svc-responsive-reading' }
            : p
        );
      }
      try {
        window.localStorage.setItem(SVC_RESPONSIVE_MIGRATION_KEY, '1');
      } catch {
        // ignore storage quota errors
      }
    }

    // One-time migration: add "Hymn 3" right after "Praise God" in both Church Program and Service Order
    const HYMN3_MIGRATION_KEY = 'sanctuary:migrated-hymn-3-v1';
    if (!window.localStorage.getItem(HYMN3_MIGRATION_KEY)) {
      const hasProgHymn3 = program.some(
        (p) => p.id === 'prog-hymn-3' || p.name.trim().toLowerCase() === 'hymn 3'
      );
      if (!hasProgHymn3) {
        const hymn3ProgDefault = fallback.program.find((p) => p.id === 'prog-hymn-3');
        if (hymn3ProgDefault) {
          const praiseIdx = program.findIndex(
            (p) => p.id === 'prog-praise-god' || p.name.trim().toLowerCase() === 'praise god'
          );
          if (praiseIdx >= 0) {
            program = [
              ...program.slice(0, praiseIdx + 1),
              { ...hymn3ProgDefault },
              ...program.slice(praiseIdx + 1),
            ];
          } else {
            program = [...program, { ...hymn3ProgDefault }];
          }
        }
      }

      const hasSvcHymn3 = rawItems.some(
        (i) => i.id === 'svc-hymn-3' || i.title.trim().toLowerCase().startsWith('hymn 3')
      );
      if (!hasSvcHymn3) {
        const hymn3ItemDefault = fallback.items.find((i) => i.id === 'svc-hymn-3');
        if (hymn3ItemDefault) {
          const praiseItemIdx = rawItems.findIndex(
            (i) => i.id === 'svc-praise-god' || i.title.trim().toLowerCase().startsWith('praise god')
          );
          if (praiseItemIdx >= 0) {
            rawItems = [
              ...rawItems.slice(0, praiseItemIdx + 1),
              { ...hymn3ItemDefault },
              ...rawItems.slice(praiseItemIdx + 1),
            ];
          } else {
            rawItems = [...rawItems, { ...hymn3ItemDefault }];
          }
          program = program.map((p) =>
            (p.id === 'prog-hymn-3' || p.name.trim().toLowerCase() === 'hymn 3') &&
            !p.linkedItemId
              ? { ...p, linkedItemId: 'svc-hymn-3' }
              : p
          );
        }
      }

      try {
        window.localStorage.setItem(HYMN3_MIGRATION_KEY, '1');
      } catch {
        // ignore storage quota errors
      }
    }

    const savedName =
      typeof saved.churchName === 'string' &&
      saved.churchName !== 'Grace Community Church'
        ? saved.churchName
        : fallback.churchName;

    const needsInitialFooterClear = !saved.footerDefaultsCleared;

    // Cleanly remove the old unmodified "Holy, Holy, Holy" choir preset (keeping any uploaded
    // choir video!) and ensure saved hymns with slides have a Title cover slide on page 1.
    const migratedItems = rawItems.map((rawItem) => {
      const item: ServiceItem = needsInitialFooterClear
        ? {
            ...rawItem,
            slides: rawItem.slides.map((s) => ({ ...s, footer: undefined })),
          }
        : rawItem;

      const isUnmodifiedOpeningPlaceholder =
        item.id === 'svc-opening-song' &&
        !item.videoUrl &&
        item.slides.some((s) => s.id === 'opening-video-1');
      if (isUnmodifiedOpeningPlaceholder) {
        return {
          ...item,
          title: 'Opening Song (Video)',
          subtitle: 'Optional — attach your MP4 video file when ready',
          slides: [],
        };
      }

      const isUnmodifiedHymn1Placeholder =
        item.id === 'svc-hymn-1' &&
        item.title === 'Hymn 1: Amazing Grace' &&
        item.slides.some((s) => s.id === 'ag-v1') &&
        !item.videoUrl;
      if (isUnmodifiedHymn1Placeholder) {
        return {
          ...item,
          title: 'Hymn 1',
          subtitle: 'Optional — pick from Baptist Hymnal, import, or type lyrics',
          keySignature: undefined,
          author: undefined,
          slides: [],
        };
      }

      const isUnmodifiedHymn2Placeholder =
        item.id === 'svc-hymn-2' &&
        item.title === 'Hymn 2: It Is Well with My Soul' &&
        item.slides.some((s) => s.id === 'iiw-v1') &&
        !item.videoUrl;
      if (isUnmodifiedHymn2Placeholder) {
        return {
          ...item,
          title: 'Hymn 2',
          subtitle: 'Optional — pick from Baptist Hymnal, import, or type lyrics',
          keySignature: undefined,
          author: undefined,
          slides: [],
        };
      }

      const isUnmodifiedMessagePlaceholder =
        item.id === 'svc-message' &&
        item.title === 'Message: Walking in the Light' &&
        item.slides.some((s) => s.id === 'sermon-1');
      if (isUnmodifiedMessagePlaceholder) {
        return {
          ...item,
          title: 'Message',
          subtitle: 'Optional — import PPT/Word/PDF or add sermon slides',
          slides: [],
        };
      }

      const isUnmodifiedPraiseGodPlaceholder =
        item.id === 'svc-praise-god' &&
        item.title === 'Praise God (Doxology)' &&
        item.slides.some((s) => s.id === 'dox-1') &&
        !item.videoUrl;
      if (isUnmodifiedPraiseGodPlaceholder) {
        return {
          ...item,
          title: 'Praise God',
          subtitle: 'Optional — pick Doxology or song from Baptist Hymnal, import, or type lyrics',
          keySignature: undefined,
          author: undefined,
          slides: [],
        };
      }

      const isUnmodifiedChoirPreset =
        item.id === 'svc-choir' &&
        item.title === 'Choir: Holy, Holy, Holy' &&
        item.slides.some((s) => s.id === 'hhh-v1');
      if (isUnmodifiedChoirPreset) {
        return {
          ...item,
          title: 'Choir',
          subtitle: item.choirVideoFileName
            ? `TV: Add lyrics · Monitor: ${item.choirVideoFileName}`
            : 'TV: Add lyrics (.docx, .pdf, .pptx, .txt, or type) · Monitor: Choir Video',
          keySignature: undefined,
          author: undefined,
          slides: [],
        };
      }

      // Keep Title slide cleanly on Page 1 (index 0) and upgrade any generic
      // "Choir Special Music" placeholder to the actual song title from the attached choir video!
      if (item.type === 'choir' && item.slides.length > 0) {
        const cleanVideoTitle = item.choirVideoFileName
          ? extractCleanSongTitleFromFilename(item.choirVideoFileName)
          : '';
        const titleSlides = item.slides.filter(
          (s) => s.isTitleSlide || s.label.toLowerCase() === 'title'
        );
        const contentSlides = item.slides.filter(
          (s) => !s.isTitleSlide && s.label.toLowerCase() !== 'title'
        );

        if (titleSlides.length > 0) {
          // Prefer a customized title slide over a generic "Choir Special Music" one
          const primaryTitle =
            titleSlides.find(
              (s) => !/^choir(\s+special\s+music)?$/i.test((s.heading ?? '').trim())
            ) ?? titleSlides[0];

          const isGenericTitle =
            !primaryTitle.heading ||
            /^choir(\s+special\s+music)?$/i.test(primaryTitle.heading.trim());

          const resolvedHeading =
            isGenericTitle && cleanVideoTitle
              ? cleanVideoTitle
              : primaryTitle.heading || cleanVideoTitle || 'Untitled Song';

          const cleanedTitleSlide: Slide = {
            ...primaryTitle,
            label: 'Title',
            isTitleSlide: true,
            heading: resolvedHeading,
            lines: primaryTitle.lines.filter(
              (l) => !/^choir(\s+special\s+music)?$/i.test(l.trim())
            ),
          };

          const endTitleSlide: Slide = {
            ...cleanedTitleSlide,
            id: `${item.id}-end-title`,
            label: 'End Title',
            isTitleSlide: true,
            heading: resolvedHeading,
          };

          const resolvedItemTitle =
            cleanVideoTitle &&
            /^choir(\s*:\s*choir\s+special\s+music)?$/i.test(item.title.trim())
              ? `Choir: ${cleanVideoTitle}`
              : item.title;

          const cleanedContent = contentSlides.map((s) =>
            s.footer === 'Choir Special Music' && cleanVideoTitle
              ? { ...s, footer: cleanVideoTitle }
              : s
          );

          return {
            ...item,
            title: resolvedItemTitle,
            slides:
              cleanedContent.length > 0
                ? [cleanedTitleSlide, ...cleanedContent, endTitleSlide]
                : [cleanedTitleSlide],
          };
        } else {
          // No title slide yet — add opening and closing Title slides automatically
          const cleanItemTitle = item.title
            .replace(/^Choir\s*:\s*/i, '')
            .trim();
          const resolvedHeading =
            (cleanItemTitle && !/^choir(\s+special\s+music)?$/i.test(cleanItemTitle)
              ? cleanItemTitle
              : cleanVideoTitle) || 'Untitled Song';
          const openTitle: Slide = {
            id: `${item.id}-title`,
            label: 'Title',
            isTitleSlide: true,
            heading: resolvedHeading,
            lines: [],
            elements: { showDivider: true, icon: 'crown', iconPosition: 'top' },
          };
          const endTitle: Slide = {
            id: `${item.id}-end-title`,
            label: 'End Title',
            isTitleSlide: true,
            heading: resolvedHeading,
            lines: [],
            elements: { showDivider: true, icon: 'crown', iconPosition: 'top' },
          };
          return {
            ...item,
            slides: [openTitle, ...item.slides, endTitle],
          };
        }
      }

      // Localize previously saved Hiligaynon Bible items & slide headings to Hiligaynon book names
      if (item.type === 'scripture' && /\(HIL\)\s*$/i.test(item.title)) {
        return {
          ...item,
          title: localizeReferenceToHiligaynon(item.title),
          slides: item.slides.map((s) => ({
            ...s,
            heading: s.heading ? localizeReferenceToHiligaynon(s.heading) : s.heading,
          })),
        };
      }

      if (
        item.type === 'hymn' &&
        item.slides.length > 0 &&
        !item.slides[0].isTitleSlide &&
        item.slides[0].label.toLowerCase() !== 'title'
      ) {
        const cleanTitle = item.title
          .replace(/^Hymn\s*\d+\s*:\s*/i, '')
          .replace(/^Choir\s*:\s*/i, '')
          .trim();
        const titleSlide: Slide = {
          id: `${item.id}-title`,
          label: 'Title',
          isTitleSlide: true,
          heading: cleanTitle || item.title,
          lines: [item.subtitle || (item.keySignature ? `Key of ${item.keySignature}` : 'Congregational Hymn')],
          elements: { showDivider: true, icon: 'cross', iconPosition: 'top' },
        };
        return { ...item, slides: [titleSlide, ...item.slides] };
      }
      return item;
    });

    return {
      ...fallback,
      churchName: savedName,
      logoImageUrl:
        typeof saved.logoImageUrl === 'string' ? saved.logoImageUrl : fallback.logoImageUrl,
      logoImageName:
        typeof saved.logoImageName === 'string' ? saved.logoImageName : fallback.logoImageName,
      logoDisplayMode: saved.logoDisplayMode ?? fallback.logoDisplayMode,
      useLogoOnProgramCards:
        typeof saved.useLogoOnProgramCards === 'boolean'
          ? saved.useLogoOnProgramCards
          : fallback.useLogoOnProgramCards,
      viewerAdjust: saved.viewerAdjust
        ? { ...DEFAULT_VIEWER_ADJUST, ...saved.viewerAdjust }
        : fallback.viewerAdjust,
      themeId: saved.themeId ?? fallback.themeId,
      subtleMotion:
        typeof saved.subtleMotion === 'boolean' ? saved.subtleMotion : fallback.subtleMotion,
      activeServiceId:
        typeof saved.activeServiceId === 'string' ? saved.activeServiceId : null,
      activeServiceName:
        typeof saved.activeServiceName === 'string' ? saved.activeServiceName : null,
      activeServiceDate:
        typeof saved.activeServiceDate === 'string' ? saved.activeServiceDate : null,
      footerDefaultsCleared: true,
      items: migratedItems,
      program,
      selectedItemId: saved.selectedItemId || migratedItems[0].id,
      selectedProgramPartId: saved.selectedProgramPartId ?? program[0]?.id ?? null,
    };
  } catch {
    return fallback;
  }
}

export function savePresentationState(state: PresentationState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const payload = {
      churchName: state.churchName,
      logoImageUrl: state.logoImageUrl,
      logoImageName: state.logoImageName,
      logoDisplayMode: state.logoDisplayMode,
      useLogoOnProgramCards: state.useLogoOnProgramCards,
      viewerAdjust: state.viewerAdjust,
      themeId: state.themeId,
      subtleMotion: state.subtleMotion,
      activeServiceId: state.activeServiceId,
      activeServiceName: state.activeServiceName,
      activeServiceDate: state.activeServiceDate,
      footerDefaultsCleared: true,
      items: state.items,
      program: state.program,
      selectedItemId: state.selectedItemId,
      selectedProgramPartId: state.selectedProgramPartId,
    };
    window.localStorage.setItem(PERSIST_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildProgramFallbackSlide(part: ProgramPart, churchName: string): Slide {
  const subLines = (part.fallbackSubtext ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return {
    id: `program-slide-${part.id}`,
    label: part.name,
    heading: part.fallbackHeading.trim() || part.name,
    lines: subLines,
    footer: churchName,
    stageNotes: part.stageNotes || (part.leader ? `Led by: ${part.leader}` : undefined),
  };
}

export function resolveSlideRef(
  items: ServiceItem[],
  ref: SlideRef | null,
  program: ProgramPart[] = [],
  churchName = ''
): ResolvedSlide | null {
  if (!ref) return null;

  const programPartId = parseProgramPartId(ref.itemId);
  if (programPartId) {
    const part = program.find((p) => p.id === programPartId);
    if (!part) return null;
    return {
      itemId: ref.itemId,
      itemTitle: part.name,
      itemType: 'program-card',
      itemThemeId: part.themeId,
      slideIndex: 0,
      totalSlides: 1,
      slide: buildProgramFallbackSlide(part, churchName),
    };
  }

  const item = items.find((i) => i.id === ref.itemId);
  if (!item) return null;
  if (item.slides.length === 0) {
    return {
      itemId: item.id,
      itemTitle: item.title,
      itemType: 'program-card',
      itemThemeId: item.themeId,
      slideIndex: 0,
      totalSlides: 1,
      slide: {
        id: `${item.id}-empty-holding`,
        label: item.title,
        heading: item.title,
        lines: [],
        footer: churchName || DEFAULT_CHURCH_NAME,
      },
      videoUrl: item.videoUrl,
      videoFileName: item.videoFileName,
      videoStartTime: item.videoStartTime,
      choirVideoUrl: item.choirVideoUrl,
      choirVideoFileName: item.choirVideoFileName,
      choirVideoStartTime: item.choirVideoStartTime,
    };
  }
  const safeIndex = Math.max(0, Math.min(ref.slideIndex, item.slides.length - 1));
  const linkedProgIdx = program.findIndex((p) => p.linkedItemId === item.id);
  const nextProgramLabel =
    linkedProgIdx >= 0 && linkedProgIdx + 1 < program.length
      ? program[linkedProgIdx + 1].name
      : undefined;
  const songLeaderCue = computeSongLeaderCue(item, safeIndex, nextProgramLabel);

  return {
    itemId: item.id,
    itemTitle: item.title,
    itemType: item.type,
    itemThemeId: item.themeId,
    slideIndex: safeIndex,
    totalSlides: item.slides.length,
    slide: item.slides[safeIndex],
    songLeaderCue,
    keySignature: item.keySignature,
    author: item.author,
    videoUrl: item.videoUrl,
    videoFileName: item.videoFileName,
    videoStartTime: item.videoStartTime,
    choirVideoUrl: item.choirVideoUrl,
    choirVideoFileName: item.choirVideoFileName,
    choirVideoStartTime: item.choirVideoStartTime,
  };
}

function getSlideRefForProgramPart(items: ServiceItem[], part: ProgramPart): SlideRef {
  if (part.linkedItemId) {
    const linked = items.find((i) => i.id === part.linkedItemId);
    if (linked) {
      return { itemId: linked.id, slideIndex: 0 };
    }
  }
  return { itemId: makeProgramItemId(part.id), slideIndex: 0 };
}

export function getNextSlideRef(
  items: ServiceItem[],
  current: SlideRef | null,
  program: ProgramPart[] = []
): SlideRef | null {
  if (current) {
    const programPartId = parseProgramPartId(current.itemId);
    if (programPartId) {
      const partIdx = program.findIndex((p) => p.id === programPartId);
      if (partIdx !== -1 && partIdx + 1 < program.length) {
        return getSlideRefForProgramPart(items, program[partIdx + 1]);
      }
      return null;
    }
  }

  if (items.length === 0) return null;
  if (!current) {
    return { itemId: items[0].id, slideIndex: 0 };
  }

  const itemIdx = items.findIndex((i) => i.id === current.itemId);
  if (itemIdx === -1) {
    return { itemId: items[0].id, slideIndex: 0 };
  }

  const item = items[itemIdx];
  if (current.slideIndex + 1 < item.slides.length) {
    return { itemId: item.id, slideIndex: current.slideIndex + 1 };
  }

  // Follow the Church Program order when this item is linked to a program part
  // (e.g. Opening Song -> Silent Meditation -> Opening Prayer -> Hymn 1 -> Hymn 2 -> ... -> Closing Prayer)
  if (program.length > 0) {
    const linkedPartIdx = program.findIndex((p) => p.linkedItemId === item.id);
    if (linkedPartIdx !== -1) {
      if (linkedPartIdx + 1 < program.length) {
        return getSlideRefForProgramPart(items, program[linkedPartIdx + 1]);
      }
      return null;
    }
  }

  // Advance to first slide (or holding card) of the next service item
  if (itemIdx + 1 < items.length) {
    return { itemId: items[itemIdx + 1].id, slideIndex: 0 };
  }
  return null;
}

export function getPrevSlideRef(
  items: ServiceItem[],
  current: SlideRef | null,
  program: ProgramPart[] = []
): SlideRef | null {
  if (!current) return null;

  const programPartId = parseProgramPartId(current.itemId);
  if (programPartId) {
    const partIdx = program.findIndex((p) => p.id === programPartId);
    if (partIdx > 0) {
      return getSlideRefForProgramPart(items, program[partIdx - 1]);
    }
    return null;
  }

  if (items.length === 0) return null;
  const itemIdx = items.findIndex((i) => i.id === current.itemId);
  if (itemIdx === -1) return null;

  if (current.slideIndex > 0) {
    return { itemId: current.itemId, slideIndex: current.slideIndex - 1 };
  }

  // Step backward through Church Program order when this item is linked to a program part
  if (program.length > 0) {
    const linkedPartIdx = program.findIndex((p) => p.linkedItemId === current.itemId);
    if (linkedPartIdx > 0) {
      const prevPartRef = getSlideRefForProgramPart(items, program[linkedPartIdx - 1]);
      const prevLinkedItem = items.find((i) => i.id === prevPartRef.itemId);
      if (prevLinkedItem && prevLinkedItem.slides.length > 0) {
        return { itemId: prevLinkedItem.id, slideIndex: prevLinkedItem.slides.length - 1 };
      }
      return prevPartRef;
    }
    if (linkedPartIdx === 0) return null;
  }

  if (itemIdx > 0) {
    const prevItem = items[itemIdx - 1];
    return {
      itemId: prevItem.id,
      slideIndex: Math.max(0, prevItem.slides.length - 1),
    };
  }
  return null;
}

export function getNextUpPreview(
  items: ServiceItem[],
  current: SlideRef | null,
  program: ProgramPart[] = [],
  churchName = '',
  resumeAfterInterrupt: { interruptItemId: string; returnRef: SlideRef } | null = null
): { itemTitle: string; slide: Slide; isNextItem: boolean } | null {
  if (resumeAfterInterrupt && current && current.itemId === resumeAfterInterrupt.interruptItemId) {
    const interruptItem = items.find((i) => i.id === current.itemId);
    if (interruptItem && current.slideIndex + 1 >= interruptItem.slides.length) {
      const resolvedReturn = resolveSlideRef(
        items,
        resumeAfterInterrupt.returnRef,
        program,
        churchName
      );
      if (resolvedReturn) {
        return {
          itemTitle: resolvedReturn.itemTitle,
          slide: resolvedReturn.slide,
          isNextItem: true,
        };
      }
    }
  }
  const nextRef = getNextSlideRef(items, current, program);
  if (!nextRef) return null;
  const resolved = resolveSlideRef(items, nextRef, program, churchName);
  if (!resolved) return null;
  return {
    itemTitle: resolved.itemTitle,
    slide: resolved.slide,
    isNextItem: current ? nextRef.itemId !== current.itemId : false,
  };
}

/**
 * Jumps straight to the next part/item in the Service Order (or next Church Program part
 * when currently on a holding card), skipping any remaining slides in the current section.
 */
export function getNextServiceItemRef(
  items: ServiceItem[],
  current: SlideRef | null,
  program: ProgramPart[] = []
): SlideRef | null {
  if (current) {
    const programPartId = parseProgramPartId(current.itemId);
    if (programPartId) {
      const partIdx = program.findIndex((p) => p.id === programPartId);
      if (partIdx !== -1 && partIdx + 1 < program.length) {
        return getSlideRefForProgramPart(items, program[partIdx + 1]);
      }
      return null;
    }
  }

  if (items.length === 0) return null;
  if (!current) {
    return { itemId: items[0].id, slideIndex: 0 };
  }

  const itemIdx = items.findIndex((i) => i.id === current.itemId);
  if (itemIdx === -1) {
    return { itemId: items[0].id, slideIndex: 0 };
  }

  if (program.length > 0) {
    const linkedPartIdx = program.findIndex((p) => p.linkedItemId === current.itemId);
    if (linkedPartIdx !== -1) {
      if (linkedPartIdx + 1 < program.length) {
        return getSlideRefForProgramPart(items, program[linkedPartIdx + 1]);
      }
      return null;
    }
  }

  if (itemIdx + 1 < items.length) {
    return { itemId: items[itemIdx + 1].id, slideIndex: 0 };
  }
  return null;
}

export function getNextPartPreview(
  items: ServiceItem[],
  current: SlideRef | null,
  program: ProgramPart[] = [],
  churchName = '',
  resumeAfterInterrupt: { interruptItemId: string; returnRef: SlideRef } | null = null
): { itemTitle: string; slide: Slide; isReturnToSaved?: boolean } | null {
  if (resumeAfterInterrupt && current && current.itemId === resumeAfterInterrupt.interruptItemId) {
    const resolvedReturn = resolveSlideRef(
      items,
      resumeAfterInterrupt.returnRef,
      program,
      churchName
    );
    if (resolvedReturn) {
      return {
        itemTitle: resolvedReturn.itemTitle,
        slide: resolvedReturn.slide,
        isReturnToSaved: true,
      };
    }
  }
  const nextRef = getNextServiceItemRef(items, current, program);
  if (!nextRef) return null;
  const resolved = resolveSlideRef(items, nextRef, program, churchName);
  if (!resolved) return null;
  return {
    itemTitle: resolved.itemTitle,
    slide: resolved.slide,
  };
}

export function buildLiveSnapshot(state: PresentationState): LiveOutputSnapshot {
  const tvSlide = resolveSlideRef(state.items, state.liveTv, state.program, state.churchName);
  const monitorRef = state.mode === 'separate' ? state.liveMonitor : state.liveTv;
  const monitorSlide = resolveSlideRef(state.items, monitorRef, state.program, state.churchName);
  const nextSlide = getNextUpPreview(
    state.items,
    state.liveTv,
    state.program,
    state.churchName,
    state.resumeAfterInterrupt
  );

  return {
    mode: state.mode,
    emergency: state.emergency,
    themeId: state.themeId,
    subtleMotion: state.subtleMotion,
    churchName: state.churchName,
    logoImageUrl: state.logoImageUrl,
    logoDisplayMode: state.logoDisplayMode,
    useLogoOnProgramCards: state.useLogoOnProgramCards,
    viewerAdjust: state.viewerAdjust,
    tvSlide,
    monitorSlide,
    nextSlide,
    isPlaying: state.isPlaying,
    videoSeek: state.videoSeek,
    volume: state.volume,
    isMuted: state.isMuted,
  };
}

function findMatchingProgramPartId(program: ProgramPart[], itemId: string): string | null {
  const directId = parseProgramPartId(itemId);
  if (directId) return directId;
  const linked = program.find((p) => p.linkedItemId === itemId);
  return linked ? linked.id : null;
}

function applyGoLive(
  state: PresentationState,
  ref: SlideRef,
  explicitTarget?: SeparateTarget,
  preferredMode?: ScreenMode,
  clearEmergencyOverride = true
): PresentationState {
  const target: SeparateTarget =
    state.mode === 'separate' ? (explicitTarget ?? state.separateTarget) : 'both';
  const matchingProgramId = findMatchingProgramPartId(state.program, ref.itemId);
  const liveItem = state.items.find((i) => i.id === ref.itemId);
  const isChoirItem = Boolean(
    liveItem && (liveItem.type === 'choir' || Boolean(liveItem.choirVideoUrl))
  );
  const autoChoirMode: ScreenMode | undefined = isChoirItem ? 'choir' : undefined;
  const fallbackNonChoirMode: ScreenMode =
    state.mode === 'choir' ? 'same' : state.mode;
  const nextMode =
    state.mode === 'separate'
      ? 'separate'
      : autoChoirMode ?? preferredMode ?? fallbackNonChoirMode;

  const hasVideo = Boolean(liveItem?.videoUrl || (nextMode === 'choir' && liveItem?.choirVideoUrl));
  const switchedVideoSource = ref.itemId !== state.liveTv?.itemId;
  const returningFromOverride = clearEmergencyOverride && state.emergency !== 'none';

  // If the operator cued a start time on this video before going live (e.g. middle of video),
  // issue a seek command to jump straight to that cued timestamp!
  let nextVideoSeek = state.videoSeek;
  if (hasVideo && (switchedVideoSource || returningFromOverride)) {
    const cueTime =
      nextMode === 'choir' && liveItem?.choirVideoUrl
        ? (liveItem.choirVideoStartTime ?? 0)
        : (liveItem?.videoStartTime ?? 0);
    if (cueTime > 0) {
      nextVideoSeek = {
        time: cueTime,
        seq: (state.videoSeek?.seq ?? 0) + 1,
      };
    }
  }

  // Track mid-sermon / mid-presentation ad-hoc Bible verse interrupts so pressing Next after the last
  // slide of an added verse automatically jumps straight back to where the pastor left off.
  // Scheduled program scripture parts (like Responsive Reading linked in the Church Program)
  // must NEVER trigger an interrupt return — pressing Next always advances forward to the next part!
  let nextResumeAfterInterrupt = state.resumeAfterInterrupt;
  if (target === 'tv' || target === 'both') {
    const prevTv = state.liveTv;
    const isScheduledProgramScripture =
      Boolean(liveItem) &&
      (liveItem!.id === 'svc-responsive-reading' ||
        /responsive\s+reading/i.test(liveItem!.title) ||
        state.program.some((p) => p.linkedItemId === liveItem!.id));

    if (prevTv && ref.itemId === prevTv.itemId) {
      // Stepping slides within the same item keeps the saved return point
      nextResumeAfterInterrupt = state.resumeAfterInterrupt;
    } else if (liveItem?.type === 'scripture' && !isScheduledProgramScripture && prevTv) {
      if (
        state.resumeAfterInterrupt &&
        state.resumeAfterInterrupt.interruptItemId === prevTv.itemId
      ) {
        // Chaining a 2nd/3rd Bible verse back-to-back keeps the original sermon return slide!
        nextResumeAfterInterrupt = {
          interruptItemId: liveItem.id,
          returnRef: state.resumeAfterInterrupt.returnRef,
        };
      } else {
        const prevItem = state.items.find((i) => i.id === prevTv.itemId);
        const prevIsScripture = prevItem?.type === 'scripture';
        nextResumeAfterInterrupt = !prevIsScripture
          ? { interruptItemId: liveItem.id, returnRef: prevTv }
          : null;
      }
    } else {
      // Returned to the Message or moved to another scheduled part -> clear interrupt
      nextResumeAfterInterrupt = null;
    }
  }

  return {
    ...state,
    mode: nextMode,
    emergency: clearEmergencyOverride ? 'none' : state.emergency,
    selectedItemId: ref.itemId,
    selectedProgramPartId: matchingProgramId ?? state.selectedProgramPartId,
    previewSlideIndex: ref.slideIndex,
    liveTv: target === 'tv' || target === 'both' ? ref : state.liveTv,
    liveMonitor: target === 'monitor' || target === 'both' ? ref : state.liveMonitor,
    resumeAfterInterrupt: nextResumeAfterInterrupt,
    isPlaying: hasVideo
      ? switchedVideoSource || returningFromOverride
        ? true
        : state.isPlaying
      : false,
    videoSeek: nextVideoSeek,
  };
}

export function presentationReducer(
  state: PresentationState,
  action: PresentationAction
): PresentationState {
  switch (action.type) {
    case 'SELECT_ITEM': {
      const programPartId = parseProgramPartId(action.itemId);
      if (programPartId) {
        const exists = state.program.some((p) => p.id === programPartId);
        if (!exists) return state;
        return {
          ...state,
          selectedItemId: action.itemId,
          selectedProgramPartId: programPartId,
          previewSlideIndex: 0,
        };
      }
      const exists = state.items.some((i) => i.id === action.itemId);
      if (!exists) return state;
      const matchedPartId = findMatchingProgramPartId(state.program, action.itemId);
      return {
        ...state,
        selectedItemId: action.itemId,
        selectedProgramPartId: matchedPartId ?? state.selectedProgramPartId,
        previewSlideIndex: 0,
      };
    }

    case 'PREVIEW_SLIDE': {
      const programPartId = parseProgramPartId(action.itemId);
      if (programPartId) {
        const exists = state.program.some((p) => p.id === programPartId);
        if (!exists) return state;
        return {
          ...state,
          selectedItemId: action.itemId,
          selectedProgramPartId: programPartId,
          previewSlideIndex: 0,
        };
      }
      const item = state.items.find((i) => i.id === action.itemId);
      if (!item) return state;
      const safeIndex = Math.max(0, Math.min(action.slideIndex, item.slides.length - 1));
      return {
        ...state,
        selectedItemId: item.id,
        previewSlideIndex: safeIndex,
      };
    }

    case 'GO_LIVE': {
      const programPartId = parseProgramPartId(action.itemId);
      if (programPartId) {
        const exists = state.program.some((p) => p.id === programPartId);
        if (!exists) return state;
        return applyGoLive(state, { itemId: action.itemId, slideIndex: 0 }, action.target);
      }
      const item = state.items.find((i) => i.id === action.itemId);
      if (!item) return state;
      const safeIndex =
        item.slides.length > 0
          ? Math.max(0, Math.min(action.slideIndex, item.slides.length - 1))
          : 0;
      return applyGoLive(state, { itemId: item.id, slideIndex: safeIndex }, action.target);
    }

    case 'SEND_PREVIEW_LIVE': {
      const programPartId = parseProgramPartId(state.selectedItemId);
      if (programPartId) {
        const exists = state.program.some((p) => p.id === programPartId);
        if (!exists) return state;
        return applyGoLive(state, { itemId: state.selectedItemId, slideIndex: 0 });
      }
      const item = state.items.find((i) => i.id === state.selectedItemId);
      if (!item) return state;
      const safeIndex =
        item.slides.length > 0
          ? Math.max(0, Math.min(state.previewSlideIndex, item.slides.length - 1))
          : 0;
      return applyGoLive(state, { itemId: item.id, slideIndex: safeIndex });
    }

    case 'NEXT_SLIDE': {
      const baseRef =
        state.mode === 'separate' && state.separateTarget === 'monitor'
          ? (state.liveMonitor ?? state.liveTv)
          : state.liveTv;

      // Choir Allow Clicker mode: advance ONLY TV Choir lyrics/PPT slides while locking
      // Choir music & Monitor video playing continuously. Once on the final Choir End Title slide,
      // pressing NEXT again advances cleanly to the next part of the service (e.g. Message)!
      if (state.choirClickerEnabled && baseRef) {
        const liveItem = state.items.find((i) => i.id === baseRef.itemId);
        if (liveItem && (liveItem.type === 'choir' || Boolean(liveItem.choirVideoUrl))) {
          if (liveItem.slides.length === 0) return state;
          if (baseRef.slideIndex + 1 < liveItem.slides.length) {
            const nextIdx = baseRef.slideIndex + 1;
            const nextRef: SlideRef = { itemId: liveItem.id, slideIndex: nextIdx };
            return {
              ...state,
              selectedItemId: liveItem.id,
              previewSlideIndex: nextIdx,
              liveTv: nextRef,
              liveMonitor: state.mode === 'separate' ? state.liveMonitor : nextRef,
              // Keep Choir Monitor video & music untouched!
              isPlaying: state.isPlaying,
            };
          }
          const nextServiceRef = getNextServiceItemRef(state.items, baseRef, state.program);
          if (nextServiceRef) {
            return applyGoLive(state, nextServiceRef);
          }
          return {
            ...state,
            emergency: 'logo',
            isPlaying: false,
          };
        }
      }

      // Mid-sermon Bible verse interrupt: step through all slides of the added verse, then
      // automatically return to the exact Message/presentation slide where the pastor left off!
      if (
        state.resumeAfterInterrupt &&
        baseRef &&
        baseRef.itemId === state.resumeAfterInterrupt.interruptItemId
      ) {
        const interruptItem = state.items.find((i) => i.id === baseRef.itemId);
        if (interruptItem && baseRef.slideIndex + 1 < interruptItem.slides.length) {
          return applyGoLive(state, {
            itemId: interruptItem.id,
            slideIndex: baseRef.slideIndex + 1,
          });
        }
        return applyGoLive(state, state.resumeAfterInterrupt.returnRef);
      }

      // Advance slide-by-slide within the current item, then seamlessly proceed to the
      // next part of the Church Program / Service Order (and to Church Logo only after
      // the very end of the entire service!).
      const next = getNextSlideRef(state.items, baseRef, state.program);
      if (!next) {
        return {
          ...state,
          emergency: 'logo',
          isPlaying: false,
        };
      }
      return applyGoLive(state, next);
    }

    case 'NEXT_SERVICE_ITEM': {
      const baseRef =
        state.mode === 'separate' && state.separateTarget === 'monitor'
          ? (state.liveMonitor ?? state.liveTv)
          : state.liveTv;
      if (
        state.resumeAfterInterrupt &&
        baseRef &&
        baseRef.itemId === state.resumeAfterInterrupt.interruptItemId
      ) {
        return applyGoLive(state, state.resumeAfterInterrupt.returnRef);
      }
      const next = getNextServiceItemRef(state.items, baseRef, state.program);
      if (!next) {
        return {
          ...state,
          emergency: 'logo',
          isPlaying: false,
        };
      }
      return applyGoLive(state, next);
    }

    case 'PREV_SLIDE': {
      const baseRef =
        state.mode === 'separate' && state.separateTarget === 'monitor'
          ? (state.liveMonitor ?? state.liveTv)
          : state.liveTv;

      // Choir Allow Clicker mode: step back inside Choir TV slides without stopping music/video;
      // when already on Slide 0 (or 0 slides), fall through so Left Arrow goes back to the previous program part!
      if (state.choirClickerEnabled && baseRef) {
        const liveItem = state.items.find((i) => i.id === baseRef.itemId);
        if (
          liveItem &&
          (liveItem.type === 'choir' || Boolean(liveItem.choirVideoUrl)) &&
          liveItem.slides.length > 0 &&
          baseRef.slideIndex > 0
        ) {
          const prevIdx = baseRef.slideIndex - 1;
          const prevRef: SlideRef = { itemId: liveItem.id, slideIndex: prevIdx };
          return {
            ...state,
            selectedItemId: liveItem.id,
            previewSlideIndex: prevIdx,
            liveTv: prevRef,
            liveMonitor: state.mode === 'separate' ? state.liveMonitor : prevRef,
            isPlaying: state.isPlaying,
          };
        }
      }

      if (state.emergency === 'logo') {
        return {
          ...state,
          emergency: 'none',
        };
      }
      const prev = getPrevSlideRef(state.items, baseRef, state.program);
      if (!prev) return state;
      return applyGoLive(state, prev);
    }

    case 'TOGGLE_CHOIR_CLICKER': {
      return {
        ...state,
        choirClickerEnabled: !state.choirClickerEnabled,
      };
    }

    case 'SET_CHOIR_CLICKER': {
      return {
        ...state,
        choirClickerEnabled: action.enabled,
      };
    }

    case 'SET_MODE': {
      const nextMonitor =
        action.mode === 'separate' ? (state.liveMonitor ?? state.liveTv) : state.liveTv;
      return {
        ...state,
        mode: action.mode,
        liveMonitor: nextMonitor,
        emergency: 'none',
      };
    }

    case 'SET_SEPARATE_TARGET': {
      return {
        ...state,
        separateTarget: action.target,
      };
    }

    case 'TOGGLE_EMERGENCY': {
      const nextEmergency: EmergencyState =
        state.emergency === action.emergency ? 'none' : action.emergency;
      return {
        ...state,
        emergency: nextEmergency,
      };
    }

    case 'CLEAR_EMERGENCY': {
      return {
        ...state,
        emergency: 'none',
      };
    }

    case 'SET_THEME': {
      return {
        ...state,
        themeId: action.themeId,
      };
    }

    case 'SET_SUBTLE_MOTION': {
      return {
        ...state,
        subtleMotion: action.enabled,
      };
    }

    case 'TOGGLE_SUBTLE_MOTION': {
      return {
        ...state,
        subtleMotion: !state.subtleMotion,
      };
    }

    case 'SET_SLIDE_THEME': {
      return {
        ...state,
        items: state.items.map((item) => {
          if (item.id !== action.itemId) return item;
          return {
            ...item,
            slides: item.slides.map((slide, idx) =>
              idx === action.slideIndex ? { ...slide, themeId: action.themeId } : slide
            ),
          };
        }),
      };
    }

    case 'SET_CHURCH_NAME': {
      return {
        ...state,
        churchName: action.churchName,
      };
    }

    case 'SET_LOGO_SETTINGS': {
      return {
        ...state,
        ...action.patch,
      };
    }

    case 'TOGGLE_PLAY': {
      const nextPlaying = !state.isPlaying;
      return {
        ...state,
        isPlaying: nextPlaying,
        emergency: nextPlaying ? 'none' : state.emergency,
      };
    }

    case 'RESTART_MEDIA': {
      const liveRef = state.liveTv;
      const liveItem = liveRef
        ? state.items.find((i) => i.id === liveRef.itemId)
        : undefined;
      const hasMedia = Boolean(liveItem?.videoUrl || liveItem?.choirVideoUrl);
      const startAt = liveItem?.choirVideoUrl
        ? Math.max(0, liveItem.choirVideoStartTime ?? 0)
        : Math.max(0, liveItem?.videoStartTime ?? 0);
      const resetRef: SlideRef | null = liveRef
        ? { itemId: liveRef.itemId, slideIndex: 0 }
        : null;
      return {
        ...state,
        emergency:
          state.emergency === 'black' || state.emergency === 'logo'
            ? 'none'
            : state.emergency,
        selectedItemId: liveItem ? liveItem.id : state.selectedItemId,
        previewSlideIndex: resetRef ? 0 : state.previewSlideIndex,
        liveTv: resetRef ?? state.liveTv,
        liveMonitor:
          state.mode === 'separate'
            ? state.liveMonitor
            : resetRef ?? state.liveMonitor,
        isPlaying: hasMedia ? true : state.isPlaying,
        videoSeek: hasMedia
          ? {
              time: startAt,
              seq: (state.videoSeek?.seq ?? 0) + 1,
            }
          : state.videoSeek,
      };
    }

    case 'SEEK_VIDEO': {
      return {
        ...state,
        videoSeek: {
          time: Math.max(0, action.time),
          seq: (state.videoSeek?.seq ?? 0) + 1,
        },
      };
    }

    case 'SET_VIEWER_ADJUST': {
      return {
        ...state,
        viewerAdjust: {
          ...state.viewerAdjust,
          ...action.patch,
        },
      };
    }

    case 'RESET_VIEWER_ADJUST': {
      return {
        ...state,
        viewerAdjust: { ...DEFAULT_VIEWER_ADJUST },
      };
    }

    case 'SET_VOLUME': {
      const clamped = Math.max(0, Math.min(100, Math.round(action.volume)));
      return {
        ...state,
        volume: clamped,
        isMuted: clamped === 0 ? true : false,
      };
    }

    case 'TOGGLE_MUTE': {
      return {
        ...state,
        isMuted: !state.isMuted,
      };
    }

    case 'ADD_ITEM': {
      const uniqueItem: ServiceItem = {
        ...action.item,
        id: state.items.some((i) => i.id === action.item.id)
          ? `${action.item.id}-${Date.now()}`
          : action.item.id,
      };
      const nextProgram = action.attachToProgramPartId
        ? state.program.map((part) =>
            part.id === action.attachToProgramPartId
              ? { ...part, linkedItemId: uniqueItem.id }
              : part
          )
        : state.program;

      const baseNext: PresentationState = {
        ...state,
        items: [...state.items, uniqueItem],
        program: nextProgram,
        selectedItemId:
          action.selectImmediately || action.goLiveImmediately
            ? uniqueItem.id
            : state.selectedItemId,
        selectedProgramPartId: action.attachToProgramPartId ?? state.selectedProgramPartId,
        previewSlideIndex:
          action.selectImmediately || action.goLiveImmediately ? 0 : state.previewSlideIndex,
      };

      if (action.goLiveImmediately && uniqueItem.slides.length > 0) {
        return applyGoLive(baseNext, { itemId: uniqueItem.id, slideIndex: 0 });
      }
      return baseNext;
    }

    case 'UPDATE_ITEM': {
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.itemId ? { ...item, ...action.patch } : item
        ),
      };
    }

    case 'UPDATE_SLIDE': {
      return {
        ...state,
        items: state.items.map((item) => {
          if (item.id !== action.itemId) return item;
          return {
            ...item,
            slides: item.slides.map((slide, idx) =>
              idx === action.slideIndex ? { ...slide, ...action.patch } : slide
            ),
          };
        }),
      };
    }

    case 'UPDATE_ALL_SLIDES_STYLE': {
      return {
        ...state,
        items: state.items.map((item) => {
          if (item.id !== action.itemId) return item;
          return {
            ...item,
            slides: item.slides.map((slide) => ({
              ...slide,
              style: {
                ...(slide.style ?? {}),
                ...action.stylePatch,
              },
            })),
          };
        }),
      };
    }

    case 'APPLY_STYLE_TO_ALL_SLIDES': {
      return {
        ...state,
        items: state.items.map((item) => {
          if (item.id !== action.itemId) return item;
          return {
            ...item,
            themeId: action.themeId ?? item.themeId,
            slides: item.slides.map((slide) => ({
              ...slide,
              style: action.style ? { ...action.style } : undefined,
              elements:
                slide.isTitleSlide
                  ? slide.elements
                  : action.elements
                    ? { ...action.elements }
                    : undefined,
              themeId: undefined,
            })),
          };
        }),
      };
    }

    case 'ADD_SLIDE_TO_ITEM': {
      return {
        ...state,
        items: state.items.map((item) => {
          if (item.id !== action.itemId) return item;
          const nextSlides = [...item.slides];
          const insertAt =
            action.afterIndex !== undefined
              ? Math.max(0, Math.min(nextSlides.length, action.afterIndex + 1))
              : nextSlides.length;
          nextSlides.splice(insertAt, 0, action.slide);
          return { ...item, slides: nextSlides };
        }),
      };
    }

    case 'DELETE_SLIDE_FROM_ITEM': {
      return {
        ...state,
        items: state.items.map((item) => {
          if (item.id !== action.itemId || item.slides.length <= 1) return item;
          const nextSlides = item.slides.filter((_, idx) => idx !== action.slideIndex);
          return { ...item, slides: nextSlides };
        }),
        previewSlideIndex:
          state.selectedItemId === action.itemId
            ? Math.max(0, Math.min(state.previewSlideIndex, Math.max(0, action.slideIndex - 1)))
            : state.previewSlideIndex,
      };
    }

    case 'MOVE_SLIDE_IN_ITEM': {
      return {
        ...state,
        items: state.items.map((item) => {
          if (item.id !== action.itemId) return item;
          const { fromIndex, toIndex } = action;
          if (
            fromIndex === toIndex ||
            fromIndex < 0 ||
            toIndex < 0 ||
            fromIndex >= item.slides.length ||
            toIndex >= item.slides.length
          ) {
            return item;
          }
          const nextSlides = [...item.slides];
          const [moved] = nextSlides.splice(fromIndex, 1);
          nextSlides.splice(toIndex, 0, moved);
          return { ...item, slides: nextSlides };
        }),
      };
    }

    case 'REMOVE_ITEM': {
      const nextItems = state.items.filter((i) => i.id !== action.itemId);
      const nextProgram = state.program.map((part) =>
        part.linkedItemId === action.itemId ? { ...part, linkedItemId: null } : part
      );
      const nextSelected =
        state.selectedItemId === action.itemId ? (nextItems[0]?.id ?? '') : state.selectedItemId;
      return {
        ...state,
        items: nextItems,
        program: nextProgram,
        selectedItemId: nextSelected,
        previewSlideIndex: 0,
        liveTv: state.liveTv?.itemId === action.itemId ? null : state.liveTv,
        liveMonitor: state.liveMonitor?.itemId === action.itemId ? null : state.liveMonitor,
        resumeAfterInterrupt:
          state.resumeAfterInterrupt &&
          (state.resumeAfterInterrupt.interruptItemId === action.itemId ||
            state.resumeAfterInterrupt.returnRef.itemId === action.itemId)
            ? null
            : state.resumeAfterInterrupt,
      };
    }

    case 'MOVE_ITEM': {
      const { fromIndex, toIndex } = action;
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= state.items.length ||
        toIndex >= state.items.length
      ) {
        return state;
      }
      const nextItems = [...state.items];
      const [moved] = nextItems.splice(fromIndex, 1);
      nextItems.splice(toIndex, 0, moved);
      return {
        ...state,
        items: nextItems,
      };
    }

    case 'SELECT_PROGRAM_PART': {
      const part = state.program.find((p) => p.id === action.partId);
      if (!part) return state;
      const targetRef = getSlideRefForProgramPart(state.items, part);
      return {
        ...state,
        selectedProgramPartId: part.id,
        selectedItemId: targetRef.itemId,
        previewSlideIndex: 0,
      };
    }

    case 'GO_LIVE_PROGRAM_PART': {
      const part = state.program.find((p) => p.id === action.partId);
      if (!part) return state;
      const targetRef = getSlideRefForProgramPart(state.items, part);
      return applyGoLive(
        {
          ...state,
          selectedProgramPartId: part.id,
        },
        targetRef,
        action.target,
        part.preferredMode
      );
    }

    case 'ADD_PROGRAM_PART': {
      const nextProgram = [...state.program, action.part];
      const targetRef = getSlideRefForProgramPart(state.items, action.part);
      return {
        ...state,
        program: nextProgram,
        selectedProgramPartId: action.selectImmediately
          ? action.part.id
          : state.selectedProgramPartId,
        selectedItemId: action.selectImmediately ? targetRef.itemId : state.selectedItemId,
        previewSlideIndex: action.selectImmediately ? 0 : state.previewSlideIndex,
      };
    }

    case 'UPDATE_PROGRAM_PART': {
      const nextProgram = state.program.map((part) =>
        part.id === action.partId ? { ...part, ...action.patch } : part
      );
      const updated = nextProgram.find((p) => p.id === action.partId);
      if (!updated) return state;

      let nextSelectedItemId = state.selectedItemId;
      let nextPreviewIndex = state.previewSlideIndex;
      if (state.selectedProgramPartId === action.partId && 'linkedItemId' in action.patch) {
        const targetRef = getSlideRefForProgramPart(state.items, updated);
        nextSelectedItemId = targetRef.itemId;
        nextPreviewIndex = 0;
      }

      return {
        ...state,
        program: nextProgram,
        selectedItemId: nextSelectedItemId,
        previewSlideIndex: nextPreviewIndex,
      };
    }

    case 'REMOVE_PROGRAM_PART': {
      const nextProgram = state.program.filter((p) => p.id !== action.partId);
      const virtualId = makeProgramItemId(action.partId);
      const nextSelectedProgramId =
        state.selectedProgramPartId === action.partId
          ? (nextProgram[0]?.id ?? null)
          : state.selectedProgramPartId;
      const nextSelectedItemId =
        state.selectedItemId === virtualId
          ? (state.items[0]?.id ?? '')
          : state.selectedItemId;

      return {
        ...state,
        program: nextProgram,
        selectedProgramPartId: nextSelectedProgramId,
        selectedItemId: nextSelectedItemId,
        liveTv: state.liveTv?.itemId === virtualId ? null : state.liveTv,
        liveMonitor: state.liveMonitor?.itemId === virtualId ? null : state.liveMonitor,
      };
    }

    case 'MOVE_PROGRAM_PART': {
      const { fromIndex, toIndex } = action;
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= state.program.length ||
        toIndex >= state.program.length
      ) {
        return state;
      }
      const nextProgram = [...state.program];
      const [moved] = nextProgram.splice(fromIndex, 1);
      nextProgram.splice(toIndex, 0, moved);
      return {
        ...state,
        program: nextProgram,
      };
    }

    case 'RESET_DEFAULT_PROGRAM': {
      return {
        ...state,
        program: INITIAL_CHURCH_PROGRAM,
        selectedProgramPartId: INITIAL_CHURCH_PROGRAM[0]?.id ?? null,
      };
    }

    case 'SET_ACTIVE_SERVICE_META': {
      return {
        ...state,
        activeServiceId: action.id,
        activeServiceName: action.name,
        activeServiceDate: action.serviceDate,
      };
    }

    case 'LOAD_SERVICE_PLAN': {
      const { plan } = action;
      const clonedItems: ServiceItem[] = JSON.parse(JSON.stringify(plan.items));
      const clonedProgram: ProgramPart[] = JSON.parse(JSON.stringify(plan.program));
      const firstItem = clonedItems[0];
      const firstProgram = clonedProgram[0] ?? null;
      const initialSelectedId = firstItem
        ? firstItem.id
        : firstProgram
          ? makeProgramItemId(firstProgram.id)
          : '';
      return {
        ...state,
        program: clonedProgram,
        items: clonedItems,
        themeId: plan.themeId,
        subtleMotion: plan.subtleMotion,
        viewerAdjust: { ...DEFAULT_VIEWER_ADJUST, ...plan.viewerAdjust },
        activeServiceId: plan.id,
        activeServiceName: plan.name,
        activeServiceDate: plan.serviceDate,
        selectedProgramPartId: firstProgram?.id ?? null,
        selectedItemId: initialSelectedId,
        previewSlideIndex: 0,
        liveTv: initialSelectedId ? { itemId: initialSelectedId, slideIndex: 0 } : null,
        liveMonitor: initialSelectedId ? { itemId: initialSelectedId, slideIndex: 0 } : null,
        mode: 'same',
        emergency: 'none',
        isPlaying: false,
        videoSeek: null,
      };
    }

    case 'RESET_TO_TEMPLATE': {
      const tpl = action.customTemplate;
      const nextProgram: ProgramPart[] = JSON.parse(
        JSON.stringify(tpl ? tpl.program : INITIAL_CHURCH_PROGRAM)
      );
      const nextItems: ServiceItem[] = JSON.parse(
        JSON.stringify(tpl ? tpl.items : INITIAL_SERVICE_ITEMS)
      );
      const firstItem = nextItems[0];
      const firstProgram = nextProgram[0] ?? null;
      const initialSelectedId = firstItem
        ? firstItem.id
        : firstProgram
          ? makeProgramItemId(firstProgram.id)
          : '';
      return {
        ...state,
        program: nextProgram,
        items: nextItems,
        themeId: tpl ? tpl.themeId : 'grace-ivory',
        subtleMotion: tpl ? tpl.subtleMotion : true,
        viewerAdjust: tpl ? { ...DEFAULT_VIEWER_ADJUST, ...tpl.viewerAdjust } : { ...DEFAULT_VIEWER_ADJUST },
        activeServiceId: null,
        activeServiceName: null,
        activeServiceDate: null,
        selectedProgramPartId: firstProgram?.id ?? null,
        selectedItemId: initialSelectedId,
        previewSlideIndex: 0,
        liveTv: initialSelectedId ? { itemId: initialSelectedId, slideIndex: 0 } : null,
        liveMonitor: initialSelectedId ? { itemId: initialSelectedId, slideIndex: 0 } : null,
        mode: 'same',
        emergency: 'none',
        isPlaying: false,
        videoSeek: null,
      };
    }

    default:
      return state;
  }
}
