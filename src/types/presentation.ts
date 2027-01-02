export type OutputRole = 'tv' | 'monitor';

export type ScreenMode = 'same' | 'choir' | 'stage' | 'separate';

export type SeparateTarget = 'both' | 'tv' | 'monitor';

export type EmergencyState = 'none' | 'black' | 'logo' | 'clear-text';

export type ServiceItemType =
  | 'welcome'
  | 'hymn'
  | 'scripture'
  | 'choir'
  | 'sermon'
  | 'media'
  | 'program-card';

export type ResourceTab = 'hymns' | 'bible' | 'slides' | 'media';

export type ThemeFamily = 'pastel' | 'creative' | 'classic';

export type ThemeId =
  | 'grace-ivory'
  | 'pastel-dawn'
  | 'pastel-sage'
  | 'pastel-lavender'
  | 'pastel-peach'
  | 'pastel-sky'
  | 'pastel-butter'
  | 'pastel-rose-quartz'
  | 'pastel-matcha-oat'
  | 'pastel-periwinkle-cloud'
  | 'christmas-pastel-holly'
  | 'easter-spring-lilies'
  | 'cathedral-arch'
  | 'morning-sunbeams'
  | 'botanical-olive'
  | 'sanctuary-linen'
  | 'aurora-praise'
  | 'golden-hour'
  | 'stained-glass-prism'
  | 'sanctuary-cross-glow'
  | 'botanical-gold-frame'
  | 'christmas-crimson'
  | 'christmas-candlelight'
  | 'christmas-bethlehem'
  | 'easter-resurrection-dawn'
  | 'easter-empty-tomb'
  | 'easter-royal-crown'
  | 'still-waters'
  | 'calvary'
  | 'evergreen'
  | 'starlight';

export type ThemeMotifType =
  | 'light'
  | 'water'
  | 'cross'
  | 'stars'
  | 'pastel-bloom'
  | 'arch'
  | 'sunbeams'
  | 'botanical'
  | 'linen-frame'
  | 'aurora'
  | 'horizon'
  | 'rose-silk'
  | 'matcha-wash'
  | 'periwinkle-cloud'
  | 'stained-glass'
  | 'cross-glow'
  | 'botanical-gold'
  | 'christmas-crimson'
  | 'christmas-candlelight'
  | 'christmas-bethlehem'
  | 'christmas-holly'
  | 'easter-sunrise'
  | 'easter-empty-tomb'
  | 'easter-crown'
  | 'easter-lilies';

export type ThemeTextureStyle = 'paper' | 'linen' | 'silk' | 'velvet';

export type ThemeMotionType = 'rays' | 'motes' | 'aurora' | 'clouds' | 'shimmer';

export type ThemeTag =
  | 'Textured'
  | 'Botanical'
  | 'Motion'
  | 'High-Contrast'
  | 'Sacred'
  | 'Editorial'
  | 'Prism'
  | 'Christmas'
  | 'Easter';

export interface WorshipTheme {
  id: ThemeId;
  name: string;
  family: ThemeFamily;
  feel: string;
  backgroundCss: string;
  previewSwatch: string;
  textColor: string;
  mutedTextColor: string;
  accentColor: string;
  isDark: boolean;
  motif: ThemeMotifType;
  texture: ThemeTextureStyle;
  motionType: ThemeMotionType;
  textShadowCss: string;
  headingFontCss: string;
  bodyFontCss: string;
  tags: ThemeTag[];
}

export interface ChoirCue {
  keySignature: string;
  timeSignature: string;
  tempo: string;
  measureRange: string;
  vocalCue: string;
  dynamics: string;
  melodyNotes: string[];
}

export type SlideFontFamily =
  | 'atkinson'
  | 'source-sans'
  | 'lora'
  | 'inter'
  | 'georgia'
  | 'palatino'
  | 'garamond'
  | 'trebuchet'
  | 'display'
  | 'script';

export type SermonElementIcon =
  | 'cross'
  | 'bible'
  | 'dove'
  | 'crown'
  | 'heart'
  | 'sunburst'
  | 'olive'
  | 'waves';

