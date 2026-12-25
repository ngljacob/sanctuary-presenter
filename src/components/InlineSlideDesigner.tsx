import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Bold,
  BookOpen,
  Check,
  Columns2,
  Copy,
  Image as ImageIcon,
  Italic,
  Layers,
  LayoutTemplate,
  Palette,
  Plus,
  Redo2,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import {
  SINGLE_SLIDE_LAYOUT_PRESETS,
  SingleSlideLayoutPreset,
} from '../data/pptTemplates';
import {
  BIBLE_VERSION_META,
  BibleVersionId,
  inferScriptureMetaFromItem,
} from '../lib/bibleEngine';
import { sanctuaryBridge } from '../lib/bridge';
import {
  LiveOutputSnapshot,
  LogoDisplayMode,
  SermonElementIcon,
  ServiceItem,
  Slide,
  SlideStyle,
  SlideVisualElements,
  ThemeId,
  ViewerAdjustments,
} from '../types/presentation';
import { OutputStage } from './OutputStage';
import {
  SERMON_ELEMENT_ICONS,
  SermonGraphicSvg,
  SLIDE_FONT_OPTIONS,
} from './SermonElements';

interface InlineSlideDesignerProps {
  item: ServiceItem;
  activeSlideIndex: number;
  themeId: ThemeId;
  subtleMotion: boolean;
  churchName: string;
  logoImageUrl: string | null;
  logoDisplayMode: LogoDisplayMode;
  useLogoOnProgramCards: boolean;
  viewerAdjust: ViewerAdjustments;
  onSelectSlideIndex: (index: number) => void;
  onUpdateSlide: (slideIndex: number, patch: Partial<Slide>) => void;
  onUpdateAllSlidesStyle?: (stylePatch: Partial<SlideStyle>) => void;
  onApplyStyleToAll: (
    style: SlideStyle | undefined,
    elements: SlideVisualElements | undefined,
    slideThemeId: ThemeId | undefined
  ) => void;
  onAddSlide: (slide: Slide, afterIndex: number) => void;
  onDeleteSlide: (slideIndex: number) => void;
  onMoveSlide: (fromIndex: number, toIndex: number) => void;
  onOpenSlideThemePicker: (slideIndex: number) => void;
  onOpenTemplatesGallery?: () => void;
  onSwitchBibleConfig?: (config: {
    primaryVersion: BibleVersionId;
    secondaryVersion: BibleVersionId | null;
    layout: 'per-verse' | 'grouped';
  }) => void | Promise<void>;
  onReplaceSlides?: (slides: Slide[]) => void;
  onSendCurrentLive: (slideIndex: number) => void;
  onClose: () => void;
}

type DesignerTab = 'content' | 'style' | 'elements' | 'layouts';

const QUICK_BADGES = ['POINT 1', 'POINT 2', 'POINT 3', 'KEY VERSE', 'APPLICATION', 'PRAYER'];

const QUICK_COLORS = [
  { label: 'Ivory', value: '#FFF9F0' },
  { label: 'Charcoal', value: '#262320' },
  { label: 'Navy', value: '#1B2542' },
  { label: 'Gold', value: '#C99B3B' },
  { label: 'Plum', value: '#7A549E' },
  { label: 'Sage', value: '#3B785D' },
  { label: 'Ocean', value: '#2B6E9E' },
  { label: 'Crimson', value: '#8E2A3A' },
];

/**
 * Inline enlarged Canva-style Slide Designer that occupies the center panel
 * right between SERVICE ORDER and TV (CONGREGATION) — keeping both live screens
 * and the service order completely visible while you design!
 */
