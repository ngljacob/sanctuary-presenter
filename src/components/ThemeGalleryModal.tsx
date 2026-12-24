import React, { useState } from 'react';
import { Check, RotateCcw, Sparkles, Waves, X } from 'lucide-react';
import { THEME_BY_ID, THEME_FAMILIES, WORSHIP_THEMES } from '../data/themes';
import { ThemeFamily, ThemeId } from '../types/presentation';
import { ThemeMotif } from './ThemeMotif';

interface ThemeGalleryModalProps {
  title: string;
  subtitle: string;
  currentThemeId: ThemeId | undefined;
  defaultThemeId: ThemeId;
  subtleMotion: boolean;
  onToggleSubtleMotion: () => void;
  allowResetToDefault?: boolean;
  onSelectTheme: (themeId: ThemeId) => void;
  onResetToDefault?: () => void;
  onClose: () => void;
}

export const ThemeGalleryModal: React.FC<ThemeGalleryModalProps> = ({
  title,
  subtitle,
  currentThemeId,
  defaultThemeId,
  subtleMotion,
  onToggleSubtleMotion,
  allowResetToDefault = false,
  onSelectTheme,
  onResetToDefault,
  onClose,
}) => {
  const [activeFilter, setActiveFilter] = useState<'all' | ThemeFamily>('all');

  const effectiveActiveId = currentThemeId ?? defaultThemeId;
  const defaultTheme = THEME_BY_ID[defaultThemeId];

  const familiesToShow =
    activeFilter === 'all'
      ? THEME_FAMILIES
      : THEME_FAMILIES.filter((f) => f.id === activeFilter);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card--gallery"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="theme-gallery-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="theme-gallery-title" className="gallery-title">
              <Sparkles size={16} className="gallery-title-icon" />
              {title}
            </h2>
            <p className="modal-subtitle">{subtitle}</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Category Filter Tabs + Global Subtle Motion Switch */}
        <div className="gallery-filter-bar">
          <div className="gallery-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === 'all'}
              className={`gallery-tab ${activeFilter === 'all' ? 'gallery-tab--active' : ''}`}
              onClick={() => setActiveFilter('all')}
            >
              All Themes ({WORSHIP_THEMES.length})
            </button>
            {THEME_FAMILIES.map((fam) => {
              const count = WORSHIP_THEMES.filter((t) => t.family === fam.id).length;
              return (
                <button
                  key={fam.id}
                  type="button"
                  role="tab"
                  aria-selected={activeFilter === fam.id}
                  className={`gallery-tab ${activeFilter === fam.id ? 'gallery-tab--active' : ''}`}
                  onClick={() => setActiveFilter(fam.id)}
                >
                  {fam.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="gallery-controls-right">
            <button
              type="button"
              role="switch"
              aria-checked={subtleMotion}
              className={`motion-switch ${subtleMotion ? 'motion-switch--on' : ''}`}
              onClick={onToggleSubtleMotion}
              title="Toggle calm, low-opacity ambient motion (drifting light rays, warm motes, or breathing aurora) on slides and previews"
            >
              <Waves size={13} className="motion-switch-icon" />
              <span className="motion-switch-label">Subtle Motion</span>
              <span className="motion-switch-track" aria-hidden="true">
                <span className="motion-switch-thumb" />
              </span>
              <span className="motion-switch-state">{subtleMotion ? 'ON' : 'OFF'}</span>
            </button>

            {allowResetToDefault && currentThemeId && onResetToDefault && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  onResetToDefault();
                  onClose();
                }}
              >
                <RotateCcw size={13} />
                Default ({defaultTheme.name})
              </button>
            )}
          </div>
        </div>

        <div className="modal-body gallery-body">
          {familiesToShow.map((family) => {
            const themes = WORSHIP_THEMES.filter((t) => t.family === family.id);
            return (
              <div key={family.id} className="gallery-family-section">
                <div className="gallery-family-head">
                  <h3>{family.label}</h3>
                  <span>{family.description}</span>
                </div>

                <div className="gallery-cards-grid">
                  {themes.map((theme) => {
                    const isSelected = effectiveActiveId === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        className={`gallery-theme-card ${
                          isSelected ? 'gallery-theme-card--selected' : ''
                        }`}
                        onClick={() => {
                          onSelectTheme(theme.id);
                          onClose();
                        }}
                      >
                        <div
                          className="gallery-theme-preview"
                          style={{
                            background: theme.backgroundCss,
                            color: theme.textColor,
                          }}
                        >
                          <ThemeMotif theme={theme} subtleMotion={subtleMotion} />

                          <div className="gallery-theme-sample">
                            <span
                              className="gallery-sample-heading"
                              style={{
                                color: theme.accentColor,
                                fontFamily: theme.headingFontCss,
                                textShadow: theme.textShadowCss,
                              }}
                            >
                              Psalm 23
                            </span>
                            <span
                              className="gallery-sample-line"
                              style={{
                                fontFamily: theme.bodyFontCss,
                                textShadow: theme.textShadowCss,
                              }}
                            >
                              The Lord is my shepherd
                            </span>
                          </div>

                          <div className="gallery-tag-pills" aria-hidden="true">
                            {theme.tags.slice(0, 2).map((tag) => (
                              <span
                                key={tag}
                                className={`gallery-tag-pill ${
                                  theme.isDark
                                    ? 'gallery-tag-pill--dark'
                                    : 'gallery-tag-pill--light'
                                }`}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>

                          {isSelected && (
                            <span className="gallery-selected-check" aria-label="Selected">
                              <Check size={12} />
                            </span>
                          )}
                        </div>
                        <div className="gallery-theme-meta">
                          <strong>{theme.name}</strong>
                          <small>{theme.feel}</small>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