export interface SlideStyle {
  fontFamily?: SlideFontFamily;
  headingScale?: number; // 60 to 160 (%)
  bodyScale?: number; // 60 to 160 (%)
  textAlign?: 'left' | 'center' | 'right';
  bold?: boolean;
  italic?: boolean;
  uppercase?: boolean;
  textShadow?: boolean;
  textColor?: string;
  accentColor?: string;
}

export interface SlideVisualElements {
  /** Built-in sermon/worship SVG emblem */
  icon?: SermonElementIcon | null;
  iconPosition?: 'top' | 'watermark' | 'corner';
  /** Pill tag above heading, e.g. "POINT 1", "KEY VERSE", "APPLICATION" */
  badgeText?: string;
  /** Decorative gold hairline divider with center diamond */
  showDivider?: boolean;
  /** Soft translucent quote/callout card framing the body text */
  showCalloutBox?: boolean;
  /** Editorial double-line corner border frame */
  showFrameBorder?: boolean;
}

export interface DualBibleColumns {
  leftVersion: string;
  leftLines: string[];
  rightVersion: string;
  rightLines: string[];
}

export type ReaderRole = 'leader' | 'congregation' | 'all';

export interface Slide {
  id: string;
  label: string;
  heading?: string;
  lines: string[];
  footer?: string;
  stageNotes?: string;
  choirCue?: ChoirCue;
  /** Optional Responsive Reading cue shown on TV & Monitor (Leader / Congregation / All Together) */
  readerRole?: ReaderRole;
  /** Marks a dedicated title cover slide (e.g. Hymn Title on page 1) */
  isTitleSlide?: boolean;
  /** Optional Canva-style per-slide typography & color overrides */
  style?: SlideStyle;
  /** Optional built-in sermon graphics & callout elements */
  elements?: SlideVisualElements;
  /** Optional side-by-side dual Bible version layout (e.g. KJV + ESV) */
  dualColumns?: DualBibleColumns;
  /** Optional exported still image (e.g. from imported PowerPoint .pptx/.ppt) */
  imageUrl?: string;
  /** Optional custom background photo rendered behind slide text with a readability scrim */
  backgroundImageUrl?: string;
  /** Readability scrim opacity (0 to 80, default 45) when backgroundImageUrl is set */
  backgroundDim?: number;
  /** Optional per-slide theme override (e.g. different pastel colors per slide) */
  themeId?: ThemeId;
}

export interface ScriptureBibleMeta {
  bookIndex: number;
  chapter: number;
  startVerse: number;
  endVerse: number;
  primaryVersion: 'kjv' | 'hiligaynon' | 'esv' | 'niv';
  secondaryVersion: 'kjv' | 'hiligaynon' | 'esv' | 'niv' | null;
  layout: 'per-verse' | 'grouped';
}

export interface ServiceItem {
  id: string;
  title: string;
  subtitle?: string;
  type: ServiceItemType;
  keySignature?: string;
  author?: string;
  /** Optional item-level theme override */
  themeId?: ThemeId;
  /** Structured reference & translation config for in-place Bible version switching */
  bibleMeta?: ScriptureBibleMeta;
  /** Fullscreen video played on TV/Same output (e.g. Opening Song video or video hymn) */
  videoUrl?: string;
  videoFileName?: string;
  /** Cue start time in seconds when sending this video live */
  videoStartTime?: number;
  /** Video with musical notes played on the Choir Monitor while TV shows clean lyrics */
  choirVideoUrl?: string;
  choirVideoFileName?: string;
  /** Cue start time in seconds for the Choir Notes Video */
  choirVideoStartTime?: number;
  slides: Slide[];
}

export type ProgramPartType =
  | 'holding'
  | 'hymn'
  | 'special-number'
  | 'scripture'
  | 'choir'
  | 'sermon'
  | 'media';

export interface ProgramPart {
  id: string;
  name: string;
  partType?: ProgramPartType;
  leader?: string;
  linkedItemId: string | null;
  preferredMode?: ScreenMode;
  /** Optional holding-card theme override */
  themeId?: ThemeId;
  fallbackHeading: string;
  fallbackSubtext?: string;
  stageNotes?: string;
}

export interface SlideRef {
  itemId: string;
  slideIndex: number;
}

