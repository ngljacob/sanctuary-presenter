import React, { useMemo, useState } from 'react';
import { Check, LayoutTemplate, Plus, Sparkles, X } from 'lucide-react';
import {
  instantiatePptTemplateDeck,
  PPT_TEMPLATE_DECKS,
  PptTemplateCategory,
  PptTemplateDeck,
} from '../data/pptTemplates';
import {
  LiveOutputSnapshot,
  LogoDisplayMode,
  ServiceItem,
  Slide,
  ThemeId,
  ViewerAdjustments,
} from '../types/presentation';
import { OutputStage } from './OutputStage';

interface PptTemplatesModalProps {
  churchName: string;
  logoImageUrl: string | null;
  logoDisplayMode: LogoDisplayMode;
  useLogoOnProgramCards: boolean;
  viewerAdjust: ViewerAdjustments;
  subtleMotion: boolean;
  /** Optional target item (e.g. Message) so operator can apply directly into that slot */
  targetItem?: { id: string; title: string } | null;
  onApplyToTarget?: (targetItemId: string, builtItem: ServiceItem) => void;
  onAddNewItem: (builtItem: ServiceItem) => void;
  onClose: () => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | PptTemplateCategory; label: string }> = [
  { id: 'all', label: 'All Templates' },
  { id: 'sermon', label: 'Sermon Decks' },
  { id: 'welcome', label: 'Welcome & Info' },
  { id: 'worship', label: 'Worship & Prayer' },
  { id: 'seasonal', label: 'Christmas & Easter' },
];

