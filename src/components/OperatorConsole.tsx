import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Eraser,
  FileText,
  Film,
  GripVertical,
  Image as ImageIcon,
  Laptop,
  LayoutTemplate,
  Link2,
  ListChecks,
  Monitor,
  MonitorUp,
  Moon,
  Music,
  Palette,
  Pause,
  Pencil,
  Play,
  Plus,
  Presentation,
  Radio,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  Snowflake,
  Sparkles,
  Sun,
  Trash2,
  Tv,
  Upload,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { THEME_BY_ID } from '../data/themes';
import {
  buildChurchCovenantServiceItem,
  CHURCH_COVENANT_ITEM_ID,
} from '../data/churchCovenant';
import { BulletinMakerModal } from './BulletinMakerModal';
import { SermonAssistantModal } from './SermonAssistantModal';
import {
  BIBLE_BOOKS_META,
  BibleVersionId,
  buildBibleServiceItem,
  formatReferenceLabel,
  inferScriptureMetaFromItem,
  lookupOfflinePassage,
  parseBibleReference,
  ParsedReference,
} from '../lib/bibleEngine';
import { getOfflineBibleBooks } from '../lib/bibleCache';
import {
  ChurchLibrary,
  ChurchLibraryCategory,
  loadChurchLibrary,
  recordItemInLibrary,
  recordServiceItemsInLibrary,
  removeFromChurchLibrary,
} from '../lib/churchLibrary';
import {
  BaptistHymn,
  buildServiceItemFromBaptistHymn,
  buildSlidesFromBaptistHymn,
  filterBaptistHymns,
  getBaptistHymnal,
} from '../lib/hymnalEngine';
import {
  buildSlidesFromLyricsText,
  extractCleanSongTitleFromFilename,
} from '../lib/lyricsSlideBuilder';
import {
  clearCustomTemplate,
  deleteSavedService,
  duplicateSavedService,
  formatShortDateChip,
  loadCustomTemplate,
  loadSavedServices,
  saveCustomTemplate,
  SavedServicePlan,
  SavedServiceTemplate,
  upsertSavedService,
} from '../lib/serviceStorage';
import { sanctuaryBridge } from '../lib/bridge';
import {
  buildLiveSnapshot,
  getNextPartPreview,
  loadPersistedPresentationState,
  makeProgramItemId,
  parseProgramPartId,
  presentationReducer,
  savePresentationState,
} from '../state/presentationReducer';
import {
  AnnouncementLoopState,
  CountdownState,
  DisplayAssignments,
  DisplayStatus,
  ProgramPart,
  ReaderRole,
  RemoteScreenPreview,
  RemoteServerStatus,
  ResolvedSlide,
  ResourceTab,
  ScreenShareState,
  ServiceItem,
  ServiceItemType,
  ShortcutPreferences,
  Slide,
  StageAlertState,
  ThemeId,
} from '../types/presentation';
import { AddSlideModal } from './AddSlideModal';
import { BiblePanelModal } from './BiblePanelModal';
import { ChurchToolsModal, ChurchToolTab, DEFAULT_SHORTCUTS } from './ChurchToolsModal';
import { DisplaySettingsModal } from './DisplaySettingsModal';
import { HymnAiScannerModal } from './HymnAiScannerModal';
import { HymnalLibraryModal } from './HymnalLibraryModal';
import { InlineSlideDesigner } from './InlineSlideDesigner';
import { LiveClock } from './LiveClock';
import { OutputStage } from './OutputStage';
import { PhoneRemoteModal } from './PhoneRemoteModal';
import { PptTemplatesModal } from './PptTemplatesModal';
import { ProgramPartModal } from './ProgramPartModal';
import { ProgramSidebar } from './ProgramSidebar';
import { SanctuaryBrandLogo } from './SanctuaryBrandLogo';
import { ScreenShareModal } from './ScreenShareModal';
import { resolveSlideFontCss } from './SermonElements';
import { ServicesManagerModal } from './ServicesManagerModal';
import { ThemeGalleryModal } from './ThemeGalleryModal';
import { ThemeMotif } from './ThemeMotif';
import {
  buildTimelineMarkers,
  formatDurationLong,
  formatTimeSec,
  parseTimestampInput,
  VideoThumbnailPreview,
} from './VideoThumbnailPreview';
import { ViewerAdjustModal } from './ViewerAdjustModal';

const RESOURCE_TABS: Array<{ id: ResourceTab; label: string; icon: React.ReactNode }> = [
  { id: 'hymns', label: 'Hymns', icon: <Music size={14} /> },
  { id: 'bible', label: 'Bible', icon: <BookOpen size={14} /> },
  { id: 'slides', label: 'Slides', icon: <Presentation size={14} /> },
  { id: 'media', label: 'Media', icon: <Film size={14} /> },
];

function getItemTypeIcon(type: ServiceItemType): React.ReactNode {
  switch (type) {
    case 'hymn':
      return <Music size={14} />;
    case 'choir':
      return <Sparkles size={14} />;
    case 'scripture':
      return <BookOpen size={14} />;
    case 'sermon':
      return <Presentation size={14} />;
    case 'media':
      return <Film size={14} />;
    default:
      return <ImageIcon size={14} />;
  }
}