export interface SongLeaderCue {
  tone: 'info' | 'neutral' | 'heads-up' | 'last-verse' | 'ending';
  badge: string;
  detail: string;
}

export interface ResolvedSlide {
  itemId: string;
  itemTitle: string;
  itemType: ServiceItemType;
  itemThemeId?: ThemeId;
  slideIndex: number;
  totalSlides: number;
  slide: Slide;
  songLeaderCue?: SongLeaderCue;
  keySignature?: string;
  author?: string;
  videoUrl?: string;
  videoFileName?: string;
  videoStartTime?: number;
  choirVideoUrl?: string;
  choirVideoFileName?: string;
  choirVideoStartTime?: number;
}

export type LogoDisplayMode = 'emblem' | 'fullscreen';

export interface ViewerAdjustments {
  /** Text scale percentage (80 to 140, default 100) */
  textScale: number;
  /** Vertical placement of text on the congregation screen */
  verticalAlign: 'top' | 'center' | 'bottom';
  /** Subtle dark scrim overlay (0 to 60%) for brighter rooms */
  bgDim: number;
  /** Horizontal margin preset */
  margins: 'compact' | 'standard' | 'wide';
}

export interface VideoSeekCommand {
  /** Target time in seconds */
  time: number;
  /** Monotonic counter so seeking to the same timestamp twice still triggers */
  seq: number;
}

export interface StageAlertState {
  text: string;
  active: boolean;
  /** Duration in seconds (0 = stay until manually cleared) */
  durationSeconds?: number;
  /** Epoch ms when the alert auto-clears (null/undefined = manual only) */
  expiresAt?: number | null;
}

export interface ShortcutPreferences {
  enabled: boolean;
  black: string;
  logo: string;
  clearText: string;
  announcements: string;
  countdown: string;
  covenant: string;
  openAlert: string;
  clearAlert: string;
  mute?: string;
  volumeUp?: string;
  volumeDown?: string;
  restartMedia?: string;
  toggleClicker?: string;
  freezeTv?: string;
  present?: string;
  screenShare?: string;
}

export interface DesktopCaptureSource {
  id: string;
  name: string;
  kind: 'window' | 'screen';
  thumbnailDataUrl: string;
  appIconDataUrl: string | null;
}

export interface ScreenShareState {
  active: boolean;
  sourceId: string | null;
  sourceName: string;
  sourceKind: 'window' | 'screen';
  target: 'tv' | 'both';
  /** Optional top crop percentage (0 to 20) to hide browser tabs/address bar */
  cropTopPct: number;
}

export interface CountdownState {
  active: boolean;
  endsAt: number | null;
  durationSeconds: number;
  label: string;
  showChurchLogo: boolean;
  audioUrl?: string;
  audioFileName?: string;
}

export interface AnnouncementSlide {
  id: string;
  title: string;
  body?: string;
  imageUrl?: string;
  fileName?: string;
}

export interface AnnouncementLoopState {
  active: boolean;
  intervalSeconds: number;
  currentIndex: number;
  slides: AnnouncementSlide[];
}

export type LowerThirdBgMode = 'green' | 'blue' | 'transparent';

export interface LiveOutputSnapshot {
  mode: ScreenMode;
  emergency: EmergencyState;
  themeId: ThemeId;
  subtleMotion: boolean;
  churchName: string;
  logoImageUrl: string | null;
  logoDisplayMode: LogoDisplayMode;
  useLogoOnProgramCards: boolean;
  viewerAdjust: ViewerAdjustments;
  tvSlide: ResolvedSlide | null;
  monitorSlide: ResolvedSlide | null;
  nextSlide: {
    itemTitle: string;
    slide: Slide;
    isNextItem: boolean;
  } | null;
  isPlaying: boolean;
  videoSeek: VideoSeekCommand | null;
  /** Periodic master playback timestamp (seconds) from TV to keep Monitor & external windows frame-synced */
  videoSyncTime?: number;
  volume: number;
  isMuted: boolean;
  stageAlert?: StageAlertState | null;
  countdown?: CountdownState | null;
  announcementLoop?: AnnouncementLoopState | null;
  screenShare?: ScreenShareState | null;
}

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