export const PptTemplatesModal: React.FC<PptTemplatesModalProps> = ({
  churchName,
  logoImageUrl,
  logoDisplayMode,
  useLogoOnProgramCards,
  viewerAdjust,
  subtleMotion,
  targetItem,
  onApplyToTarget,
  onAddNewItem,
  onClose,
}) => {
  const [category, setCategory] = useState<'all' | PptTemplateCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(PPT_TEMPLATE_DECKS[0].id);
  const [customTitle, setCustomTitle] = useState('');
  const [customSubtitle, setCustomSubtitle] = useState('');

  const filteredDecks = useMemo(() => {
    if (category === 'all') return PPT_TEMPLATE_DECKS;
    return PPT_TEMPLATE_DECKS.filter((d) => d.category === category);
  }, [category]);

  const selectedDeck: PptTemplateDeck = useMemo(() => {
    return (
      PPT_TEMPLATE_DECKS.find((d) => d.id === selectedId) ??
      filteredDecks[0] ??
      PPT_TEMPLATE_DECKS[0]
    );
  }, [selectedId, filteredDecks]);

  const makePreviewSnapshot = (
    deck: PptTemplateDeck,
    slideRaw: Omit<Slide, 'id'>,
    slideIndex: number
  ): LiveOutputSnapshot => {
    const slide: Slide = {
      ...slideRaw,
      id: `preview-${deck.id}-${slideIndex}`,
      heading:
        slideIndex === 0 && deck.id === selectedDeck.id && customTitle.trim()
          ? customTitle.trim()
          : slideRaw.heading,
      lines:
        slideIndex === 0 && deck.id === selectedDeck.id && customSubtitle.trim()
          ? [customSubtitle.trim()]
          : slideRaw.lines,
    };
    return {
      mode: 'same',
      emergency: 'none',
      themeId: (slide.themeId ?? deck.defaultThemeId) as ThemeId,
      subtleMotion,
      churchName,
      logoImageUrl,
      logoDisplayMode,
      useLogoOnProgramCards,
      viewerAdjust,
      tvSlide: {
        itemId: deck.id,
        itemTitle: deck.name,
        itemType: deck.itemType,
        itemThemeId: deck.defaultThemeId,
        slideIndex,
        totalSlides: deck.slides.length,
        slide,
      },
      monitorSlide: null,
      nextSlide: null,
      isPlaying: false,
      videoSeek: null,
      volume: 80,
      isMuted: true,
    };
  };

  const handleUseForTarget = () => {
    if (!targetItem || !onApplyToTarget) return;
    const built = instantiatePptTemplateDeck(selectedDeck, {
      customTitle: customTitle.trim() || undefined,
      customSubtitle: customSubtitle.trim() || undefined,
    });
    onApplyToTarget(targetItem.id, built);
    onClose();
  };

  const handleAddNew = () => {
    const built = instantiatePptTemplateDeck(selectedDeck, {
      customTitle: customTitle.trim() || undefined,
      customSubtitle: customSubtitle.trim() || undefined,
    });
    onAddNewItem(built);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card--ppt-templates"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ppt-templates-title"
      >
        <div className="modal-header">
          <div className="bible-modal-heading">
            <div className="bible-title-row">
              <h2 id="ppt-templates-title" className="gallery-title">
                <LayoutTemplate size={17} className="gallery-title-icon" />
                Presentation Templates
              </h2>
              <span className="bible-header-badge">100% Offline · Editable Decks</span>
            </div>
            <p className="modal-subtitle">
              Choose a Canva-style church deck and customize every title, verse, point, font, and background right inside Sanctuary.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="gallery-filter-bar">
          <div className="gallery-tabs" role="tablist" aria-label="Template Categories">
            {CATEGORY_TABS.map((tab) => {
              const count =
                tab.id === 'all'
                  ? PPT_TEMPLATE_DECKS.length
                  : PPT_TEMPLATE_DECKS.filter((d) => d.category === tab.id).length;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={category === tab.id}
                  className={`target-chip ${category === tab.id ? 'target-chip--active' : ''}`}
                  onClick={() => setCategory(tab.id)}
                >
                  {tab.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 2-Pane Split: Template Grid (left) + Selected Deck Slide Preview & Customizer (right) */}
        <div className="ppt-templates-split">
          <div className="ppt-templates-grid">
            {filteredDecks.map((deck) => {
              const isSelected = deck.id === selectedDeck.id;
              return (
                <button
                  key={deck.id}
                  type="button"
                  className={`ppt-template-card ${isSelected ? 'active' : ''}`}
                  onClick={() => setSelectedId(deck.id)}
                >
                  <div className="ppt-template-thumb">
                    <OutputStage
                      role="tv"
                      snapshot={makePreviewSnapshot(deck, deck.slides[0], 0)}
                      isPreview
                    />
                    <span className="ppt-template-count-pill">
                      {deck.slides.length} slides
                    </span>
                  </div>
                  <div className="ppt-template-meta">
                    <div className="ppt-template-meta-head">
                      <strong>{deck.name}</strong>
                      {isSelected && <Check size={14} className="ppt-template-check" />}
                    </div>
                    <p>{deck.description}</p>
                    <div className="ppt-template-tags">
                      {deck.tags.map((tag) => (
                        <span key={tag} className="ppt-template-tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <aside className="ppt-template-inspector">
            <div className="ppt-inspector-head">
              <div className="ppt-inspector-title">
                <Sparkles size={14} className="gallery-title-icon" />
                <strong>{selectedDeck.name}</strong>
              </div>
              <span className="ppt-inspector-count">
                {selectedDeck.slides.length} editable slides
              </span>
            </div>

            <div className="ppt-inspector-fields">
              <label className="field">
                <span className="field-label">Cover Title (optional — edit anytime)</span>
                <input
                  type="text"
                  className="text-input"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder={selectedDeck.slides[0]?.heading || selectedDeck.name}
                />
              </label>
              <label className="field">
                <span className="field-label">Subtitle / Passage (optional)</span>
                <input
                  type="text"
                  className="text-input"
                  value={customSubtitle}
                  onChange={(e) => setCustomSubtitle(e.target.value)}
                  placeholder={selectedDeck.slides[0]?.lines[0] || 'Sunday Message'}
                />
              </label>
            </div>

            <div className="ppt-inspector-slides-label">
              Slides included in this deck:
            </div>
            <div className="ppt-inspector-slides">
              {selectedDeck.slides.map((sl, idx) => (
                <div key={idx} className="ppt-inspector-slide-item">
                  <div className="ppt-inspector-slide-canvas">
                    <OutputStage
                      role="tv"
                      snapshot={makePreviewSnapshot(selectedDeck, sl, idx)}
                      isPreview
                    />
                  </div>
                  <div className="ppt-inspector-slide-caption">
                    <span>
                      {idx + 1}. {sl.label}
                    </span>
                    <small>{sl.heading || sl.lines[0] || ''}</small>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>

        <div className="modal-footer modal-footer--split">
          <div className="bible-footer-status">
            Opens directly in the inline slide editor so you can customize text, fonts, photos &amp; colors.
          </div>
          <div className="modal-footer-right">
            {targetItem && onApplyToTarget && (
              <button
                type="button"
                className="btn btn--primary"
                onClick={handleUseForTarget}
              >
                <Check size={14} />
                Use for {targetItem.title}
              </button>
            )}
            <button
              type="button"
              className={`btn ${targetItem && onApplyToTarget ? 'btn--secondary' : 'btn--primary'}`}
              onClick={handleAddNew}
            >
              <Plus size={14} />
              Add as New PPT
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