export const OperatorConsole: React.FC = () => {
  const [state, dispatch] = useReducer(
    presentationReducer,
    undefined,
    loadPersistedPresentationState
  );

  const [displayStatus, setDisplayStatus] = useState<DisplayStatus>({
    displays: [],
    assignments: { tvDisplayId: null, monitorDisplayId: null, windowedPreview: true },
    outputsActive: { tv: false, monitor: false },
    isElectron: sanctuaryBridge.isElectron(),
  });

  const [showProgramSidebar, setShowProgramSidebar] = useState(true);
  const DEFAULT_PANEL_LAYOUT = {
    programWidth: 246,
    serviceWidth: 224,
    outputWidth: 350,
    tvPreviewPct: 100,
    monPreviewPct: 100,
  };
  const [panelLayout, setPanelLayout] = useState(() => {
    try {
      const raw = localStorage.getItem('sanctuary:panel-layout-v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<typeof DEFAULT_PANEL_LAYOUT>;
        return {
          programWidth:
            typeof parsed.programWidth === 'number'
              ? Math.max(150, Math.min(460, parsed.programWidth))
              : DEFAULT_PANEL_LAYOUT.programWidth,
          serviceWidth:
            typeof parsed.serviceWidth === 'number'
              ? Math.max(150, Math.min(460, parsed.serviceWidth))
              : DEFAULT_PANEL_LAYOUT.serviceWidth,
          outputWidth:
            typeof parsed.outputWidth === 'number'
              ? Math.max(240, Math.min(640, parsed.outputWidth))
              : DEFAULT_PANEL_LAYOUT.outputWidth,
          tvPreviewPct:
            typeof parsed.tvPreviewPct === 'number'
              ? Math.max(50, Math.min(100, parsed.tvPreviewPct))
              : DEFAULT_PANEL_LAYOUT.tvPreviewPct,
          monPreviewPct:
            typeof parsed.monPreviewPct === 'number'
              ? Math.max(50, Math.min(100, parsed.monPreviewPct))
              : DEFAULT_PANEL_LAYOUT.monPreviewPct,
        };
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_PANEL_LAYOUT;
  });
  const [activeResizer, setActiveResizer] = useState<
    null | 'program' | 'service' | 'output' | 'tv-height' | 'mon-height'
  >(null);
  const workspaceRef = useRef<HTMLElement>(null);
  const [uiTheme, setUiTheme] = useState<'dark' | 'light' | 'pink'>(() => {
    try {
      const saved = localStorage.getItem('sanctuary:ui-theme');
      if (saved === 'light' || saved === 'pink') return saved;
      return 'dark';
    } catch {
      return 'dark';
    }
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [themePickerTarget, setThemePickerTarget] = useState<
    | null
    | { kind: 'service' }
    | { kind: 'item'; itemId: string; title: string; currentThemeId?: ThemeId }
    | {
        kind: 'slide';
        itemId: string;
        slideIndex: number;
        label: string;
        currentThemeId?: ThemeId;
      }
    | { kind: 'program'; partId: string; name: string; currentThemeId?: ThemeId }
  >(null);
  const [showDisplaySettings, setShowDisplaySettings] = useState(false);
  const [showScreenShareModal, setShowScreenShareModal] = useState(false);
  const [screenShare, setScreenShare] = useState<ScreenShareState>({
    active: false,
    sourceId: null,
    sourceName: '',
    sourceKind: 'window',
    target: 'tv',
    cropTopPct: 0,
  });
  const [showPhoneRemote, setShowPhoneRemote] = useState(false);
  const [churchToolsModal, setChurchToolsModal] = useState<{
    open: boolean;
    tab: ChurchToolTab;
  }>({ open: false, tab: 'countdown' });

  // Pre-Service Countdown Timer (with optional background music auto-fadeout)
  const [countdown, setCountdown] = useState<CountdownState>({
    active: false,
    endsAt: null,
    durationSeconds: 300,
    label: 'Service Begins In',
    showChurchLogo: true,
  });
  const countdownAudioRef = useRef<HTMLAudioElement | null>(null);

  // Announcements / Photo Slideshow Loop (persisted locally)
  const [announcementLoop, setAnnouncementLoop] = useState<AnnouncementLoopState>(() => {
    try {
      const raw = localStorage.getItem('sanctuary:announcements-loop');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AnnouncementLoopState>;
        if (Array.isArray(parsed.slides)) {
          return {
            active: false,
            intervalSeconds: parsed.intervalSeconds || 8,
            currentIndex: 0,
            slides: parsed.slides,
          };
        }
      }
    } catch {
      // Ignore
    }
    return { active: false, intervalSeconds: 8, currentIndex: 0, slides: [] };
  });

  // Private Stage Alert Banner (Monitor ONLY — never shown on Congregation TV)
  const [stageAlert, setStageAlert] = useState<StageAlertState | null>(null);

  // Customizable single-key operator shortcuts (persisted locally)
  const [shortcuts, setShortcuts] = useState<ShortcutPreferences>(() => {
    try {
      const raw = localStorage.getItem('sanctuary:shortcuts-v1');
      if (raw) {
        return { ...DEFAULT_SHORTCUTS, ...(JSON.parse(raw) as Partial<ShortcutPreferences>) };
      }
    } catch {
      // Ignore
    }
    return DEFAULT_SHORTCUTS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('sanctuary:shortcuts-v1', JSON.stringify(shortcuts));
    } catch {
      // Ignore
    }
  }, [shortcuts]);

  // Auto-dismiss Stage Alert after its configured timer (default 5s; manual if expiresAt is null)
  useEffect(() => {
    if (!stageAlert?.active || !stageAlert.expiresAt) return;
    const remaining = stageAlert.expiresAt - Date.now();
    if (remaining <= 0) {
      setStageAlert(null);
      return;
    }
    const id = window.setTimeout(() => {
      setStageAlert(null);
    }, remaining);
    return () => window.clearTimeout(id);
  }, [stageAlert]);
  const [pptTemplatesModal, setPptTemplatesModal] = useState<{
    open: boolean;
    targetItem: { id: string; title: string } | null;
  }>({ open: false, targetItem: null });
  const [remoteStatus, setRemoteStatus] = useState<RemoteServerStatus | null>(null);
  const [remoteBusy, setRemoteBusy] = useState(false);
  const [showViewerAdjust, setShowViewerAdjust] = useState(false);
  const [showServicesModal, setShowServicesModal] = useState(false);
  const [savedServices, setSavedServices] = useState<SavedServicePlan[]>(() => loadSavedServices());
  const [churchLibrary, setChurchLibrary] = useState<ChurchLibrary>(() => loadChurchLibrary());
  const [customTemplate, setCustomTemplate] = useState<SavedServiceTemplate | null>(() =>
    loadCustomTemplate()
  );
  const [quickSaveFlash, setQuickSaveFlash] = useState(false);
  const [bibleModalState, setBibleModalState] = useState<{
    open: boolean;
    initialQuery: string;
    targetSlot?: { id: string; label: string } | null;
    defaultResponsiveReading?: boolean;
  }>({ open: false, initialQuery: '', targetSlot: null, defaultResponsiveReading: false });
  const [hymnalModalState, setHymnalModalState] = useState<{
    open: boolean;
    targetSlot: { id: string; label: string } | null;
  }>({ open: false, targetSlot: null });
  const [baptistHymns, setBaptistHymns] = useState<BaptistHymn[]>([]);
  const [showHymnLyricsComposer, setShowHymnLyricsComposer] = useState(false);
  const [hymnDraftTitle, setHymnDraftTitle] = useState('');
  const [hymnDraftLyrics, setHymnDraftLyrics] = useState('');
  const [hymnRepeatChorus, setHymnRepeatChorus] = useState(true);
  const [inlineEditMode, setInlineEditMode] = useState(false);
  const [aiScannerTargetItemId, setAiScannerTargetItemId] = useState<string | null>(null);
  const [sermonAssistantTargetItemId, setSermonAssistantTargetItemId] = useState<string | null>(null);
  const [showBulletinMaker, setShowBulletinMaker] = useState(false);
  const [showChoirCueScrubber, setShowChoirCueScrubber] = useState(false);
  const [liveVideoProgress, setLiveVideoProgress] = useState<{ current: number; duration: number }>({
    current: 0,
    duration: 0,
  });
  const [liveVideoEnded, setLiveVideoEnded] = useState(false);
  const [liveJumpInput, setLiveJumpInput] = useState('');
  const [audioOutputs, setAudioOutputs] = useState<Array<{ deviceId: string; label: string }>>([]);
const PHONE_AUDIO_SINK_ID = '__phone_remote__';

  const [selectedAudioSinkId, setSelectedAudioSinkId] = useState<string>(() => {
    try {
      return localStorage.getItem('sanctuary:audio-sink-id') ?? '';
    } catch {
      return '';
    }
  });
  const [extraAudioSinkIds, setExtraAudioSinkIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('sanctuary:extra-audio-sink-ids');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((id): id is string => typeof id === 'string');
        }
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });
  const [showMultiSpeakerMenu, setShowMultiSpeakerMenu] = useState(false);

  const allSelectedAudioIds = useMemo(
    () => Array.from(new Set([selectedAudioSinkId, ...extraAudioSinkIds])),
    [selectedAudioSinkId, extraAudioSinkIds]
  );
  const audioToPhone = allSelectedAudioIds.includes(PHONE_AUDIO_SINK_ID);
  const physicalAudioSinkIds = useMemo(
    () => allSelectedAudioIds.filter((id) => id !== PHONE_AUDIO_SINK_ID),
    [allSelectedAudioIds]
  );
  const muteLaptopAudio = physicalAudioSinkIds.length === 0;
  const primaryPhysicalSinkId = physicalAudioSinkIds[0] || undefined;
  const extraPhysicalSinkIds = useMemo(
    () => physicalAudioSinkIds.slice(1),
    [physicalAudioSinkIds]
  );

  const toggleExtraAudioSink = (sinkId: string) => {
    if (sinkId === selectedAudioSinkId) {
      // If user unchecks the primary speaker while extra speakers exist, promote the first extra to primary
      if (extraAudioSinkIds.length > 0) {
        const [nextPrimary, ...rest] = extraAudioSinkIds;
        setSelectedAudioSinkId(nextPrimary);
        setExtraAudioSinkIds(rest);
      }
      return;
    }
    setExtraAudioSinkIds((prev) =>
      prev.includes(sinkId) ? prev.filter((id) => id !== sinkId) : [...prev, sinkId]
    );
  };
  const [showAddModal, setShowAddModal] = useState(false);
  const [pendingAttachPartId, setPendingAttachPartId] = useState<string | null>(null);
  const [programModalState, setProgramModalState] = useState<{
    open: boolean;
    part: ProgramPart | null;
  }>({ open: false, part: null });
  const [openResourceTab, setOpenResourceTab] = useState<ResourceTab | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [isImportingPpt, setIsImportingPpt] = useState(false);
  const [isImportingDoc, setIsImportingDoc] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [quickBibleError, setQuickBibleError] = useState<string | null>(null);
  const [showChoirLyricsComposer, setShowChoirLyricsComposer] = useState(false);
  const [choirDraftTitle, setChoirDraftTitle] = useState('');
  const [choirDraftLyrics, setChoirDraftLyrics] = useState('');
  const [choirRepeatChorus, setChoirRepeatChorus] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const videoSyncSec = Math.floor(liveVideoProgress.current || 0);
  const liveSnapshot = useMemo(
    () => ({
      ...buildLiveSnapshot(state),
      videoSyncTime: videoSyncSec > 0 ? liveVideoProgress.current : undefined,
      countdown,
      announcementLoop,
      stageAlert,
      screenShare,
    }),
    // Only re-emit videoSyncTime once per second (via videoSyncSec) to keep Monitor & external windows tightly synced without excessive renders
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, videoSyncSec, countdown, announcementLoop, stageAlert, screenShare]
  );

  // Freeze / Hold TV Screen: locks the congregation TV on the captured slide while operator edits or searches privately
  const [frozenTvSnapshot, setFrozenTvSnapshot] = useState<typeof liveSnapshot | null>(null);
  const isTvFrozen = Boolean(frozenTvSnapshot);
  const toggleFreezeTv = () => {
    setFrozenTvSnapshot((prev) => (prev ? null : liveSnapshot));
  };

  const snapshot = useMemo(() => {
    if (!frozenTvSnapshot) return liveSnapshot;
    return {
      ...liveSnapshot,
      tvSlide: frozenTvSnapshot.tvSlide,
      themeId: frozenTvSnapshot.themeId,
      emergency: frozenTvSnapshot.emergency,
      countdown: frozenTvSnapshot.countdown,
      announcementLoop: frozenTvSnapshot.announcementLoop,
      screenShare: frozenTvSnapshot.screenShare,
    };
  }, [liveSnapshot, frozenTvSnapshot]);

  const handleAdjustTextScale = (delta: number) => {
    const nextScale = Math.max(80, Math.min(140, (state.viewerAdjust.textScale || 100) + delta));
    dispatch({
      type: 'SET_VIEWER_ADJUST',
      patch: { textScale: nextScale },
    });
  };

  const handleResetTextScale = () => {
    dispatch({
      type: 'SET_VIEWER_ADJUST',
      patch: { textScale: 100 },
    });
  };

  const handleResetPanelLayout = () => {
    setPanelLayout(DEFAULT_PANEL_LAYOUT);
    try {
      localStorage.removeItem('sanctuary:panel-layout-v1');
    } catch {
      // Ignore storage errors
    }
  };

  // Persist announcement slides so they stay ready every Sunday
  useEffect(() => {
    try {
      localStorage.setItem(
        'sanctuary:announcements-loop',
        JSON.stringify({
          intervalSeconds: announcementLoop.intervalSeconds,
          slides: announcementLoop.slides,
        })
      );
    } catch {
      // Ignore
    }
  }, [announcementLoop.intervalSeconds, announcementLoop.slides]);

  // Auto-advance Announcements Slideshow Loop while active
  useEffect(() => {
    if (!announcementLoop.active || announcementLoop.slides.length <= 1) return;
    const ms = Math.max(3, announcementLoop.intervalSeconds) * 1000;
    const id = window.setInterval(() => {
      setAnnouncementLoop((prev) => ({
        ...prev,
        currentIndex:
          prev.slides.length > 0 ? (prev.currentIndex + 1) % prev.slides.length : 0,
      }));
    }, ms);
    return () => window.clearInterval(id);
  }, [announcementLoop.active, announcementLoop.intervalSeconds, announcementLoop.slides.length]);

  // Pre-Service Countdown background audio playback + automatic 3-second smooth fadeout
  useEffect(() => {
    const fadeOutAndStop = () => {
      const audio = countdownAudioRef.current;
      if (!audio) return;
      const startVol = audio.volume;
      let step = 0;
      const steps = 15;
      const fadeId = window.setInterval(() => {
        step += 1;
        audio.volume = Math.max(0, startVol * (1 - step / steps));
        if (step >= steps) {
          window.clearInterval(fadeId);
          audio.pause();
          audio.currentTime = 0;
        }
      }, 200);
    };

    if (!countdown.active || !countdown.audioUrl) {
      fadeOutAndStop();
      return;
    }

    let audio = countdownAudioRef.current;
    if (!audio || audio.dataset.src !== countdown.audioUrl) {
      if (audio) audio.pause();
      audio = new Audio(countdown.audioUrl);
      audio.loop = true;
      audio.dataset.src = countdown.audioUrl;
      countdownAudioRef.current = audio;
    }
    audio.volume = state.isMuted ? 0 : Math.max(0, Math.min(1, state.volume / 100));
    audio.play().catch(() => {});

    // Auto-fade music out smoothly 3 seconds before countdown ends & stop timer at 00:00
    const endsAt = countdown.endsAt;
    if (!endsAt) return;
    const checkId = window.setInterval(() => {
      const rem = endsAt - Date.now();
      if (rem <= 3000 && rem > 0 && countdownAudioRef.current) {
        const targetVol = state.isMuted ? 0 : Math.max(0, Math.min(1, state.volume / 100));
        countdownAudioRef.current.volume = Math.max(0, targetVol * (rem / 3000));
      }
      if (rem <= 0) {
        window.clearInterval(checkId);
        fadeOutAndStop();
        setCountdown((prev) => ({ ...prev, active: false, endsAt: null }));
      }
    }, 250);

    return () => window.clearInterval(checkId);
  }, [countdown.active, countdown.audioUrl, countdown.endsAt, state.isMuted, state.volume]);

  // Automatically clear Pre-Service Countdown / Announcements Loop when live slide changes
  const liveTvKey = state.liveTv ? `${state.liveTv.itemId}:${state.liveTv.slideIndex}` : '';
  const prevLiveTvKeyRef = useRef(liveTvKey);
  useEffect(() => {
    if (prevLiveTvKeyRef.current !== liveTvKey) {
      prevLiveTvKeyRef.current = liveTvKey;
      setLiveVideoEnded(false);
      if (countdown.active) {
        setCountdown((prev) => ({ ...prev, active: false, endsAt: null }));
      }
      if (announcementLoop.active) {
        setAnnouncementLoop((prev) => ({ ...prev, active: false }));
      }
    }
  }, [liveTvKey, countdown.active, announcementLoop.active]);

  // Auto-scroll the active live slide card & active Church Program / Service Order row into view
  // across ALL parts of the service (Hymns, Responsive Reading, Choir, Scripture, Message PPT, etc.)
  useEffect(() => {
    if (!state.liveTv) return;
    const rafId = window.requestAnimationFrame(() => {
      const root = workspaceRef.current;
      if (!root) return;
      const liveCard = root.querySelector<HTMLElement>('.slide-card--live-tv');
      if (liveCard) {
        liveCard.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      }
      const liveProgramRow = root.querySelector<HTMLElement>(
        '.program-item--live, .program-item--selected'
      );
      if (liveProgramRow) {
        liveProgramRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      const liveServiceRow = root.querySelector<HTMLElement>('.service-item--active');
      if (liveServiceRow) {
        liveServiceRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [liveTvKey, state.selectedItemId]);

  // Determine whether center panel is viewing an unlinked Program Holding Card or a Service Item
  const selectedProgramCardId = useMemo(
    () => parseProgramPartId(state.selectedItemId),
    [state.selectedItemId]
  );

  const selectedProgramCard = useMemo(
    () =>
      selectedProgramCardId
        ? state.program.find((p) => p.id === selectedProgramCardId) ?? null
        : null,
    [state.program, selectedProgramCardId]
  );

  const selectedItem = useMemo(() => {
    if (selectedProgramCard) return null;
    return state.items.find((i) => i.id === state.selectedItemId) ?? state.items[0] ?? null;
  }, [state.items, state.selectedItemId, selectedProgramCard]);

  const linkedProgramPartForSelectedItem = useMemo(() => {
    if (!selectedItem) return null;
    return state.program.find((p) => p.linkedItemId === selectedItem.id) ?? null;
  }, [state.program, selectedItem]);

  const nextPart = useMemo(() => {
    const baseRef =
      state.mode === 'separate' && state.separateTarget === 'monitor'
        ? state.liveMonitor
        : state.liveTv;
    return getNextPartPreview(
      state.items,
      baseRef,
      state.program,
      state.churchName,
      state.resumeAfterInterrupt
    );
  }, [
    state.items,
    state.liveTv,
    state.liveMonitor,
    state.mode,
    state.separateTarget,
    state.program,
    state.churchName,
    state.resumeAfterInterrupt,
  ]);

  const isLiveChoirItem = Boolean(
    snapshot.tvSlide &&
      (snapshot.tvSlide.itemType === 'choir' || Boolean(snapshot.tvSlide.choirVideoUrl))
  );
  const choirClickerLive = state.choirClickerEnabled && isLiveChoirItem;

  const activeTheme = THEME_BY_ID[state.themeId];
  const anyOutputActive = displayStatus.outputsActive.tv || displayStatus.outputsActive.monitor;
  const activeLiveVideoUrl =
    snapshot.emergency === 'none'
      ? snapshot.tvSlide?.videoUrl ||
        (snapshot.mode === 'choir' ? snapshot.tvSlide?.choirVideoUrl : undefined) ||
        (snapshot.mode === 'separate' ? snapshot.monitorSlide?.videoUrl : undefined) ||
        null
      : null;
  const hasLiveVideoOnAir = Boolean(activeLiveVideoUrl);

  useEffect(() => {
    setLiveVideoProgress({ current: 0, duration: 0 });
  }, [activeLiveVideoUrl]);
  const aiScannerTargetItem = useMemo(
    () =>
      aiScannerTargetItemId
        ? state.items.find((i) => i.id === aiScannerTargetItemId) ?? null
        : null,
    [aiScannerTargetItemId, state.items]
  );

  // If operator switches to a video-only item, empty item, or unlinked program holding card, exit inline slide editor
  useEffect(() => {
    if (inlineEditMode && (!selectedItem || Boolean(selectedItem.videoUrl) || selectedItem.slides.length === 0)) {
      setInlineEditMode(false);
    }
  }, [inlineEditMode, selectedItem]);

  useEffect(() => {
    document.documentElement.dataset.uiTheme = uiTheme;
    try {
      localStorage.setItem('sanctuary:ui-theme', uiTheme);
    } catch {
      // Ignore storage errors
    }
  }, [uiTheme]);

  useEffect(() => {
    setShowChoirLyricsComposer(false);
    setShowHymnLyricsComposer(false);
  }, [state.selectedItemId]);

  useEffect(() => {
    let mounted = true;
    void getBaptistHymnal().then((list) => {
      if (mounted) setBaptistHymns(list);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Autosave prepared church program, service order, theme, screen adjustments, and church logo/name
  useEffect(() => {
    savePresentationState(state);
  }, [
    state.churchName,
    state.logoImageUrl,
    state.logoImageName,
    state.logoDisplayMode,
    state.useLogoOnProgramCards,
    state.viewerAdjust,
    state.themeId,
    state.subtleMotion,
    state.activeServiceId,
    state.activeServiceName,
    state.activeServiceDate,
    state.items,
    state.program,
    state.selectedItemId,
    state.selectedProgramPartId,
  ]);

  // Enumerate laptop audio output devices (speakers / headphone jack / USB mixer)
  useEffect(() => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const refreshAudioDevices = async () => {
      try {
        const list = await navigator.mediaDevices.enumerateDevices();
        const outputs = list
          .filter((d) => d.kind === 'audiooutput')
          .map((d, idx) => ({
            deviceId: d.deviceId,
            label: d.label || (idx === 0 ? 'Laptop Default Speakers' : `Audio Output ${idx + 1}`),
          }));
        setAudioOutputs(outputs);
      } catch {
        // Ignore permission errors
      }
    };
    void refreshAudioDevices();
    navigator.mediaDevices.addEventListener?.('devicechange', refreshAudioDevices);
    return () => {
      navigator.mediaDevices.removeEventListener?.('devicechange', refreshAudioDevices);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('sanctuary:audio-sink-id', selectedAudioSinkId);
      localStorage.setItem('sanctuary:extra-audio-sink-ids', JSON.stringify(extraAudioSinkIds));
    } catch {
      // Ignore
    }
  }, [selectedAudioSinkId, extraAudioSinkIds]);

  // Fetch initial display status and listen for live plug/unplug events
  useEffect(() => {
    let mounted = true;
    void sanctuaryBridge.getDisplayStatus().then((status) => {
      if (mounted && status) {
        setDisplayStatus(status);
      }
    });
    const unsubscribe = sanctuaryBridge.onDisplayStatusChanged((status) => {
      if (mounted) {
        setDisplayStatus(status);
      }
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  // Push every state change to the physical/windowed outputs immediately
  useEffect(() => {
    sanctuaryBridge.syncState(snapshot);
  }, [snapshot]);

  // Keep a ref to latest Choir-live state for Phone Remote output routing commands
  const isLiveChoirRef = useRef(isLiveChoirItem);
  isLiveChoirRef.current = isLiveChoirItem;
  const liveVideoProgressRef = useRef(liveVideoProgress);
  liveVideoProgressRef.current = liveVideoProgress;
  const handleLaunchCovenantRef = useRef<(action: 'live' | 'add' | 'edit') => void>(() => {});

  // Listen for Phone Remote status updates and live commands from connected phones
  useEffect(() => {
    let mounted = true;
    void sanctuaryBridge.getRemoteStatus().then((status) => {
      if (mounted && status) setRemoteStatus(status);
    });
    const unsubStatus = sanctuaryBridge.onRemoteStatusChanged((status) => {
      if (mounted) setRemoteStatus(status);
    });
    const unsubCmd = sanctuaryBridge.onRemoteCommand((cmd) => {
      switch (cmd.type) {
        case 'NEXT_SLIDE':
          dispatch({ type: 'NEXT_SLIDE' });
          break;
        case 'PREV_SLIDE':
          dispatch({ type: 'PREV_SLIDE' });
          break;
        case 'NEXT_SERVICE_ITEM':
          dispatch({ type: 'NEXT_SERVICE_ITEM' });
          break;
        case 'TOGGLE_PLAY':
          dispatch({ type: 'TOGGLE_PLAY' });
          break;
        case 'SEEK_RELATIVE': {
          const cur = liveVideoProgressRef.current.current || 0;
          const dur = liveVideoProgressRef.current.duration || 0;
          const nextTime = Math.max(0, dur > 0 ? Math.min(dur, cur + cmd.deltaSeconds) : cur + cmd.deltaSeconds);
          dispatch({ type: 'SEEK_VIDEO', time: nextTime });
          break;
        }
        case 'TOGGLE_MUTE':
          dispatch({ type: 'TOGGLE_MUTE' });
          break;
        case 'SET_VOLUME':
          dispatch({ type: 'SET_VOLUME', volume: Math.max(0, Math.min(1, cmd.volume)) });
          break;
        case 'TOGGLE_EMERGENCY':
          dispatch({ type: 'TOGGLE_EMERGENCY', emergency: cmd.emergency });
          break;
        case 'CLEAR_EMERGENCY':
          dispatch({ type: 'CLEAR_EMERGENCY' });
          break;
        case 'GO_LIVE':
          dispatch({ type: 'GO_LIVE', itemId: cmd.itemId, slideIndex: cmd.slideIndex });
          break;
        case 'GO_LIVE_PROGRAM_PART':
          dispatch({ type: 'GO_LIVE_PROGRAM_PART', partId: cmd.partId });
          break;
        case 'TOGGLE_CHOIR_CLICKER':
          dispatch({ type: 'TOGGLE_CHOIR_CLICKER' });
          break;
        case 'TRIGGER_COVENANT':
          handleLaunchCovenantRef.current('live');
          break;
        case 'TOGGLE_ANNOUNCEMENTS':
          setAnnouncementLoop((prev) => {
            if (prev.slides.length === 0) return prev;
            const nextActive = !prev.active;
            if (nextActive) {
              setCountdown((c) => ({ ...c, active: false, endsAt: null }));
              setFrozenTvSnapshot(null);
              dispatch({ type: 'CLEAR_EMERGENCY' });
            }
            return { ...prev, active: nextActive, currentIndex: 0 };
          });
          break;
        case 'TOGGLE_COUNTDOWN':
          setCountdown((prev) => {
            if (prev.active) return { ...prev, active: false, endsAt: null };
            setAnnouncementLoop((a) => ({ ...a, active: false }));
            setFrozenTvSnapshot(null);
            dispatch({ type: 'CLEAR_EMERGENCY' });
            return {
              ...prev,
              active: true,
              endsAt: Date.now() + Math.max(60, prev.durationSeconds || 300) * 1000,
            };
          });
          break;
        case 'SEND_STAGE_ALERT': {
          const txt = (cmd.text || '').trim();
          if (txt) {
            const durSec = typeof cmd.durationSeconds === 'number' ? cmd.durationSeconds : 5;
            setStageAlert({
              active: true,
              text: txt,
              durationSeconds: durSec,
              expiresAt: durSec > 0 ? Date.now() + durSec * 1000 : null,
            });
          }
          break;
        }
        case 'CLEAR_STAGE_ALERT':
          setStageAlert(null);
          break;
        case 'SET_OUTPUT_ROUTE':
          if (cmd.route === 'tv') {
            dispatch({ type: 'SET_MODE', mode: 'separate' });
            dispatch({ type: 'SET_SEPARATE_TARGET', target: 'tv' });
          } else if (cmd.route === 'monitor') {
            dispatch({ type: 'SET_MODE', mode: 'separate' });
            dispatch({ type: 'SET_SEPARATE_TARGET', target: 'monitor' });
          } else {
            dispatch({ type: 'SET_SEPARATE_TARGET', target: 'both' });
            dispatch({
              type: 'SET_MODE',
              mode: isLiveChoirRef.current ? 'choir' : 'same',
            });
          }
          break;
      }
    });
    return () => {
      mounted = false;
      unsubStatus();
      unsubCmd();
    };
  }, []);

  // Bucket video time to 1-second steps so Phone Remote stays smoothly synced without spamming SSE
  const remoteVideoSec = Math.floor(liveVideoProgress.current || 0);

  // Push complete live TV + Monitor previews and state to connected Phone Remote clients
  useEffect(() => {
    if (!remoteStatus?.running) return;
    const liveItem = state.liveTv
      ? state.items.find((i) => i.id === state.liveTv?.itemId) ?? null
      : null;

    const baseTheme = THEME_BY_ID[snapshot.themeId];

    const buildSlidePreview = (
      resolved: ResolvedSlide | null,
      badge: string
    ): RemoteScreenPreview => {
      const effThemeId = resolved?.slide.themeId ?? resolved?.itemThemeId ?? snapshot.themeId;
      const th = THEME_BY_ID[effThemeId] ?? baseTheme;
      const sl = resolved?.slide ?? null;
      const st = sl?.style;
      const customFont = resolveSlideFontCss(st?.fontFamily);
      const common = {
        badge,
        itemTitle: resolved?.itemTitle ?? 'Ready',
        slideLabel: sl?.label ?? '',
        backgroundCss: th.backgroundCss,
        textColor: st?.textColor || th.textColor,
        accentColor: st?.accentColor || th.accentColor,
        mutedTextColor: th.mutedTextColor,
        headingFontCss: customFont ?? th.headingFontCss,
        bodyFontCss: customFont ?? th.bodyFontCss,
        textShadowCss: st?.textShadow === false ? 'none' : th.textShadowCss,
        textAlign: st?.textAlign ?? 'center',
        bold: st?.bold,
        italic: st?.italic,
        uppercase: st?.uppercase,
        logoImageUrl: snapshot.logoImageUrl,
        logoDisplayMode: snapshot.logoDisplayMode,
      };

      if (snapshot.emergency === 'black') {
        return { ...common, kind: 'black', badge: 'BLACK', heading: undefined, lines: [] };
      }
      if (snapshot.emergency === 'logo') {
        return {
          ...common,
          kind: 'logo',
          badge: 'LOGO',
          backgroundCss: baseTheme.backgroundCss,
          textColor: baseTheme.textColor,
          accentColor: baseTheme.accentColor,
          mutedTextColor: baseTheme.mutedTextColor,
          headingFontCss: baseTheme.headingFontCss,
          bodyFontCss: baseTheme.bodyFontCss,
          textShadowCss: baseTheme.textShadowCss,
          heading: snapshot.churchName,
          lines: [],
        };
      }
      if (snapshot.emergency === 'clear-text') {
        return { ...common, kind: 'clear-text', badge: 'CLEAR', heading: undefined, lines: [] };
      }

      if (!resolved || !sl) {
        return { ...common, kind: 'empty', heading: undefined, lines: [] };
      }
      if (resolved.videoUrl) {
        return {
          ...common,
          kind: 'video',
          heading: undefined,
          lines: [],
          videoUrl: resolved.videoUrl,
          videoFileName: resolved.videoFileName ?? resolved.itemTitle,
        };
      }
      if (sl.imageUrl) {
        return {
          ...common,
          kind: 'image',
          heading: sl.heading,
          lines: sl.lines,
          imageUrl: sl.imageUrl,
        };
      }
      return {
        ...common,
        kind: 'slide',
        heading: sl.heading,
        lines: sl.lines,
        dualColumns: sl.dualColumns,
        useLogoOnCard: resolved.itemType === 'program-card' && snapshot.useLogoOnProgramCards,
      };
    };

    const tvPreview = buildSlidePreview(
      snapshot.tvSlide,
      snapshot.tvSlide?.slide.label || 'LIVE'
    );

    let monitorPreview: RemoteScreenPreview;
    if (snapshot.emergency !== 'none') {
      monitorPreview = buildSlidePreview(
        snapshot.mode === 'separate' ? snapshot.monitorSlide : snapshot.tvSlide,
        snapshot.emergency.toUpperCase()
      );
    } else if (snapshot.mode === 'choir') {
      const choirVideoUrl = snapshot.tvSlide?.choirVideoUrl;
      const tvLyricSnippet =
        snapshot.tvSlide?.slide.lines[0] ||
        snapshot.tvSlide?.slide.heading ||
        snapshot.tvSlide?.itemTitle ||
        '';
      if (choirVideoUrl) {
        monitorPreview = {
          kind: 'choir-video',
          badge: 'Choir Video',
          itemTitle: snapshot.tvSlide?.choirVideoFileName ?? snapshot.tvSlide?.itemTitle ?? 'Choir',
          slideLabel: snapshot.tvSlide?.slide.label ?? '',
          lines: [],
          backgroundCss: '#000000',
          textColor: '#f8fafc',
          accentColor: '#d9a441',
          mutedTextColor: '#94a3b8',
          headingFontCss: baseTheme.headingFontCss,
          bodyFontCss: baseTheme.bodyFontCss,
          textShadowCss: 'none',
          videoUrl: choirVideoUrl,
          videoFileName: snapshot.tvSlide?.choirVideoFileName ?? null,
          secondaryCaption: `CHOIR VIDEO · TV: ${
            snapshot.tvSlide?.slide.label ? `[${snapshot.tvSlide.slide.label}] ` : ''
          }${tvLyricSnippet}`,
        };
      } else {
        monitorPreview = {
          kind: 'stage',
          badge: 'Choir Notes',
          itemTitle: snapshot.tvSlide?.itemTitle ?? 'Choir',
          slideLabel: snapshot.tvSlide?.slide.label ?? '',
          heading: snapshot.tvSlide?.slide.heading || snapshot.tvSlide?.slide.label,
          lines: snapshot.tvSlide?.slide.lines ?? [],
          backgroundCss: '#0b0e14',
          textColor: '#f8fafc',
          accentColor: '#d9a441',
          mutedTextColor: '#94a3b8',
          headingFontCss: baseTheme.headingFontCss,
          bodyFontCss: baseTheme.bodyFontCss,
          textShadowCss: 'none',
          nextPreviewText: snapshot.nextSlide
            ? `[${snapshot.nextSlide.slide.label}] ${snapshot.nextSlide.slide.lines[0] ?? snapshot.nextSlide.itemTitle}`
            : 'End of service',
        };
      }
    } else if (snapshot.mode === 'stage') {
      monitorPreview = {
        kind: 'stage',
        badge: 'Stage',
        itemTitle: snapshot.tvSlide?.itemTitle ?? 'Stage',
        slideLabel: snapshot.tvSlide?.slide.label ?? '',
        heading: snapshot.tvSlide?.slide.heading || snapshot.tvSlide?.slide.label,
        lines: snapshot.tvSlide?.slide.lines ?? [],
        backgroundCss: '#0b0e14',
        textColor: '#f8fafc',
        accentColor: '#d9a441',
        mutedTextColor: '#94a3b8',
        headingFontCss: baseTheme.headingFontCss,
        bodyFontCss: baseTheme.bodyFontCss,
        textShadowCss: 'none',
        nextPreviewText: snapshot.nextSlide
          ? `[${snapshot.nextSlide.slide.label}] ${snapshot.nextSlide.slide.lines[0] ?? snapshot.nextSlide.itemTitle}`
          : 'End of service',
      };
    } else if (snapshot.mode === 'separate') {
      monitorPreview = buildSlidePreview(
        snapshot.monitorSlide,
        snapshot.monitorSlide?.slide.label ? `Monitor · ${snapshot.monitorSlide.slide.label}` : 'Monitor'
      );
    } else {
      monitorPreview = { ...tvPreview, badge: 'Same as TV' };
    }

    const activeRoute: 'tv' | 'monitor' | 'both' =
      state.mode === 'separate'
        ? state.separateTarget === 'tv'
          ? 'tv'
          : state.separateTarget === 'monitor'
            ? 'monitor'
            : 'both'
        : 'both';

    sanctuaryBridge.syncRemoteState({
      churchName: state.churchName,
      emergency: state.emergency,
      isPlaying: state.isPlaying,
      choirClickerEnabled: state.choirClickerEnabled,
      screenMode: state.mode,
      activeRoute,
      videoTime: remoteVideoSec,
      videoDuration: liveVideoProgress.duration || 0,
      audioToPhone,
      volume: state.volume,
      isMuted: state.isMuted,
      liveItemId: state.liveTv?.itemId ?? null,
      liveSlideIndex: state.liveTv?.slideIndex ?? 0,
      liveItemTitle: snapshot.tvSlide?.itemTitle ?? 'Ready',
      liveSlideLabel: snapshot.tvSlide?.slide.label ?? '',
      liveHeading: snapshot.tvSlide?.slide.heading,
      liveLines: snapshot.tvSlide?.slide.lines ?? [],
      liveIsVideo: Boolean(snapshot.tvSlide?.videoUrl || snapshot.tvSlide?.choirVideoUrl),
      liveIsChoir: isLiveChoirItem,
      nextLabel: nextPart?.itemTitle,
      isReturnToSaved: nextPart?.isReturnToSaved,
      tvPreview,
      monitorPreview,
      activeItemSlides: liveItem
        ? liveItem.slides.map((sl, index) => ({
            index,
            label: sl.label,
            preview: sl.heading || sl.lines[0] || sl.label,
          }))
        : [],
      items: state.items.map((it) => ({
        id: it.id,
        title: it.title,
        type: it.type,
        slideCount: it.slides.length,
        hasVideo: Boolean(it.videoUrl),
      })),
      program: state.program.map((p) => ({
        id: p.id,
        name: p.name,
        linkedItemId: p.linkedItemId,
        fallbackHeading: p.fallbackHeading,
      })),
    });
  }, [
    remoteStatus?.running,
    state.churchName,
    state.emergency,
    state.isPlaying,
    state.choirClickerEnabled,
    state.mode,
    state.separateTarget,
    state.liveTv,
    state.items,
    state.program,
    snapshot,
    isLiveChoirItem,
    nextPart,
    remoteVideoSec,
    liveVideoProgress.duration,
    selectedAudioSinkId,
    audioToPhone,
    state.volume,
    state.isMuted,
  ]);

  // Persist panel layout widths & preview sizes automatically
  useEffect(() => {
    try {
      localStorage.setItem('sanctuary:panel-layout-v1', JSON.stringify(panelLayout));
    } catch {
      // Ignore storage quota errors
    }
  }, [panelLayout]);

  const startColumnResize = (
    target: 'program' | 'service' | 'output',
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    const startX = e.clientX;
    const startLayout = { ...panelLayout };
    const totalWidth = workspaceRef.current?.clientWidth ?? window.innerWidth;
    const minCenterWidth = 260;
    const handlesTotal = showProgramSidebar ? 18 : 12;

    setActiveResizer(target);
    document.body.classList.add('is-resizing-col');

    const handleMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      setPanelLayout((prev) => {
        if (target === 'program') {
          const maxProg = Math.min(
            460,
            totalWidth - startLayout.serviceWidth - startLayout.outputWidth - minCenterWidth - handlesTotal
          );
          return {
            ...prev,
            programWidth: Math.round(
              Math.max(150, Math.min(Math.max(150, maxProg), startLayout.programWidth + dx))
            ),
          };
        }
        if (target === 'service') {
          const progUsed = showProgramSidebar ? startLayout.programWidth : 0;
          const maxSvc = Math.min(
            460,
            totalWidth - progUsed - startLayout.outputWidth - minCenterWidth - handlesTotal
          );
          return {
            ...prev,
            serviceWidth: Math.round(
              Math.max(150, Math.min(Math.max(150, maxSvc), startLayout.serviceWidth + dx))
            ),
          };
        }
        // target === 'output' (dragging left increases output width, dragging right shrinks it)
        const progUsed = showProgramSidebar ? startLayout.programWidth : 0;
        const maxOut = Math.min(
          640,
          totalWidth - progUsed - startLayout.serviceWidth - minCenterWidth - handlesTotal
        );
        return {
          ...prev,
          outputWidth: Math.round(
            Math.max(240, Math.min(Math.max(240, maxOut), startLayout.outputWidth - dx))
          ),
        };
      });
    };

    const handleUp = () => {
      setActiveResizer(null);
      document.body.classList.remove('is-resizing-col');
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  const startPreviewHeightResize = (
    target: 'tv-height' | 'mon-height',
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    const startY = e.clientY;
    const startPct =
      target === 'tv-height' ? panelLayout.tvPreviewPct : panelLayout.monPreviewPct;
    const maxPreviewHeight = Math.max(120, ((panelLayout.outputWidth - 24) * 9) / 16);

    setActiveResizer(target);
    document.body.classList.add('is-resizing-row');

    const handleMove = (ev: PointerEvent) => {
      const dy = ev.clientY - startY;
      const deltaPct = (dy / maxPreviewHeight) * 100;
      const nextPct = Math.round(Math.max(50, Math.min(100, startPct + deltaPct)));
      setPanelLayout((prev) =>
        target === 'tv-height'
          ? { ...prev, tvPreviewPct: nextPct }
          : { ...prev, monPreviewPct: nextPct }
      );
    };

    const handleUp = () => {
      setActiveResizer(null);
      document.body.classList.remove('is-resizing-row');
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  // Global keyboard shortcuts matching the Sanctuary plan
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      // Live Text Size shortcuts: Ctrl + / Ctrl - / Ctrl 0 (also prevents unintended browser zoom)
      if ((e.ctrlKey || e.metaKey) && !isTyping) {
        if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') {
          e.preventDefault();
          handleAdjustTextScale(5);
          return;
        }
        if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') {
          e.preventDefault();
          handleAdjustTextScale(-5);
          return;
        }
        if (e.key === '0' || e.code === 'Numpad0') {
          e.preventDefault();
          handleResetTextScale();
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          const nextVol = Math.min(100, (state.isMuted ? 0 : state.volume) + 5);
          if (state.isMuted) dispatch({ type: 'TOGGLE_MUTE' });
          dispatch({ type: 'SET_VOLUME', volume: nextVol });
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          const nextVol = Math.max(0, state.volume - 5);
          dispatch({ type: 'SET_VOLUME', volume: nextVol });
          return;
        }
      }

      if (e.key === 'Escape') {
        if (themePickerTarget) setThemePickerTarget(null);
        if (showDisplaySettings) setShowDisplaySettings(false);
        if (showScreenShareModal) setShowScreenShareModal(false);
        if (showPhoneRemote) setShowPhoneRemote(false);
        if (churchToolsModal.open) setChurchToolsModal((prev) => ({ ...prev, open: false }));
        if (pptTemplatesModal.open) setPptTemplatesModal({ open: false, targetItem: null });
        if (showViewerAdjust) setShowViewerAdjust(false);
        if (showServicesModal) setShowServicesModal(false);
        if (bibleModalState.open) setBibleModalState((prev) => ({ ...prev, open: false }));
        if (hymnalModalState.open) setHymnalModalState({ open: false, targetSlot: null });
        if (aiScannerTargetItemId) setAiScannerTargetItemId(null);
        if (inlineEditMode) setInlineEditMode(false);
        if (showAddModal) setShowAddModal(false);
        if (programModalState.open) setProgramModalState({ open: false, part: null });
        if (openResourceTab) setOpenResourceTab(null);
        if (searchQuery) setSearchQuery('');
        return;
      }

      if (
        isTyping ||
        showDisplaySettings ||
        showScreenShareModal ||
        showPhoneRemote ||
        churchToolsModal.open ||
        pptTemplatesModal.open ||
        showViewerAdjust ||
        showServicesModal ||
        bibleModalState.open ||
        hymnalModalState.open ||
        Boolean(aiScannerTargetItemId) ||
        showAddModal ||
        programModalState.open ||
        Boolean(themePickerTarget)
      ) {
        return;
      }

      // When "Allow Clicker" is ON, ALL presenter clicker keys work seamlessly across the
      // ENTIRE church program (Opening Song, Hymns, Scripture, Choir, Message PPT, etc.) —
      // while keeping Space dedicated to Play/Pause and keeping Choir Monitor video & music
      // playing continuously during Choir!
      if (state.choirClickerEnabled) {
        if (
          e.key === 'ArrowRight' ||
          e.key === 'PageDown' ||
          e.key === 'ArrowDown' ||
          e.key === 'Enter'
        ) {
          e.preventDefault();
          e.stopPropagation();
          setLiveVideoEnded(false);
          dispatch({ type: 'NEXT_SLIDE' });
          return;
        }
        if (
          e.key === 'ArrowLeft' ||
          e.key === 'PageUp' ||
          e.key === 'ArrowUp'
        ) {
          e.preventDefault();
          e.stopPropagation();
          setLiveVideoEnded(false);
          dispatch({ type: 'PREV_SLIDE' });
          return;
        }
      }

      const upperKey = e.key.length === 1 ? e.key.toUpperCase() : e.key;

      // Next Slide / Next Program Part (supports laptop arrows AND wireless USB presenter clickers!)
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === 'ArrowDown') {
        e.preventDefault();
        setLiveVideoEnded(false);
        dispatch({ type: 'NEXT_SLIDE' });
        return;
      }
      // Previous Slide / Previous Program Part (laptop arrows + wireless clickers)
      if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key === 'ArrowUp') {
        e.preventDefault();
        setLiveVideoEnded(false);
        dispatch({ type: 'PREV_SLIDE' });
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        dispatch({ type: 'SEND_PREVIEW_LIVE' });
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        const isAtVideoEnd =
          !state.choirClickerEnabled &&
          (liveVideoEnded ||
            (Boolean(snapshot.tvSlide?.videoUrl) &&
              liveVideoProgress.duration > 0 &&
              liveVideoProgress.current >= liveVideoProgress.duration - 0.5));
        if (isAtVideoEnd) {
          setLiveVideoEnded(false);
          dispatch({ type: 'NEXT_SLIDE' });
        } else {
          dispatch({ type: 'TOGGLE_PLAY' });
        }
        return;
      }

      if (!shortcuts.enabled) return;

      if ((shortcuts.black && upperKey === shortcuts.black.toUpperCase()) || e.key === '.') {
        e.preventDefault();
        dispatch({ type: 'TOGGLE_EMERGENCY', emergency: 'black' });
      } else if (shortcuts.logo && upperKey === shortcuts.logo.toUpperCase()) {
        e.preventDefault();
        dispatch({ type: 'TOGGLE_EMERGENCY', emergency: 'logo' });
      } else if (shortcuts.clearText && upperKey === shortcuts.clearText.toUpperCase()) {
        e.preventDefault();
        dispatch({ type: 'TOGGLE_EMERGENCY', emergency: 'clear-text' });
      } else if (shortcuts.announcements && upperKey === shortcuts.announcements.toUpperCase()) {
        e.preventDefault();
        setAnnouncementLoop((prev) => {
          if (prev.slides.length === 0) return prev;
          const nextActive = !prev.active;
          if (nextActive) {
            setCountdown((c) => ({ ...c, active: false, endsAt: null }));
            setFrozenTvSnapshot(null);
            dispatch({ type: 'CLEAR_EMERGENCY' });
          }
          return { ...prev, active: nextActive, currentIndex: 0 };
        });
      } else if (shortcuts.countdown && upperKey === shortcuts.countdown.toUpperCase()) {
        e.preventDefault();
        setCountdown((prev) => {
          if (prev.active) return { ...prev, active: false, endsAt: null };
          const secs = Math.max(10, prev.durationSeconds || 300);
          setAnnouncementLoop((a) => ({ ...a, active: false }));
          setFrozenTvSnapshot(null);
          dispatch({ type: 'CLEAR_EMERGENCY' });
          return { ...prev, active: true, endsAt: Date.now() + secs * 1000 };
        });
      } else if (shortcuts.covenant && upperKey === shortcuts.covenant.toUpperCase()) {
        e.preventDefault();
        setFrozenTvSnapshot(null);
        handleLaunchCovenant('live');
      } else if (shortcuts.openAlert && upperKey === shortcuts.openAlert.toUpperCase()) {
        e.preventDefault();
        setChurchToolsModal({ open: true, tab: 'alert' });
      } else if (shortcuts.clearAlert && upperKey === shortcuts.clearAlert.toUpperCase()) {
        e.preventDefault();
        setStageAlert(null);
      } else if (shortcuts.mute && upperKey === shortcuts.mute.toUpperCase()) {
        e.preventDefault();
        dispatch({ type: 'TOGGLE_MUTE' });
      } else if (shortcuts.volumeUp && upperKey === shortcuts.volumeUp.toUpperCase()) {
        e.preventDefault();
        const nextVol = Math.min(100, (state.isMuted ? 0 : state.volume) + 5);
        if (state.isMuted) dispatch({ type: 'TOGGLE_MUTE' });
        dispatch({ type: 'SET_VOLUME', volume: nextVol });
      } else if (shortcuts.volumeDown && upperKey === shortcuts.volumeDown.toUpperCase()) {
        e.preventDefault();
        const nextVol = Math.max(0, state.volume - 5);
        dispatch({ type: 'SET_VOLUME', volume: nextVol });
      } else if (shortcuts.restartMedia && upperKey === shortcuts.restartMedia.toUpperCase()) {
        e.preventDefault();
        setLiveVideoEnded(false);
        dispatch({ type: 'RESTART_MEDIA' });
      } else if (shortcuts.toggleClicker && upperKey === shortcuts.toggleClicker.toUpperCase()) {
        e.preventDefault();
        dispatch({ type: 'TOGGLE_CHOIR_CLICKER' });
      } else if (shortcuts.freezeTv && upperKey === shortcuts.freezeTv.toUpperCase()) {
        e.preventDefault();
        setFrozenTvSnapshot((prev) => (prev ? null : liveSnapshot));
      } else if (shortcuts.present && upperKey === shortcuts.present.toUpperCase()) {
        e.preventDefault();
        void handleToggleOutputsLive();
      } else if (shortcuts.screenShare && upperKey === shortcuts.screenShare.toUpperCase()) {
        e.preventDefault();
        setShowScreenShareModal(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    anyOutputActive,
    themePickerTarget,
    showDisplaySettings,
    showScreenShareModal,
    showPhoneRemote,
    churchToolsModal.open,
    pptTemplatesModal.open,
    shortcuts,
    liveVideoEnded,
    liveVideoProgress.current,
    liveVideoProgress.duration,
    snapshot.tvSlide?.videoUrl,
    liveSnapshot,
    showViewerAdjust,
    showServicesModal,
    bibleModalState.open,
    hymnalModalState.open,
    aiScannerTargetItemId,
    inlineEditMode,
    showAddModal,
    programModalState.open,
    openResourceTab,
    searchQuery,
    state.choirClickerEnabled,
    state.viewerAdjust.textScale,
    state.volume,
    state.isMuted,
  ]);

  // Quick search results across Program, Service Order, and built-in library
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;

    const programMatches = state.program.filter((part) => {
      const haystack = [part.name, part.leader, part.fallbackHeading, part.fallbackSubtext]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    const serviceMatches: Array<{ item: ServiceItem; slideIndex: number; snippet: string }> = [];
    for (const item of state.items) {
      item.slides.forEach((slide, slideIndex) => {
        const haystack = [item.title, item.subtitle, slide.label, slide.heading, ...slide.lines]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (haystack.includes(q)) {
          serviceMatches.push({
            item,
            slideIndex,
            snippet: slide.lines[0] ?? slide.heading ?? item.title,
          });
        }
      });
    }

    const libraryMatches: ServiceItem[] = [];
    const allLibraryItems = [
      ...churchLibrary.hymns,
      ...churchLibrary.slides,
      ...churchLibrary.media,
    ];
    allLibraryItems.forEach((item) => {
      const haystack = [
        item.title,
        item.subtitle,
        ...item.slides.flatMap((s) => [s.heading ?? '', ...s.lines]),
      ]
        .join(' ')
        .toLowerCase();
      if (haystack.includes(q)) {
        libraryMatches.push(item);
      }
    });

    const parsedBibleRef = parseBibleReference(searchQuery);
    const baptistHymnalMatches =
      baptistHymns.length > 0
        ? filterBaptistHymns(baptistHymns, { query: searchQuery }).slice(0, 6)
        : [];

    return {
      parsedBibleRef,
      programMatches: programMatches.slice(0, 5),
      serviceMatches: serviceMatches.slice(0, 7),
      libraryMatches: libraryMatches.slice(0, 5),
      baptistHymnalMatches,
    };
  }, [searchQuery, state.items, state.program, churchLibrary, baptistHymns]);

  const buildPlanSnapshotFromState = (
    id: string,
    name: string,
    serviceDate: string
  ): SavedServicePlan => ({
    id,
    name,
    serviceDate,
    updatedAt: new Date().toISOString(),
    program: state.program,
    items: state.items,
    themeId: state.themeId,
    subtleMotion: state.subtleMotion,
    viewerAdjust: state.viewerAdjust,
  });

  const persistActiveServiceIfLoaded = () => {
    if (!state.activeServiceId || !state.activeServiceDate) return;
    const plan = buildPlanSnapshotFromState(
      state.activeServiceId,
      state.activeServiceName || state.activeServiceDate,
      state.activeServiceDate
    );
    setSavedServices(upsertSavedService(plan));
    setChurchLibrary(recordServiceItemsInLibrary(state.items));
  };

  const handleSaveNewService = (serviceDate: string, name: string) => {
    const newId = `svc-plan-${Date.now()}`;
    const plan = buildPlanSnapshotFromState(newId, name, serviceDate);
    setSavedServices(upsertSavedService(plan));
    setChurchLibrary(recordServiceItemsInLibrary(state.items));
    dispatch({
      type: 'SET_ACTIVE_SERVICE_META',
      id: newId,
      name,
      serviceDate,
    });
  };

  const handleUpdateActiveService = () => {
    if (!state.activeServiceId || !state.activeServiceDate) {
      setShowServicesModal(true);
      return;
    }
    persistActiveServiceIfLoaded();
    setQuickSaveFlash(true);
    window.setTimeout(() => setQuickSaveFlash(false), 1800);
  };

  const handleOpenSavedService = (plan: SavedServicePlan) => {
    // Auto-save any latest edits to the currently active Sunday before switching dates
    persistActiveServiceIfLoaded();
    dispatch({ type: 'LOAD_SERVICE_PLAN', plan });
  };

  const handleDuplicateSavedService = (plan: SavedServicePlan) => {
    const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(plan.serviceDate);
    let nextDate = plan.serviceDate;
    if (parts) {
      const d = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]) + 7);
      nextDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    const { list } = duplicateSavedService(plan.id, nextDate);
    setSavedServices(list);
  };

  const handleDeleteSavedService = (id: string) => {
    setSavedServices(deleteSavedService(id));
    if (state.activeServiceId === id) {
      dispatch({ type: 'SET_ACTIVE_SERVICE_META', id: null, name: null, serviceDate: null });
    }
  };

  const handleStartFreshTemplate = () => {
    // Auto-save the active Sunday first so returning to the template never loses your edits
    persistActiveServiceIfLoaded();
    dispatch({ type: 'RESET_TO_TEMPLATE', customTemplate });
  };

  const handleSaveAsCustomTemplate = () => {
    const tpl = saveCustomTemplate({
      updatedAt: new Date().toISOString(),
      program: state.program,
      items: state.items,
      themeId: state.themeId,
      subtleMotion: state.subtleMotion,
      viewerAdjust: state.viewerAdjust,
    });
    setCustomTemplate(tpl);
  };

  const handleClearCustomTemplate = () => {
    clearCustomTemplate();
    setCustomTemplate(null);
  };

  const handleLaunchCovenant = (action: 'live' | 'add' | 'edit') => {
    const existing = state.items.find((i) => i.id === CHURCH_COVENANT_ITEM_ID);
    if (existing) {
      if (action === 'live') {
        dispatch({ type: 'GO_LIVE', itemId: existing.id, slideIndex: 0 });
      } else {
        dispatch({ type: 'PREVIEW_SLIDE', itemId: existing.id, slideIndex: 0 });
        if (action === 'edit') setInlineEditMode(true);
      }
      return;
    }
    const covenantItem = buildChurchCovenantServiceItem(state.churchName);
    dispatch({
      type: 'ADD_ITEM',
      item: covenantItem,
      selectImmediately: true,
      goLiveImmediately: action === 'live',
    });
    if (action === 'edit') {
      setInlineEditMode(true);
    }
  };
  handleLaunchCovenantRef.current = handleLaunchCovenant;

  const handleExportServiceFile = async (): Promise<string | null> => {
    const bundle = {
      format: 'sanctuary-service-v1',
      exportedAt: new Date().toISOString(),
      churchName: state.churchName,
      serviceName: state.activeServiceName ?? 'Sunday Service',
      serviceDate: state.activeServiceDate ?? new Date().toISOString().slice(0, 10),
      themeId: state.themeId,
      subtleMotion: state.subtleMotion,
      viewerAdjust: state.viewerAdjust,
      program: state.program,
      items: state.items,
      announcements: announcementLoop.slides,
    };
    const suggested = state.activeServiceName || `Sanctuary-${bundle.serviceDate}`;
    const saved = await sanctuaryBridge.exportServiceFile(
      suggested,
      JSON.stringify(bundle, null, 2)
    );
    return saved?.fileName ?? null;
  };

  const handleImportServiceFile = async (): Promise<string | null> => {
    const picked = await sanctuaryBridge.importServiceFile();
    if (!picked) return null;
    try {
      const parsed = JSON.parse(picked.jsonText) as {
        serviceName?: string;
        serviceDate?: string;
        themeId?: ThemeId;
        subtleMotion?: boolean;
        viewerAdjust?: typeof state.viewerAdjust;
        program?: ProgramPart[];
        items?: ServiceItem[];
        announcements?: AnnouncementLoopState['slides'];
      };
      if (!Array.isArray(parsed.items) || !Array.isArray(parsed.program)) {
        return null;
      }
      const plan: SavedServicePlan = {
        id: `imported-${Date.now()}`,
        name: parsed.serviceName || picked.fileName.replace(/\.[^.]+$/, ''),
        serviceDate: parsed.serviceDate || new Date().toISOString().slice(0, 10),
        updatedAt: new Date().toISOString(),
        themeId: parsed.themeId ?? state.themeId,
        subtleMotion: Boolean(parsed.subtleMotion),
        viewerAdjust: parsed.viewerAdjust ?? state.viewerAdjust,
        program: parsed.program,
        items: parsed.items,
      };
      const updatedList = upsertSavedService(plan);
      setSavedServices(updatedList);
      dispatch({ type: 'LOAD_SERVICE_PLAN', plan });
      setChurchLibrary(recordServiceItemsInLibrary(plan.items));
      if (Array.isArray(parsed.announcements) && parsed.announcements.length > 0) {
        setAnnouncementLoop((prev) => ({
          ...prev,
          active: false,
          slides: parsed.announcements!,
        }));
      }
      return `Loaded "${plan.name}" (${plan.items.length} items)!`;
    } catch {
      return null;
    }
  };

  const handleQuickAddBible = async (
    parsed: ParsedReference,
    version: 'kjv' | 'hiligaynon' | 'esv' | 'niv',
    goLiveImmediately = false
  ) => {
    setQuickBibleError(null);
    const books = await getOfflineBibleBooks(version);
    if (!books) {
      setQuickBibleError('Offline Bible library is still loading. Try again in a moment.');
      return;
    }
    const passage = lookupOfflinePassage(books, parsed, version);
    if (!passage) {
      setQuickBibleError(
        `Could not find ${formatReferenceLabel(parsed, version)} in ${
          version === 'kjv'
            ? 'KJV'
            : version === 'esv'
              ? 'ESV'
              : version === 'niv'
                ? 'NIV'
                : 'Hiligaynon'
        }. Check the chapter or verse number.`
      );
      return;
    }
    const item = buildBibleServiceItem(passage, null, { layout: 'per-verse' });
    dispatch({
      type: 'ADD_ITEM',
      item,
      selectImmediately: true,
      goLiveImmediately,
      attachToProgramPartId: goLiveImmediately ? null : selectedProgramCard?.id ?? null,
    });
    setSearchQuery('');
    searchInputRef.current?.blur();
  };

  const handleSwitchItemBibleConfig = async (
    item: ServiceItem,
    config: {
      primaryVersion: BibleVersionId;
      secondaryVersion: BibleVersionId | null;
      layout: 'per-verse' | 'grouped';
    }
  ) => {
    const meta = inferScriptureMetaFromItem(item);
    if (!meta) return;

    const parsedRef: ParsedReference = {
      bookIndex: meta.bookIndex,
      bookName: BIBLE_BOOKS_META[meta.bookIndex]?.name ?? 'Genesis',
      chapter: meta.chapter,
      startVerse: meta.startVerse,
      endVerse: meta.endVerse,
    };

    const primaryBooks = await getOfflineBibleBooks(config.primaryVersion);
    if (!primaryBooks) return;
    const primaryPassage = lookupOfflinePassage(primaryBooks, parsedRef, config.primaryVersion);
    if (!primaryPassage) return;

    let secondaryPassage = null;
    if (config.secondaryVersion && config.secondaryVersion !== config.primaryVersion) {
      const secondaryBooks = await getOfflineBibleBooks(config.secondaryVersion);
      if (secondaryBooks) {
        secondaryPassage = lookupOfflinePassage(
          secondaryBooks,
          parsedRef,
          config.secondaryVersion
        );
      }
    }

    const rebuilt = buildBibleServiceItem(primaryPassage, secondaryPassage, {
      layout: config.layout,
    });

    // Preserve any existing slide typography/style/theme/background customizations
    const baseStyle = item.slides[0]?.style;
    const baseElements = item.slides[0]?.elements;
    const baseThemeId = item.slides[0]?.themeId;
    const baseBgUrl = item.slides[0]?.backgroundImageUrl;
    const baseBgDim = item.slides[0]?.backgroundDim;

    const mergedSlides = rebuilt.slides.map((s, idx) => {
      const prev = item.slides[idx];
      return {
        ...s,
        style: prev?.style ?? baseStyle,
        elements: prev?.elements ?? baseElements,
        themeId: prev?.themeId ?? baseThemeId,
        backgroundImageUrl: prev?.backgroundImageUrl ?? baseBgUrl,
        backgroundDim: prev?.backgroundDim ?? baseBgDim,
      };
    });

    dispatch({
      type: 'UPDATE_ITEM',
      itemId: item.id,
      patch: {
        title: rebuilt.title,
        subtitle: rebuilt.subtitle,
        bibleMeta: {
          ...meta,
          primaryVersion: config.primaryVersion,
          secondaryVersion: secondaryPassage ? config.secondaryVersion : null,
          layout: config.layout,
        },
        slides: mergedSlides,
      },
    });
  };

  const handleToggleOutputsLive = async () => {
    const updated = await sanctuaryBridge.setOutputsLive(!anyOutputActive);
    setDisplayStatus(updated);
  };

  const handleToggleSingleOutput = async (role: 'tv' | 'monitor') => {
    const currentlyActive = displayStatus.outputsActive[role];
    const updated = await sanctuaryBridge.toggleSingleOutput(role, !currentlyActive);
    setDisplayStatus(updated);
  };

  const handleUpdateAssignments = async (partial: Partial<DisplayAssignments>) => {
    const updated = await sanctuaryBridge.setDisplayAssignments(partial);
    setDisplayStatus(updated);
  };

  const handleSwapDisplays = async () => {
    const updated = await sanctuaryBridge.swapDisplays();
    setDisplayStatus(updated);
  };

  const handleIdentifyDisplays = async () => {
    await sanctuaryBridge.identifyDisplays();
  };

  const handlePickLogoImage = async () => {
    const picked = await sanctuaryBridge.pickImageFile();
    if (!picked) return;
    dispatch({
      type: 'SET_LOGO_SETTINGS',
      patch: {
        logoImageUrl: picked.mediaUrl,
        logoImageName: picked.fileName,
      },
    });
  };

  const handleAttachVideo = async (item: ServiceItem, slot: 'main' | 'choir') => {
    const picked = await sanctuaryBridge.pickVideoFile();
    if (!picked) return;
    if (slot === 'choir') {
      const cleanVideoTitle = extractCleanSongTitleFromFilename(picked.fileName);
      // If the Choir already has a placeholder "Choir Special Music" Title slide, automatically
      // update Page 1 to show the actual song title from the video filename!
      const updatedSlides =
        cleanVideoTitle && item.slides.length > 0
          ? item.slides.map((s) =>
              s.isTitleSlide &&
              (!s.heading || /^choir(\s+special\s+music)?$/i.test(s.heading.trim()))
                ? { ...s, heading: cleanVideoTitle, lines: [] }
                : s
            )
          : item.slides;

      const updatedItemTitle =
        cleanVideoTitle && /^choir(\s*:\s*choir\s+special\s+music)?$/i.test(item.title.trim())
          ? `Choir: ${cleanVideoTitle}`
          : item.title;

      const patch: Partial<ServiceItem> = {
        title: updatedItemTitle,
        choirVideoUrl: picked.mediaUrl,
        choirVideoFileName: picked.fileName,
        subtitle: `TV: Lyrics · Monitor: ${picked.fileName}`,
        slides: updatedSlides,
      };
      dispatch({
        type: 'UPDATE_ITEM',
        itemId: item.id,
        patch,
      });
      setChurchLibrary(recordItemInLibrary({ ...item, ...patch }));
      if (cleanVideoTitle && !choirDraftTitle.trim()) {
        setChoirDraftTitle(cleanVideoTitle);
      }
    } else {
      const patch: Partial<ServiceItem> = {
        videoUrl: picked.mediaUrl,
        videoFileName: picked.fileName,
        subtitle: `Video: ${picked.fileName}`,
      };
      dispatch({
        type: 'UPDATE_ITEM',
        itemId: item.id,
        patch,
      });
      setChurchLibrary(recordItemInLibrary({ ...item, ...patch }));
    }
  };

  const handleImportDocument = async (item: ServiceItem) => {
    setImportError(null);
    setIsImportingDoc(true);
    try {
      const imported = await sanctuaryBridge.importDocumentFile();
      if (!imported) return;
      const fallbackFromFileOrVideo =
        extractCleanSongTitleFromFilename(imported.fileName) ||
        (item.choirVideoFileName ? extractCleanSongTitleFromFilename(item.choirVideoFileName) : '');
      const built = buildSlidesFromLyricsText({
        rawText: imported.text,
        explicitTitle:
          item.type === 'choir' && choirDraftTitle.trim() ? choirDraftTitle.trim() : undefined,
        fallbackTitle: fallbackFromFileOrVideo,
        itemType: item.type,
        includeTitleSlide: true,
        repeatChorusAfterEachVerse: choirRepeatChorus,
      });
      if (built.slides.length === 0) {
        setImportError(`No lyrics were detected in "${imported.fileName}.${imported.fileExt}".`);
        return;
      }
      const nextTitle =
        item.type === 'choir' && !/^choir\s*:/i.test(built.title)
          ? `Choir: ${built.title}`
          : built.title;
      const extUpper = imported.fileExt.toUpperCase();
      const patch: Partial<ServiceItem> = {
        title: nextTitle,
        subtitle:
          item.type === 'choir' && item.choirVideoFileName
            ? `TV: ${built.slides.length} slides (${extUpper}) · Monitor: ${item.choirVideoFileName}`
            : `Auto-built from ${extUpper} (${built.slides.length} slides)`,
        videoUrl: undefined,
        videoFileName: undefined,
        slides: built.slides,
      };
      dispatch({
        type: 'UPDATE_ITEM',
        itemId: item.id,
        patch,
      });
      setChurchLibrary(recordItemInLibrary({ ...item, ...patch }));
      dispatch({ type: 'PREVIEW_SLIDE', itemId: item.id, slideIndex: 0 });
      setShowChoirLyricsComposer(false);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Failed to import Word, PDF, or text document.'
      );
    } finally {
      setIsImportingDoc(false);
    }
  };

  const handleBuildTypedChoirSlides = (item: ServiceItem) => {
    setImportError(null);
    const videoTitleFallback = item.choirVideoFileName
      ? extractCleanSongTitleFromFilename(item.choirVideoFileName)
      : '';
    const built = buildSlidesFromLyricsText({
      rawText: choirDraftLyrics,
      explicitTitle: choirDraftTitle.trim() || undefined,
      fallbackTitle: videoTitleFallback || 'Untitled Song',
      itemType: item.type,
      includeTitleSlide: true,
      repeatChorusAfterEachVerse: choirRepeatChorus,
    });
    if (built.slides.length === 0) {
      setImportError('Please type or paste at least one verse of lyrics first.');
      return;
    }
    const nextTitle = /^choir\s*:/i.test(built.title) ? built.title : `Choir: ${built.title}`;
    const patch: Partial<ServiceItem> = {
      title: nextTitle,
      subtitle: item.choirVideoFileName
        ? `TV: ${built.slides.length} slides · Monitor: ${item.choirVideoFileName}`
        : `TV: ${built.slides.length} slides · Monitor: Choir Video`,
      slides: built.slides,
    };
    dispatch({
      type: 'UPDATE_ITEM',
      itemId: item.id,
      patch,
    });
    setChurchLibrary(recordItemInLibrary({ ...item, ...patch }));
    dispatch({ type: 'PREVIEW_SLIDE', itemId: item.id, slideIndex: 0 });
    setChoirDraftTitle('');
    setChoirDraftLyrics('');
    setShowChoirLyricsComposer(false);
  };

  const handleClearChoirLyrics = (item: ServiceItem) => {
    dispatch({
      type: 'UPDATE_ITEM',
      itemId: item.id,
      patch: {
        title: 'Choir',
        subtitle: item.choirVideoFileName
          ? `TV: Add lyrics · Monitor: ${item.choirVideoFileName}`
          : 'TV: Add lyrics (.docx, .pdf, .pptx, .txt, or type) · Monitor: Choir Video',
        keySignature: undefined,
        author: undefined,
        slides: [],
      },
    });
    setShowChoirLyricsComposer(false);
  };

  const getSlotTitlePrefix = (itemId: string): string | undefined => {
    if (itemId === 'svc-hymn-1') return 'Hymn 1';
    if (itemId === 'svc-hymn-2') return 'Hymn 2';
    if (itemId === 'svc-hymn-3') return 'Hymn 3';
    if (itemId === 'svc-responsive-reading') return 'Responsive Reading';
    return undefined;
  };

  const handleSelectBaptistHymn = (
    hymn: BaptistHymn,
    options: { repeatChorus: boolean; goLive: boolean; targetSlotId?: string }
  ) => {
    const slotId = options.targetSlotId;
    if (slotId) {
      const targetItem = state.items.find((i) => i.id === slotId);
      if (targetItem) {
        const prefix = getSlotTitlePrefix(slotId);
        const slides = buildSlidesFromBaptistHymn(hymn, {
          repeatChorus: options.repeatChorus,
          idPrefix: `${slotId}-${hymn.id}-${Date.now()}`,
        });
        if (targetItem.type === 'choir' && slides.length > 0) {
          slides.push({
            id: `${slotId}-${hymn.id}-end-title-${Date.now()}`,
            label: 'End Title',
            isTitleSlide: true,
            heading: hymn.title,
            lines: [],
            elements: { showDivider: true, icon: 'crown', iconPosition: 'top' },
          });
        }
        const nextTitle = prefix ? `${prefix}: ${hymn.title}` : hymn.title;
        const verseCount = hymn.verses.length;
        const subtitleParts = [
          `${verseCount} ${verseCount === 1 ? 'verse' : 'verses'}${hymn.chorus ? ' + Chorus' : ''}`,
          hymn.hymnalNumber,
        ].filter(Boolean);
        const patch: Partial<ServiceItem> = {
          title: nextTitle,
          subtitle: subtitleParts.join(' · '),
          author: hymn.author ? `${hymn.author} · Public Domain` : 'Public Domain',
          videoUrl: undefined,
          videoFileName: undefined,
          slides,
        };
        dispatch({ type: 'UPDATE_ITEM', itemId: slotId, patch });
        setChurchLibrary(
          recordItemInLibrary({
            ...targetItem,
            ...patch,
            title: hymn.title,
          })
        );
        if (options.goLive) {
          dispatch({ type: 'GO_LIVE', itemId: slotId, slideIndex: 0 });
        } else {
          dispatch({ type: 'PREVIEW_SLIDE', itemId: slotId, slideIndex: 0 });
        }
        setHymnalModalState({ open: false, targetSlot: null });
        setShowHymnLyricsComposer(false);
        return;
      }
    }

    const builtItem = buildServiceItemFromBaptistHymn(hymn, {
      repeatChorus: options.repeatChorus,
    });
    setChurchLibrary(recordItemInLibrary(builtItem));
    dispatch({
      type: 'ADD_ITEM',
      item: builtItem,
      selectImmediately: true,
      goLiveImmediately: options.goLive,
      attachToProgramPartId: selectedProgramCard?.id ?? null,
    });
    setHymnalModalState({ open: false, targetSlot: null });
  };

  const handleSelectSavedHymn = (
    savedItem: ServiceItem,
    options: { goLive: boolean; targetSlotId?: string }
  ) => {
    const slotId = options.targetSlotId;
    if (slotId) {
      const targetItem = state.items.find((i) => i.id === slotId);
      if (targetItem) {
        const prefix = getSlotTitlePrefix(slotId);
        const cleanTitle = savedItem.title.replace(/^Hymn\s*\d+\s*:\s*/i, '').trim();
        const patch: Partial<ServiceItem> = {
          title: prefix ? `${prefix}: ${cleanTitle}` : cleanTitle,
          subtitle: savedItem.subtitle || `${savedItem.slides.length} slides`,
          author: savedItem.author,
          videoUrl: savedItem.videoUrl,
          videoFileName: savedItem.videoFileName,
          slides: savedItem.slides.map((s, idx) => ({
            ...s,
            id: `${slotId}-saved-${Date.now()}-${idx}`,
          })),
        };
        dispatch({ type: 'UPDATE_ITEM', itemId: slotId, patch });
        if (options.goLive) {
          dispatch({ type: 'GO_LIVE', itemId: slotId, slideIndex: 0 });
        } else {
          dispatch({ type: 'PREVIEW_SLIDE', itemId: slotId, slideIndex: 0 });
        }
        setHymnalModalState({ open: false, targetSlot: null });
        setShowHymnLyricsComposer(false);
        return;
      }
    }

    dispatch({
      type: 'ADD_ITEM',
      item: {
        ...savedItem,
        id: `hymn-lib-${Date.now()}`,
      },
      selectImmediately: true,
      goLiveImmediately: options.goLive,
      attachToProgramPartId: selectedProgramCard?.id ?? null,
    });
    setHymnalModalState({ open: false, targetSlot: null });
  };

  const handleBuildTypedHymnSlides = (item: ServiceItem) => {
    setImportError(null);
    const built = buildSlidesFromLyricsText({
      rawText: hymnDraftLyrics,
      explicitTitle: hymnDraftTitle.trim() || undefined,
      fallbackTitle: 'Congregational Hymn',
      itemType: 'hymn',
      includeTitleSlide: true,
      repeatChorusAfterEachVerse: hymnRepeatChorus,
    });
    if (built.slides.length === 0) {
      setImportError('Please type or paste at least one verse of lyrics first.');
      return;
    }
    const prefix = getSlotTitlePrefix(item.id);
    const nextTitle = prefix ? `${prefix}: ${built.title}` : built.title;
    const patch: Partial<ServiceItem> = {
      title: nextTitle,
      subtitle: `${built.slides.length} slides`,
      videoUrl: undefined,
      videoFileName: undefined,
      slides: built.slides,
    };
    dispatch({ type: 'UPDATE_ITEM', itemId: item.id, patch });
    setChurchLibrary(recordItemInLibrary({ ...item, ...patch, title: built.title }));
    dispatch({ type: 'PREVIEW_SLIDE', itemId: item.id, slideIndex: 0 });
    setHymnDraftTitle('');
    setHymnDraftLyrics('');
    setShowHymnLyricsComposer(false);
  };

  const handleClearHymnLyrics = (item: ServiceItem) => {
    const baseLabel =
      item.id === 'svc-hymn-1'
        ? 'Hymn 1'
        : item.id === 'svc-hymn-2'
          ? 'Hymn 2'
          : item.id === 'svc-hymn-3'
            ? 'Hymn 3'
            : item.title;
    dispatch({
      type: 'UPDATE_ITEM',
      itemId: item.id,
      patch: {
        title: baseLabel,
        subtitle: 'Pick from Baptist Hymnal, import Word/PDF/PPT, or type lyrics',
        keySignature: undefined,
        author: undefined,
        videoUrl: undefined,
        videoFileName: undefined,
        slides: [],
      },
    });
    setShowHymnLyricsComposer(false);
  };

  const handleImportPpt = async (item: ServiceItem) => {
    setImportError(null);
    setIsImportingPpt(true);
    try {
      const imported = await sanctuaryBridge.importPptFile();
      if (!imported) return;
      const newSlides: Slide[] = imported.slides.map((s, idx) => ({
        id: `${item.id}-ppt-${Date.now()}-${idx}`,
        label: s.label,
        heading: s.heading,
        lines: s.lines,
        stageNotes: s.stageNotes,
        imageUrl: s.imageUrl,
      }));
      if (item.type === 'choir' && newSlides.length > 0) {
        const cleanSongTitle =
          extractCleanSongTitleFromFilename(imported.fileName) || imported.fileName;
        const last = newSlides[newSlides.length - 1];
        if (!last.isTitleSlide) {
          newSlides.push({
            id: `${item.id}-ppt-end-title-${Date.now()}`,
            label: 'End Title',
            isTitleSlide: true,
            heading: cleanSongTitle,
            lines: [],
            elements: { showDivider: true, icon: 'crown', iconPosition: 'top' },
          });
        }
      }
      const modeDesc =
        imported.mode === 'images'
          ? `${newSlides.length} PowerPoint slide images`
          : `${newSlides.length} slides extracted from .pptx`;
      const nextTitle =
        item.type === 'choir' && !/^choir\s*:/i.test(imported.fileName)
          ? `Choir: ${imported.fileName}`
          : imported.fileName;
      const patch: Partial<ServiceItem> = {
        title: nextTitle,
        subtitle:
          item.type === 'choir' && item.choirVideoFileName
            ? `TV: ${modeDesc} · Monitor: ${item.choirVideoFileName}`
            : `PPT: ${modeDesc}`,
        videoUrl: undefined,
        videoFileName: undefined,
        slides: newSlides,
      };
      dispatch({
        type: 'UPDATE_ITEM',
        itemId: item.id,
        patch,
      });
      setChurchLibrary(recordItemInLibrary({ ...item, ...patch }));
      dispatch({ type: 'PREVIEW_SLIDE', itemId: item.id, slideIndex: 0 });
      setShowChoirLyricsComposer(false);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Failed to import PowerPoint presentation.'
      );
    } finally {
      setIsImportingPpt(false);
    }
  };

  const getAssignedLabel = (role: 'tv' | 'monitor'): string => {
    if (displayStatus.assignments.windowedPreview) {
      return 'Windowed Preview';
    }
    const targetId =
      role === 'tv'
        ? displayStatus.assignments.tvDisplayId
        : displayStatus.assignments.monitorDisplayId;
    const found = displayStatus.displays.find((d) => d.id === targetId);
    if (!found) return 'Unassigned (Preview Window)';
    return `Display ${found.index} · ${found.bounds.width}×${found.bounds.height}`;
  };

  const isSelectedProgramCardLiveTv = Boolean(
    selectedProgramCard && state.liveTv?.itemId === makeProgramItemId(selectedProgramCard.id)
  );
  const isSelectedProgramCardLiveMon = Boolean(
    selectedProgramCard &&
      state.mode === 'separate' &&
      state.liveMonitor?.itemId === makeProgramItemId(selectedProgramCard.id)
  );

  return (
    <div className="operator-shell">
      {/* TOP BAR */}
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand-mark">
            <SanctuaryBrandLogo theme={uiTheme} size={28} />
            <span className="brand-name">SANCTUARY</span>
            <span className="operator-role-pill" title="This laptop window is your private Operator Control screen">
              <Laptop size={11} />
              <span>Laptop</span>
            </span>
          </div>

          <button
            type="button"
            className={`topbar-pill ${showProgramSidebar ? 'topbar-pill--active' : ''}`}
            onClick={() => setShowProgramSidebar((prev) => !prev)}
            title="Show or hide the Church Program order of worship sidebar"
          >
            <ListChecks size={14} />
            <span>Program</span>
          </button>

          <button
            type="button"
            className={`topbar-pill ${state.activeServiceId ? 'topbar-pill--service-active' : ''}`}
            onClick={() => setShowServicesModal(true)}
            title="Save this service for a specific Sunday (e.g. Dec 27), open another saved week, or return to the clean template"
          >
            <Calendar size={14} />
            <span>
              {state.activeServiceDate
                ? formatShortDateChip(state.activeServiceDate)
                : 'Services'}
            </span>
          </button>

          {state.activeServiceId && (
            <button
              type="button"
              className={`topbar-pill topbar-pill--save ${quickSaveFlash ? 'topbar-pill--saved' : ''}`}
              onClick={handleUpdateActiveService}
              title={`Save latest changes to ${state.activeServiceName ?? 'current Sunday'}`}
            >
              {quickSaveFlash ? <Check size={13} /> : <Save size={13} />}
              <span>{quickSaveFlash ? 'Saved' : 'Save'}</span>
            </button>
          )}

          <div className={`search-wrap ${searchFocused || searchQuery ? 'search-wrap--focused' : ''}`}>
            <Search size={14} className="search-icon" />
            <input
              ref={searchInputRef}
              type="text"
              className="search-input"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (quickBibleError) setQuickBibleError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchResults?.parsedBibleRef) {
                  e.preventDefault();
                  void handleQuickAddBible(searchResults.parsedBibleRef, 'kjv', false);
                }
              }}
              placeholder={
                searchFocused
                  ? 'Type verse (e.g. John 3:16) or search...'
                  : 'Search...'
              }
              aria-label="Search Scripture or service items"
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear"
                onClick={() => {
                  setSearchQuery('');
                  setQuickBibleError(null);
                }}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}

            {searchResults && (
              <div className="search-dropdown">
                {searchResults.parsedBibleRef && (() => {
                  const ref = searchResults.parsedBibleRef!;
                  const refLabel = formatReferenceLabel(ref);
                  const expectedCount =
                    ref.startVerse !== undefined && ref.endVerse !== undefined
                      ? ref.endVerse - ref.startVerse + 1
                      : null;
                  const slideCountHint =
                    expectedCount !== null
                      ? `${expectedCount} slide${expectedCount === 1 ? '' : 's'} (1 verse/page)`
                      : '1 verse per slide/page';

                  return (
                    <div className="search-group">
                      <div className="search-group-title">
                        Instant Bible Slides — Press Enter to Auto-Add ({slideCountHint})
                      </div>
                      {quickBibleError && (
                        <div className="search-empty" style={{ color: '#fca5a5', padding: '6px 10px' }}>
                          {quickBibleError}
                        </div>
                      )}
                      <button
                        type="button"
                        className="search-result-row"
                        onClick={() => void handleQuickAddBible(ref, 'kjv', false)}
                      >
                        <span className="search-result-badge">+ KJV</span>
                        <span className="search-result-main">
                          <strong>Add {refLabel} (KJV)</strong>
                          <small>
                            Auto-create {slideCountHint} in Service Order
                          </small>
                        </span>
                        <span className="search-result-hint">Enter ↵</span>
                      </button>

                      <button
                        type="button"
                        className="search-result-row"
                        onClick={() => void handleQuickAddBible(ref, 'kjv', true)}
                      >
                        <span className="search-result-badge">Live</span>
                        <span className="search-result-main">
                          <strong>Add &amp; Send Live: {refLabel} (KJV)</strong>
                          <small>
                            Creates {slideCountHint} and shows the first verse on TV now
                          </small>
                        </span>
                        <span className="search-result-hint">Live</span>
                      </button>

                      <button
                        type="button"
                        className="search-result-row"
                        onClick={() => void handleQuickAddBible(ref, 'esv', false)}
                      >
                        <span className="search-result-badge">+ ESV</span>
                        <span className="search-result-main">
                          <strong>Add {refLabel} (ESV)</strong>
                          <small>
                            English Standard Version (Offline) · {slideCountHint}
                          </small>
                        </span>
                      </button>

                      <button
                        type="button"
                        className="search-result-row"
                        onClick={() => void handleQuickAddBible(ref, 'niv', false)}
                      >
                        <span className="search-result-badge">+ NIV</span>
                        <span className="search-result-main">
                          <strong>Add {refLabel} (NIV)</strong>
                          <small>
                            New International Version (Offline) · {slideCountHint}
                          </small>
                        </span>
                      </button>

                      <button
                        type="button"
                        className="search-result-row"
                        onClick={() => void handleQuickAddBible(ref, 'hiligaynon', false)}
                      >
                        <span className="search-result-badge">+ HIL</span>
                        <span className="search-result-main">
                          <strong>Add {formatReferenceLabel(ref, 'hiligaynon')} (Hiligaynon)</strong>
                          <small>
                            Ang Pulong Sang Dios · {slideCountHint}
                          </small>
                        </span>
                      </button>

                      <button
                        type="button"
                        className="search-result-row"
                        onClick={() => {
                          setBibleModalState({ open: true, initialQuery: refLabel });
                          setSearchQuery('');
                          setQuickBibleError(null);
                        }}
                      >
                        <span className="search-result-badge">Bible</span>
                        <span className="search-result-main">
                          <strong>Open {refLabel} in Bible Studio</strong>
                          <small>
                            Switch to ESV, NIV, Side-by-Side, or grouped verses
                          </small>
                        </span>
                      </button>
                    </div>
                  );
                })()}

                {!searchResults.parsedBibleRef &&
                searchResults.programMatches.length === 0 &&
                searchResults.serviceMatches.length === 0 &&
                searchResults.libraryMatches.length === 0 &&
                searchResults.baptistHymnalMatches.length === 0 ? (
                  <div className="search-empty">No matching program parts, hymns, slides, or library items</div>
                ) : (
                  <>
                    {searchResults.programMatches.length > 0 && (
                      <div className="search-group">
                        <div className="search-group-title">Church Program</div>
                        {searchResults.programMatches.map((part) => (
                          <button
                            key={part.id}
                            type="button"
                            className="search-result-row"
                            onClick={() => {
                              dispatch({ type: 'SELECT_PROGRAM_PART', partId: part.id });
                              setSearchQuery('');
                            }}
                            onDoubleClick={() => {
                              dispatch({ type: 'GO_LIVE_PROGRAM_PART', partId: part.id });
                              setSearchQuery('');
                            }}
                          >
                            <span className="search-result-badge">Program</span>
                            <span className="search-result-main">
                              <strong>{part.name}</strong>
                              <small>{part.fallbackHeading}</small>
                            </span>
                            <span className="search-result-hint">Click preview · 2× live</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchResults.serviceMatches.length > 0 && (
                      <div className="search-group">
                        <div className="search-group-title">In This Service</div>
                        {searchResults.serviceMatches.map((m) => (
                          <button
                            key={`${m.item.id}-${m.slideIndex}`}
                            type="button"
                            className="search-result-row"
                            onClick={() => {
                              dispatch({
                                type: 'PREVIEW_SLIDE',
                                itemId: m.item.id,
                                slideIndex: m.slideIndex,
                              });
                              setSearchQuery('');
                            }}
                            onDoubleClick={() => {
                              dispatch({
                                type: 'GO_LIVE',
                                itemId: m.item.id,
                                slideIndex: m.slideIndex,
                              });
                              setSearchQuery('');
                            }}
                          >
                            <span className="search-result-badge">{m.item.slides[m.slideIndex].label}</span>
                            <span className="search-result-main">
                              <strong>{m.item.title}</strong>
                              <small>{m.snippet}</small>
                            </span>
                            <span className="search-result-hint">Click preview · 2× live</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchResults.baptistHymnalMatches.length > 0 && (
                      <div className="search-group">
                        <div className="search-group-title">
                          Baptist Hymnal ({baptistHymns.length} Public-Domain Hymns — Click to Add)
                        </div>
                        {searchResults.baptistHymnalMatches.map((hymn) => (
                          <button
                            key={hymn.id}
                            type="button"
                            className="search-result-row"
                            onClick={() => {
                              handleSelectBaptistHymn(hymn, {
                                repeatChorus: true,
                                goLive: false,
                                targetSlotId:
                                  selectedItem &&
                                  selectedItem.type === 'hymn' &&
                                  selectedItem.slides.length === 0
                                    ? selectedItem.id
                                    : undefined,
                              });
                              setSearchQuery('');
                            }}
                          >
                            <span className="search-result-badge">Hymnal</span>
                            <span className="search-result-main">
                              <strong>{hymn.title}</strong>
                              <small>
                                {hymn.verses.length}v{hymn.chorus ? '+C' : ''}
                                {hymn.author ? ` · ${hymn.author}` : ''}
                              </small>
                            </span>
                            <span className="search-result-hint">
                              {selectedItem &&
                              selectedItem.type === 'hymn' &&
                              selectedItem.slides.length === 0
                                ? `Use for ${selectedItem.title}`
                                : '+ Add'}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchResults.libraryMatches.length > 0 && (
                      <div className="search-group">
                        <div className="search-group-title">Your Church Library (Click to add)</div>
                        {searchResults.libraryMatches.map((libItem) => (
                          <button
                            key={libItem.id}
                            type="button"
                            className="search-result-row"
                            onClick={() => {
                              dispatch({ type: 'ADD_ITEM', item: libItem, selectImmediately: true });
                              setSearchQuery('');
                            }}
                          >
                            <span className="search-result-badge">+ Add</span>
                            <span className="search-result-main">
                              <strong>{libItem.title}</strong>
                              <small>{libItem.subtitle}</small>
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="topbar-right">
          <LiveClock className="topbar-clock" />

          {/* Visual Theme Studio Button */}
          <button
            type="button"
            className="topbar-pill topbar-pill--theme"
            onClick={() => setThemePickerTarget({ kind: 'service' })}
            title={`Theme: ${activeTheme.name} — Open Worship Theme Studio`}
          >
            <span
              className="theme-swatch-dot"
              style={{ background: activeTheme.previewSwatch }}
            />
            <Palette size={13} />
            <span className="topbar-pill-truncate">{activeTheme.name}</span>
          </button>

          <button
            type="button"
            className="topbar-pill"
            onClick={() => setShowViewerAdjust(true)}
            title="Adjust text size, position, dimming, and margins on the congregation screen"
          >
            <SlidersHorizontal size={13} />
            <span>Adjust</span>
          </button>

          <button
            type="button"
            className={`topbar-pill ${
              countdown.active || announcementLoop.active || stageAlert?.active
                ? 'topbar-pill--phone-active'
                : ''
            }`}
            onClick={() => setChurchToolsModal({ open: true, tab: 'countdown' })}
            title="Pre-Service Countdown Timer, Announcements Loop, Monitor Stage Alert & Livestream Lower-Third"
          >
            <Radio size={13} />
            <span>
              {countdown.active
                ? 'Countdown'
                : announcementLoop.active
                  ? 'Looping'
                  : stageAlert?.active
                    ? 'Alert ON'
                    : 'Tools'}
            </span>
          </button>

          <button
            type="button"
            className={`topbar-pill ${
              remoteStatus?.running ? 'topbar-pill--phone-active' : ''
            }`}
            onClick={() => setShowPhoneRemote(true)}
            title="Connect a phone via USB Cable, Hotspot, or Wi-Fi to control Sanctuary remotely"
          >
            <Smartphone size={13} />
            <span>
              {remoteStatus?.running && remoteStatus.connectedClients > 0
                ? `Phone (${remoteStatus.connectedClients})`
                : 'Phone'}
            </span>
          </button>

          <button
            type="button"
            className={`topbar-pill ${uiTheme === 'pink' ? 'topbar-pill--pink-mode' : ''}`}
            onClick={() =>
              setUiTheme((prev) =>
                prev === 'dark' ? 'light' : prev === 'light' ? 'pink' : 'dark'
              )
            }
            title={
              uiTheme === 'dark'
                ? 'Operator Theme: Dark — click for Light Mode (does not affect TV slides)'
                : uiTheme === 'light'
                  ? 'Operator Theme: Light — click for Pink Pastel Mode (does not affect TV slides)'
                  : 'Operator Theme: Pink Pastel — click for Dark Mode (does not affect TV slides)'
            }
            aria-label="Switch Operator Console Theme (Dark, Light, Pink Pastel)"
          >
            {uiTheme === 'dark' ? (
              <Moon size={13} />
            ) : uiTheme === 'light' ? (
              <Sun size={13} />
            ) : (
              <Sparkles size={13} />
            )}
            <span>{uiTheme === 'dark' ? 'Dark' : uiTheme === 'light' ? 'Light' : 'Pink'}</span>
          </button>

          <button
            type="button"
            className="topbar-pill"
            onClick={() => setShowDisplaySettings(true)}
            title="Configure TV, Monitor, and Church Logo picture"
          >
            <Settings size={13} />
            <span>Screens ({displayStatus.displays.length})</span>
          </button>

          <div className="topbar-share-group">
            <button
              type="button"
              className={`topbar-pill ${screenShare.active ? 'topbar-pill--share-live' : ''}`}
              onClick={() => setShowScreenShareModal(true)}
              title={`Share a Chrome window, app, or screen onto the TV${
                shortcuts.enabled && shortcuts.screenShare ? ` (${shortcuts.screenShare})` : ''
              }`}
            >
              <MonitorUp size={13} />
              <span>{screenShare.active ? 'Sharing' : 'Share'}</span>
            </button>
            {screenShare.active && (
              <button
                type="button"
                className="topbar-pill topbar-pill--share-stop"
                onClick={() =>
                  setScreenShare((prev) => ({ ...prev, active: false, sourceId: null }))
                }
                title={`Stop sharing "${screenShare.sourceName}"`}
                aria-label="Stop screen sharing"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <button
            type="button"
            className={`go-live-btn ${anyOutputActive ? 'go-live-btn--active' : ''}`}
            onClick={() => void handleToggleOutputsLive()}
            aria-pressed={anyOutputActive}
            title={`Toggle presenting on TV and Choir Monitor${
              shortcuts.enabled && shortcuts.present ? ` (${shortcuts.present})` : ''
            }`}
          >
            <Radio size={14} />
            <span>{anyOutputActive ? 'Presenting' : 'Present'}</span>
            {shortcuts.enabled && shortcuts.present && <kbd>{shortcuts.present}</kbd>}
          </button>
        </div>
      </header>

      {/* MAIN WORKSPACE (Resizable columns: Church Program | Service Order | Slides | TV & Monitor) */}
      <main
        ref={workspaceRef}
        className={`workspace ${showProgramSidebar ? 'workspace--with-program' : ''}`}
        style={{
          gridTemplateColumns: showProgramSidebar
            ? `${panelLayout.programWidth}px 6px ${panelLayout.serviceWidth}px 6px minmax(260px, 1fr) 6px ${panelLayout.outputWidth}px`
            : `${panelLayout.serviceWidth}px 6px minmax(260px, 1fr) 6px ${panelLayout.outputWidth}px`,
        }}
      >
        {/* OPTIONAL LEFT SIDEBAR: CHURCH PROGRAM */}
        {showProgramSidebar && (
          <>
            <ProgramSidebar
              program={state.program}
              items={state.items}
              selectedProgramPartId={state.selectedProgramPartId}
              liveTv={state.liveTv}
              onSelectPart={(partId) => dispatch({ type: 'SELECT_PROGRAM_PART', partId })}
              onGoLivePart={(partId) => dispatch({ type: 'GO_LIVE_PROGRAM_PART', partId })}
              onEditPart={(part) => setProgramModalState({ open: true, part })}
              onInsertToServiceOrder={(part) => {
                const lower = part.name.toLowerCase();
                let itemType: ServiceItemType = 'program-card';
                let subtitle = part.fallbackSubtext || 'Inserted from Church Program';
                let slides: Slide[] = [];

                if (part.partType === 'hymn' || lower.includes('hymn') || lower.includes('praise')) {
                  itemType = 'hymn';
                  subtitle = 'Select from Baptist Hymnal, import, or enter lyrics';
                } else if (part.partType === 'special-number' || lower.includes('special')) {
                  itemType = 'hymn';
                  subtitle = part.leader
                    ? `Special Number · ${part.leader}`
                    : 'Special Number — add lyrics or attach music/video';
                } else if (
                  part.partType === 'scripture' ||
                  lower.includes('reading') ||
                  lower.includes('scripture')
                ) {
                  itemType = 'scripture';
                  subtitle = 'Choose passage from Bible · Leader & Congregation';
                } else if (part.partType === 'choir' || lower.includes('choir')) {
                  itemType = 'choir';
                  subtitle = 'TV: Add choir lyrics · Monitor: Attach choir video';
                } else if (
                  part.partType === 'sermon' ||
                  lower.includes('message') ||
                  lower.includes('sermon')
                ) {
                  itemType = 'sermon';
                  subtitle = 'Import PowerPoint, Word, or PDF, or create slides';
                } else if (part.partType === 'media' || lower.includes('video')) {
                  itemType = 'media';
                  subtitle = 'Attach a video or audio file when ready';
                } else {
                  slides = [
                    {
                      id: `prog-slide-${Date.now()}`,
                      label: part.name,
                      heading: part.fallbackHeading || part.name,
                      lines: part.fallbackSubtext ? [part.fallbackSubtext] : [],
                    },
                  ];
                }

                const newItem: ServiceItem = {
                  id: `svc-from-prog-${Date.now()}`,
                  title: part.name,
                  subtitle,
                  type: itemType,
                  author: part.leader,
                  slides,
                };
                dispatch({
                  type: 'ADD_ITEM',
                  item: newItem,
                  selectImmediately: true,
                  attachToProgramPartId: part.id,
                });
              }}
              onRemovePart={(partId) => dispatch({ type: 'REMOVE_PROGRAM_PART', partId })}
              onAddPart={() => setProgramModalState({ open: true, part: null })}
              onOpenBulletinMaker={() => setShowBulletinMaker(true)}
              onMovePart={(fromIndex, toIndex) =>
                dispatch({ type: 'MOVE_PROGRAM_PART', fromIndex, toIndex })
              }
              onCloseSidebar={() => setShowProgramSidebar(false)}
            />
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize Church Program panel"
              className={`workspace-resizer ${
                activeResizer === 'program' ? 'workspace-resizer--active' : ''
              }`}
              onPointerDown={(e) => startColumnResize('program', e)}
              onDoubleClick={() =>
                setPanelLayout((prev) => ({
                  ...prev,
                  programWidth: DEFAULT_PANEL_LAYOUT.programWidth,
                }))
              }
              title="Drag to stretch or compress Church Program · Double-click to reset"
            />
          </>
        )}

        {/* SERVICE ORDER */}
        <section className="panel panel--service" aria-label="Service Order">
          <div className="panel-header">
            <span className="panel-title">SERVICE ORDER</span>
            <span className="panel-count">{state.items.length} items</span>
          </div>

          <div className="service-list">
            {state.items.map((item, idx) => {
              const isSelected = !selectedProgramCard && item.id === selectedItem?.id;
              const isLiveTv = state.liveTv?.itemId === item.id;
              const isLiveMon =
                state.mode === 'separate' && state.liveMonitor?.itemId === item.id;

              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== idx) {
                      dispatch({ type: 'MOVE_ITEM', fromIndex: dragIndex, toIndex: idx });
                    }
                    setDragIndex(null);
                  }}
                  onDragEnd={() => setDragIndex(null)}
                  className={`service-item ${isSelected ? 'service-item--selected' : ''} ${
                    isLiveTv ? 'service-item--live' : ''
                  }`}
                  onClick={() => dispatch({ type: 'SELECT_ITEM', itemId: item.id })}
                  onDoubleClick={() =>
                    dispatch({ type: 'GO_LIVE', itemId: item.id, slideIndex: 0 })
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      dispatch({ type: 'GO_LIVE', itemId: item.id, slideIndex: 0 });
                    }
                  }}
                >
                  <span className="service-item-grip" aria-hidden="true">
                    <GripVertical size={13} />
                  </span>
                  <span className="service-item-num">{idx + 1}</span>
                  <span className="service-item-icon">{getItemTypeIcon(item.type)}</span>
                  <div className="service-item-body">
                    <div className="service-item-title">{item.title}</div>
                    {item.subtitle && <div className="service-item-sub">{item.subtitle}</div>}
                  </div>
                  <div className="service-item-badges">
                    {isLiveTv && <span className="live-dot-badge live-dot-badge--tv">TV</span>}
                    {isLiveMon && <span className="live-dot-badge live-dot-badge--mon">MON</span>}
                    <button
                      type="button"
                      className="row-remove-btn row-remove-btn--service"
                      onClick={(e) => {
                        e.stopPropagation();
                        dispatch({ type: 'REMOVE_ITEM', itemId: item.id });
                      }}
                      title={`Remove "${item.title}" from Service Order`}
                      aria-label={`Remove ${item.title}`}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="service-footer">
            <button
              type="button"
              className="btn btn--secondary btn--full"
              onClick={() => {
                setPendingAttachPartId(null);
                setShowAddModal(true);
              }}
            >
              <Plus size={15} />
              Add Item
            </button>
          </div>
        </section>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize Service Order panel"
          className={`workspace-resizer ${
            activeResizer === 'service' ? 'workspace-resizer--active' : ''
          }`}
          onPointerDown={(e) => startColumnResize('service', e)}
          onDoubleClick={() =>
            setPanelLayout((prev) => ({
              ...prev,
              serviceWidth: DEFAULT_PANEL_LAYOUT.serviceWidth,
            }))
          }
          title="Drag to stretch or compress Service Order · Double-click to reset"
        />

        {/* CENTER COLUMN: SLIDES OF SELECTED ITEM OR UNLINKED PROGRAM HOLDING CARD */}
        <section className="panel panel--slides" aria-label="Slides of Selected Item">
          <div className="slides-panel-scroll">
          <div className="panel-header panel-header--slides">
            <div className="slides-header-title">
              <span className="panel-title">
                {selectedProgramCard
                  ? selectedProgramCard.name.toUpperCase()
                  : selectedItem
                    ? selectedItem.title.toUpperCase()
                    : 'SLIDES'}
              </span>

              {selectedProgramCard && (
                <span className="meta-pill">Holding Words Card</span>
              )}

              {!selectedProgramCard && linkedProgramPartForSelectedItem && (
                <button
                  type="button"
                  className="meta-pill meta-pill--link"
                  onClick={() =>
                    setProgramModalState({
                      open: true,
                      part: linkedProgramPartForSelectedItem,
                    })
                  }
                  title="Linked to this Church Program part — click to change or unlink"
                >
                  <Link2 size={11} />
                  Program: {linkedProgramPartForSelectedItem.name}
                </button>
              )}

              {!selectedProgramCard && selectedItem && (
                <>
                  <button
                    type="button"
                    className="meta-pill meta-pill--theme"
                    onClick={() =>
                      setThemePickerTarget({
                        kind: 'item',
                        itemId: selectedItem.id,
                        title: selectedItem.title,
                        currentThemeId: selectedItem.themeId,
                      })
                    }
                    title="Choose a Pastel or Creative theme specifically for this song/item"
                  >
                    <span
                      className="theme-swatch-mini"
                      style={{
                        background:
                          THEME_BY_ID[selectedItem.themeId ?? state.themeId].previewSwatch,
                      }}
                    />
                    <span>
                      {selectedItem.themeId
                        ? THEME_BY_ID[selectedItem.themeId].name
                        : 'Item Theme'}
                    </span>
                  </button>

                  {!selectedItem.videoUrl && selectedItem.slides.length > 0 && (
                    <button
                      type="button"
                      className={`meta-pill meta-pill--edit ${
                        inlineEditMode ? 'meta-pill--edit-active' : ''
                      }`}
                      onClick={() => setInlineEditMode((prev) => !prev)}
                      title="Enlarge and edit slides right here between Service Order and TV"
                    >
                      <Pencil size={11} />
                      <span>{inlineEditMode ? 'Exit Edit' : 'Edit Slides'}</span>
                    </button>
                  )}
                </>
              )}

              {state.mode === 'separate' && state.separateTarget !== 'both' && (
                <span className="meta-pill meta-pill--target">
                  {state.separateTarget === 'tv' ? 'TV Only' : 'Monitor Only'}
                </span>
              )}
            </div>
          </div>

          {/* CENTER CONTENT: UNLINKED PROGRAM HOLDING CARD OR INLINE ENLARGED EDITOR OR SLIDES GRID */}
          {selectedProgramCard ? (
            <div className="program-card-workspace">
              <div className="program-card-banner">
                <div className="program-card-banner-text">
                  <strong>No slides attached to “{selectedProgramCard.name}” yet.</strong>
                  <span>
                    Send these holding words live as-is (styled like your church logo), edit the
                    words below, or attach a prepared hymn/slide item.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--live-send"
                  onClick={() =>
                    dispatch({
                      type: 'GO_LIVE_PROGRAM_PART',
                      partId: selectedProgramCard.id,
                    })
                  }
                  title="Send this program title card live (Enter)"
                >
                  Live
                </button>
              </div>

              {/* Large interactive preview card */}
              <div
                className={`program-holding-stage-card ${
                  isSelectedProgramCardLiveTv ? 'program-holding-stage-card--live-tv' : ''
                } ${
                  isSelectedProgramCardLiveMon && !isSelectedProgramCardLiveTv
                    ? 'program-holding-stage-card--live-mon'
                    : ''
                }`}
                onDoubleClick={() =>
                  dispatch({
                    type: 'GO_LIVE_PROGRAM_PART',
                    partId: selectedProgramCard.id,
                  })
                }
                title="Double-click to send live"
              >
                <div className="slide-card-head">
                  <span className="slide-card-label">
                    {selectedProgramCard.name} · Holding Words Preview
                  </span>
                  <div className="slide-card-tags">
                    {isSelectedProgramCardLiveTv && <span className="tag-live-tv">LIVE TV</span>}
                    {isSelectedProgramCardLiveMon && <span className="tag-live-mon">LIVE MON</span>}
                    {!isSelectedProgramCardLiveTv && !isSelectedProgramCardLiveMon && (
                      <span className="tag-preview">READY</span>
                    )}
                  </div>
                </div>

                <div
                  className="program-holding-preview-box"
                  style={{
                    background:
                      THEME_BY_ID[selectedProgramCard.themeId ?? state.themeId].backgroundCss,
                    color: THEME_BY_ID[selectedProgramCard.themeId ?? state.themeId].textColor,
                  }}
                >
                  <ThemeMotif
                    theme={THEME_BY_ID[selectedProgramCard.themeId ?? state.themeId]}
                    subtleMotion={state.subtleMotion}
                  />
                  {state.logoImageUrl && state.useLogoOnProgramCards ? (
                    <img
                      src={state.logoImageUrl}
                      alt={state.churchName}
                      className="program-holding-logo-img"
                    />
                  ) : (
                    <svg width="28" height="36" viewBox="0 0 80 100" fill="none" aria-hidden="true">
                      <line
                        x1="40"
                        y1="8"
                        x2="40"
                        y2="92"
                        stroke={
                          THEME_BY_ID[selectedProgramCard.themeId ?? state.themeId].accentColor
                        }
                        strokeWidth="6.5"
                        strokeLinecap="round"
                      />
                      <line
                        x1="14"
                        y1="34"
                        x2="66"
                        y2="34"
                        stroke={
                          THEME_BY_ID[selectedProgramCard.themeId ?? state.themeId].accentColor
                        }
                        strokeWidth="6.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                  <div className="program-holding-preview-heading">
                    {selectedProgramCard.fallbackHeading || selectedProgramCard.name}
                  </div>
                  {selectedProgramCard.fallbackSubtext && (
                    <div
                      className="program-holding-preview-sub"
                      style={{
                        color:
                          THEME_BY_ID[selectedProgramCard.themeId ?? state.themeId]
                            .mutedTextColor,
                      }}
                    >
                      {selectedProgramCard.fallbackSubtext}
                    </div>
                  )}
                  <div
                    className="program-holding-preview-church"
                    style={{
                      color:
                        THEME_BY_ID[selectedProgramCard.themeId ?? state.themeId].accentColor,
                    }}
                  >
                    {state.churchName}
                  </div>
                </div>
              </div>

              {/* Inline quick-edit words & attach slides */}
              <div className="program-inline-editor">
                <div className="program-inline-grid">
                  <label className="field">
                    <span className="field-label">Screen Title Words (edits live)</span>
                    <input
                      type="text"
                      className="text-input"
                      value={selectedProgramCard.fallbackHeading}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_PROGRAM_PART',
                          partId: selectedProgramCard.id,
                          patch: { fallbackHeading: e.target.value },
                        })
                      }
                      placeholder="e.g. Silent Meditation"
                    />
                  </label>

                  <label className="field">
                    <span className="field-label">Attach Prepared Item (optional)</span>
                    <div className="attach-row">
                      <select
                        className="select-input"
                        value={selectedProgramCard.linkedItemId ?? ''}
                        onChange={(e) =>
                          dispatch({
                            type: 'UPDATE_PROGRAM_PART',
                            partId: selectedProgramCard.id,
                            patch: { linkedItemId: e.target.value || null },
                          })
                        }
                      >
                        <option value="">None — keep holding words</option>
                        {state.items.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.title} ({item.slides.length} slides)
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => {
                          setPendingAttachPartId(selectedProgramCard.id);
                          setShowAddModal(true);
                        }}
                        title="Create new hymn or slides and attach to this program part"
                      >
                        <Plus size={13} />
                        New
                      </button>
                    </div>
                  </label>
                </div>

                <label className="field">
                  <span className="field-label">Subtitle / Scripture Words (optional)</span>
                  <input
                    type="text"
                    className="text-input"
                    value={selectedProgramCard.fallbackSubtext ?? ''}
                    onChange={(e) =>
                      dispatch({
                        type: 'UPDATE_PROGRAM_PART',
                        partId: selectedProgramCard.id,
                        patch: { fallbackSubtext: e.target.value },
                      })
                    }
                    placeholder="e.g. “Be still, and know that I am God.” — Psalm 46:10"
                  />
                </label>

                <div className="program-inline-actions">
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() =>
                      setThemePickerTarget({
                        kind: 'program',
                        partId: selectedProgramCard.id,
                        name: selectedProgramCard.name,
                        currentThemeId: selectedProgramCard.themeId,
                      })
                    }
                  >
                    <span
                      className="theme-swatch-mini"
                      style={{
                        background:
                          THEME_BY_ID[selectedProgramCard.themeId ?? state.themeId]
                            .previewSwatch,
                      }}
                    />
                    Card Theme:{' '}
                    {selectedProgramCard.themeId
                      ? THEME_BY_ID[selectedProgramCard.themeId].name
                      : 'Service Default'}
                  </button>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() =>
                      setProgramModalState({ open: true, part: selectedProgramCard })
                    }
                  >
                    <Pencil size={13} />
                    Full Part Settings
                  </button>
                </div>
              </div>
            </div>
          ) : inlineEditMode && selectedItem && !selectedItem.videoUrl ? (
            <InlineSlideDesigner
              item={selectedItem}
              activeSlideIndex={state.previewSlideIndex}
              themeId={state.themeId}
              subtleMotion={state.subtleMotion}
              churchName={state.churchName}
              logoImageUrl={state.logoImageUrl}
              logoDisplayMode={state.logoDisplayMode}
              useLogoOnProgramCards={state.useLogoOnProgramCards}
              viewerAdjust={state.viewerAdjust}
              onSelectSlideIndex={(idx) =>
                dispatch({
                  type: 'PREVIEW_SLIDE',
                  itemId: selectedItem.id,
                  slideIndex: idx,
                })
              }
              onUpdateSlide={(slideIndex, patch) =>
                dispatch({
                  type: 'UPDATE_SLIDE',
                  itemId: selectedItem.id,
                  slideIndex,
                  patch,
                })
              }
              onUpdateAllSlidesStyle={(stylePatch) =>
                dispatch({
                  type: 'UPDATE_ALL_SLIDES_STYLE',
                  itemId: selectedItem.id,
                  stylePatch,
                })
              }
              onApplyStyleToAll={(style, elements, slideThemeId) =>
                dispatch({
                  type: 'APPLY_STYLE_TO_ALL_SLIDES',
                  itemId: selectedItem.id,
                  style,
                  elements,
                  themeId: slideThemeId,
                })
              }
              onAddSlide={(slide, afterIndex) =>
                dispatch({
                  type: 'ADD_SLIDE_TO_ITEM',
                  itemId: selectedItem.id,
                  slide,
                  afterIndex,
                })
              }
              onDeleteSlide={(slideIndex) =>
                dispatch({
                  type: 'DELETE_SLIDE_FROM_ITEM',
                  itemId: selectedItem.id,
                  slideIndex,
                })
              }
              onMoveSlide={(fromIndex, toIndex) =>
                dispatch({
                  type: 'MOVE_SLIDE_IN_ITEM',
                  itemId: selectedItem.id,
                  fromIndex,
                  toIndex,
                })
              }
              onOpenSlideThemePicker={(slideIndex) => {
                const targetSlide = selectedItem.slides[slideIndex];
                if (!targetSlide) return;
                setThemePickerTarget({
                  kind: 'slide',
                  itemId: selectedItem.id,
                  slideIndex,
                  label: `${selectedItem.title} · ${targetSlide.label}`,
                  currentThemeId: targetSlide.themeId,
                });
              }}
              onOpenTemplatesGallery={() =>
                setPptTemplatesModal({
                  open: true,
                  targetItem: { id: selectedItem.id, title: selectedItem.title },
                })
              }
              onSwitchBibleConfig={
                selectedItem.type === 'scripture'
                  ? (cfg) => handleSwitchItemBibleConfig(selectedItem, cfg)
                  : undefined
              }
              onReplaceSlides={(slides) =>
                dispatch({
                  type: 'UPDATE_ITEM',
                  itemId: selectedItem.id,
                  patch: { slides },
                })
              }
              onSendCurrentLive={(slideIndex) =>
                dispatch({
                  type: 'GO_LIVE',
                  itemId: selectedItem.id,
                  slideIndex,
                })
              }
              onClose={() => setInlineEditMode(false)}
            />
          ) : (
            <>
              {/* Quick part jump pills + Media/PPT/Lyrics attachment bar */}
              {selectedItem && (
                <>
                  {(selectedItem.type === 'media' ||
                    selectedItem.type === 'hymn' ||
                    selectedItem.type === 'choir' ||
                    selectedItem.type === 'scripture' ||
                    (selectedItem.type === 'sermon' && selectedItem.slides.length > 0) ||
                    selectedItem.type === 'welcome') && (
                    <div className="media-prep-bar">
                      {selectedItem.type === 'scripture' ? (
                        (() => {
                          const isResponsiveItem =
                            selectedItem.id === 'svc-responsive-reading' ||
                            /responsive\s+reading/i.test(selectedItem.title);
                          const hasReaderRoles = selectedItem.slides.some((s) => Boolean(s.readerRole));
                          const lastSlide = selectedItem.slides[selectedItem.slides.length - 1];
                          const lastIsAll = lastSlide?.readerRole === 'all';
                          return (
                            <>
                              <div className="media-prep-status">
                                <BookOpen size={14} className="media-prep-icon" />
                                <span>
                                  {selectedItem.slides.length > 0 ? (
                                    <>
                                      <strong>{selectedItem.title}</strong> ({selectedItem.slides.length}{' '}
                                      {selectedItem.slides.length === 1 ? 'slide' : 'slides'})
                                    </>
                                  ) : (
                                    <>
                                      <strong>
                                        {isResponsiveItem ? 'Responsive Reading' : selectedItem.title}:
                                      </strong>{' '}
                                      Choose a passage from the built-in Bible (with optional Leader /
                                      Congregation / All Together cues).
                                    </>
                                  )}
                                </span>
                              </div>
                              <div className="media-prep-actions">
                                <button
                                  type="button"
                                  className="btn btn--primary btn--sm"
                                  onClick={() =>
                                    setBibleModalState({
                                      open: true,
                                      initialQuery: '',
                                      targetSlot: {
                                        id: selectedItem.id,
                                        label: getSlotTitlePrefix(selectedItem.id) ?? selectedItem.title,
                                      },
                                      defaultResponsiveReading: isResponsiveItem || hasReaderRoles,
                                    })
                                  }
                                >
                                  <BookOpen size={13} />
                                  {selectedItem.slides.length > 0
                                    ? 'Change Bible Passage'
                                    : 'Choose from Bible'}
                                </button>
                                {selectedItem.slides.length > 0 && (
                                  <>
                                    <label
                                      className="responsive-toggle-check"
                                      title="Toggle Leader & Congregation reading cues on or off for all slides"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={hasReaderRoles}
                                        onChange={(e) => {
                                          const enabled = e.target.checked;
                                          const nextSlides = selectedItem.slides.map((s, i) => {
                                            if (!enabled) return { ...s, readerRole: undefined };
                                            const isLast =
                                              selectedItem.slides.length > 1 &&
                                              i === selectedItem.slides.length - 1;
                                            return {
                                              ...s,
                                              readerRole: (isLast
                                                ? 'all'
                                                : i % 2 === 0
                                                  ? 'leader'
                                                  : 'congregation') as ReaderRole,
                                            };
                                          });
                                          dispatch({
                                            type: 'UPDATE_ITEM',
                                            itemId: selectedItem.id,
                                            patch: { slides: nextSlides },
                                          });
                                        }}
                                      />
                                      <span>Leader / Congregation</span>
                                    </label>
                                    {hasReaderRoles && selectedItem.slides.length > 1 && (
                                      <label
                                        className="responsive-toggle-check"
                                        title="Mark the final slide as All Together (uncheck for normal Leader / Congregation)"
                                      >
                                        <input
                                          type="checkbox"
                                          checked={lastIsAll}
                                          onChange={(e) => {
                                            const checked = e.target.checked;
                                            const lastIdx = selectedItem.slides.length - 1;
                                            const nextSlides = selectedItem.slides.map((s, i) =>
                                              i === lastIdx
                                                ? {
                                                    ...s,
                                                    readerRole: (checked
                                                      ? 'all'
                                                      : lastIdx % 2 === 0
                                                        ? 'leader'
                                                        : 'congregation') as ReaderRole,
                                                  }
                                                : s
                                            );
                                            dispatch({
                                              type: 'UPDATE_ITEM',
                                              itemId: selectedItem.id,
                                              patch: { slides: nextSlides },
                                            });
                                          }}
                                        />
                                        <span>Last: All Together</span>
                                      </label>
                                    )}
                                  </>
                                )}
                              </div>
                            </>
                          );
                        })()
                      ) : selectedItem.type === 'choir' ? (
                        <div className="choir-dual-prep-grid">
                          {/* Box 1: Desktop Monitor Video Upload */}
                          <div className="choir-prep-card choir-prep-card--monitor">
                            <div className="choir-prep-card-head">
                              <Monitor size={14} className="output-icon-mon" />
                              <span>DESKTOP MONITOR — CHOIR VIDEO (WITH NOTES)</span>
                            </div>

                            <div className="choir-prep-card-body">
                              {selectedItem.choirVideoUrl ? (
                                <VideoThumbnailPreview
                                  src={selectedItem.choirVideoUrl}
                                  fileName={selectedItem.choirVideoFileName}
                                  compact
                                />
                              ) : null}
                              <div className="choir-prep-card-text">
                                {selectedItem.choirVideoFileName ? (
                                  <>
                                    <strong>{selectedItem.choirVideoFileName}</strong>
                                    <small>Plays on the Desktop Monitor while TV shows lyrics</small>
                                  </>
                                ) : (
                                  <>
                                    <strong>No monitor video uploaded yet</strong>
                                    <small>Upload the choir video with musical notes (.mp4)</small>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="media-prep-actions">
                              <button
                                type="button"
                                className="btn btn--monitor-upload btn--sm"
                                onClick={() => void handleAttachVideo(selectedItem, 'choir')}
                              >
                                <Video size={13} />
                                {selectedItem.choirVideoFileName
                                  ? 'Change Monitor Video'
                                  : 'Upload Choir Monitor Video (.mp4)'}
                              </button>
                              {selectedItem.choirVideoUrl && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn--secondary btn--sm"
                                    onClick={() => setShowChoirCueScrubber((prev) => !prev)}
                                    title="Privately scrub and cue the Choir Monitor Video start position"
                                  >
                                    {showChoirCueScrubber ? 'Hide Cue' : 'Cue / Scrub'}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn--secondary btn--sm"
                                    onClick={() =>
                                      dispatch({
                                        type: 'UPDATE_ITEM',
                                        itemId: selectedItem.id,
                                        patch: {
                                          choirVideoUrl: undefined,
                                          choirVideoFileName: undefined,
                                          choirVideoStartTime: undefined,
                                          subtitle:
                                            selectedItem.slides.length > 0
                                              ? `TV: ${selectedItem.slides.length} slides · Monitor: Choir Video`
                                              : 'TV: Add lyrics (.docx, .pdf, .pptx, .txt, or type) · Monitor: Choir Video',
                                        },
                                      })
                                    }
                                  >
                                    Remove
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Box 2: TV Congregation Lyrics (shown once slides exist; empty state uses the builder card below) */}
                          {selectedItem.slides.length > 0 && (
                            <div className="choir-prep-card choir-prep-card--tv">
                            <div className="choir-prep-card-head">
                              <Tv size={14} className="output-icon-tv" />
                              <span>
                                TV SCREEN — CONGREGATION LYRICS (
                                {selectedItem.slides.length > 0
                                  ? `${selectedItem.slides.length} SLIDES`
                                  : 'NO SONG YET'}
                                )
                              </span>
                            </div>

                            <div className="choir-prep-card-text">
                              {selectedItem.slides.length > 0 ? (
                                <>
                                  <strong>{selectedItem.title}</strong>
                                  <small>
                                    {state.choirClickerEnabled
                                      ? 'Clicker Active: clicker & Next advance TV lyrics while Choir video & music keep playing.'
                                      : 'Synced to congregation TV · Use Clicker (K) in the bottom bar to advance lyrics while Choir video & music play continuously.'}
                                  </small>
                                </>
                              ) : (
                                <>
                                  <strong>No choir song added yet</strong>
                                  <small>
                                    Import Word (.docx/.doc), PDF, PPT, or TXT — or type lyrics below to auto-build slides
                                  </small>
                                </>
                              )}
                            </div>

                            <div className="media-prep-actions">
                              <button
                                type="button"
                                className="btn btn--primary btn--sm"
                                onClick={() => void handleImportDocument(selectedItem)}
                                disabled={isImportingDoc}
                                title="Import Word (.docx/.doc), PDF (.pdf), or Text (.txt) — Sanctuary automatically creates the congregation slides"
                              >
                                <Upload size={13} />
                                {isImportingDoc ? 'Building Slides...' : 'Word / PDF / TXT'}
                              </button>
                              <button
                                type="button"
                                className="btn btn--secondary btn--sm"
                                onClick={() => void handleImportPpt(selectedItem)}
                                disabled={isImportingPpt}
                              >
                                <Presentation size={13} />
                                {isImportingPpt ? 'Importing...' : 'Import PPT'}
                              </button>
                              <button
                                type="button"
                                className="btn btn--secondary btn--sm btn--ai"
                                onClick={() => setAiScannerTargetItemId(selectedItem.id)}
                                title="Upload a photo of the song — AI types clean Verse & Chorus slides"
                              >
                                <Sparkles size={13} />
                                Scan Photo
                              </button>
                              {selectedItem.slides.length > 0 && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn--secondary btn--sm"
                                    onClick={() => setShowChoirLyricsComposer((prev) => !prev)}
                                    title="Type or paste a new choir song to replace slides"
                                  >
                                    <FileText size={13} />
                                    {showChoirLyricsComposer ? 'Back to Slides' : 'Type New'}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn--secondary btn--sm"
                                    onClick={() => setInlineEditMode(true)}
                                  >
                                    <Pencil size={13} />
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn--secondary btn--sm"
                                    onClick={() => handleClearChoirLyrics(selectedItem)}
                                    title="Clear choir lyrics and return to empty builder"
                                  >
                                    <Trash2 size={12} />
                                    Clear
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                          )}
                        </div>
                      ) : selectedItem.type === 'sermon' || selectedItem.type === 'welcome' ? (
                        <>
                          <div className="media-prep-status">
                            <Presentation size={14} className="media-prep-icon" />
                            <span>
                              {selectedItem.slides.some((s) => Boolean(s.imageUrl)) ? (
                                <>
                                  <strong>PowerPoint Loaded:</strong> {selectedItem.title} (
                                  {selectedItem.slides.length} slides)
                                </>
                              ) : (
                                <>
                                  <strong>Presentation:</strong>{' '}
                                  {selectedItem.slides.length === 0
                                    ? 'No slides added yet — choose a template or import a PowerPoint, Word, or PDF file.'
                                    : `${selectedItem.slides.length} ${
                                        selectedItem.slides.length === 1 ? 'slide' : 'slides'
                                      } ready for projection.`}
                                </>
                              )}
                            </span>
                          </div>
                          <div className="media-prep-actions">
                            {selectedItem.type === 'sermon' && (
                              <button
                                type="button"
                                className="btn btn--primary btn--sm"
                                onClick={() => setSermonAssistantTargetItemId(selectedItem.id)}
                                title="Paste a bulleted outline or scan a photo of sermon notes offline to generate a creative PPT with suggested picture spots"
                              >
                                <Sparkles size={13} />
                                Sermon Outline Assistant
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn--secondary btn--sm"
                              onClick={() =>
                                setPptTemplatesModal({
                                  open: true,
                                  targetItem: { id: selectedItem.id, title: selectedItem.title },
                                })
                              }
                              title="Choose an offline Canva-style church PPT template deck"
                            >
                              <LayoutTemplate size={13} />
                              PPT Templates
                            </button>
                            {selectedItem.slides.length > 0 && (
                              <button
                                type="button"
                                className="btn btn--secondary btn--sm"
                                onClick={() => setInlineEditMode(true)}
                                title="Enlarge and edit slides privately right here"
                              >
                                <Pencil size={13} />
                                Edit Slides
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn--secondary btn--sm"
                              onClick={() => void handleImportDocument(selectedItem)}
                              disabled={isImportingDoc}
                              title="Import Word (.docx/.doc), PDF (.pdf), or Text (.txt) and auto-create slides"
                            >
                              <Upload size={13} />
                              {isImportingDoc ? 'Building...' : 'Word / PDF / TXT'}
                            </button>
                            <button
                              type="button"
                              className="btn btn--secondary btn--sm"
                              onClick={() => void handleImportPpt(selectedItem)}
                              disabled={isImportingPpt}
                              title="Import slides from a PowerPoint (.pptx or .ppt) file"
                            >
                              <Presentation size={13} />
                              {isImportingPpt
                                ? 'Converting PowerPoint...'
                                : 'Import PowerPoint (.pptx / .ppt)'}
                            </button>
                            {selectedItem.slides.length > 0 && (
                              <button
                                type="button"
                                className="btn btn--secondary btn--sm"
                                onClick={() =>
                                  dispatch({
                                    type: 'UPDATE_ITEM',
                                    itemId: selectedItem.id,
                                    patch: {
                                      title:
                                        selectedItem.id === 'svc-message'
                                          ? 'Message'
                                          : selectedItem.title,
                                      subtitle:
                                        'Import PowerPoint, Word, or PDF, or create slides',
                                      slides: [],
                                    },
                                  })
                                }
                                title="Clear slides and start fresh"
                              >
                                <Trash2 size={12} />
                                Clear
                              </button>
                            )}
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="media-prep-status">
                            <Video size={14} className="media-prep-icon" />
                            <span>
                              {selectedItem.videoFileName ? (
                                <>
                                  <strong>Attached Video:</strong> {selectedItem.videoFileName}{' '}
                                  (plays fullscreen when sent live)
                                </>
                              ) : selectedItem.slides.some((s) => Boolean(s.imageUrl)) ? (
                                <>
                                  <strong>PowerPoint Hymn:</strong> {selectedItem.title} (
                                  {selectedItem.slides.length} slides)
                                </>
                              ) : selectedItem.type === 'media' ? (
                                <>
                                  <strong>Media Slot:</strong> No video attached yet — select an MP4
                                  file before service.
                                </>
                              ) : selectedItem.slides.length === 0 ? (
                                <>
                                  <strong>Song Media:</strong> No slides added yet — select a hymn
                                  below, import a file, or attach a video.
                                </>
                              ) : (
                                <>
                                  <strong>Song Slides:</strong> {selectedItem.slides.length}{' '}
                                  {selectedItem.slides.length === 1 ? 'slide' : 'slides'} ready —
                                  edit, replace, or attach a video.
                                </>
                              )}
                            </span>
                          </div>
                          <div className="media-prep-actions">
                            <button
                              type="button"
                              className="btn btn--secondary btn--sm"
                              onClick={() => void handleAttachVideo(selectedItem, 'main')}
                            >
                              <Video size={13} />
                              {selectedItem.videoFileName ? 'Change Video' : 'Attach Video (.mp4)'}
                            </button>
                            {selectedItem.videoUrl && (
                              <button
                                type="button"
                                className="btn btn--secondary btn--sm"
                                onClick={() =>
                                  dispatch({
                                    type: 'UPDATE_ITEM',
                                    itemId: selectedItem.id,
                                    patch: {
                                      videoUrl: undefined,
                                      videoFileName: undefined,
                                    },
                                  })
                                }
                              >
                                Clear Video
                              </button>
                            )}
                            {(selectedItem.type === 'media' || Boolean(selectedItem.videoUrl)) && (
                              <button
                                type="button"
                                className="btn btn--live-send btn--sm"
                                style={{ marginLeft: 'auto' }}
                                onClick={() =>
                                  dispatch({
                                    type: 'GO_LIVE',
                                    itemId: selectedItem.id,
                                    slideIndex: 0,
                                  })
                                }
                                title="Send this video or opening card live to TV & Monitor now"
                              >
                                Live
                              </button>
                            )}
                            {selectedItem.type === 'hymn' && selectedItem.slides.length > 0 && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn--primary btn--sm"
                                  onClick={() =>
                                    setHymnalModalState({
                                      open: true,
                                      targetSlot: {
                                        id: selectedItem.id,
                                        label: getSlotTitlePrefix(selectedItem.id) ?? selectedItem.title,
                                      },
                                    })
                                  }
                                  title="Browse all 1,411 public-domain Baptist hymns A–Z or by worship category"
                                >
                                  <Music size={13} />
                                  Baptist Hymnal
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--secondary btn--sm btn--ai"
                                  onClick={() => setAiScannerTargetItemId(selectedItem.id)}
                                  title="Scan a hymnal photo offline or with AI to generate clean slides"
                                >
                                  <Sparkles size={13} />
                                  Scan Photo
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--secondary btn--sm"
                                  onClick={() => setInlineEditMode(true)}
                                  title="Open enlarged inline Canva-style Slide Designer"
                                >
                                  <Pencil size={13} />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--secondary btn--sm"
                                  onClick={() => void handleImportPpt(selectedItem)}
                                  disabled={isImportingPpt}
                                  title="Import an existing PowerPoint (.pptx or .ppt) hymn file"
                                >
                                  <Presentation size={13} />
                                  {isImportingPpt ? 'Importing...' : 'Import PPT'}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--secondary btn--sm"
                                  onClick={() => void handleImportDocument(selectedItem)}
                                  disabled={isImportingDoc}
                                  title="Import hymn lyrics from Word (.docx/.doc), PDF (.pdf), or Text (.txt) — Sanctuary automatically builds slides"
                                >
                                  <Upload size={13} />
                                  {isImportingDoc ? 'Building...' : 'Word / PDF / TXT'}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--secondary btn--sm"
                                  onClick={() => handleClearHymnLyrics(selectedItem)}
                                  title="Clear this hymn and pick another song"
                                >
                                  <Trash2 size={12} />
                                  Clear
                                </button>
                              </>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {selectedItem.type === 'choir' &&
                    selectedItem.choirVideoUrl &&
                    showChoirCueScrubber && (
                      <div className="choir-cue-drawer">
                        <VideoThumbnailPreview
                          src={selectedItem.choirVideoUrl}
                          fileName={selectedItem.choirVideoFileName}
                          startTime={selectedItem.choirVideoStartTime ?? 0}
                          isLive={
                            state.liveTv?.itemId === selectedItem.id && state.mode === 'choir'
                          }
                          onSetStartTime={(seconds) =>
                            dispatch({
                              type: 'UPDATE_ITEM',
                              itemId: selectedItem.id,
                              patch: { choirVideoStartTime: seconds },
                            })
                          }
                          onJumpLiveTo={(seconds) =>
                            dispatch({ type: 'SEEK_VIDEO', time: seconds })
                          }
                        />
                      </div>
                    )}

                  {importError && (
                    <div className="import-error-bar">
                      <span>{importError}</span>
                      <button
                        type="button"
                        className="icon-btn icon-btn--xs"
                        onClick={() => setImportError(null)}
                        aria-label="Dismiss error"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}

                  {selectedItem.slides.length > 0 &&
                    !showChoirLyricsComposer &&
                    !showHymnLyricsComposer && (
                    <div className="part-jump-bar">
                      {selectedItem.slides.map((slide, idx) => {
                        const isLive =
                          state.liveTv?.itemId === selectedItem.id && state.liveTv.slideIndex === idx;
                        const isPreviewed = state.previewSlideIndex === idx;
                        return (
                          <button
                            key={slide.id}
                            type="button"
                            className={`part-pill ${isPreviewed ? 'part-pill--preview' : ''} ${
                              isLive ? 'part-pill--live' : ''
                            }`}
                            onClick={() =>
                              dispatch({
                                type: 'PREVIEW_SLIDE',
                                itemId: selectedItem.id,
                                slideIndex: idx,
                              })
                            }
                            onDoubleClick={() =>
                              dispatch({
                                type: 'GO_LIVE',
                                itemId: selectedItem.id,
                                slideIndex: idx,
                              })
                            }
                            title="Single-click to preview, double-click to send live"
                          >
                            {slide.label}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        className="btn btn--live-send"
                        onClick={() => dispatch({ type: 'SEND_PREVIEW_LIVE' })}
                        title="Send the highlighted preview slide live (Enter)"
                      >
                        Live
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* Slide Thumbnail Grid (or Choir Empty Builder / Large Video Preview Card) */}
              <div className="slides-grid-scroll">
                {selectedItem ? (
                  selectedItem.type === 'choir' &&
                  (selectedItem.slides.length === 0 || showChoirLyricsComposer) ? (
                    <div className="choir-empty-builder">
                      <div className="choir-empty-builder-head">
                        <div>
                          <h3>Create Choir Slides for the Congregation TV</h3>
                          <p>
                            Upload a Word (.docx/.doc), PDF (.pdf), PowerPoint (.pptx/.ppt), or
                            Text (.txt) file — or type/paste the lyrics directly below and Sanctuary
                            will automatically create the Title slide and verse slides for you.
                          </p>
                        </div>
                        {selectedItem.slides.length > 0 && (
                          <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            onClick={() => setShowChoirLyricsComposer(false)}
                          >
                            Cancel
                          </button>
                        )}
                      </div>

                      <div className="choir-import-buttons-row">
                        <button
                          type="button"
                          className="btn btn--primary"
                          onClick={() => void handleImportDocument(selectedItem)}
                          disabled={isImportingDoc}
                        >
                          <Upload size={14} />
                          {isImportingDoc
                            ? 'Reading Document & Building Slides...'
                            : 'Import Word / PDF / TXT (.docx, .doc, .pdf, .txt)'}
                        </button>
                        <button
                          type="button"
                          className="btn btn--secondary"
                          onClick={() => void handleImportPpt(selectedItem)}
                          disabled={isImportingPpt}
                        >
                          <Presentation size={14} />
                          {isImportingPpt ? 'Converting PPT...' : 'Import PowerPoint (.pptx / .ppt)'}
                        </button>
                        <button
                          type="button"
                          className="btn btn--secondary btn--ai"
                          onClick={() => setAiScannerTargetItemId(selectedItem.id)}
                        >
                          <Sparkles size={14} />
                          Scan Song Photo (AI)
                        </button>
                      </div>

                      <div className="choir-builder-divider">
                        <span>OR TYPE / PASTE LYRICS DIRECTLY</span>
                      </div>

                      <div className="choir-direct-form">
                        <label className="field">
                          <span className="field-label">Choir Song Title</span>
                          <input
                            type="text"
                            className="text-input"
                            value={choirDraftTitle}
                            onChange={(e) => setChoirDraftTitle(e.target.value)}
                            placeholder="e.g. Goodness of God (optional — auto-detected from first line if blank)"
                          />
                        </label>

                        <label className="field">
                          <span className="field-label">
                            Song Lyrics (separate verses &amp; chorus with a blank line)
                          </span>
                          <textarea
                            className="textarea-input choir-lyrics-textarea"
                            rows={8}
                            value={choirDraftLyrics}
                            onChange={(e) => setChoirDraftLyrics(e.target.value)}
                            placeholder={
                              'Verse 1\nI love You, Lord\nFor Your mercy never fails me...\n\nChorus\nAll my life You have been faithful\nAll my life You have been so, so good...'
                            }
                          />
                        </label>

                        <div className="choir-direct-actions">
                          <label className="checkbox-row checkbox-row--compact">
                            <input
                              type="checkbox"
                              checked={choirRepeatChorus}
                              onChange={(e) => setChoirRepeatChorus(e.target.checked)}
                            />
                            <span>Automatically repeat Chorus after each Verse</span>
                          </label>

                          <button
                            type="button"
                            className="btn btn--primary"
                            disabled={!choirDraftLyrics.trim()}
                            onClick={() => handleBuildTypedChoirSlides(selectedItem)}
                          >
                            <Sparkles size={14} />
                            Auto-Create Congregation Slides
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : selectedItem.type === 'hymn' &&
                    !selectedItem.videoUrl &&
                    (selectedItem.slides.length === 0 || showHymnLyricsComposer) ? (
                    <div className="choir-empty-builder">
                      <div className="choir-empty-builder-head">
                        <div>
                          <h3>Choose a Song for {selectedItem.title}</h3>
                          <p>
                            Select a hymn from the offline <strong>Baptist Hymnal</strong> (
                            {baptistHymns.length > 0
                              ? `${baptistHymns.length.toLocaleString()} hymns`
                              : 'A–Z & categories'}
                            ), import a document or presentation, scan a hymnal photo, or enter
                            lyrics below.
                          </p>
                        </div>
                        {selectedItem.slides.length > 0 && (
                          <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            onClick={() => setShowHymnLyricsComposer(false)}
                          >
                            Cancel
                          </button>
                        )}
                      </div>

                      <div className="choir-import-buttons-row">
                        <button
                          type="button"
                          className="btn btn--primary"
                          onClick={() =>
                            setHymnalModalState({
                              open: true,
                              targetSlot: {
                                id: selectedItem.id,
                                label: getSlotTitlePrefix(selectedItem.id) ?? selectedItem.title,
                              },
                            })
                          }
                        >
                          <Music size={14} />
                          Browse Baptist Hymnal (A–Z &amp; Categories)
                        </button>
                        {selectedItem.id === 'svc-praise-god' && (
                          <button
                            type="button"
                            className="btn btn--secondary"
                            onClick={() => {
                              const dox = baptistHymns.find((h) =>
                                h.title.toLowerCase().startsWith('doxology')
                              );
                              if (dox) {
                                handleSelectBaptistHymn(dox, {
                                  repeatChorus: false,
                                  goLive: false,
                                  targetSlotId: selectedItem.id,
                                });
                              }
                            }}
                          >
                            <Sparkles size={14} />
                            Use Classic Doxology
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn--secondary"
                          onClick={() => void handleImportDocument(selectedItem)}
                          disabled={isImportingDoc}
                        >
                          <Upload size={14} />
                          {isImportingDoc ? 'Building Slides...' : 'Word / PDF / TXT'}
                        </button>
                        <button
                          type="button"
                          className="btn btn--secondary"
                          onClick={() => void handleImportPpt(selectedItem)}
                          disabled={isImportingPpt}
                        >
                          <Presentation size={14} />
                          {isImportingPpt ? 'Converting PPT...' : 'Import PPT'}
                        </button>
                        <button
                          type="button"
                          className="btn btn--secondary btn--ai"
                          onClick={() => setAiScannerTargetItemId(selectedItem.id)}
                        >
                          <Sparkles size={14} />
                          Scan Photo (AI)
                        </button>
                      </div>

                      <div className="choir-builder-divider">
                        <span>OR TYPE / PASTE LYRICS DIRECTLY</span>
                      </div>

                      <div className="choir-direct-form">
                        <label className="field">
                          <span className="field-label">Song Title</span>
                          <input
                            type="text"
                            className="text-input"
                            value={hymnDraftTitle}
                            onChange={(e) => setHymnDraftTitle(e.target.value)}
                            placeholder="e.g. Blessed Assurance (optional — auto-detected from first line if blank)"
                          />
                        </label>

                        <label className="field">
                          <span className="field-label">
                            Song Lyrics (separate verses &amp; chorus with a blank line)
                          </span>
                          <textarea
                            className="textarea-input choir-lyrics-textarea"
                            rows={7}
                            value={hymnDraftLyrics}
                            onChange={(e) => setHymnDraftLyrics(e.target.value)}
                            placeholder={
                              'Verse 1\nBlessed assurance, Jesus is mine!\nO what a foretaste of glory divine...\n\nChorus\nThis is my story, this is my song...'
                            }
                          />
                        </label>

                        <div className="choir-direct-actions">
                          <label className="checkbox-row checkbox-row--compact">
                            <input
                              type="checkbox"
                              checked={hymnRepeatChorus}
                              onChange={(e) => setHymnRepeatChorus(e.target.checked)}
                            />
                            <span>Automatically repeat Chorus after each Verse</span>
                          </label>

                          <button
                            type="button"
                            className="btn btn--primary"
                            disabled={!hymnDraftLyrics.trim()}
                            onClick={() => handleBuildTypedHymnSlides(selectedItem)}
                          >
                            <Sparkles size={14} />
                            Auto-Create Hymn Slides
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : selectedItem.type === 'sermon' &&
                    selectedItem.slides.length === 0 ? (
                    <div className="choir-empty-builder">
                      <div className="choir-empty-builder-head">
                        <div>
                          <h3>{selectedItem.title} Slides (Optional)</h3>
                          <p>
                            Leave empty to display the clean holding title card, or import a
                            PowerPoint (.pptx / .ppt), Word / PDF / TXT outline, or start a blank
                            sermon slide deck.
                          </p>
                        </div>
                      </div>

                      <div className="choir-import-buttons-row">
                        <button
                          type="button"
                          className="btn btn--primary"
                          onClick={() => setSermonAssistantTargetItemId(selectedItem.id)}
                        >
                          <Sparkles size={14} />
                          Sermon Outline Assistant
                        </button>
                        <button
                          type="button"
                          className="btn btn--secondary"
                          onClick={() =>
                            setPptTemplatesModal({
                              open: true,
                              targetItem: { id: selectedItem.id, title: selectedItem.title },
                            })
                          }
                        >
                          <LayoutTemplate size={14} />
                          PPT Templates (Offline)
                        </button>
                        <button
                          type="button"
                          className="btn btn--secondary"
                          onClick={() => void handleImportPpt(selectedItem)}
                          disabled={isImportingPpt}
                        >
                          <Presentation size={14} />
                          {isImportingPpt
                            ? 'Converting PowerPoint...'
                            : 'Import PowerPoint (.pptx / .ppt)'}
                        </button>
                        <button
                          type="button"
                          className="btn btn--secondary"
                          onClick={() => void handleImportDocument(selectedItem)}
                          disabled={isImportingDoc}
                        >
                          <Upload size={14} />
                          {isImportingDoc ? 'Building Slides...' : 'Word / PDF / TXT'}
                        </button>
                        <button
                          type="button"
                          className="btn btn--secondary"
                          onClick={() => {
                            dispatch({
                              type: 'UPDATE_ITEM',
                              itemId: selectedItem.id,
                              patch: {
                                subtitle: '1 slide',
                                slides: [
                                  {
                                    id: `${selectedItem.id}-slide-${Date.now()}`,
                                    label: 'Title',
                                    isTitleSlide: true,
                                    heading: selectedItem.title,
                                    lines: [],
                                  },
                                ],
                              },
                            });
                            dispatch({
                              type: 'PREVIEW_SLIDE',
                              itemId: selectedItem.id,
                              slideIndex: 0,
                            });
                            setInlineEditMode(true);
                          }}
                        >
                          <Plus size={14} />
                          Create Blank Slide
                        </button>
                      </div>
                    </div>
                  ) : selectedItem.type === 'media' &&
                    !selectedItem.videoUrl &&
                    selectedItem.slides.length === 0 ? (
                    <div className="choir-empty-builder">
                      <div className="choir-empty-builder-head">
                        <div>
                          <h3>{selectedItem.title} (Optional)</h3>
                          <p>
                            Select an MP4 video file for this service slot. Until a video is
                            attached, going live displays a holding title card with your church
                            name.
                          </p>
                        </div>
                      </div>
                      <div className="choir-import-buttons-row">
                        <button
                          type="button"
                          className="btn btn--primary"
                          onClick={() => void handleAttachVideo(selectedItem, 'main')}
                        >
                          <Video size={14} />
                          Attach Video (.mp4)
                        </button>
                      </div>
                    </div>
                  ) : selectedItem.videoUrl ? (
                    <div className="video-item-grid">
                      {(() => {
                        const isLiveTv = state.liveTv?.itemId === selectedItem.id;
                        const isLiveMon =
                          state.mode === 'separate' &&
                          state.liveMonitor?.itemId === selectedItem.id;
                        return (
                          <div
                            className={`slide-card slide-card--video ${
                              isLiveTv ? 'slide-card--live-tv' : 'slide-card--preview'
                            } ${isLiveMon && !isLiveTv ? 'slide-card--live-mon' : ''}`}
                            onClick={() =>
                              dispatch({
                                type: 'PREVIEW_SLIDE',
                                itemId: selectedItem.id,
                                slideIndex: 0,
                              })
                            }
                            onDoubleClick={() =>
                              dispatch({
                                type: 'GO_LIVE',
                                itemId: selectedItem.id,
                                slideIndex: 0,
                              })
                            }
                            role="button"
                            tabIndex={0}
                          >
                            <div className="slide-card-head">
                              <span className="slide-card-label">
                                {selectedItem.videoFileName ?? 'Attached Video'}
                              </span>
                              <div className="slide-card-tags">
                                {isLiveTv && <span className="tag-live-tv">LIVE TV</span>}
                                {isLiveMon && <span className="tag-live-mon">LIVE MON</span>}
                                {!isLiveTv && !isLiveMon && (
                                  <span className="tag-preview">READY</span>
                                )}
                              </div>
                            </div>

                            <VideoThumbnailPreview
                              src={selectedItem.videoUrl}
                              fileName={selectedItem.videoFileName}
                              startTime={selectedItem.videoStartTime ?? 0}
                              isLive={isLiveTv}
                              onSetStartTime={(seconds) =>
                                dispatch({
                                  type: 'UPDATE_ITEM',
                                  itemId: selectedItem.id,
                                  patch: { videoStartTime: seconds },
                                })
                              }
                              onJumpLiveTo={(seconds) =>
                                dispatch({ type: 'SEEK_VIDEO', time: seconds })
                              }
                            />

                            <div className="slide-card-note">
                              Scrub privately above to cue any starting point, then double-click or
                              click Live to play on TV.
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="slides-grid">
                    {selectedItem.slides.map((slide, idx) => {
                      const isPreviewed = state.previewSlideIndex === idx;
                      const isLiveTv =
                        state.liveTv?.itemId === selectedItem.id &&
                        state.liveTv.slideIndex === idx;
                      const isLiveMon =
                        state.mode === 'separate' &&
                        state.liveMonitor?.itemId === selectedItem.id &&
                        state.liveMonitor.slideIndex === idx;

                      const slideTheme =
                        THEME_BY_ID[slide.themeId ?? selectedItem.themeId ?? state.themeId];

                      return (
                        <div
                          key={slide.id}
                          className={`slide-card ${isPreviewed ? 'slide-card--preview' : ''} ${
                            isLiveTv ? 'slide-card--live-tv' : ''
                          } ${isLiveMon && !isLiveTv ? 'slide-card--live-mon' : ''}`}
                          onClick={() =>
                            dispatch({
                              type: 'PREVIEW_SLIDE',
                              itemId: selectedItem.id,
                              slideIndex: idx,
                            })
                          }
                          onDoubleClick={() =>
                            dispatch({
                              type: 'GO_LIVE',
                              itemId: selectedItem.id,
                              slideIndex: idx,
                            })
                          }
                          role="button"
                          tabIndex={0}
                        >
                          <div className="slide-card-head">
                            <span className="slide-card-label">{slide.label}</span>
                            <div className="slide-card-tags">
                              {isLiveTv && <span className="tag-live-tv">LIVE TV</span>}
                              {isLiveMon && <span className="tag-live-mon">LIVE MON</span>}
                              {!isLiveTv && !isLiveMon && isPreviewed && (
                                <span className="tag-preview">PREVIEW</span>
                              )}
                              <button
                                type="button"
                                className="slide-theme-btn slide-edit-pencil-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  dispatch({
                                    type: 'PREVIEW_SLIDE',
                                    itemId: selectedItem.id,
                                    slideIndex: idx,
                                  });
                                  setInlineEditMode(true);
                                }}
                                title="Enlarge and edit this slide right here"
                                aria-label={`Edit ${slide.label}`}
                              >
                                <Pencil size={11} />
                              </button>
                              <button
                                type="button"
                                className={`slide-theme-btn ${
                                  slide.themeId ? 'slide-theme-btn--custom' : ''
                                }`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setThemePickerTarget({
                                    kind: 'slide',
                                    itemId: selectedItem.id,
                                    slideIndex: idx,
                                    label: `${selectedItem.title} · ${slide.label}`,
                                    currentThemeId: slide.themeId,
                                  });
                                }}
                                title={
                                  slide.themeId
                                    ? `Slide color: ${slideTheme.name} (click to change)`
                                    : 'Choose a custom pastel or creative color for this slide'
                                }
                                aria-label={`Choose theme for ${slide.label}`}
                              >
                                <span
                                  className="theme-swatch-mini"
                                  style={{ background: slideTheme.previewSwatch }}
                                />
                              </button>
                            </div>
                          </div>

                          {(selectedItem.id === 'svc-responsive-reading' ||
                            /responsive\s+reading/i.test(selectedItem.title) ||
                            Boolean(slide.readerRole)) && (
                            <div
                              className="reader-role-picker reader-role-picker--card"
                              onClick={(e) => e.stopPropagation()}
                              role="group"
                              aria-label={`Reader cue for ${slide.label}`}
                            >
                              {(
                                [
                                  { id: 'leader', label: 'Leader' },
                                  { id: 'congregation', label: 'Congregation' },
                                  { id: 'all', label: 'All' },
                                  { id: 'none', label: 'Off' },
                                ] as Array<{ id: ReaderRole | 'none'; label: string }>
                              ).map((opt) => {
                                const isActive =
                                  opt.id === 'none'
                                    ? !slide.readerRole
                                    : slide.readerRole === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    className={`reader-role-chip reader-role-chip--${opt.id} ${
                                      isActive ? 'is-active' : ''
                                    }`}
                                    onClick={() => {
                                      const nextSlides = selectedItem.slides.map((s, i) =>
                                        i === idx
                                          ? {
                                              ...s,
                                              readerRole: opt.id === 'none' ? undefined : opt.id,
                                            }
                                          : s
                                      );
                                      dispatch({
                                        type: 'UPDATE_ITEM',
                                        itemId: selectedItem.id,
                                        patch: { slides: nextSlides },
                                      });
                                    }}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          <div
                            className={`slide-thumb ${slide.imageUrl ? 'slide-thumb--image' : ''}`}
                            style={{
                              background: slide.imageUrl ? '#000000' : slideTheme.backgroundCss,
                              color: slide.style?.textColor || slideTheme.textColor,
                              textAlign: slide.style?.textAlign ?? 'center',
                            }}
                          >
                            {slide.backgroundImageUrl && !slide.imageUrl && (
                              <>
                                <img
                                  src={slide.backgroundImageUrl}
                                  alt=""
                                  className="stage-bg-photo"
                                  aria-hidden="true"
                                />
                                <div
                                  className="stage-bg-photo-scrim"
                                  style={{
                                    backgroundColor: `rgba(0, 0, 0, ${
                                      Math.max(0, Math.min(85, slide.backgroundDim ?? 45)) / 100
                                    })`,
                                  }}
                                  aria-hidden="true"
                                />
                              </>
                            )}
                            {slide.imageUrl ? (
                              <img
                                src={slide.imageUrl}
                                alt={slide.label}
                                className="slide-thumb-img"
                              />
                            ) : (
                              <>
                                <ThemeMotif theme={slideTheme} subtleMotion={state.subtleMotion} />
                                {slide.readerRole && (
                                  <div
                                    className={`slide-thumb-reader-badge slide-thumb-reader-badge--${slide.readerRole}`}
                                  >
                                    {slide.readerRole === 'leader'
                                      ? 'LEADER'
                                      : slide.readerRole === 'congregation'
                                        ? 'CONGREGATION'
                                        : 'ALL TOGETHER'}
                                  </div>
                                )}
                                {slide.heading && (
                                  <div
                                    className="slide-thumb-heading"
                                    style={{
                                      color: slide.isTitleSlide
                                        ? slide.style?.textColor || slideTheme.textColor
                                        : slide.style?.accentColor || slideTheme.accentColor,
                                      fontFamily:
                                        resolveSlideFontCss(slide.style?.fontFamily) ??
                                        slideTheme.headingFontCss,
                                      fontStyle: slide.style?.italic ? 'italic' : undefined,
                                      textTransform: slide.style?.uppercase ? 'uppercase' : undefined,
                                      textShadow: slideTheme.textShadowCss,
                                    }}
                                  >
                                    {slide.heading}
                                  </div>
                                )}
                                <div
                                  className="slide-thumb-lines"
                                  style={{
                                    fontFamily:
                                      resolveSlideFontCss(slide.style?.fontFamily) ??
                                      slideTheme.bodyFontCss,
                                    fontWeight:
                                      slide.style?.bold === true
                                        ? 700
                                        : slide.style?.bold === false
                                          ? 400
                                          : undefined,
                                    fontStyle: slide.style?.italic ? 'italic' : undefined,
                                    textTransform: slide.style?.uppercase ? 'uppercase' : undefined,
                                    textShadow: slideTheme.textShadowCss,
                                  }}
                                >
                                  {slide.lines.slice(0, 4).map((line, lineIdx) => (
                                    <div key={lineIdx} className="slide-thumb-line">
                                      {line}
                                    </div>
                                  ))}
                                </div>
                              </>
                            )}
                          </div>

                          {slide.stageNotes && (
                            <div className="slide-card-note" title={slide.stageNotes}>
                              Note: {slide.stageNotes}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  )
                ) : (
                  <div className="empty-center">Select a program part or service item</div>
                )}
              </div>
            </>
          )}
          </div>

          {/* NEXT PART strip (Advance skips straight to next item in Service Order; arrows still move slide-by-slide) */}
          <div className="next-up-bar">
            <div className="next-up-info">
              <div className="next-up-label">
                {nextPart?.isReturnToSaved
                  ? `RETURN AFTER VERSE · ${nextPart.itemTitle}`
                  : `NEXT IN SERVICE ORDER ${nextPart ? `· ${nextPart.itemTitle}` : ''}`}
              </div>
              {nextPart ? (
                <div className="next-up-preview">
                  <span className="next-up-pill">{nextPart.slide.label}</span>
                  <span className="next-up-text">
                    {nextPart.slide.imageUrl
                      ? `${nextPart.itemTitle} · ${nextPart.slide.label} (PowerPoint)`
                      : nextPart.slide.heading
                        ? `${nextPart.slide.heading}${nextPart.slide.lines[0] ? ` — ${nextPart.slide.lines[0]}` : ''}`
                        : nextPart.slide.lines.slice(0, 2).join(' / ') || nextPart.itemTitle}
                  </span>
                </div>
              ) : (
                <div className="next-up-empty">End of service — Next shows Church Logo</div>
              )}
            </div>

            <button
              type="button"
              className={`btn btn--sm ${
                nextPart?.isReturnToSaved ? 'btn--primary' : 'btn--secondary'
              }`}
              onClick={() => dispatch({ type: 'NEXT_SERVICE_ITEM' })}
              title={
                nextPart?.isReturnToSaved
                  ? `Return immediately to where you left off in ${nextPart.itemTitle}`
                  : nextPart
                    ? 'Skip remaining slides in this section and jump straight to the next part in Service Order (Arrow keys still move slide-by-slide)'
                    : 'Already at the end — click to show the Church Logo'
              }
            >
              {nextPart?.isReturnToSaved ? 'Return →' : nextPart ? 'Advance →' : 'Logo →'}
            </button>
          </div>
        </section>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize TV and Monitor panel"
          className={`workspace-resizer ${
            activeResizer === 'output' ? 'workspace-resizer--active' : ''
          }`}
          onPointerDown={(e) => startColumnResize('output', e)}
          onDoubleClick={() =>
            setPanelLayout((prev) => ({
              ...prev,
              outputWidth: DEFAULT_PANEL_LAYOUT.outputWidth,
            }))
          }
          title="Drag to stretch or compress TV & Monitor panel · Double-click to reset"
        />

        {/* RIGHT COLUMN: LIVE OUTPUT PREVIEWS + SCREEN MODES */}
        <section className="panel panel--outputs" aria-label="Live Screen Previews">
          <div className="output-preview-block">
            <div className="output-block-header">
              <div className="output-block-title">
                <Tv size={14} className="output-icon-tv" />
                <span>TV (CONGREGATION)</span>
                {state.choirClickerEnabled && (
                  <span
                    className="clicker-live-pill"
                    title={
                      choirClickerLive
                        ? 'Clicker Active: clicker & Next advance TV slides only while Choir video & music keep playing'
                        : 'Clicker Active for the entire service: wireless clicker & arrows advance all slides while Space stays Play/Pause'
                    }
                  >
                    <Radio size={10} />
                    Clicker ON
                  </span>
                )}
                {isTvFrozen && (
                  <button
                    type="button"
                    className="freeze-live-pill"
                    onClick={() => setFrozenTvSnapshot(null)}
                    title="TV screen is frozen so you can edit privately — click or press F to unfreeze"
                  >
                    <Snowflake size={10} />
                    TV FROZEN · Unfreeze
                  </button>
                )}
                {state.emergency !== 'none' && (
                  <button
                    type="button"
                    className="resume-live-pill"
                    onClick={() => dispatch({ type: 'CLEAR_EMERGENCY' })}
                    title="Clear override and return immediately to the live slide or video"
                  >
                    {state.emergency.toUpperCase()} · Resume Live ↺
                  </button>
                )}
              </div>
              <button
                type="button"
                className={`output-status-pill ${
                  displayStatus.outputsActive.tv ? 'output-status-pill--on' : ''
                }`}
                onClick={() => void handleToggleSingleOutput('tv')}
                title="Click to open or close the TV output window"
              >
                <span className="status-dot" />
                <span>{getAssignedLabel('tv')}</span>
              </button>
            </div>

            <div
              className={`preview-frame preview-frame--tv ${
                state.emergency !== 'none' || isTvFrozen ? 'preview-frame--clickable' : ''
              } ${isTvFrozen ? 'preview-frame--frozen' : ''}`}
              style={{ width: `${panelLayout.tvPreviewPct}%`, margin: '0 auto' }}
              onClick={() => {
                if (isTvFrozen) {
                  setFrozenTvSnapshot(null);
                } else if (state.emergency !== 'none') {
                  dispatch({ type: 'CLEAR_EMERGENCY' });
                }
              }}
              title={
                isTvFrozen
                  ? 'TV is frozen — click or press F to unfreeze and show your live screen'
                  : state.emergency !== 'none'
                    ? `Click to turn off ${state.emergency.toUpperCase()} and resume live TV`
                    : undefined
              }
            >
              <OutputStage
                role="tv"
                snapshot={muteLaptopAudio ? { ...snapshot, isMuted: true } : snapshot}
                isPreview
                audioSinkId={primaryPhysicalSinkId}
                extraAudioSinkIds={extraPhysicalSinkIds}
                onVideoProgress={(current, duration) => {
                  setLiveVideoProgress({ current, duration });
                  if (duration > 0 && current < duration - 0.8 && liveVideoEnded) {
                    setLiveVideoEnded(false);
                  }
                }}
                onVideoEnded={() => setLiveVideoEnded(true)}
              />
            </div>
            <div
              role="separator"
              aria-orientation="horizontal"
              aria-label="Resize TV preview size"
              className={`preview-resizer ${
                activeResizer === 'tv-height' ? 'preview-resizer--active' : ''
              }`}
              onPointerDown={(e) => startPreviewHeightResize('tv-height', e)}
              onDoubleClick={() =>
                setPanelLayout((prev) => ({ ...prev, tvPreviewPct: 100 }))
              }
              title="Drag up/down to compress or expand TV preview · Double-click to reset"
            />
          </div>

          <div className="output-preview-block">
            <div className="output-block-header">
              <div className="output-block-title">
                <Monitor size={14} className="output-icon-mon" />
                <span>MONITOR</span>
                <span className="mode-mini-badge">
                  {state.mode === 'separate'
                    ? state.separateTarget === 'monitor'
                      ? 'Active Target'
                      : 'Independent'
                    : state.mode === 'choir'
                      ? 'Auto Video'
                      : state.mode === 'stage'
                        ? 'Stage View'
                        : 'Same as TV'}
                </span>
              </div>
              <div className="output-header-actions">
                <button
                  type="button"
                  className="icon-btn icon-btn--xs"
                  onClick={() => void handleSwapDisplays()}
                  title="Swap TV and Choir Monitor displays"
                >
                  <ArrowLeftRight size={12} />
                </button>
                <button
                  type="button"
                  className={`output-status-pill ${
                    displayStatus.outputsActive.monitor ? 'output-status-pill--on' : ''
                  }`}
                  onClick={() => void handleToggleSingleOutput('monitor')}
                  title="Click to open or close the Choir Monitor output window"
                >
                  <span className="status-dot" />
                  <span>{getAssignedLabel('monitor')}</span>
                </button>
              </div>
            </div>

            <div
              className={`preview-frame preview-frame--monitor ${
                state.emergency !== 'none' ? 'preview-frame--clickable' : ''
              }`}
              style={{ width: `${panelLayout.monPreviewPct}%`, margin: '0 auto' }}
              onClick={() => {
                if (state.emergency !== 'none') {
                  dispatch({ type: 'CLEAR_EMERGENCY' });
                }
              }}
              title={
                state.emergency !== 'none'
                  ? `Click to turn off ${state.emergency.toUpperCase()} and resume live Monitor`
                  : undefined
              }
            >
              <OutputStage
                role="monitor"
                snapshot={muteLaptopAudio ? { ...snapshot, isMuted: true } : snapshot}
                isPreview
                audioSinkId={primaryPhysicalSinkId}
                extraAudioSinkIds={extraPhysicalSinkIds}
                onVideoProgress={
                  (snapshot.mode === 'choir' && snapshot.tvSlide?.choirVideoUrl) ||
                  (snapshot.mode === 'separate' &&
                    snapshot.monitorSlide?.videoUrl &&
                    !snapshot.tvSlide?.videoUrl)
                    ? (current, duration) => setLiveVideoProgress({ current, duration })
                    : undefined
                }
              />
            </div>
            <div
              role="separator"
              aria-orientation="horizontal"
              aria-label="Resize Monitor preview size"
              className={`preview-resizer ${
                activeResizer === 'mon-height' ? 'preview-resizer--active' : ''
              }`}
              onPointerDown={(e) => startPreviewHeightResize('mon-height', e)}
              onDoubleClick={() =>
                setPanelLayout((prev) => ({ ...prev, monPreviewPct: 100 }))
              }
              title="Drag up/down to compress or expand Monitor preview · Double-click to reset"
            />

            {/* Live Video Timeline Scrubber whenever a video is on air */}
            {hasLiveVideoOnAir && liveVideoProgress.duration > 0 && (
              <div className="live-scrubber-bar">
                <div className="live-scrubber-top">
                  <span className="live-scrubber-label">
                    LIVE TIMELINE · {formatDurationLong(liveVideoProgress.duration)}
                  </span>
                  <div className="live-scrubber-jump">
                    <button
                      type="button"
                      className="btn btn--secondary btn--xs"
                      onClick={() =>
                        dispatch({
                          type: 'SEEK_VIDEO',
                          time: Math.max(0, liveVideoProgress.current - 30),
                        })
                      }
                      title="Rewind 30 seconds"
                    >
                      -30s
                    </button>
                    <button
                      type="button"
                      className="btn btn--secondary btn--xs"
                      onClick={() =>
                        dispatch({
                          type: 'SEEK_VIDEO',
                          time: Math.max(0, liveVideoProgress.current - 10),
                        })
                      }
                      title="Rewind 10 seconds"
                    >
                      -10s
                    </button>
                    <button
                      type="button"
                      className="btn btn--secondary btn--xs"
                      onClick={() =>
                        dispatch({
                          type: 'SEEK_VIDEO',
                          time: Math.min(
                            liveVideoProgress.duration,
                            liveVideoProgress.current + 10
                          ),
                        })
                      }
                      title="Forward 10 seconds"
                    >
                      +10s
                    </button>
                    <button
                      type="button"
                      className="btn btn--secondary btn--xs"
                      onClick={() =>
                        dispatch({
                          type: 'SEEK_VIDEO',
                          time: Math.min(
                            liveVideoProgress.duration,
                            liveVideoProgress.current + 30
                          ),
                        })
                      }
                      title="Forward 30 seconds"
                    >
                      +30s
                    </button>
                  </div>
                </div>

                <div className="video-cue-slider-row">
                  <span className="video-cue-time">
                    {formatTimeSec(liveVideoProgress.current)}
                  </span>
                  <input
                    type="range"
                    className="video-cue-slider"
                    min={0}
                    max={liveVideoProgress.duration}
                    step={0.5}
                    value={Math.min(liveVideoProgress.current, liveVideoProgress.duration)}
                    onChange={(e) =>
                      dispatch({ type: 'SEEK_VIDEO', time: Number(e.target.value) })
                    }
                    aria-label="Live video timeline position"
                  />
                  <span className="video-cue-time">
                    {formatTimeSec(liveVideoProgress.duration)}
                  </span>
                </div>

                {/* Clickable full-song timestamp ruler */}
                <div className="video-timeline-ruler">
                  {buildTimelineMarkers(liveVideoProgress.duration, 5).map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`timeline-tick-btn ${
                        Math.abs(liveVideoProgress.current - t) <=
                        Math.max(2, liveVideoProgress.duration * 0.03)
                          ? 'timeline-tick-btn--active'
                          : ''
                      }`}
                      onClick={() => dispatch({ type: 'SEEK_VIDEO', time: t })}
                      title={`Jump live video to ${formatTimeSec(t)}`}
                    >
                      {formatTimeSec(t)}
                    </button>
                  ))}
                </div>

                {/* Direct MM:SS timestamp jump + remaining time */}
                <div className="live-scrubber-bottom">
                  <span className="video-length-meta">
                    -{formatTimeSec(Math.max(0, liveVideoProgress.duration - liveVideoProgress.current))} left
                  </span>
                  <form
                    className="video-jump-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const parsed = parseTimestampInput(liveJumpInput);
                      if (parsed === null) return;
                      dispatch({
                        type: 'SEEK_VIDEO',
                        time: Math.max(0, Math.min(parsed, liveVideoProgress.duration)),
                      });
                      setLiveJumpInput('');
                    }}
                  >
                    <input
                      type="text"
                      className="video-jump-input"
                      value={liveJumpInput}
                      onChange={(e) => setLiveJumpInput(e.target.value)}
                      placeholder="Jump (1:15)"
                      aria-label="Jump live video to MM:SS timestamp"
                    />
                    <button type="submit" className="btn btn--secondary btn--xs">
                      Go
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>

          {/* Clean 3-Screen Output Selector: TV · Monitor · Both (Choir split runs automatically on Choir) */}
          <div className="modes-box">
            <div className="modes-box-header">
              <span className="panel-title">SCREENS: TV · MONITOR · LAPTOP</span>
            </div>

            <div className="screen-roles-strip">
              <div className="screen-role-chip screen-role-chip--laptop">
                <Laptop size={11} />
                <div>
                  <strong>Laptop</strong>
                  <span>Operator Control</span>
                </div>
              </div>
              <div className="screen-role-chip screen-role-chip--tv">
                <Tv size={11} />
                <div>
                  <strong>TV</strong>
                  <span>
                    {state.mode === 'separate' && state.separateTarget === 'monitor'
                      ? 'Holding'
                      : 'Live Output'}
                  </span>
                </div>
              </div>
              <div className="screen-role-chip screen-role-chip--mon">
                <Monitor size={11} />
                <div>
                  <strong>Monitor</strong>
                  <span>
                    {state.mode === 'separate' && state.separateTarget === 'tv'
                      ? 'Holding'
                      : state.mode === 'separate'
                        ? 'Live Output'
                        : 'Synced'}
                  </span>
                </div>
              </div>
            </div>

            {(() => {
              const activeRoute: 'tv' | 'monitor' | 'both' =
                state.mode === 'separate'
                  ? state.separateTarget === 'tv'
                    ? 'tv'
                    : state.separateTarget === 'monitor'
                      ? 'monitor'
                      : 'both'
                  : 'both';

              const isLiveChoir = Boolean(
                snapshot.tvSlide &&
                  (snapshot.tvSlide.itemType === 'choir' || snapshot.tvSlide.choirVideoUrl)
              );

              return (
                <div className="mode-grid-3" role="group" aria-label="Output Screen Target">
                  <button
                    type="button"
                    className={`mode-card-btn mode-card-btn--compact ${
                      activeRoute === 'tv' ? 'mode-card-btn--active' : ''
                    }`}
                    onClick={() => {
                      dispatch({ type: 'SET_MODE', mode: 'separate' });
                      dispatch({ type: 'SET_SEPARATE_TARGET', target: 'tv' });
                    }}
                    title="Send slides and videos to the TV only"
                  >
                    <strong>TV</strong>
                    <span>TV only</span>
                  </button>

                  <button
                    type="button"
                    className={`mode-card-btn mode-card-btn--compact ${
                      activeRoute === 'monitor' ? 'mode-card-btn--active' : ''
                    }`}
                    onClick={() => {
                      dispatch({ type: 'SET_MODE', mode: 'separate' });
                      dispatch({ type: 'SET_SEPARATE_TARGET', target: 'monitor' });
                    }}
                    title="Send slides and videos to the Monitor only"
                  >
                    <strong>Monitor</strong>
                    <span>Monitor only</span>
                  </button>

                  <button
                    type="button"
                    className={`mode-card-btn mode-card-btn--compact ${
                      activeRoute === 'both' ? 'mode-card-btn--active' : ''
                    }`}
                    onClick={() => {
                      dispatch({ type: 'SET_SEPARATE_TARGET', target: 'both' });
                      dispatch({ type: 'SET_MODE', mode: isLiveChoir ? 'choir' : 'same' });
                    }}
                    title="Send to both TV and Monitor together"
                  >
                    <strong>Both</strong>
                    <span>TV &amp; Monitor</span>
                  </button>
                </div>
              );
            })()}
          </div>
        </section>
      </main>

      {/* RESOURCE DRAWER (Your Church Hymns | Slides | Media Library) */}
      {openResourceTab && openResourceTab !== 'bible' && (() => {
        const category: ChurchLibraryCategory = openResourceTab;
        const list = churchLibrary[category];
        const categoryLabel =
          category === 'hymns' ? 'Hymns & Choir Songs' : category === 'slides' ? 'Slides & Sermons' : 'Media & Videos';

        return (
          <div className="resource-drawer">
            <div className="resource-drawer-header">
              <span className="panel-title">
                YOUR {categoryLabel.toUpperCase()} ({list.length})
              </span>
              <span className="resource-drawer-note">
                {selectedProgramCard
                  ? `Click Attach to link directly to “${selectedProgramCard.name}”`
                  : 'Items added, imported, or uploaded for your services are saved here for reuse.'}
              </span>
              {category === 'media' ? (
                <button
                  type="button"
                  className="btn btn--secondary btn--xs"
                  onClick={async () => {
                    const picked = await sanctuaryBridge.pickVideoFile();
                    if (!picked) return;
                    const cleanTitle = picked.fileName.replace(/\.[^.]+$/, '');
                    const newVideoItem: ServiceItem = {
                      id: `media-${Date.now()}`,
                      title: cleanTitle,
                      subtitle: `Video: ${picked.fileName}`,
                      type: 'media',
                      videoUrl: picked.mediaUrl,
                      videoFileName: picked.fileName,
                      slides: [
                        {
                          id: `media-s-${Date.now()}`,
                          label: 'Video',
                          heading: cleanTitle,
                          lines: [picked.fileName],
                        },
                      ],
                    };
                    setChurchLibrary(recordItemInLibrary(newVideoItem));
                    dispatch({
                      type: 'ADD_ITEM',
                      item: newVideoItem,
                      selectImmediately: true,
                      attachToProgramPartId: selectedProgramCard?.id ?? null,
                    });
                    setOpenResourceTab(null);
                  }}
                >
                  <Plus size={12} />
                  Upload Video
                </button>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  {category === 'slides' && (
                    <>
                      <button
                        type="button"
                        className="btn btn--primary btn--xs"
                        onClick={() => {
                          setPptTemplatesModal({ open: true, targetItem: null });
                          setOpenResourceTab(null);
                        }}
                      >
                        <LayoutTemplate size={12} />
                        PPT Templates
                      </button>
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        disabled={isImportingDoc}
                        onClick={async () => {
                          setImportError(null);
                          setIsImportingDoc(true);
                          try {
                            const imported = await sanctuaryBridge.importDocumentFile();
                            if (!imported) return;
                            const built = buildSlidesFromLyricsText({
                              rawText: imported.text,
                              fallbackTitle: extractCleanSongTitleFromFilename(imported.fileName),
                              itemType: 'sermon',
                              includeTitleSlide: true,
                              repeatChorusAfterEachVerse: false,
                            });
                            if (built.slides.length === 0) return;
                            const extUpper = imported.fileExt.toUpperCase();
                            const newDocItem: ServiceItem = {
                              id: `doc-${Date.now()}`,
                              title: built.title,
                              subtitle: `Auto-built from ${extUpper} (${built.slides.length} slides)`,
                              type: 'sermon',
                              slides: built.slides,
                            };
                            setChurchLibrary(recordItemInLibrary(newDocItem));
                            dispatch({
                              type: 'ADD_ITEM',
                              item: newDocItem,
                              selectImmediately: true,
                              attachToProgramPartId: selectedProgramCard?.id ?? null,
                            });
                            setOpenResourceTab(null);
                          } catch (err) {
                            setImportError(
                              err instanceof Error ? err.message : 'Failed to import Word, PDF, or text file.'
                            );
                          } finally {
                            setIsImportingDoc(false);
                          }
                        }}
                      >
                        <Upload size={12} />
                        Import PDF / Word
                      </button>
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        disabled={isImportingPpt}
                        onClick={async () => {
                          setImportError(null);
                          setIsImportingPpt(true);
                          try {
                            const imported = await sanctuaryBridge.importPptFile();
                            if (!imported) return;
                            const newSlides: Slide[] = imported.slides.map((s, idx) => ({
                              id: `ppt-${Date.now()}-${idx}`,
                              label: s.label,
                              heading: s.heading,
                              lines: s.lines,
                              stageNotes: s.stageNotes,
                              imageUrl: s.imageUrl,
                            }));
                            const modeDesc =
                              imported.mode === 'images'
                                ? `${newSlides.length} PowerPoint slide images`
                                : `${newSlides.length} slides extracted from .pptx`;
                            const newPptItem: ServiceItem = {
                              id: `ppt-item-${Date.now()}`,
                              title: imported.fileName,
                              subtitle: `PPT: ${modeDesc}`,
                              type: 'sermon',
                              slides: newSlides,
                            };
                            setChurchLibrary(recordItemInLibrary(newPptItem));
                            dispatch({
                              type: 'ADD_ITEM',
                              item: newPptItem,
                              selectImmediately: true,
                              attachToProgramPartId: selectedProgramCard?.id ?? null,
                            });
                            setOpenResourceTab(null);
                          } catch (err) {
                            setImportError(
                              err instanceof Error ? err.message : 'Failed to import PowerPoint file.'
                            );
                          } finally {
                            setIsImportingPpt(false);
                          }
                        }}
                      >
                        <Presentation size={12} />
                        Import PPT
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className="btn btn--secondary btn--xs"
                    onClick={() => {
                      setPendingAttachPartId(selectedProgramCard?.id ?? null);
                      setShowAddModal(true);
                      setOpenResourceTab(null);
                    }}
                  >
                    <Plus size={12} />
                    Add {category === 'hymns' ? 'Hymn' : 'Slides'}
                  </button>
                </div>
              )}
              <button
                type="button"
                className="icon-btn"
                onClick={() => setOpenResourceTab(null)}
                aria-label="Close library drawer"
              >
                <X size={15} />
              </button>
            </div>

            {list.length === 0 ? (
              <div className="resource-drawer-empty">
                No saved {categoryLabel.toLowerCase()} yet. Content you add or import for a service
                will automatically appear here for future Sundays.
              </div>
            ) : (
              <div className="resource-drawer-grid">
                {list.map((item) => (
                  <div key={item.id} className="resource-card">
                    <div className="resource-card-info">
                      <strong>{item.title}</strong>
                      <small>{item.subtitle ?? `${item.slides.length} slides`}</small>
                      <p>{item.slides[0]?.heading ?? item.slides[0]?.lines[0] ?? ''}</p>
                    </div>
                    <div className="resource-card-actions">
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => {
                          dispatch({
                            type: 'ADD_ITEM',
                            item,
                            selectImmediately: true,
                            attachToProgramPartId: selectedProgramCard?.id ?? null,
                          });
                          setOpenResourceTab(null);
                        }}
                      >
                        <Plus size={13} /> {selectedProgramCard ? 'Attach' : 'Add'}
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn--xs"
                        onClick={() => setChurchLibrary(removeFromChurchLibrary(category, item.id))}
                        title="Remove from saved church library"
                        aria-label={`Remove ${item.title} from library`}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* BOTTOM BROADCAST CONSOLE BAR (2 Balanced Rows — Zero Scrolling) */}
      <footer className="bottom-bar bottom-bar--console">
        {/* ROW 1: Library Tabs · Live Display Tools · Audio Mixer */}
        <div className="bottom-row bottom-row--utility">
          <div className="bottom-group bottom-group--tabs">
            {RESOURCE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`resource-tab-btn ${
                  (
                    tab.id === 'bible'
                      ? bibleModalState.open
                      : tab.id === 'hymns'
                        ? hymnalModalState.open
                        : openResourceTab === tab.id
                  )
                    ? 'resource-tab-btn--active'
                    : ''
                }`}
                onClick={() => {
                  if (tab.id === 'bible') {
                    setOpenResourceTab(null);
                    setHymnalModalState({ open: false, targetSlot: null });
                    setBibleModalState((prev) =>
                      prev.open
                        ? { open: false, initialQuery: '', targetSlot: null, defaultResponsiveReading: false }
                        : {
                            open: true,
                            initialQuery: '',
                            targetSlot:
                              selectedItem && selectedItem.type === 'scripture'
                                ? {
                                    id: selectedItem.id,
                                    label: getSlotTitlePrefix(selectedItem.id) ?? selectedItem.title,
                                  }
                                : null,
                            defaultResponsiveReading:
                              Boolean(selectedItem) &&
                              (selectedItem!.id === 'svc-responsive-reading' ||
                                /responsive\s+reading/i.test(selectedItem!.title)),
                          }
                    );
                  } else if (tab.id === 'hymns') {
                    setOpenResourceTab(null);
                    setBibleModalState({
                      open: false,
                      initialQuery: '',
                      targetSlot: null,
                      defaultResponsiveReading: false,
                    });
                    setHymnalModalState((prev) =>
                      prev.open
                        ? { open: false, targetSlot: null }
                        : {
                            open: true,
                            targetSlot:
                              selectedItem &&
                              selectedItem.type === 'hymn' &&
                              selectedItem.slides.length === 0
                                ? {
                                    id: selectedItem.id,
                                    label: getSlotTitlePrefix(selectedItem.id) ?? selectedItem.title,
                                  }
                                : null,
                          }
                    );
                  } else {
                    setOpenResourceTab((prev) => (prev === tab.id ? null : tab.id));
                  }
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="bottom-group bottom-group--display-tools">
            <div className="text-scale-group" role="group" aria-label="Live screen text size">
              <button
                type="button"
                className="text-scale-btn"
                onClick={() => handleAdjustTextScale(-5)}
                disabled={state.viewerAdjust.textScale <= 80}
                title="Decrease live lyrics & Bible text size (-5%) · Shortcut: Ctrl + -"
              >
                A−
              </button>
              <button
                type="button"
                className="text-scale-value"
                onClick={handleResetTextScale}
                title="Live screen text scale — click or press Ctrl + 0 to reset to 100%"
              >
                {state.viewerAdjust.textScale}%
              </button>
              <button
                type="button"
                className="text-scale-btn"
                onClick={() => handleAdjustTextScale(5)}
                disabled={state.viewerAdjust.textScale >= 140}
                title="Increase live lyrics & Bible text size (+5%) · Shortcut: Ctrl + +"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              className="resource-tab-btn"
              onClick={handleResetPanelLayout}
              title="Reset all column widths and preview heights back to balanced default sizes"
            >
              <Columns3 size={13} />
              <span>Reset Layout</span>
            </button>
          </div>

          <div className="bottom-group bottom-group--audio">
            <button
              type="button"
              className={`transport-btn transport-btn--sm transport-btn--mute ${
                state.isMuted ? 'transport-btn--muted' : ''
              }`}
              onClick={() => dispatch({ type: 'TOGGLE_MUTE' })}
              title={
                state.isMuted
                  ? `Unmute audio${shortcuts.enabled && shortcuts.mute ? ` (${shortcuts.mute})` : ''}`
                  : `Mute audio${shortcuts.enabled && shortcuts.mute ? ` (${shortcuts.mute})` : ''}`
              }
            >
              {state.isMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
              <span>{state.isMuted ? 'Muted' : 'Mute'}</span>
              {shortcuts.enabled && shortcuts.mute && <kbd>{shortcuts.mute}</kbd>}
            </button>
            <input
              type="range"
              className="volume-slider"
              min={0}
              max={100}
              value={state.isMuted ? 0 : state.volume}
              onChange={(e) => dispatch({ type: 'SET_VOLUME', volume: Number(e.target.value) })}
              title={`Master Volume (${state.isMuted ? 'Muted' : `${state.volume}%`}) · Shortcuts: Ctrl+↑ / Ctrl+↓${
                shortcuts.enabled && shortcuts.volumeDown && shortcuts.volumeUp
                  ? ` or ${shortcuts.volumeDown} / ${shortcuts.volumeUp}`
                  : ''
              }`}
              aria-label="Master Volume"
            />
            <select
              className="audio-output-select"
              value={selectedAudioSinkId}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedAudioSinkId(next);
                setExtraAudioSinkIds((prev) => prev.filter((id) => id !== next));
              }}
              title="Choose primary audio output: laptop speakers, HDMI TV, sound mixer, headphones, or phone"
              aria-label="Primary audio output device"
            >
              <option value="">Laptop Sound (Default)</option>
              <option value={PHONE_AUDIO_SINK_ID}>
                Phone Speaker / Earphone
              </option>
              {audioOutputs
                .filter((d) => d.deviceId !== 'default')
                .map((dev) => (
                  <option key={dev.deviceId} value={dev.deviceId}>
                    {dev.label}
                  </option>
                ))}
            </select>

            <div className="multi-speaker-anchor">
              <button
                type="button"
                className={`multi-speaker-btn ${
                  allSelectedAudioIds.length > 1 ? 'multi-speaker-btn--active' : ''
                }`}
                onClick={() => setShowMultiSpeakerMenu((prev) => !prev)}
                title="Send audio to 2 or more speakers simultaneously (e.g., PA Mixer + HDMI TV + Phone)"
                aria-expanded={showMultiSpeakerMenu}
              >
                <Volume2 size={13} />
                <span>
                  {allSelectedAudioIds.length > 1
                    ? `${allSelectedAudioIds.length} Speakers`
                    : '+ Multi'}
                </span>
              </button>

              {showMultiSpeakerMenu && (
                <div
                  className="multi-speaker-popover"
                  role="dialog"
                  aria-label="Multi-speaker audio outputs"
                >
                  <div className="multi-speaker-popover-head">
                    <div>
                      <strong>Multi-Speaker Output</strong>
                      <small>Check 2+ speakers to play audio together</small>
                    </div>
                    <button
                      type="button"
                      className="icon-btn icon-btn--xs"
                      onClick={() => setShowMultiSpeakerMenu(false)}
                      aria-label="Close multi-speaker menu"
                    >
                      <X size={13} />
                    </button>
                  </div>

                  <div className="multi-speaker-list">
                    {[
                      { id: '', label: 'Laptop Sound (Default)' },
                      { id: PHONE_AUDIO_SINK_ID, label: 'Phone Speaker / Earphone' },
                      ...audioOutputs
                        .filter((d) => d.deviceId !== 'default')
                        .map((d) => ({ id: d.deviceId, label: d.label })),
                    ].map((opt) => {
                      const isChecked = allSelectedAudioIds.includes(opt.id);
                      const isOnlyOne = isChecked && allSelectedAudioIds.length === 1;
                      return (
                        <label
                          key={opt.id || 'default'}
                          className={`multi-speaker-option ${
                            isChecked ? 'multi-speaker-option--checked' : ''
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={isOnlyOne}
                            onChange={() => toggleExtraAudioSink(opt.id)}
                          />
                          <span>{opt.label}</span>
                          {opt.id === selectedAudioSinkId && (
                            <em className="multi-speaker-primary-tag">Primary</em>
                          )}
                        </label>
                      );
                    })}
                  </div>

                  {allSelectedAudioIds.length > 1 && (
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm btn--full"
                      style={{ marginTop: 8 }}
                      onClick={() => setExtraAudioSinkIds([])}
                    >
                      Reset to Single Speaker Only
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ROW 2: Live Playback & Clicker · Freeze TV & Screen Overrides */}
        <div className="bottom-row bottom-row--live">
          <div className="bottom-group bottom-group--transport">
            <button
              type="button"
              className="transport-btn"
              onClick={() => dispatch({ type: 'PREV_SLIDE' })}
              title="Previous slide (Left Arrow)"
            >
              <ChevronLeft size={15} />
              <span>Previous</span>
            </button>

            <button
              type="button"
              className="transport-btn transport-btn--primary"
              onClick={() => dispatch({ type: 'NEXT_SLIDE' })}
              title="Next slide (Right Arrow)"
            >
              <span>NEXT</span>
              <ChevronRight size={16} />
            </button>

            <button
              type="button"
              className={`transport-btn ${state.isPlaying ? 'transport-btn--playing' : ''}`}
              onClick={() => dispatch({ type: 'TOGGLE_PLAY' })}
              title="Play or pause media (Space)"
            >
              {state.isPlaying ? <Pause size={14} /> : <Play size={14} />}
              <span>{state.isPlaying ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              className="transport-btn"
              onClick={() => {
                setLiveVideoEnded(false);
                dispatch({ type: 'RESTART_MEDIA' });
              }}
              title={`Restart current song, video, or slide deck from the beginning${
                shortcuts.enabled && shortcuts.restartMedia ? ` (${shortcuts.restartMedia})` : ''
              }`}
            >
              <RotateCcw size={14} />
              <span>Restart</span>
              {shortcuts.enabled && shortcuts.restartMedia && <kbd>{shortcuts.restartMedia}</kbd>}
            </button>

            <button
              type="button"
              className={`transport-btn ${
                state.choirClickerEnabled ? 'transport-btn--clicker-active' : ''
              }`}
              onClick={(e) => {
                e.currentTarget.blur();
                dispatch({ type: 'TOGGLE_CHOIR_CLICKER' });
              }}
              title={`Allow wireless presentation clicker for the entire service (advances all slides across every part; Space stays Play/Pause; Choir video & music stay uninterrupted)${
                shortcuts.enabled && shortcuts.toggleClicker ? ` (${shortcuts.toggleClicker})` : ''
              }`}
            >
              <Radio size={14} />
              <span>{state.choirClickerEnabled ? 'Clicker ON' : 'Clicker'}</span>
              {shortcuts.enabled && shortcuts.toggleClicker && <kbd>{shortcuts.toggleClicker}</kbd>}
            </button>
          </div>

          <div
            className="bottom-group bottom-group--emergency"
            role="group"
            aria-label="Live screen controls and emergency overrides"
          >
            <button
              type="button"
              className={`emergency-btn emergency-btn--freeze ${
                isTvFrozen ? 'emergency-btn--active' : ''
              }`}
              onClick={(e) => {
                e.currentTarget.blur();
                toggleFreezeTv();
              }}
              title={`Freeze congregation TV on the current slide while you edit or search privately${
                shortcuts.enabled && shortcuts.freezeTv ? ` (${shortcuts.freezeTv})` : ''
              }`}
            >
              <Snowflake size={14} />
              <span>{isTvFrozen ? 'FROZEN' : 'FREEZE TV'}</span>
              {shortcuts.enabled && shortcuts.freezeTv && <kbd>{shortcuts.freezeTv}</kbd>}
            </button>

            {state.emergency !== 'none' && (
              <button
                type="button"
                className="emergency-btn emergency-btn--resume"
                onClick={() => dispatch({ type: 'CLEAR_EMERGENCY' })}
                title="Exit Black/Logo/Clear Text and return immediately to your live screen"
              >
                <span>RESUME LIVE</span>
              </button>
            )}

            <button
              type="button"
              className={`emergency-btn emergency-btn--black ${
                state.emergency === 'black' ? 'emergency-btn--active' : ''
              }`}
              onClick={() => dispatch({ type: 'TOGGLE_EMERGENCY', emergency: 'black' })}
              title="Blank screens to pure black (B)"
            >
              <ShieldAlert size={14} />
              <span>BLACK</span>
              <kbd>{shortcuts.enabled && shortcuts.black ? shortcuts.black : 'B'}</kbd>
            </button>

            <button
              type="button"
              className={`emergency-btn emergency-btn--logo ${
                state.emergency === 'logo' ? 'emergency-btn--active' : ''
              }`}
              onClick={() => dispatch({ type: 'TOGGLE_EMERGENCY', emergency: 'logo' })}
              title="Show church name and theme background (L)"
            >
              <span>LOGO</span>
              <kbd>{shortcuts.enabled && shortcuts.logo ? shortcuts.logo : 'L'}</kbd>
            </button>

            <button
              type="button"
              className={`emergency-btn emergency-btn--clear ${
                state.emergency === 'clear-text' ? 'emergency-btn--active' : ''
              }`}
              onClick={() => dispatch({ type: 'TOGGLE_EMERGENCY', emergency: 'clear-text' })}
              title="Keep theme background, hide words (C)"
            >
              <Eraser size={14} />
              <span>CLEAR</span>
              <kbd>{shortcuts.enabled && shortcuts.clearText ? shortcuts.clearText : 'C'}</kbd>
            </button>
          </div>
        </div>
      </footer>

      {/* MODALS */}
      {pptTemplatesModal.open && (
        <PptTemplatesModal
          churchName={state.churchName}
          logoImageUrl={state.logoImageUrl}
          logoDisplayMode={state.logoDisplayMode}
          useLogoOnProgramCards={state.useLogoOnProgramCards}
          viewerAdjust={state.viewerAdjust}
          subtleMotion={state.subtleMotion}
          targetItem={pptTemplatesModal.targetItem}
          onApplyToTarget={(targetItemId, builtItem) => {
            const target = state.items.find((i) => i.id === targetItemId);
            if (!target) return;
            const patch: Partial<ServiceItem> = {
              title:
                targetItemId === 'svc-message' && !/^message\s*:/i.test(builtItem.title)
                  ? `Message: ${builtItem.title}`
                  : builtItem.title,
              subtitle: builtItem.subtitle,
              themeId: builtItem.themeId,
              videoUrl: undefined,
              videoFileName: undefined,
              slides: builtItem.slides,
            };
            dispatch({ type: 'UPDATE_ITEM', itemId: targetItemId, patch });
            setChurchLibrary(recordItemInLibrary({ ...target, ...patch }));
            dispatch({ type: 'PREVIEW_SLIDE', itemId: targetItemId, slideIndex: 0 });
            setInlineEditMode(true);
          }}
          onAddNewItem={(builtItem) => {
            setChurchLibrary(recordItemInLibrary(builtItem));
            dispatch({
              type: 'ADD_ITEM',
              item: builtItem,
              selectImmediately: true,
              attachToProgramPartId: selectedProgramCard?.id ?? null,
            });
            setInlineEditMode(true);
          }}
          onClose={() => setPptTemplatesModal({ open: false, targetItem: null })}
        />
      )}

      {showPhoneRemote && (
        <PhoneRemoteModal
          status={remoteStatus}
          busy={remoteBusy}
          onStart={async () => {
            setRemoteBusy(true);
            try {
              const next = await sanctuaryBridge.startRemoteServer();
              if (next) setRemoteStatus(next);
            } finally {
              setRemoteBusy(false);
            }
          }}
          onStop={async () => {
            setRemoteBusy(true);
            try {
              const next = await sanctuaryBridge.stopRemoteServer();
              if (next) setRemoteStatus(next);
            } finally {
              setRemoteBusy(false);
            }
          }}
          onRefresh={async () => {
            setRemoteBusy(true);
            try {
              const next = await sanctuaryBridge.selectRemoteAddress(null);
              if (next) setRemoteStatus(next);
            } finally {
              setRemoteBusy(false);
            }
          }}
          onSelectAddress={async (address) => {
            const next = await sanctuaryBridge.selectRemoteAddress(address);
            if (next) setRemoteStatus(next);
          }}
          onAllowFirewall={() => sanctuaryBridge.allowRemoteFirewall()}
          onStartTunnel={async () => {
            const next = await sanctuaryBridge.startRemoteTunnel();
            if (next) setRemoteStatus(next);
          }}
          onStopTunnel={async () => {
            const next = await sanctuaryBridge.stopRemoteTunnel();
            if (next) setRemoteStatus(next);
          }}
          onTogglePin={async (requirePin) => {
            const next = await sanctuaryBridge.setRemoteRequirePin(requirePin);
            if (next) setRemoteStatus(next);
          }}
          onRegeneratePin={async () => {
            const next = await sanctuaryBridge.regenerateRemotePin();
            if (next) setRemoteStatus(next);
          }}
          onClose={() => setShowPhoneRemote(false)}
        />
      )}

      {showDisplaySettings && (
        <DisplaySettingsModal
          status={displayStatus}
          themeId={state.themeId}
          churchName={state.churchName}
          logoImageUrl={state.logoImageUrl}
          logoImageName={state.logoImageName}
          logoDisplayMode={state.logoDisplayMode}
          useLogoOnProgramCards={state.useLogoOnProgramCards}
          onChangeChurchName={(churchName) =>
            dispatch({ type: 'SET_CHURCH_NAME', churchName })
          }
          onPickLogoImage={() => void handlePickLogoImage()}
          onRemoveLogoImage={() =>
            dispatch({
              type: 'SET_LOGO_SETTINGS',
              patch: { logoImageUrl: null, logoImageName: null },
            })
          }
          onChangeLogoDisplayMode={(logoDisplayMode) =>
            dispatch({ type: 'SET_LOGO_SETTINGS', patch: { logoDisplayMode } })
          }
          onToggleLogoOnProgramCards={(useLogoOnProgramCards) =>
            dispatch({ type: 'SET_LOGO_SETTINGS', patch: { useLogoOnProgramCards } })
          }
          onUpdateAssignments={(partial) => void handleUpdateAssignments(partial)}
          onSwapDisplays={() => void handleSwapDisplays()}
          onIdentifyDisplays={() => void handleIdentifyDisplays()}
          onClose={() => setShowDisplaySettings(false)}
        />
      )}

      {showAddModal && (
        <AddSlideModal
          onAdd={(item) => {
            setChurchLibrary(recordItemInLibrary(item));
            dispatch({
              type: 'ADD_ITEM',
              item,
              selectImmediately: true,
              attachToProgramPartId: pendingAttachPartId,
            });
            setPendingAttachPartId(null);
          }}
          onClose={() => {
            setShowAddModal(false);
            setPendingAttachPartId(null);
          }}
        />
      )}

      {programModalState.open && (
        <ProgramPartModal
          part={programModalState.part}
          items={state.items}
          themeId={state.themeId}
          churchName={state.churchName}
          onSave={(savedPart, isNew, newServiceItem) => {
            if (isNew) {
              dispatch({
                type: 'ADD_PROGRAM_PART',
                part: newServiceItem ? { ...savedPart, linkedItemId: null } : savedPart,
                selectImmediately: !newServiceItem,
              });
              if (newServiceItem) {
                dispatch({
                  type: 'ADD_ITEM',
                  item: newServiceItem,
                  selectImmediately: true,
                  attachToProgramPartId: savedPart.id,
                });
              }
            } else {
              dispatch({
                type: 'UPDATE_PROGRAM_PART',
                partId: savedPart.id,
                patch: savedPart,
              });
            }
          }}
          onDelete={(partId) => dispatch({ type: 'REMOVE_PROGRAM_PART', partId })}
          onCreateAndAttachItem={(partId) => {
            setProgramModalState({ open: false, part: null });
            setPendingAttachPartId(partId);
            setShowAddModal(true);
          }}
          onClose={() => setProgramModalState({ open: false, part: null })}
        />
      )}
      {hymnalModalState.open && (
        <HymnalLibraryModal
          targetSlot={hymnalModalState.targetSlot}
          savedHymns={churchLibrary.hymns}
          onClose={() => setHymnalModalState({ open: false, targetSlot: null })}
          onSelectBaptistHymn={handleSelectBaptistHymn}
          onSelectSavedHymn={handleSelectSavedHymn}
          onSaveCustomHymn={(customItem, options) => {
            setChurchLibrary(recordItemInLibrary(customItem));
            handleSelectSavedHymn(customItem, options);
          }}
          onRemoveSavedHymn={(itemId) =>
            setChurchLibrary(removeFromChurchLibrary('hymns', itemId))
          }
        />
      )}

      {bibleModalState.open && (
        <BiblePanelModal
          initialQuery={bibleModalState.initialQuery}
          targetSlot={bibleModalState.targetSlot ?? null}
          defaultResponsiveReading={Boolean(bibleModalState.defaultResponsiveReading)}
          onAddToService={(item) => {
            const slot = bibleModalState.targetSlot;
            if (slot) {
              const prefix = getSlotTitlePrefix(slot.id);
              dispatch({
                type: 'UPDATE_ITEM',
                itemId: slot.id,
                patch: {
                  title: prefix ? `${prefix}: ${item.title}` : item.title,
                  subtitle: item.subtitle,
                  bibleMeta: item.bibleMeta,
                  slides: item.slides,
                },
              });
              dispatch({ type: 'PREVIEW_SLIDE', itemId: slot.id, slideIndex: 0 });
            } else {
              dispatch({
                type: 'ADD_ITEM',
                item,
                selectImmediately: true,
                attachToProgramPartId: selectedProgramCard?.id ?? null,
              });
            }
          }}
          onSendLiveNow={(item) => {
            const slot = bibleModalState.targetSlot;
            if (slot) {
              const prefix = getSlotTitlePrefix(slot.id);
              dispatch({
                type: 'UPDATE_ITEM',
                itemId: slot.id,
                patch: {
                  title: prefix ? `${prefix}: ${item.title}` : item.title,
                  subtitle: item.subtitle,
                  bibleMeta: item.bibleMeta,
                  slides: item.slides,
                },
              });
              dispatch({ type: 'GO_LIVE', itemId: slot.id, slideIndex: 0 });
            } else {
              dispatch({
                type: 'ADD_ITEM',
                item,
                selectImmediately: true,
                goLiveImmediately: true,
              });
            }
          }}
          onClose={() =>
            setBibleModalState({
              open: false,
              initialQuery: '',
              targetSlot: null,
              defaultResponsiveReading: false,
            })
          }
        />
      )}

      {showViewerAdjust && (
        <ViewerAdjustModal
          adjust={state.viewerAdjust}
          onChange={(patch) => dispatch({ type: 'SET_VIEWER_ADJUST', patch })}
          onReset={() => dispatch({ type: 'RESET_VIEWER_ADJUST' })}
          onClose={() => setShowViewerAdjust(false)}
        />
      )}

      {showServicesModal && (
        <ServicesManagerModal
          activeServiceId={state.activeServiceId}
          activeServiceName={state.activeServiceName}
          activeServiceDate={state.activeServiceDate}
          savedServices={savedServices}
          customTemplate={customTemplate}
          onSaveNewService={handleSaveNewService}
          onUpdateActiveService={handleUpdateActiveService}
          onOpenService={handleOpenSavedService}
          onDuplicateService={handleDuplicateSavedService}
          onDeleteService={handleDeleteSavedService}
          onStartFreshTemplate={handleStartFreshTemplate}
          onSaveAsCustomTemplate={handleSaveAsCustomTemplate}
          onClearCustomTemplate={handleClearCustomTemplate}
          onExportServiceFile={handleExportServiceFile}
          onImportServiceFile={handleImportServiceFile}
          onClose={() => setShowServicesModal(false)}
        />
      )}

      {churchToolsModal.open && (
        <ChurchToolsModal
          initialTab={churchToolsModal.tab}
          churchName={state.churchName}
          countdown={countdown}
          announcementLoop={announcementLoop}
          stageAlert={stageAlert}
          shortcuts={shortcuts}
          onUpdateCountdown={(next) => {
            setCountdown(next);
            if (next.active) {
              setAnnouncementLoop((prev) => ({ ...prev, active: false }));
              setFrozenTvSnapshot(null);
              dispatch({ type: 'CLEAR_EMERGENCY' });
            }
          }}
          onUpdateAnnouncementLoop={(next) => {
            setAnnouncementLoop(next);
            if (next.active) {
              setCountdown((prev) => ({ ...prev, active: false, endsAt: null }));
              setFrozenTvSnapshot(null);
              dispatch({ type: 'CLEAR_EMERGENCY' });
            }
          }}
          onUpdateStageAlert={setStageAlert}
          onUpdateShortcuts={setShortcuts}
          onLaunchCovenant={handleLaunchCovenant}
          onSyncCovenantSlides={(updatedSlides) => {
            const existing = state.items.find((i) => i.id === CHURCH_COVENANT_ITEM_ID);
            if (existing) {
              dispatch({
                type: 'UPDATE_ITEM',
                itemId: existing.id,
                patch: { slides: updatedSlides },
              });
            }
          }}
          onClose={() => setChurchToolsModal((prev) => ({ ...prev, open: false }))}
        />
      )}

      {sermonAssistantTargetItemId && (() => {
        const target = state.items.find((i) => i.id === sermonAssistantTargetItemId);
        if (!target) return null;
        return (
          <SermonAssistantModal
            churchName={state.churchName}
            onApplyDeck={(generatedTitle, slides, goLive) => {
              const patch: Partial<ServiceItem> = {
                title: `Message: ${generatedTitle}`,
                subtitle: `${slides.length} creative slides · Offline Outline Assistant`,
                slides,
              };
              dispatch({
                type: 'UPDATE_ITEM',
                itemId: target.id,
                patch,
              });
              setChurchLibrary(recordItemInLibrary({ ...target, ...patch }));
              if (goLive) {
                dispatch({ type: 'GO_LIVE', itemId: target.id, slideIndex: 0 });
              } else {
                dispatch({ type: 'PREVIEW_SLIDE', itemId: target.id, slideIndex: 0 });
              }
            }}
            onClose={() => setSermonAssistantTargetItemId(null)}
          />
        );
      })()}

      {showBulletinMaker && (
        <BulletinMakerModal
          churchName={state.churchName}
          serviceDate={state.activeServiceDate ?? undefined}
          program={state.program}
          items={state.items}
          announcements={announcementLoop.slides}
          onClose={() => setShowBulletinMaker(false)}
        />
      )}

      {aiScannerTargetItem && (
        <HymnAiScannerModal
          targetItemTitle={aiScannerTargetItem.title}
          onApplySlides={(result) => {
            const patch: Partial<ServiceItem> = {
              title: result.title,
              subtitle: result.subtitle,
              author: result.author,
              videoUrl: undefined,
              videoFileName: undefined,
              slides: result.slides,
            };
            dispatch({
              type: 'UPDATE_ITEM',
              itemId: aiScannerTargetItem.id,
              patch,
            });
            setChurchLibrary(recordItemInLibrary({ ...aiScannerTargetItem, ...patch }));
            dispatch({
              type: 'PREVIEW_SLIDE',
              itemId: aiScannerTargetItem.id,
              slideIndex: 0,
            });
          }}
          onClose={() => setAiScannerTargetItemId(null)}
        />
      )}

      {showScreenShareModal && (
        <ScreenShareModal
          screenShare={screenShare}
          isElectron={displayStatus.isElectron}
          onStartShare={(next) => {
            setFrozenTvSnapshot(null);
            setCountdown((c) => ({ ...c, active: false, endsAt: null }));
            setAnnouncementLoop((a) => ({ ...a, active: false }));
            dispatch({ type: 'CLEAR_EMERGENCY' });
            setScreenShare(next);
          }}
          onUpdateShare={(patch) => setScreenShare((prev) => ({ ...prev, ...patch }))}
          onStopShare={() =>
            setScreenShare((prev) => ({ ...prev, active: false, sourceId: null }))
          }
          onClose={() => setShowScreenShareModal(false)}
        />
      )}

      {themePickerTarget && (
        <ThemeGalleryModal
          title={
            themePickerTarget.kind === 'service'
              ? 'Worship Theme Studio'
              : themePickerTarget.kind === 'item'
                ? `Theme for ${themePickerTarget.title}`
                : themePickerTarget.kind === 'slide'
                  ? `Slide Color: ${themePickerTarget.label}`
                  : `Holding Card Theme: ${themePickerTarget.name}`
          }
          subtitle={
            themePickerTarget.kind === 'service'
              ? 'Choose the default look for your service — or pick different pastel & creative colors per slide.'
              : 'Pick any Pastel Family, Creative, or Classic theme for this specific part, or use the service default.'
          }
          currentThemeId={
            themePickerTarget.kind === 'service'
              ? state.themeId
              : themePickerTarget.currentThemeId
          }
          defaultThemeId={state.themeId}
          subtleMotion={state.subtleMotion}
          onToggleSubtleMotion={() => dispatch({ type: 'TOGGLE_SUBTLE_MOTION' })}
          allowResetToDefault={themePickerTarget.kind !== 'service'}
          onSelectTheme={(themeId) => {
            if (themePickerTarget.kind === 'service') {
              dispatch({ type: 'SET_THEME', themeId });
            } else if (themePickerTarget.kind === 'item') {
              dispatch({
                type: 'UPDATE_ITEM',
                itemId: themePickerTarget.itemId,
                patch: { themeId },
              });
            } else if (themePickerTarget.kind === 'slide') {
              dispatch({
                type: 'SET_SLIDE_THEME',
                itemId: themePickerTarget.itemId,
                slideIndex: themePickerTarget.slideIndex,
                themeId,
              });
            } else {
              dispatch({
                type: 'UPDATE_PROGRAM_PART',
                partId: themePickerTarget.partId,
                patch: { themeId },
              });
            }
          }}
          onResetToDefault={() => {
            if (themePickerTarget.kind === 'item') {
              dispatch({
                type: 'UPDATE_ITEM',
                itemId: themePickerTarget.itemId,
                patch: { themeId: undefined },
              });
            } else if (themePickerTarget.kind === 'slide') {
              dispatch({
                type: 'SET_SLIDE_THEME',
                itemId: themePickerTarget.itemId,
                slideIndex: themePickerTarget.slideIndex,
                themeId: undefined,
              });
            } else if (themePickerTarget.kind === 'program') {
              dispatch({
                type: 'UPDATE_PROGRAM_PART',
                partId: themePickerTarget.partId,
                patch: { themeId: undefined },
              });
            }
          }}
          onClose={() => setThemePickerTarget(null)}
        />
      )}
    </div>
  );
};