export const InlineSlideDesigner: React.FC<InlineSlideDesignerProps> = ({
  item,
  activeSlideIndex,
  themeId,
  subtleMotion,
  churchName,
  logoImageUrl,
  logoDisplayMode,
  useLogoOnProgramCards,
  viewerAdjust,
  onSelectSlideIndex,
  onUpdateSlide,
  onUpdateAllSlidesStyle,
  onApplyStyleToAll,
  onAddSlide,
  onDeleteSlide,
  onMoveSlide,
  onOpenSlideThemePicker,
  onOpenTemplatesGallery,
  onSwitchBibleConfig,
  onReplaceSlides,
  onSendCurrentLive,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<DesignerTab>('content');
  const [switchingBible, setSwitchingBible] = useState(false);

  // Quick Undo / Redo (Ctrl+Z / Ctrl+Y) slide snapshot history
  const [undoStack, setUndoStack] = useState<Slide[][]>([]);
  const [redoStack, setRedoStack] = useState<Slide[][]>([]);
  const lastSlidesJsonRef = useRef<string>(JSON.stringify(item.slides));
  const lastItemIdRef = useRef<string>(item.id);
  const skipNextHistoryRef = useRef<boolean>(false);

  useEffect(() => {
    const serialized = JSON.stringify(item.slides);
    if (lastItemIdRef.current !== item.id) {
      lastItemIdRef.current = item.id;
      lastSlidesJsonRef.current = serialized;
      setUndoStack([]);
      setRedoStack([]);
      return;
    }
    if (serialized === lastSlidesJsonRef.current) return;
    if (skipNextHistoryRef.current) {
      skipNextHistoryRef.current = false;
      lastSlidesJsonRef.current = serialized;
      return;
    }
    try {
      const prevSlides = JSON.parse(lastSlidesJsonRef.current) as Slide[];
      setUndoStack((prev) => [...prev.slice(-29), prevSlides]);
      setRedoStack([]);
    } catch {
      // Ignore
    }
    lastSlidesJsonRef.current = serialized;
  }, [item.id, item.slides]);

  const handleUndo = () => {
    if (!onReplaceSlides || undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    const currentSnapshot = JSON.parse(JSON.stringify(item.slides)) as Slide[];
    skipNextHistoryRef.current = true;
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev.slice(-29), currentSnapshot]);
    onReplaceSlides(previous);
  };

  const handleRedo = () => {
    if (!onReplaceSlides || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    const currentSnapshot = JSON.parse(JSON.stringify(item.slides)) as Slide[];
    skipNextHistoryRef.current = true;
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev.slice(-29), currentSnapshot]);
    onReplaceSlides(next);
  };

  useEffect(() => {
    if (!onReplaceSlides) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        if (undoStack.length > 0) {
          e.preventDefault();
          handleUndo();
        }
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        if (redoStack.length > 0) {
          e.preventDefault();
          handleRedo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const scriptureMeta = useMemo(() => inferScriptureMetaFromItem(item), [item]);

  const handleBibleSwitch = async (next: {
    primaryVersion: BibleVersionId;
    secondaryVersion: BibleVersionId | null;
    layout: 'per-verse' | 'grouped';
  }) => {
    if (!onSwitchBibleConfig) return;
    setSwitchingBible(true);
    try {
      await onSwitchBibleConfig(next);
    } finally {
      setSwitchingBible(false);
    }
  };
  const [styleScope, setStyleScope] = useState<'all' | 'single'>(() =>
    item.slides.length > 1 ? 'all' : 'single'
  );
  const [appliedAllFeedback, setAppliedAllFeedback] = useState(false);

  const safeIndex = Math.max(0, Math.min(activeSlideIndex, Math.max(0, item.slides.length - 1)));
  const currentSlide = item.slides[safeIndex];

  const previewSnapshot = useMemo<LiveOutputSnapshot>(
    () => ({
      mode: 'same',
      emergency: 'none',
      themeId,
      subtleMotion,
      churchName,
      logoImageUrl,
      logoDisplayMode,
      useLogoOnProgramCards,
      viewerAdjust,
      tvSlide: currentSlide
        ? {
            itemId: item.id,
            itemTitle: item.title,
            itemType: item.type,
            itemThemeId: item.themeId,
            slideIndex: safeIndex,
            totalSlides: item.slides.length,
            slide: currentSlide,
          }
        : null,
      monitorSlide: null,
      nextSlide: null,
      isPlaying: false,
      videoSeek: null,
      volume: 80,
      isMuted: true,
    }),
    [
      themeId,
      subtleMotion,
      churchName,
      logoImageUrl,
      logoDisplayMode,
      useLogoOnProgramCards,
      viewerAdjust,
      item,
      currentSlide,
      safeIndex,
    ]
  );

  if (!currentSlide) return null;

  const style = currentSlide.style ?? {};
  const elements = currentSlide.elements ?? {};
  const isProseSlide =
    item.type === 'scripture' ||
    item.type === 'sermon' ||
    item.type === 'welcome' ||
    Boolean(currentSlide.isTitleSlide);
  const isEffectivelyBold =
    style.bold !== undefined ? style.bold : !isProseSlide;

  const updateStyle = (patch: Partial<SlideStyle>) => {
    if (styleScope === 'all' && item.slides.length > 1 && onUpdateAllSlidesStyle) {
      onUpdateAllSlidesStyle(patch);
      return;
    }
    onUpdateSlide(safeIndex, {
      style: {
        ...(currentSlide.style ?? {}),
        ...patch,
      },
    });
  };

  const updateElements = (patch: Partial<SlideVisualElements>) => {
    onUpdateSlide(safeIndex, {
      elements: {
        ...(currentSlide.elements ?? {}),
        ...patch,
      },
    });
  };

  const handleAddTextSlide = () => {
    const newSlide: Slide = {
      id: `${item.id}-slide-${Date.now()}`,
      label:
        item.type === 'hymn' || item.type === 'choir'
          ? `V${item.slides.length}`
          : `Slide ${item.slides.length + 1}`,
      heading: undefined,
      lines: [],
    };
    onAddSlide(newSlide, safeIndex);
    onSelectSlideIndex(safeIndex + 1);
  };

  const handleDuplicate = () => {
    const copy: Slide = {
      ...currentSlide,
      id: `${item.id}-dup-${Date.now()}`,
      label: `${currentSlide.label} (Copy)`,
      lines: [...currentSlide.lines],
      style: currentSlide.style ? { ...currentSlide.style } : undefined,
      elements: currentSlide.elements ? { ...currentSlide.elements } : undefined,
    };
    onAddSlide(copy, safeIndex);
    onSelectSlideIndex(safeIndex + 1);
  };

  const handleReplaceImage = async () => {
    const picked = await sanctuaryBridge.pickImageFile();
    if (!picked) return;
    onUpdateSlide(safeIndex, { imageUrl: picked.mediaUrl });
  };

  const handlePickBackgroundPhoto = async () => {
    const picked = await sanctuaryBridge.pickImageFile();
    if (!picked) return;
    onUpdateSlide(safeIndex, {
      backgroundImageUrl: picked.mediaUrl,
      backgroundDim: currentSlide.backgroundDim ?? 45,
    });
  };

  const handleApplyLayoutPreset = (preset: SingleSlideLayoutPreset) => {
    onUpdateSlide(safeIndex, {
      isTitleSlide: preset.isTitleSlide ?? false,
      themeId: preset.themeId ?? currentSlide.themeId,
      style: { ...preset.style },
      elements: { ...preset.elements },
    });
  };

  const handleInsertLayoutSlide = (preset: SingleSlideLayoutPreset) => {
    const newSlide: Slide = {
      id: `${item.id}-tpl-${Date.now()}`,
      label: preset.name,
      heading: preset.sampleHeading,
      lines: [...preset.sampleLines],
      isTitleSlide: preset.isTitleSlide,
      themeId: preset.themeId ?? currentSlide.themeId,
      style: { ...preset.style },
      elements: { ...preset.elements },
    };
    onAddSlide(newSlide, safeIndex);
    onSelectSlideIndex(safeIndex + 1);
  };

  const handleMove = (delta: -1 | 1) => {
    const target = safeIndex + delta;
    if (target < 0 || target >= item.slides.length) return;
    onMoveSlide(safeIndex, target);
    onSelectSlideIndex(target);
  };

  const handleDelete = () => {
    if (item.slides.length <= 1) return;
    onDeleteSlide(safeIndex);
    onSelectSlideIndex(Math.max(0, safeIndex - 1));
  };

  const handleApplyToAll = () => {
    onApplyStyleToAll(currentSlide.style, currentSlide.elements, currentSlide.themeId);
    setAppliedAllFeedback(true);
    window.setTimeout(() => setAppliedAllFeedback(false), 1800);
  };

  return (
    <div className="inline-designer-root">
      {/* Top inline action bar */}
      <div className="inline-designer-topbar">
        <div className="inline-designer-title">
          <Sparkles size={14} className="gallery-title-icon" />
          <span>
            Editing Slide {safeIndex + 1} of {item.slides.length}: <strong>{currentSlide.label}</strong>
          </span>
        </div>

        <div className="inline-designer-top-actions">
          {onReplaceSlides && (
            <>
              <button
                type="button"
                className="btn btn--secondary btn--xs"
                onClick={handleUndo}
                disabled={undoStack.length === 0}
                title="Undo last slide edit (Ctrl+Z)"
              >
                <Undo2 size={12} />
                Undo
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--xs"
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                title="Redo slide edit (Ctrl+Y)"
              >
                <Redo2 size={12} />
                Redo
              </button>
            </>
          )}
          <button
            type="button"
            className="btn btn--secondary btn--xs"
            onClick={() => onOpenSlideThemePicker(safeIndex)}
            title="Pick a Pastel or Creative background theme for this slide"
          >
            <Palette size={12} />
            Background
          </button>
          {item.slides.length > 1 && (
            <button
              type="button"
              className="btn btn--secondary btn--xs"
              onClick={handleApplyToAll}
              title="Apply this slide's font, colors, and sermon elements to every slide in this item"
            >
              <Layers size={12} />
              {appliedAllFeedback ? 'Applied to All!' : 'Apply Style to All Slides'}
            </button>
          )}
          <button
            type="button"
            className="btn btn--live-send btn--xs"
            onClick={() => onSendCurrentLive(safeIndex)}
            title="Send this slide straight to the live screen"
          >
            Live
          </button>
          <button
            type="button"
            className="btn btn--primary btn--xs"
            onClick={onClose}
          >
            <Check size={12} />
            Done Editing
          </button>
        </div>
      </div>

      {/* Enlarged 16:9 Live Slide Canvas (fills the center workspace!) */}
      <div className="inline-designer-canvas-wrap">
        <div
          className="inline-designer-enlarged-stage"
          onDoubleClick={() => onSendCurrentLive(safeIndex)}
          title="Live enlarged slide canvas — double-click to send live"
        >
          <OutputStage role="tv" snapshot={previewSnapshot} isPreview />
        </div>
      </div>

      {/* Compact Slide Filmstrip + Reorder / Insert / Duplicate / Delete */}
      <div className="inline-designer-strip">
        <div className="inline-designer-strip-pills">
          {item.slides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              className={`part-pill ${idx === safeIndex ? 'part-pill--preview' : ''}`}
              onClick={() => onSelectSlideIndex(idx)}
            >
              {idx + 1}. {slide.label}
            </button>
          ))}
        </div>

        <div className="inline-designer-strip-tools">
          <button
            type="button"
            className="btn btn--secondary btn--xs"
            onClick={handleAddTextSlide}
            title="Insert new slide after current"
          >
            <Plus size={12} />
            Slide
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--xs"
            onClick={() => handleMove(-1)}
            disabled={safeIndex === 0}
            title="Move slide left"
          >
            <ArrowLeft size={12} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--xs"
            onClick={() => handleMove(1)}
            disabled={safeIndex === item.slides.length - 1}
            title="Move slide right"
          >
            <ArrowRight size={12} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--xs"
            onClick={handleDuplicate}
            title="Duplicate slide"
          >
            <Copy size={12} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--xs icon-btn--danger"
            onClick={handleDelete}
            disabled={item.slides.length <= 1}
            title="Delete slide"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Canva-style Inspector Tabs */}
      <div className="designer-tabs">
        <button
          type="button"
          className={`designer-tab ${activeTab === 'content' ? 'designer-tab--active' : ''}`}
          onClick={() => setActiveTab('content')}
        >
          <Type size={13} />
          Text &amp; Content
        </button>
        <button
          type="button"
          className={`designer-tab ${activeTab === 'style' ? 'designer-tab--active' : ''}`}
          onClick={() => setActiveTab('style')}
        >
          <Palette size={13} />
          Font &amp; Style
        </button>
        <button
          type="button"
          className={`designer-tab ${activeTab === 'elements' ? 'designer-tab--active' : ''}`}
          onClick={() => setActiveTab('elements')}
        >
          <Sparkles size={13} />
          Sermon Elements
        </button>
        <button
          type="button"
          className={`designer-tab ${activeTab === 'layouts' ? 'designer-tab--active' : ''}`}
          onClick={() => setActiveTab('layouts')}
        >
          <LayoutTemplate size={13} />
          Layouts &amp; Photo BG
        </button>
      </div>

      {/* Scrollable Inspector Controls */}
      <div className="designer-tab-body inline-designer-inspector">
        {activeTab === 'content' && (
          <>
            {scriptureMeta && onSwitchBibleConfig && (
              <div className="inline-bible-switcher">
                <div className="inline-bible-switcher-row">
                  <span className="inline-bible-switcher-title">
                    <BookOpen size={13} />
                    Bible Version &amp; Side-by-Side
                    {switchingBible ? ' (Updating...)' : ''}
                  </span>
                  <div className="inline-bible-switcher-controls">
                    <button
                      type="button"
                      className={`target-chip ${
                        scriptureMeta.secondaryVersion ? 'target-chip--active' : ''
                      }`}
                      disabled={switchingBible}
                      onClick={() => {
                        if (scriptureMeta.secondaryVersion) {
                          void handleBibleSwitch({
                            primaryVersion: scriptureMeta.primaryVersion,
                            secondaryVersion: null,
                            layout: scriptureMeta.layout,
                          });
                        } else {
                          const defaultSecond: BibleVersionId =
                            scriptureMeta.primaryVersion === 'hiligaynon' ? 'kjv' : 'hiligaynon';
                          void handleBibleSwitch({
                            primaryVersion: scriptureMeta.primaryVersion,
                            secondaryVersion: defaultSecond,
                            layout: scriptureMeta.layout,
                          });
                        }
                      }}
                      title="Toggle between single Bible version and side-by-side two-version view"
                    >
                      <Columns2 size={12} />
                      {scriptureMeta.secondaryVersion ? 'Side-by-Side: ON' : 'Single Version'}
                    </button>

                    <button
                      type="button"
                      className="target-chip"
                      disabled={switchingBible}
                      onClick={() =>
                        void handleBibleSwitch({
                          primaryVersion: scriptureMeta.primaryVersion,
                          secondaryVersion: scriptureMeta.secondaryVersion,
                          layout:
                            scriptureMeta.layout === 'per-verse' ? 'grouped' : 'per-verse',
                        })
                      }
                      title="Switch between 1 verse per slide or grouped verses"
                    >
                      {scriptureMeta.layout === 'per-verse' ? '1 Verse / Slide' : 'Grouped'}
                    </button>
                  </div>
                </div>

                <div className="inline-bible-switcher-row">
                  <div className="bible-version-segmented" role="group" aria-label="Primary Bible version">
                    {(['kjv', 'hiligaynon', 'esv', 'niv'] as BibleVersionId[]).map((ver) => (
                      <button
                        key={ver}
                        type="button"
                        disabled={switchingBible}
                        className={`bible-seg-btn ${
                          scriptureMeta.primaryVersion === ver ? 'active' : ''
                        }`}
                        onClick={() => {
                          const nextSecondary =
                            scriptureMeta.secondaryVersion === ver
                              ? scriptureMeta.primaryVersion
                              : scriptureMeta.secondaryVersion;
                          void handleBibleSwitch({
                            primaryVersion: ver,
                            secondaryVersion: nextSecondary,
                            layout: scriptureMeta.layout,
                          });
                        }}
                      >
                        {ver === 'hiligaynon' ? 'Hiligaynon' : BIBLE_VERSION_META[ver].shortLabel}
                      </button>
                    ))}
                  </div>

                  {scriptureMeta.secondaryVersion && (
                    <div className="inline-bible-switcher-controls">
                      <select
                        className="select-input select-input--compact"
                        aria-label="Second Bible version for side-by-side"
                        disabled={switchingBible}
                        value={scriptureMeta.secondaryVersion}
                        onChange={(e) => {
                          const nextSec = e.target.value as BibleVersionId;
                          void handleBibleSwitch({
                            primaryVersion: scriptureMeta.primaryVersion,
                            secondaryVersion: nextSec,
                            layout: scriptureMeta.layout,
                          });
                        }}
                      >
                        {(['kjv', 'hiligaynon', 'esv', 'niv'] as BibleVersionId[])
                          .filter((v) => v !== scriptureMeta.primaryVersion)
                          .map((v) => (
                            <option key={v} value={v}>
                              + {v === 'hiligaynon' ? 'Hiligaynon' : BIBLE_VERSION_META[v].shortLabel}
                            </option>
                          ))}
                      </select>

                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        disabled={switchingBible}
                        onClick={() =>
                          void handleBibleSwitch({
                            primaryVersion: scriptureMeta.secondaryVersion!,
                            secondaryVersion: scriptureMeta.primaryVersion,
                            layout: scriptureMeta.layout,
                          })
                        }
                        title="Swap left and right Bible translations across all slides"
                      >
                        <ArrowLeftRight size={12} />
                        Swap ⇄
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="assignment-grid">
              <label className="field">
                <span className="field-label">Slide Label</span>
                <input
                  type="text"
                  className="text-input"
                  value={currentSlide.label}
                  onChange={(e) => onUpdateSlide(safeIndex, { label: e.target.value })}
                  placeholder="e.g. Title, V1, Chorus, Point 1"
                />
              </label>

              <label className="field">
                <span className="field-label">Heading (optional)</span>
                <input
                  type="text"
                  className="text-input"
                  value={currentSlide.heading ?? ''}
                  onChange={(e) =>
                    onUpdateSlide(safeIndex, { heading: e.target.value || undefined })
                  }
                  placeholder="e.g. John 3:16 or Amazing Grace"
                  disabled={Boolean(currentSlide.imageUrl)}
                />
              </label>
            </div>

            {currentSlide.dualColumns && (
              <div className="inline-dual-swap-bar">
                <span>
                  Side-by-Side Columns:{' '}
                  <strong>{currentSlide.dualColumns.leftVersion}</strong> (Left) ·{' '}
                  <strong>{currentSlide.dualColumns.rightVersion}</strong> (Right)
                </span>
                <button
                  type="button"
                  className="btn btn--secondary btn--xs"
                  onClick={() => {
                    const dc = currentSlide.dualColumns!;
                    onUpdateSlide(safeIndex, {
                      dualColumns: {
                        leftVersion: dc.rightVersion,
                        leftLines: dc.rightLines,
                        rightVersion: dc.leftVersion,
                        rightLines: dc.leftLines,
                      },
                      footer: `${dc.rightVersion} / ${dc.leftVersion}`,
                    });
                  }}
                >
                  <ArrowLeftRight size={12} />
                  Swap Left ⇄ Right
                </button>
              </div>
            )}

            {currentSlide.imageUrl ? (
              <div className="ppt-slide-edit-actions">
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => void handleReplaceImage()}
                >
                  <ImageIcon size={13} />
                  Replace Slide Image
                </button>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() =>
                    onUpdateSlide(safeIndex, {
                      imageUrl: undefined,
                      lines: currentSlide.lines.length > 0 ? currentSlide.lines : [],
                    })
                  }
                >
                  Convert to Editable Text Slide
                </button>
              </div>
            ) : (
              <>
                <label className="field">
                  <span className="field-label">
                    {item.type === 'hymn' || item.type === 'choir'
                      ? 'Song Verse / Lyrics (optional)'
                      : 'Slide Words (optional)'}
                  </span>
                  <textarea
                    className="textarea-input"
                    rows={3}
                    value={currentSlide.lines.join('\n')}
                    onChange={(e) =>
                      onUpdateSlide(safeIndex, {
                        lines: e.target.value.trim() === '' ? [] : e.target.value.split('\n'),
                      })
                    }
                    placeholder={
                      item.type === 'hymn' || item.type === 'choir'
                        ? 'Type song verse or lyrics here (optional — leave blank until ready)'
                        : 'Type slide words here (optional — leave blank until ready)'
                    }
                  />
                </label>

                <div className="assignment-grid">
                  <label className="field">
                    <span className="field-label">Footer (optional)</span>
                    <input
                      type="text"
                      className="text-input"
                      value={currentSlide.footer ?? ''}
                      onChange={(e) =>
                        onUpdateSlide(safeIndex, { footer: e.target.value || undefined })
                      }
                    />
                  </label>

                  <div className="field">
                    <span className="field-label">Slide Type &amp; Image</span>
                    <div className="designer-inline-row">
                      <label className="scanner-mini-check">
                        <input
                          type="checkbox"
                          checked={Boolean(currentSlide.isTitleSlide)}
                          onChange={(e) =>
                            onUpdateSlide(safeIndex, { isTitleSlide: e.target.checked })
                          }
                        />
                        Title Cover
                      </label>
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        onClick={() => void handleReplaceImage()}
                      >
                        <ImageIcon size={12} /> Full Image
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            <label className="field">
              <span className="field-label">Stage / Speaker Notes</span>
              <input
                type="text"
                className="text-input"
                value={currentSlide.stageNotes ?? ''}
                onChange={(e) =>
                  onUpdateSlide(safeIndex, { stageNotes: e.target.value || undefined })
                }
                placeholder="Shown on Monitor in Stage Cues mode"
              />
            </label>
          </>
        )}

        {activeTab === 'style' && (
          <>
            {item.slides.length > 1 && onUpdateAllSlidesStyle && (
              <div className="style-scope-bar">
                <span className="style-scope-label">Apply font &amp; style changes to:</span>
                <div className="style-scope-toggle" role="group" aria-label="Style scope">
                  <button
                    type="button"
                    className={`target-chip ${styleScope === 'all' ? 'target-chip--active' : ''}`}
                    onClick={() => setStyleScope('all')}
                  >
                    All {item.slides.length} Slides
                  </button>
                  <button
                    type="button"
                    className={`target-chip ${styleScope === 'single' ? 'target-chip--active' : ''}`}
                    onClick={() => setStyleScope('single')}
                  >
                    Only Slide {safeIndex + 1} ({currentSlide.label})
                  </button>
                </div>
              </div>
            )}

            <div className="field">
              <span className="field-label">Font Family</span>
              <div className="font-picker-grid">
                <button
                  type="button"
                  className={`font-chip ${!style.fontFamily ? 'font-chip--active' : ''}`}
                  onClick={() => updateStyle({ fontFamily: undefined })}
                  title="Use the active worship theme's curated font pairing"
                >
                  <span className="font-chip-name">Theme Default</span>
                </button>
                {SLIDE_FONT_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`font-chip ${style.fontFamily === f.id ? 'font-chip--active' : ''}`}
                    style={{ fontFamily: f.cssValue }}
                    onClick={() => updateStyle({ fontFamily: f.id })}
                    title={f.feel}
                  >
                    <span className="font-chip-name">{f.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="assignment-grid">
              <div className="field">
                <span className="field-label">Alignment &amp; Style</span>
                <div className="designer-format-bar">
                  <button
                    type="button"
                    className={`target-chip ${
                      style.textAlign === 'left' ? 'target-chip--active' : ''
                    }`}
                    onClick={() => updateStyle({ textAlign: 'left' })}
                    title="Align Left"
                  >
                    <AlignLeft size={13} />
                  </button>
                  <button
                    type="button"
                    className={`target-chip ${
                      !style.textAlign || style.textAlign === 'center' ? 'target-chip--active' : ''
                    }`}
                    onClick={() => updateStyle({ textAlign: 'center' })}
                    title="Align Center"
                  >
                    <AlignCenter size={13} />
                  </button>
                  <button
                    type="button"
                    className={`target-chip ${
                      style.textAlign === 'right' ? 'target-chip--active' : ''
                    }`}
                    onClick={() => updateStyle({ textAlign: 'right' })}
                    title="Align Right"
                  >
                    <AlignRight size={13} />
                  </button>
                  <span className="designer-sep" />
                  <button
                    type="button"
                    className={`target-chip ${isEffectivelyBold ? 'target-chip--active' : ''}`}
                    onClick={() => updateStyle({ bold: !isEffectivelyBold })}
                    title="Bold"
                  >
                    <Bold size={13} />
                  </button>
                  <button
                    type="button"
                    className={`target-chip ${style.italic ? 'target-chip--active' : ''}`}
                    onClick={() => updateStyle({ italic: !style.italic })}
                    title="Italic"
                  >
                    <Italic size={13} />
                  </button>
                  <button
                    type="button"
                    className={`target-chip ${style.uppercase ? 'target-chip--active' : ''}`}
                    onClick={() => updateStyle({ uppercase: !style.uppercase })}
                    title="Uppercase"
                  >
                    AA
                  </button>
                  <button
                    type="button"
                    className={`target-chip ${style.textShadow ? 'target-chip--active' : ''}`}
                    onClick={() => updateStyle({ textShadow: !style.textShadow })}
                    title="Drop Shadow"
                  >
                    Shadow
                  </button>
                </div>
              </div>
            </div>

            <div className="assignment-grid">
              <label className="field">
                <div className="adjust-label-row">
                  <span className="field-label">Heading Size</span>
                  <span className="adjust-value">{style.headingScale ?? 100}%</span>
                </div>
                <input
                  type="range"
                  className="adjust-slider"
                  min={60}
                  max={160}
                  step={5}
                  value={style.headingScale ?? 100}
                  onChange={(e) => updateStyle({ headingScale: Number(e.target.value) })}
                />
              </label>

              <label className="field">
                <div className="adjust-label-row">
                  <span className="field-label">Body / Lyrics Size</span>
                  <span className="adjust-value">{style.bodyScale ?? 100}%</span>
                </div>
                <input
                  type="range"
                  className="adjust-slider"
                  min={60}
                  max={160}
                  step={5}
                  value={style.bodyScale ?? 100}
                  onChange={(e) => updateStyle({ bodyScale: Number(e.target.value) })}
                />
              </label>
            </div>

            <div className="assignment-grid">
              <div className="field">
                <span className="field-label">Text Color</span>
                <div className="color-swatches-row">
                  <input
                    type="color"
                    className="color-input-native"
                    value={style.textColor ?? '#2E2A27'}
                    onChange={(e) => updateStyle({ textColor: e.target.value })}
                  />
                  {QUICK_COLORS.map((c) => (
                    <button
                      key={`txt-${c.value}`}
                      type="button"
                      className={`color-dot-btn ${
                        style.textColor === c.value ? 'color-dot-btn--active' : ''
                      }`}
                      style={{ background: c.value }}
                      onClick={() => updateStyle({ textColor: c.value })}
                      title={c.label}
                    />
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">Heading / Accent Color</span>
                <div className="color-swatches-row">
                  <input
                    type="color"
                    className="color-input-native"
                    value={style.accentColor ?? '#A9853F'}
                    onChange={(e) => updateStyle({ accentColor: e.target.value })}
                  />
                  {QUICK_COLORS.map((c) => (
                    <button
                      key={`acc-${c.value}`}
                      type="button"
                      className={`color-dot-btn ${
                        style.accentColor === c.value ? 'color-dot-btn--active' : ''
                      }`}
                      style={{ background: c.value }}
                      onClick={() => updateStyle({ accentColor: c.value })}
                      title={c.label}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="designer-inline-row">
              <button
                type="button"
                className="btn btn--secondary btn--xs"
                onClick={() => onUpdateSlide(safeIndex, { style: undefined })}
              >
                <RotateCcw size={12} />
                Reset Style
              </button>
            </div>
          </>
        )}

        {activeTab === 'elements' && (
          <>
            <div className="field">
              <span className="field-label">Built-in Sermon &amp; Worship Graphic</span>
              <div className="element-icons-grid">
                <button
                  type="button"
                  className={`element-icon-card ${!elements.icon ? 'element-icon-card--active' : ''}`}
                  onClick={() => updateElements({ icon: null })}
                >
                  <span className="element-none-dash">—</span>
                  <span>None</span>
                </button>
                {SERMON_ELEMENT_ICONS.map((el) => (
                  <button
                    key={el.id}
                    type="button"
                    className={`element-icon-card ${
                      elements.icon === el.id ? 'element-icon-card--active' : ''
                    }`}
                    onClick={() =>
                      updateElements({
                        icon: el.id as SermonElementIcon,
                        iconPosition: elements.iconPosition ?? 'top',
                      })
                    }
                  >
                    <SermonGraphicSvg icon={el.id} color="#D9A441" className="element-card-svg" />
                    <span>{el.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {elements.icon && (
              <div className="field">
                <span className="field-label">Graphic Placement</span>
                <div className="logo-style-segmented">
                  {(
                    [
                      ['top', 'Above Heading'],
                      ['corner', 'Top-Right Corner'],
                      ['watermark', 'Subtle Watermark'],
                    ] as const
                  ).map(([pos, label]) => (
                    <button
                      key={pos}
                      type="button"
                      className={`target-chip ${
                        (elements.iconPosition ?? 'top') === pos ? 'target-chip--active' : ''
                      }`}
                      onClick={() => updateElements({ iconPosition: pos })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="field">
              <span className="field-label">Sermon Point / Label Badge</span>
              <div className="badge-presets-row">
                <input
                  type="text"
                  className="text-input badge-custom-input"
                  value={elements.badgeText ?? ''}
                  onChange={(e) => updateElements({ badgeText: e.target.value || undefined })}
                  placeholder="e.g. POINT 1, KEY VERSE"
                />
                {QUICK_BADGES.map((badge) => (
                  <button
                    key={badge}
                    type="button"
                    className={`bible-history-chip ${
                      elements.badgeText === badge ? 'target-chip--active' : ''
                    }`}
                    onClick={() =>
                      updateElements({
                        badgeText: elements.badgeText === badge ? undefined : badge,
                      })
                    }
                  >
                    {badge}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">Layout &amp; Framing Elements</span>
              <div className="element-toggles-grid">
                <label className="checkbox-row checkbox-row--compact">
                  <input
                    type="checkbox"
                    checked={Boolean(elements.showDivider)}
                    onChange={(e) => updateElements({ showDivider: e.target.checked })}
                  />
                  <span>
                    <strong>Gold Divider Line</strong>
                  </span>
                </label>
                <label className="checkbox-row checkbox-row--compact">
                  <input
                    type="checkbox"
                    checked={Boolean(elements.showCalloutBox)}
                    onChange={(e) => updateElements({ showCalloutBox: e.target.checked })}
                  />
                  <span>
                    <strong>Scripture / Quote Box</strong>
                  </span>
                </label>
                <label className="checkbox-row checkbox-row--compact">
                  <input
                    type="checkbox"
                    checked={Boolean(elements.showFrameBorder)}
                    onChange={(e) => updateElements({ showFrameBorder: e.target.checked })}
                  />
                  <span>
                    <strong>Editorial Corner Frame</strong>
                  </span>
                </label>
              </div>
            </div>
          </>
        )}

        {activeTab === 'layouts' && (
          <>
            <div className="field">
              <div className="designer-layouts-head">
                <span className="field-label">
                  1-Click Canva Slide Layouts (Restyle Current or Insert New)
                </span>
                {onOpenTemplatesGallery && (
                  <button
                    type="button"
                    className="btn btn--primary btn--xs"
                    onClick={onOpenTemplatesGallery}
                  >
                    <LayoutTemplate size={12} />
                    Browse Full PPT Decks
                  </button>
                )}
              </div>

              <div className="layout-presets-grid">
                {SINGLE_SLIDE_LAYOUT_PRESETS.map((preset) => (
                  <div key={preset.id} className="layout-preset-card">
                    <div className="layout-preset-info">
                      <strong>{preset.name}</strong>
                      <small>{preset.description}</small>
                    </div>
                    <div className="layout-preset-actions">
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        onClick={() => handleApplyLayoutPreset(preset)}
                        title="Apply this layout's font, framing, and elements to the current slide without erasing your text"
                      >
                        Apply Style
                      </button>
                      <button
                        type="button"
                        className="btn btn--primary btn--xs"
                        onClick={() => handleInsertLayoutSlide(preset)}
                        title="Insert a new pre-styled slide right after the current slide"
                      >
                        <Plus size={11} />
                        Insert
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">Custom Photo Background (Behind Slide Text)</span>
              <div className="designer-inline-row">
                <button
                  type="button"
                  className="btn btn--secondary btn--xs"
                  onClick={() => void handlePickBackgroundPhoto()}
                >
                  <ImageIcon size={12} />
                  {currentSlide.backgroundImageUrl ? 'Change Photo Background' : 'Upload Photo Background'}
                </button>
                {currentSlide.backgroundImageUrl && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--xs"
                    onClick={() =>
                      onUpdateSlide(safeIndex, {
                        backgroundImageUrl: undefined,
                        backgroundDim: undefined,
                      })
                    }
                  >
                    Remove Photo
                  </button>
                )}
              </div>

              {currentSlide.backgroundImageUrl && (
                <div className="adjust-slider-block" style={{ marginTop: 8 }}>
                  <div className="adjust-slider-head">
                    <span>Photo Darkening Scrim (for readable text)</span>
                    <strong>{currentSlide.backgroundDim ?? 45}%</strong>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    step={5}
                    value={currentSlide.backgroundDim ?? 45}
                    onChange={(e) =>
                      onUpdateSlide(safeIndex, { backgroundDim: Number(e.target.value) })
                    }
                  />
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
