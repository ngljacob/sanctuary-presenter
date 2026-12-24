import React, { useEffect, useMemo, useState } from 'react';
import {
  ALPHABET_LETTERS,
  BaptistHymn,
  buildServiceItemFromBaptistHymn,
  filterBaptistHymns,
  getBaptistHymnal,
  getHymnStartingLetter,
  HYMN_CATEGORIES,
  HymnCategoryId,
} from '../lib/hymnalEngine';
import { buildSlidesFromLyricsText } from '../lib/lyricsSlideBuilder';
import { ServiceItem } from '../types/presentation';

interface HymnalLibraryModalProps {
  /** When set, picking a hymn replaces/populates this target slot (e.g., Hymn 1 or Hymn 2) */
  targetSlot?: { id: string; label: string } | null;
  savedHymns: ServiceItem[];
  onClose: () => void;
  onSelectBaptistHymn: (
    hymn: BaptistHymn,
    options: { repeatChorus: boolean; goLive: boolean; targetSlotId?: string }
  ) => void;
  onSelectSavedHymn: (
    item: ServiceItem,
    options: { goLive: boolean; targetSlotId?: string }
  ) => void;
  onSaveCustomHymn?: (
    item: ServiceItem,
    options: { goLive: boolean; targetSlotId?: string }
  ) => void;
  onRemoveSavedHymn?: (itemId: string) => void;
}