export interface RemoteNetworkOption {
  interfaceName: string;
  address: string;
  url: string;
  kind: 'wifi' | 'usb' | 'hotspot' | 'ethernet' | 'other';
}

export interface RemoteServerStatus {
  running: boolean;
  port: number;
  primaryUrl: string | null;
  connectUrl: string | null;
  selectedAddress: string | null;
  allUrls: string[];
  networks: RemoteNetworkOption[];
  pin: string;
  requirePin: boolean;
  connectedClients: number;
  qrDataUrl: string | null;
  publicUrl?: string | null;
  publicConnectUrl?: string | null;
  publicQrDataUrl?: string | null;
  tunnelStatus?: 'off' | 'starting' | 'active' | 'error';
  tunnelError?: string | null;
  error?: string | null;
}

export interface RemoteScreenPreview {
  kind:
    | 'slide'
    | 'video'
    | 'image'
    | 'logo'
    | 'black'
    | 'clear-text'
    | 'stage'
    | 'choir-video'
    | 'empty';
  badge: string;
  itemTitle: string;
  slideLabel: string;
  heading?: string;
  lines: string[];
  dualColumns?: DualBibleColumns;
  backgroundCss: string;
  textColor: string;
  accentColor: string;
  mutedTextColor: string;
  headingFontCss: string;
  bodyFontCss: string;
  textShadowCss: string;
  textAlign?: 'left' | 'center' | 'right';
  bold?: boolean;
  italic?: boolean;
  uppercase?: boolean;
  imageUrl?: string | null;
  logoImageUrl?: string | null;
  logoDisplayMode?: LogoDisplayMode;
  useLogoOnCard?: boolean;
  videoUrl?: string | null;
  videoFileName?: string | null;
  secondaryCaption?: string;
  nextPreviewText?: string;
}

export interface RemoteStatePayload {
  churchName: string;
  emergency: EmergencyState;
  isPlaying: boolean;
  choirClickerEnabled: boolean;
  screenMode?: ScreenMode;
  activeRoute?: 'tv' | 'monitor' | 'both';
  videoTime?: number;
  videoDuration?: number;
  audioToPhone?: boolean;
  volume?: number;
  isMuted?: boolean;
  liveItemId: string | null;
  liveSlideIndex: number;
  liveItemTitle: string;
  liveSlideLabel: string;
  liveHeading?: string;
  liveLines: string[];
  liveIsVideo: boolean;
  liveIsChoir: boolean;
  nextLabel?: string;
  isReturnToSaved?: boolean;
  tvPreview?: RemoteScreenPreview;
  monitorPreview?: RemoteScreenPreview;
  activeItemSlides: Array<{ index: number; label: string; preview: string }>;
  items: Array<{
    id: string;
    title: string;
    type: string;
    slideCount: number;
    hasVideo: boolean;
  }>;
  program: Array<{
    id: string;
    name: string;
    linkedItemId: string | null;
    fallbackHeading: string;
  }>;
}

export type RemoteCommand =
  | { type: 'NEXT_SLIDE' }
  | { type: 'PREV_SLIDE' }
  | { type: 'NEXT_SERVICE_ITEM' }
  | { type: 'TOGGLE_PLAY' }
  | { type: 'SEEK_RELATIVE'; deltaSeconds: number }
  | { type: 'TOGGLE_MUTE' }
  | { type: 'SET_VOLUME'; volume: number }
  | { type: 'TOGGLE_EMERGENCY'; emergency: Exclude<EmergencyState, 'none'> }
  | { type: 'CLEAR_EMERGENCY' }
  | { type: 'GO_LIVE'; itemId: string; slideIndex: number }
  | { type: 'GO_LIVE_PROGRAM_PART'; partId: string }
  | { type: 'TOGGLE_CHOIR_CLICKER' }
  | { type: 'SET_OUTPUT_ROUTE'; route: 'tv' | 'monitor' | 'both' }
  | { type: 'TRIGGER_COVENANT' }
  | { type: 'TOGGLE_ANNOUNCEMENTS' }
  | { type: 'TOGGLE_COUNTDOWN' }
  | { type: 'SEND_STAGE_ALERT'; text: string; durationSeconds?: number }
  | { type: 'CLEAR_STAGE_ALERT' };