export const HymnalLibraryModal: React.FC<HymnalLibraryModalProps> = ({
  targetSlot,
  savedHymns,
  onClose,
  onSelectBaptistHymn,
  onSelectSavedHymn,
  onSaveCustomHymn,
  onRemoveSavedHymn,
}) => {
  const [sourceTab, setSourceTab] = useState<'baptist' | 'saved' | 'add'>('baptist');
  const [hymns, setHymns] = useState<BaptistHymn[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<HymnCategoryId | 'all'>('all');
  const [letter, setLetter] = useState<string>('ALL');
  const [selectedHymnId, setSelectedHymnId] = useState<string | null>(null);
  const [selectedSavedId, setSelectedSavedId] = useState<string | null>(
    savedHymns[0]?.id ?? null
  );
  const [repeatChorus, setRepeatChorus] = useState(true);
  const [customTitle, setCustomTitle] = useState('');
  const [customAuthor, setCustomAuthor] = useState('');
  const [customLyrics, setCustomLyrics] = useState('');
  const [customRepeatChorus, setCustomRepeatChorus] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    void getBaptistHymnal().then((list) => {
      if (!mounted) return;
      setHymns(list);
      setLoading(false);
      if (list.length > 0) {
        setSelectedHymnId((prev) => prev ?? list[0].id);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: hymns.length };
    for (const cat of HYMN_CATEGORIES) counts[cat.id] = 0;
    for (const h of hymns) {
      for (const c of h.categories) {
        counts[c] = (counts[c] ?? 0) + 1;
      }
    }
    return counts;
  }, [hymns]);

  const hymnsInCategoryAndQuery = useMemo(
    () => filterBaptistHymns(hymns, { query, category, letter: 'ALL' }),
    [hymns, query, category]
  );

  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    for (const h of hymnsInCategoryAndQuery) {
      set.add(getHymnStartingLetter(h.title));
    }
    return set;
  }, [hymnsInCategoryAndQuery]);

  const filteredHymns = useMemo(
    () => filterBaptistHymns(hymns, { query, category, letter }),
    [hymns, query, category, letter]
  );

  const selectedHymn = useMemo(() => {
    if (filteredHymns.length === 0) return null;
    return filteredHymns.find((h) => h.id === selectedHymnId) ?? filteredHymns[0];
  }, [filteredHymns, selectedHymnId]);

  const filteredSavedHymns = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...savedHymns].sort((a, b) => a.title.localeCompare(b.title, 'en'));
    if (!q) return sorted;
    return sorted.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.slides.some((s) => s.lines.some((l) => l.toLowerCase().includes(q)))
    );
  }, [savedHymns, query]);

  const selectedSavedHymn = useMemo(() => {
    if (filteredSavedHymns.length === 0) return null;
    return filteredSavedHymns.find((h) => h.id === selectedSavedId) ?? filteredSavedHymns[0];
  }, [filteredSavedHymns, selectedSavedId]);

  const activeCategoryMeta = useMemo(
    () => HYMN_CATEGORIES.find((c) => c.id === category) ?? null,
    [category]
  );

  const previewSlideCount = useMemo(() => {
    if (!selectedHymn) return 0;
    return buildServiceItemFromBaptistHymn(selectedHymn, { repeatChorus }).slides.length;
  }, [selectedHymn, repeatChorus]);

  const categoryLabelMap = useMemo(() => {
    const map = new Map<HymnCategoryId, string>();
    for (const c of HYMN_CATEGORIES) map.set(c.id, c.shortLabel);
    return map;
  }, []);

  const primaryActionLabel = targetSlot
    ? `Use for ${targetSlot.label}`
    : '+ Add to Service';

  const openCustomSongComposer = (prefillTitle?: string) => {
    if (prefillTitle && prefillTitle.trim()) {
      setCustomTitle(prefillTitle.trim());
    }
    setSourceTab('add');
  };

  const handleCreateCustomSong = (goLive: boolean) => {
    const built = buildSlidesFromLyricsText({
      rawText: customLyrics,
      explicitTitle: customTitle.trim() || undefined,
      fallbackTitle: 'Church Song',
      itemType: 'hymn',
      includeTitleSlide: true,
      repeatChorusAfterEachVerse: customRepeatChorus,
    });
    if (built.slides.length === 0) return;
    const item: ServiceItem = {
      id: `custom-hymn-${Date.now()}`,
      title: built.title,
      subtitle: `${built.slides.length} slides`,
      author: customAuthor.trim() || 'Church Library',
      type: 'hymn',
      slides: built.slides,
    };
    if (onSaveCustomHymn) {
      onSaveCustomHymn(item, { goLive, targetSlotId: targetSlot?.id });
    } else {
      onSelectSavedHymn(item, { goLive, targetSlotId: targetSlot?.id });
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card hymnal-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">
              {targetSlot
                ? `Baptist Hymnal — Choose Song for ${targetSlot.label}`
                : 'Baptist Hymnal Library'}
            </h2>
            <p className="modal-subtitle">
              {hymns.length.toLocaleString()} public-domain Baptist hymns with full lyrics ·
              Organized A–Z and by worship occasion (offline)
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="hymnal-top-bar">
          <div className="hymnal-source-tabs">
            <button
              type="button"
              className={`hymnal-source-tab ${sourceTab === 'baptist' ? 'active' : ''}`}
              onClick={() => setSourceTab('baptist')}
            >
              Baptist Hymnal ({hymns.length})
            </button>
            <button
              type="button"
              className={`hymnal-source-tab ${sourceTab === 'saved' ? 'active' : ''}`}
              onClick={() => setSourceTab('saved')}
            >
              Your Saved Hymns ({savedHymns.length})
            </button>
            <button
              type="button"
              className={`hymnal-source-tab ${sourceTab === 'add' ? 'active' : ''}`}
              onClick={() => openCustomSongComposer(query)}
              title="Add copyrighted or contemporary songs (e.g. Victory in Jesus, Because He Lives) permanently to Your Saved Hymns"
            >
              + Add Song
            </button>
          </div>

          <div className="hymnal-search-wrap">
            <input
              type="text"
              className="hymnal-search-input"
              placeholder={
                sourceTab === 'baptist'
                  ? 'Search title, lyrics, author, or hymn # (e.g. Amazing Grace, Easter, Old Rugged Cross)...'
                  : 'Search your saved church hymns...'
              }
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLetter('ALL');
              }}
              autoFocus
            />
            {query && (
              <button
                type="button"
                className="hymnal-search-clear"
                onClick={() => setQuery('')}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {sourceTab === 'baptist' ? (
          <div className="hymnal-workspace">
            {/* Left column: Worship Occasion / Categories */}
            <aside className="hymnal-categories">
              <div className="hymnal-col-label">BY WORSHIP CATEGORY</div>
              <button
                type="button"
                className={`hymnal-cat-btn ${category === 'all' ? 'active' : ''}`}
                onClick={() => {
                  setCategory('all');
                  setLetter('ALL');
                }}
              >
                <span className="hymnal-cat-name">All Hymns (A–Z)</span>
                <span className="hymnal-cat-count">{categoryCounts.all ?? 0}</span>
              </button>

              {HYMN_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`hymnal-cat-btn ${category === cat.id ? 'active' : ''}`}
                  onClick={() => {
                    setCategory(cat.id);
                    setLetter('ALL');
                  }}
                  title={cat.description}
                >
                  <span className="hymnal-cat-name">{cat.label}</span>
                  <span className="hymnal-cat-count">{categoryCounts[cat.id] ?? 0}</span>
                </button>
              ))}
            </aside>

            {/* Middle column: A-Z Jump Bar + Alphabetical Song List */}
            <section className="hymnal-list-col">
              <div className="hymnal-az-bar" aria-label="Alphabetical index">
                <button
                  type="button"
                  className={`hymnal-az-btn ${letter === 'ALL' ? 'active' : ''}`}
                  onClick={() => setLetter('ALL')}
                >
                  All
                </button>
                {ALPHABET_LETTERS.map((ch) => {
                  const hasMatches = availableLetters.has(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      className={`hymnal-az-btn ${letter === ch ? 'active' : ''} ${
                        !hasMatches ? 'empty' : ''
                      }`}
                      disabled={!hasMatches}
                      onClick={() => setLetter(ch)}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>

              <div className="hymnal-list-status">
                <span>
                  {activeCategoryMeta ? activeCategoryMeta.label : 'All Hymns (A–Z)'}
                  {letter !== 'ALL' ? ` · Letter "${letter}"` : ''}
                </span>
                <span>
                  {filteredHymns.length}{' '}
                  {filteredHymns.length === 1 ? 'hymn' : 'hymns'}
                </span>
              </div>

              <div className="hymnal-list-scroll">
                {loading ? (
                  <div className="hymnal-empty-state">Loading Baptist Hymnal...</div>
                ) : filteredHymns.length === 0 ? (
                  <div className="hymnal-empty-state">
                    <p>
                      {query.trim()
                        ? `“${query.trim()}” is not in the public-domain hymnal (some songs like post-1930 hymns are copyrighted). You can add it once and save it permanently to Your Saved Hymns!`
                        : 'No hymns match your current filter.'}
                    </p>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                      {query.trim() && (
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          onClick={() => openCustomSongComposer(query.trim())}
                        >
                          + Add “{query.trim()}” to Your Hymns
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => {
                          setQuery('');
                          setCategory('all');
                          setLetter('ALL');
                        }}
                      >
                        Reset Filters
                      </button>
                    </div>
                  </div>
                ) : (
                  filteredHymns.map((hymn) => {
                    const isSelected = selectedHymn?.id === hymn.id;
                    return (
                      <button
                        key={hymn.id}
                        type="button"
                        className={`hymnal-row ${isSelected ? 'active' : ''}`}
                        onClick={() => setSelectedHymnId(hymn.id)}
                        onDoubleClick={() =>
                          onSelectBaptistHymn(hymn, {
                            repeatChorus,
                            goLive: false,
                            targetSlotId: targetSlot?.id,
                          })
                        }
                      >
                        <div className="hymnal-row-top">
                          <span className="hymnal-row-title">{hymn.title}</span>
                          <span className="hymnal-row-badge">
                            {hymn.verses.length}v{hymn.chorus ? '+C' : ''}
                          </span>
                        </div>
                        <div className="hymnal-row-meta">
                          {hymn.firstLine && (
                            <span className="hymnal-row-firstline">“{hymn.firstLine}”</span>
                          )}
                          {hymn.author && (
                            <span className="hymnal-row-author">{hymn.author}</span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </section>

            {/* Right column: Full Lyrics Preview + Add / Live actions */}
            <section className="hymnal-preview-col">
              {selectedHymn ? (
                <>
                  <div className="hymnal-preview-header">
                    <h3>{selectedHymn.title}</h3>
                    <div className="hymnal-preview-sub">
                      {[
                        selectedHymn.author,
                        selectedHymn.hymnalNumber,
                        selectedHymn.tune ? `Tune: ${selectedHymn.tune}` : null,
                        selectedHymn.scripture,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                    <div className="hymnal-preview-tags">
                      {selectedHymn.categories.map((catId) => (
                        <button
                          key={catId}
                          type="button"
                          className="hymnal-cat-pill"
                          onClick={() => {
                            setCategory(catId);
                            setLetter('ALL');
                          }}
                        >
                          {categoryLabelMap.get(catId) ?? catId}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="hymnal-lyrics-scroll">
                    {selectedHymn.verses.map((verseLines, idx) => (
                      <div key={idx} className="hymnal-stanza-block">
                        <div className="hymnal-stanza-label">Verse {idx + 1}</div>
                        <div className="hymnal-stanza-lines">
                          {verseLines.map((line, lIdx) => (
                            <div key={lIdx}>{line}</div>
                          ))}
                        </div>
                        {selectedHymn.chorus && idx === 0 && (
                          <div className="hymnal-chorus-block">
                            <div className="hymnal-stanza-label chorus">Chorus / Refrain</div>
                            <div className="hymnal-stanza-lines">
                              {selectedHymn.chorus.map((line, cIdx) => (
                                <div key={cIdx}>{line}</div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="hymnal-preview-footer">
                    <div className="hymnal-preview-options">
                      {selectedHymn.chorus ? (
                        <label className="hymnal-checkbox-label">
                          <input
                            type="checkbox"
                            checked={repeatChorus}
                            onChange={(e) => setRepeatChorus(e.target.checked)}
                          />
                          <span>Repeat Chorus after every verse</span>
                        </label>
                      ) : (
                        <span className="hymnal-slide-count-note">
                          Page 1 Title cover + {previewSlideCount - 1} lyric slides
                        </span>
                      )}
                      {selectedHymn.chorus && (
                        <span className="hymnal-slide-count-note">
                          {previewSlideCount} slides total (Title + lyrics)
                        </span>
                      )}
                    </div>

                    <div className="hymnal-preview-actions">
                      <button
                        type="button"
                        className="btn btn--primary"
                        onClick={() =>
                          onSelectBaptistHymn(selectedHymn, {
                            repeatChorus,
                            goLive: false,
                            targetSlotId: targetSlot?.id,
                          })
                        }
                      >
                        {primaryActionLabel}
                      </button>
                      <button
                        type="button"
                        className="btn btn--live-send"
                        onClick={() =>
                          onSelectBaptistHymn(selectedHymn, {
                            repeatChorus,
                            goLive: true,
                            targetSlotId: targetSlot?.id,
                          })
                        }
                      >
                        Live
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="hymnal-empty-state">
                  Select a hymn on the left to preview its full lyrics.
                </div>
              )}
            </section>
          </div>
        ) : sourceTab === 'add' ? (
          <div className="hymnal-custom-composer">
            <div className="hymnal-custom-head">
              <h3>Add Song to Your Church Hymnal</h3>
              <p>
                Add copyrighted classics (e.g. <em>Victory in Jesus</em>, <em>How Great Thou Art</em>,{' '}
                <em>Because He Lives</em>) or local worship songs once — they stay saved permanently in{' '}
                <strong>Your Saved Hymns</strong> for every future Sunday.
              </p>
            </div>
            <div className="assignment-grid">
              <label className="field">
                <span className="field-label">Song Title</span>
                <input
                  type="text"
                  className="text-input"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. Victory in Jesus"
                  autoFocus
                />
              </label>
              <label className="field">
                <span className="field-label">Author / CCLI Note (optional)</span>
                <input
                  type="text"
                  className="text-input"
                  value={customAuthor}
                  onChange={(e) => setCustomAuthor(e.target.value)}
                  placeholder="e.g. Eugene M. Bartlett"
                />
              </label>
            </div>
            <label className="field" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <span className="field-label">
                Lyrics (leave a blank line between Verses &amp; Chorus — prefix chorus with “Chorus:”)
              </span>
              <textarea
                className="textarea-input hymnal-custom-textarea"
                value={customLyrics}
                onChange={(e) => setCustomLyrics(e.target.value)}
                placeholder={'Verse 1\nPaste or type verse 1 lyrics here...\n\nChorus\nPaste or type the chorus here...\n\nVerse 2\nPaste or type verse 2 lyrics here...'}
              />
            </label>
            <div className="hymnal-preview-footer">
              <label className="hymnal-repeat-toggle">
                <input
                  type="checkbox"
                  checked={customRepeatChorus}
                  onChange={(e) => setCustomRepeatChorus(e.target.checked)}
                />
                <span>Repeat Chorus after each Verse</span>
              </label>
              <div className="hymnal-preview-actions">
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => setSourceTab('baptist')}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={!customLyrics.trim()}
                  onClick={() => handleCreateCustomSong(false)}
                >
                  Save &amp; {primaryActionLabel}
                </button>
                <button
                  type="button"
                  className="btn btn--live-send"
                  disabled={!customLyrics.trim()}
                  onClick={() => handleCreateCustomSong(true)}
                >
                  Save &amp; Live
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="hymnal-saved-workspace">
            {filteredSavedHymns.length === 0 ? (
              <div className="hymnal-empty-state">
                <p>
                  {savedHymns.length === 0
                    ? 'You have not saved any custom hymns yet. Any hymn you import from Word/PDF/PPT, scan from a photo, type manually, or add from the Baptist Hymnal will automatically appear here.'
                    : 'No saved hymns match your search.'}
                </p>
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => setSourceTab('baptist')}
                >
                  Browse Baptist Hymnal ({hymns.length} songs)
                </button>
              </div>
            ) : (
              <>
                <div className="hymnal-saved-list">
                  {filteredSavedHymns.map((item) => (
                    <div
                      key={item.id}
                      className={`hymnal-row ${
                        selectedSavedHymn?.id === item.id ? 'active' : ''
                      }`}
                      onClick={() => setSelectedSavedId(item.id)}
                    >
                      <div className="hymnal-row-top">
                        <span className="hymnal-row-title">{item.title}</span>
                        <span className="hymnal-row-badge">{item.slides.length} slides</span>
                      </div>
                      <div className="hymnal-row-meta">
                        <span className="hymnal-row-author">
                          {item.subtitle || item.author || 'Saved church hymn'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hymnal-preview-col">
                  {selectedSavedHymn && (
                    <>
                      <div className="hymnal-preview-header">
                        <h3>{selectedSavedHymn.title}</h3>
                        <div className="hymnal-preview-sub">
                          {selectedSavedHymn.slides.length} slides ·{' '}
                          {selectedSavedHymn.author || 'Saved in your church library'}
                        </div>
                      </div>
                      <div className="hymnal-lyrics-scroll">
                        {selectedSavedHymn.slides.map((slide) => (
                          <div key={slide.id} className="hymnal-stanza-block">
                            <div className="hymnal-stanza-label">{slide.label}</div>
                            {slide.heading && (
                              <div className="hymnal-saved-heading">{slide.heading}</div>
                            )}
                            <div className="hymnal-stanza-lines">
                              {slide.lines.map((line, idx) => (
                                <div key={idx}>{line}</div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="hymnal-preview-footer">
                        <div>
                          {onRemoveSavedHymn && (
                            <button
                              type="button"
                              className="btn btn--secondary btn--sm"
                              onClick={() => onRemoveSavedHymn(selectedSavedHymn.id)}
                            >
                              Remove from Saved
                            </button>
                          )}
                        </div>
                        <div className="hymnal-preview-actions">
                          <button
                            type="button"
                            className="btn btn--primary"
                            onClick={() =>
                              onSelectSavedHymn(selectedSavedHymn, {
                                goLive: false,
                                targetSlotId: targetSlot?.id,
                              })
                            }
                          >
                            {primaryActionLabel}
                          </button>
                          <button
                            type="button"
                            className="btn btn--live-send"
                            onClick={() =>
                              onSelectSavedHymn(selectedSavedHymn, {
                                goLive: true,
                                targetSlotId: targetSlot?.id,
                              })
                            }
                          >
                            Live
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
