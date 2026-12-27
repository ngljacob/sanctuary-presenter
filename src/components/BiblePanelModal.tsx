import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Columns2,
  ExternalLink,
  FolderOpen,
  GripVertical,
  History,
  KeyRound,
  Plus,
  Radio,
  Search,
  X,
} from 'lucide-react';
import {
  BIBLE_BOOKS_META,
  BIBLE_VERSION_META,
  BibleBook,
  BibleSlideLayout,
  BibleVerse,
  BibleVersionId,
  buildApiBiblePassageId,
  buildBibleServiceItem,
  buildPassageSlides,
  formatReferenceLabel,
  getBookDisplayName,
  lookupOfflinePassage,
  normalizeBibleJson,
  parseBibleReference,
  ParsedReference,
  parseEsvApiPassageText,
  PassageResult,
  searchOfflineBibleWords,
} from '../lib/bibleEngine';
import { getOfflineBibleBooks } from '../lib/bibleCache';
import { sanctuaryBridge } from '../lib/bridge';
import { ReaderRole, ServiceItem, Slide } from '../types/presentation';

const ESV_KEY_STORAGE = 'sanctuary:esv-api-key';
const NIV_KEY_STORAGE = 'sanctuary:niv-api-key';
const NIV_BIBLE_ID_STORAGE = 'sanctuary:niv-bible-id';
const BIBLE_HISTORY_STORAGE = 'sanctuary:bible-history';

interface BiblePanelModalProps {
  initialQuery?: string;
  targetSlot?: { id: string; label: string } | null;
  defaultResponsiveReading?: boolean;
  onAddToService: (item: ServiceItem) => void;
  onSendLiveNow: (item: ServiceItem) => void;
  onClose: () => void;
}

export const BiblePanelModal: React.FC<BiblePanelModalProps> = ({
  initialQuery = '',
  targetSlot = null,
  defaultResponsiveReading = false,
  onAddToService,
  onSendLiveNow,
  onClose,
}) => {
  const [kjvBooks, setKjvBooks] = useState<BibleBook[] | null>(null);
  const [hiligaynonBooks, setHiligaynonBooks] = useState<BibleBook[] | null>(null);
  const [esvBooks, setEsvBooks] = useState<BibleBook[] | null>(null);
  const [nivBooks, setNivBooks] = useState<BibleBook[] | null>(null);
  const [loadingLibrary, setLoadingLibrary] = useState(true);

  const [version, setVersion] = useState<BibleVersionId>('kjv');
  const [sideBySide, setSideBySide] = useState(false);
  const [compareVersion, setCompareVersion] = useState<BibleVersionId>('hiligaynon');
  const [slideLayout, setSlideLayout] = useState<BibleSlideLayout>('per-verse');
  const [responsiveMode, setResponsiveMode] = useState<boolean>(defaultResponsiveReading);
  const [lastSlideAllTogether, setLastSlideAllTogether] = useState<boolean>(true);
  const [roleOverrides, setRoleOverrides] = useState<Record<number, ReaderRole | 'none'>>({});
  const [draggedSide, setDraggedSide] = useState<'left' | 'right' | null>(null);
  const [dragOverSide, setDragOverSide] = useState<'left' | 'right' | null>(null);

  const [esvApiKey, setEsvApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(ESV_KEY_STORAGE) ?? '';
    } catch {
      return '';
    }
  });
  const [nivApiKey, setNivApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(NIV_KEY_STORAGE) ?? '';
    } catch {
      return '';
    }
  });
  const [nivBibleId, setNivBibleId] = useState<string>(() => {
    try {
      return localStorage.getItem(NIV_BIBLE_ID_STORAGE) ?? '';
    } catch {
      return '';
    }
  });
  const [showApiSetup, setShowApiSetup] = useState(false);
  const [showHistoryMenu, setShowHistoryMenu] = useState(false);

  const [query, setQuery] = useState(initialQuery);
  const [activeRef, setActiveRef] = useState<ParsedReference | null>(() =>
    initialQuery.trim() ? parseBibleReference(initialQuery) : null
  );
  const [verseDraft, setVerseDraft] = useState<string>(() => {
    const p = initialQuery.trim() ? parseBibleReference(initialQuery) : null;
    if (!p?.startVerse) return '';
    return p.endVerse && p.endVerse !== p.startVerse
      ? `${p.startVerse}-${p.endVerse}`
      : String(p.startVerse);
  });
  const [wordResults, setWordResults] = useState<BibleVerse[]>([]);

  const [esvPassage, setEsvPassage] = useState<PassageResult | null>(null);
  const [esvLoading, setEsvLoading] = useState(false);
  const [esvError, setEsvError] = useState<string | null>(null);

  const [nivPassage, setNivPassage] = useState<PassageResult | null>(null);
  const [nivLoading, setNivLoading] = useState(false);
  const [nivError, setNivError] = useState<string | null>(null);

  const [history, setHistory] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(BIBLE_HISTORY_STORAGE);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed) ? parsed : ['John 3:16', 'Psalm 23', 'Romans 8:28'];
    } catch {
      return ['John 3:16', 'Psalm 23', 'Romans 8:28'];
    }
  });

  // Load bundled 66-book KJV + Hiligaynon + ESV + NIV offline (+ any custom overrides)
  useEffect(() => {
    let mounted = true;
    setLoadingLibrary(true);
    Promise.all([
      getOfflineBibleBooks('kjv'),
      getOfflineBibleBooks('hiligaynon'),
      getOfflineBibleBooks('esv'),
      getOfflineBibleBooks('niv'),
      sanctuaryBridge.loadCustomBible('esv'),
      sanctuaryBridge.loadCustomBible('niv'),
    ])
      .then(([loadedKjv, loadedHil, loadedEsv, loadedNiv, rawCustomEsv, rawCustomNiv]) => {
        if (!mounted) return;
        setKjvBooks(loadedKjv);
        setHiligaynonBooks(loadedHil);
        setEsvBooks(normalizeBibleJson(rawCustomEsv) ?? loadedEsv);
        setNivBooks(normalizeBibleJson(rawCustomNiv) ?? loadedNiv);
      })
      .finally(() => {
        if (mounted) setLoadingLibrary(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(ESV_KEY_STORAGE, esvApiKey);
      localStorage.setItem(NIV_KEY_STORAGE, nivApiKey);
      localStorage.setItem(NIV_BIBLE_ID_STORAGE, nivBibleId);
    } catch {
      // Ignore
    }
  }, [esvApiKey, nivApiKey, nivBibleId]);

  const pushHistory = (refLabel: string) => {
    setHistory((prev) => {
      const next = [refLabel, ...prev.filter((r) => r !== refLabel)].slice(0, 10);
      try {
        localStorage.setItem(BIBLE_HISTORY_STORAGE, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  // Offline lookups for KJV & Hiligaynon
  const kjvPassage = useMemo<PassageResult | null>(() => {
    if (!kjvBooks || !activeRef) return null;
    return lookupOfflinePassage(kjvBooks, activeRef, 'kjv');
  }, [kjvBooks, activeRef]);

  const hiligaynonPassage = useMemo<PassageResult | null>(() => {
    if (!hiligaynonBooks || !activeRef) return null;
    return lookupOfflinePassage(hiligaynonBooks, activeRef, 'hiligaynon');
  }, [hiligaynonBooks, activeRef]);

  const needsEsv = version === 'esv' || (sideBySide && compareVersion === 'esv');
  const needsNiv = version === 'niv' || (sideBySide && compareVersion === 'niv');

  // Resolve ESV passage (offline bundled/imported 66-book JSON or optional Crossway ESV API)
  useEffect(() => {
    if (!activeRef || !needsEsv) {
      setEsvError(null);
      return;
    }

    if (esvBooks) {
      setEsvError(null);
      setEsvPassage(lookupOfflinePassage(esvBooks, activeRef, 'esv'));
      return;
    }

    // Wait for the built-in 66-book offline ESV library to finish loading before falling back
    if (loadingLibrary) {
      setEsvError(null);
      return;
    }

    if (!esvApiKey.trim()) {
      setEsvPassage(null);
      setEsvError(
        'ESV requires a free church API key from api.esv.org (takes 2 minutes) or a local ESV JSON file. Click "API Setup" above.'
      );
      setShowApiSetup(true);
      return;
    }

    let cancelled = false;
    setEsvLoading(true);
    setEsvError(null);
    const refQuery = formatReferenceLabel(activeRef).replace('–', '-');

    sanctuaryBridge
      .fetchEsvPassage(refQuery, esvApiKey)
      .then((res) => {
        if (cancelled) return;
        const verses = parseEsvApiPassageText(res.text, activeRef);
        setEsvPassage({
          reference: formatReferenceLabel(activeRef),
          canonicalQuery: refQuery,
          bookIndex: activeRef.bookIndex,
          bookName: activeRef.bookName,
          chapter: activeRef.chapter,
          verses,
          version: 'esv',
          copyright: BIBLE_VERSION_META.esv.copyright,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setEsvPassage(null);
        setEsvError(err instanceof Error ? err.message : 'Could not fetch ESV passage.');
      })
      .finally(() => {
        if (!cancelled) setEsvLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeRef, needsEsv, esvBooks, esvApiKey, loadingLibrary]);

  // Resolve NIV passage (offline imported JSON or API.Bible)
  useEffect(() => {
    if (!activeRef || !needsNiv) {
      setNivError(null);
      return;
    }

    if (nivBooks) {
      setNivError(null);
      setNivPassage(lookupOfflinePassage(nivBooks, activeRef, 'niv'));
      return;
    }

    if (loadingLibrary) {
      setNivError(null);
      return;
    }

    if (!nivApiKey.trim()) {
      setNivPassage(null);
      setNivError(
        'NIV is copyrighted by Biblica. Connect your free API.Bible key (scripture.api.bible) or import a local NIV JSON file in "API Setup" above.'
      );
      setShowApiSetup(true);
      return;
    }

    let cancelled = false;
    setNivLoading(true);
    setNivError(null);
    const passageId = buildApiBiblePassageId(activeRef);

    sanctuaryBridge
      .fetchNivPassage(passageId, nivApiKey, nivBibleId || undefined)
      .then((res) => {
        if (cancelled) return;
        if (res.bibleId && !nivBibleId) {
          setNivBibleId(res.bibleId);
        }
        const verses = parseEsvApiPassageText(res.text, activeRef);
        setNivPassage({
          reference: formatReferenceLabel(activeRef),
          canonicalQuery: passageId,
          bookIndex: activeRef.bookIndex,
          bookName: activeRef.bookName,
          chapter: activeRef.chapter,
          verses,
          version: 'niv',
          copyright: BIBLE_VERSION_META.niv.copyright,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setNivPassage(null);
        setNivError(err instanceof Error ? err.message : 'Could not fetch NIV passage.');
      })
      .finally(() => {
        if (!cancelled) setNivLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeRef, needsNiv, nivBooks, nivApiKey, nivBibleId, loadingLibrary]);

  const handleSelectPrimaryVersion = (nextVersion: BibleVersionId) => {
    setVersion(nextVersion);
    // Keep compareVersion different from primary when Side-by-Side is active
    if (compareVersion === nextVersion) {
      setCompareVersion(nextVersion === 'hiligaynon' ? 'kjv' : 'hiligaynon');
    }
    if (activeRef) {
      setQuery(formatReferenceLabel(activeRef, nextVersion));
    }
  };

  const handleSwapSides = () => {
    if (!sideBySide || compareVersion === version) return;
    const prevPrimary = version;
    const prevCompare = compareVersion;
    setVersion(prevCompare);
    setCompareVersion(prevPrimary);
    if (activeRef) {
      setQuery(formatReferenceLabel(activeRef, prevCompare));
    }
  };

  const handleQuerySubmit = (rawInput: string) => {
    const parsed = parseBibleReference(rawInput);
    if (parsed) {
      setActiveRef(parsed);
      setWordResults([]);
      pushHistory(formatReferenceLabel(parsed, version));
      return;
    }
    const sourceBooks =
      version === 'hiligaynon' && hiligaynonBooks
        ? hiligaynonBooks
        : version === 'esv' && esvBooks
          ? esvBooks
          : version === 'niv' && nivBooks
            ? nivBooks
            : kjvBooks;
    if (sourceBooks) {
      setWordResults(searchOfflineBibleWords(sourceBooks, rawInput, 40, version));
    }
  };

  const handleStepVerse = (delta: -1 | 1) => {
    const navBooks = kjvBooks ?? hiligaynonBooks;
    if (!activeRef || !navBooks) return;
    const book = navBooks[activeRef.bookIndex];
    if (!book) return;
    const chapVerses = book.chapters[activeRef.chapter - 1]?.length ?? 1;
    const currentStart = activeRef.startVerse ?? 1;
    const currentEnd = activeRef.endVerse ?? currentStart;

    let nextVerse = delta > 0 ? currentEnd + 1 : currentStart - 1;
    let nextChapter = activeRef.chapter;
    let nextBookIndex = activeRef.bookIndex;

    if (nextVerse > chapVerses) {
      if (nextChapter < book.chapters.length) {
        nextChapter += 1;
        nextVerse = 1;
      } else if (nextBookIndex + 1 < navBooks.length) {
        nextBookIndex += 1;
        nextChapter = 1;
        nextVerse = 1;
      } else {
        return;
      }
    } else if (nextVerse < 1) {
      if (nextChapter > 1) {
        nextChapter -= 1;
        nextVerse = book.chapters[nextChapter - 1]?.length ?? 1;
      } else if (nextBookIndex > 0) {
        nextBookIndex -= 1;
        const prevBook = navBooks[nextBookIndex];
        nextChapter = prevBook.chapters.length;
        nextVerse = prevBook.chapters[nextChapter - 1]?.length ?? 1;
      } else {
        return;
      }
    }

    const nextRef: ParsedReference = {
      bookIndex: nextBookIndex,
      bookName: getBookDisplayName(nextBookIndex, version),
      chapter: nextChapter,
      startVerse: nextVerse,
      endVerse: nextVerse,
    };
    const label = formatReferenceLabel(nextRef, version);
    setActiveRef(nextRef);
    setQuery(label);
    setWordResults([]);
    pushHistory(label);
  };

  const handleImportLocalBible = async (targetVersion: 'esv' | 'niv') => {
    try {
      const raw = await sanctuaryBridge.importCustomBible(targetVersion);
      if (!raw) return;
      const normalized = normalizeBibleJson(raw);
      if (!normalized) {
        const msg = 'Unrecognized Bible JSON structure. Expected an array of books with chapters & verses.';
        if (targetVersion === 'esv') setEsvError(msg);
        else setNivError(msg);
        return;
      }
      if (targetVersion === 'esv') {
        setEsvBooks(normalized);
        setEsvError(null);
      } else {
        setNivBooks(normalized);
        setNivError(null);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Failed to import ${targetVersion.toUpperCase()} JSON.`;
      if (targetVersion === 'esv') setEsvError(msg);
      else setNivError(msg);
    }
  };

  const passageByVersion: Record<BibleVersionId, PassageResult | null> = {
    kjv: kjvPassage,
    hiligaynon: hiligaynonPassage,
    esv: esvPassage,
    niv: nivPassage,
  };

  const primaryPassage = passageByVersion[version];
  const secondaryPassage =
    sideBySide && compareVersion !== version ? passageByVersion[compareVersion] : null;

  useEffect(() => {
    setRoleOverrides({});
  }, [activeRef?.bookIndex, activeRef?.chapter, activeRef?.startVerse, activeRef?.endVerse, slideLayout]);

  const applyResponsiveRoles = (slides: Slide[]): Slide[] => {
    if (!responsiveMode) return slides;
    return slides.map((slide, idx) => {
      const override = roleOverrides[idx];
      if (override === 'none') {
        return { ...slide, readerRole: undefined };
      }
      if (override) {
        return { ...slide, readerRole: override };
      }
      const isLast = slides.length > 1 && idx === slides.length - 1;
      const defaultRole: ReaderRole =
        lastSlideAllTogether && isLast ? 'all' : idx % 2 === 0 ? 'leader' : 'congregation';
      return { ...slide, readerRole: defaultRole };
    });
  };

  const generatedSlides = useMemo(() => {
    if (!primaryPassage) return [];
    const base = buildPassageSlides(primaryPassage, secondaryPassage, { layout: slideLayout });
    return applyResponsiveRoles(base);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primaryPassage, secondaryPassage, slideLayout, responsiveMode, lastSlideAllTogether, roleOverrides]);

  const activeBookChapters =
    kjvBooks && activeRef ? kjvBooks[activeRef.bookIndex]?.chapters.length ?? 1 : 50;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card--bible"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bible-studio-title"
      >
        <div className="modal-header bible-modal-header">
          <div className="bible-modal-heading">
            <div className="bible-title-row">
              <h2 id="bible-studio-title" className="gallery-title">
                <BookOpen size={17} className="gallery-title-icon" />
                Scripture Library
              </h2>
              <span className="bible-header-badge">
                {loadingLibrary
                  ? 'Loading library...'
                  : '4 Offline Translations'}
              </span>
            </div>
            <p className="modal-subtitle">
              Look up passages by reference or keyword, or compare translations side-by-side.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close Bible">
            <X size={18} />
          </button>
        </div>

        {/* Search & Version Controls */}
        <div className="bible-toolbar">
          <form
            className="bible-search-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleQuerySubmit(query);
            }}
          >
            <Search size={14} className="search-icon" />
            <input
              type="text"
              className="bible-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reference (John 3:16, Salmo 23) or keyword..."
              autoFocus
            />
            <button type="submit" className="btn btn--primary btn--sm">
              Go
            </button>
          </form>

          <div className="bible-version-controls">
            <div className="bible-version-segmented" role="group" aria-label="Bible Translation">
              <button
                type="button"
                className={`bible-seg-btn ${version === 'kjv' ? 'active' : ''}`}
                onClick={() => handleSelectPrimaryVersion('kjv')}
                title="King James Version — 66 Books Offline"
              >
                KJV
              </button>
              <button
                type="button"
                className={`bible-seg-btn ${version === 'hiligaynon' ? 'active' : ''}`}
                onClick={() => handleSelectPrimaryVersion('hiligaynon')}
                title="Ang Pulong Sang Dios (Hiligaynon) — 66 Books Offline"
              >
                Hiligaynon
              </button>
              <button
                type="button"
                className={`bible-seg-btn ${version === 'esv' ? 'active' : ''}`}
                onClick={() => handleSelectPrimaryVersion('esv')}
                title="English Standard Version — 66 Books Offline"
              >
                ESV
              </button>
              <button
                type="button"
                className={`bible-seg-btn ${version === 'niv' ? 'active' : ''}`}
                onClick={() => handleSelectPrimaryVersion('niv')}
                title="New International Version — 66 Books Offline"
              >
                NIV
              </button>
            </div>

            <button
              type="button"
              className={`target-chip ${sideBySide ? 'target-chip--active' : ''}`}
              onClick={() => setSideBySide((prev) => !prev)}
              title="Compare two translations side-by-side"
            >
              <Columns2 size={12} />
              Side-by-Side
            </button>

            {sideBySide && (
              <select
                className="select-input bible-compare-select"
                value={compareVersion}
                onChange={(e) => setCompareVersion(e.target.value as BibleVersionId)}
                aria-label="Second version for side-by-side"
              >
                {(['hiligaynon', 'kjv', 'esv', 'niv'] as BibleVersionId[])
                  .filter((v) => v !== version)
                  .map((v) => (
                    <option key={v} value={v}>
                      + {BIBLE_VERSION_META[v].shortLabel}
                    </option>
                  ))}
              </select>
            )}

            <button
              type="button"
              className={`target-chip ${slideLayout === 'per-verse' ? 'target-chip--active' : ''}`}
              onClick={() =>
                setSlideLayout((prev) => (prev === 'per-verse' ? 'grouped' : 'per-verse'))
              }
              title="Switch between 1 verse per slide/page (recommended) or 2–3 verses grouped per slide"
            >
              {slideLayout === 'per-verse' ? '1 Verse / Slide' : 'Grouped (2–3)'}
            </button>

            <button
              type="button"
              className={`target-chip ${responsiveMode ? 'target-chip--active' : ''}`}
              onClick={() => setResponsiveMode((prev) => !prev)}
              title="Add Leader, Congregation, and All Together reading cues to each slide"
            >
              {responsiveMode ? 'Responsive Reading ✓' : 'Responsive Reading'}
            </button>

            {responsiveMode && (
              <label
                className="responsive-toggle-check"
                title="Automatically mark the final slide as All Together (uncheck to keep alternating Leader / Congregation)"
              >
                <input
                  type="checkbox"
                  checked={lastSlideAllTogether}
                  onChange={(e) => setLastSlideAllTogether(e.target.checked)}
                />
                <span>Last slide: All Together</span>
              </label>
            )}

            {(!esvBooks || !nivBooks) && !loadingLibrary && (
              <button
                type="button"
                className="btn btn--secondary btn--xs"
                onClick={() => setShowApiSetup((prev) => !prev)}
                title="Configure Bible API keys or import local JSON files"
              >
                <KeyRound size={12} />
                API Setup
              </button>
            )}
          </div>
        </div>

        {/* Book / Chapter / Verse(s) Quick Browser + Prev/Next Verse */}
        <div className="bible-nav-row">
          <div className="bible-book-pickers">
            <select
              className={`select-input bible-book-select ${!activeRef ? 'is-placeholder' : ''}`}
              value={activeRef ? String(activeRef.bookIndex) : ''}
              onChange={(e) => {
                if (e.target.value === '') return;
                const idx = Number(e.target.value);
                const nextRef: ParsedReference = {
                  bookIndex: idx,
                  bookName: getBookDisplayName(idx, version),
                  chapter: 1,
                };
                const label = formatReferenceLabel(nextRef, version);
                setActiveRef(nextRef);
                setVerseDraft('');
                setQuery(label);
                setWordResults([]);
                pushHistory(label);
              }}
              aria-label="Choose Bible book"
            >
              <option value="" disabled>
                Book
              </option>
              <optgroup
                label={
                  version === 'hiligaynon'
                    ? '— DAAN NGA KATIPAN (Old Testament · 39) —'
                    : '— OLD TESTAMENT (39 Books) —'
                }
              >
                {BIBLE_BOOKS_META.slice(0, 39).map((meta, idx) => (
                  <option key={meta.name} value={idx}>
                    {idx + 1}. {getBookDisplayName(idx, version)}
                  </option>
                ))}
              </optgroup>
              <hr />
              <optgroup
                label={
                  version === 'hiligaynon'
                    ? '— BAG-O NGA KATIPAN (New Testament · 27) —'
                    : '— NEW TESTAMENT (27 Books) —'
                }
              >
                {BIBLE_BOOKS_META.slice(39).map((meta, offset) => {
                  const idx = offset + 39;
                  return (
                    <option key={meta.name} value={idx}>
                      {idx + 1}. {getBookDisplayName(idx, version)}
                    </option>
                  );
                })}
              </optgroup>
            </select>

            <select
              className={`select-input bible-chap-select ${!activeRef ? 'is-placeholder' : ''}`}
              value={activeRef ? String(activeRef.chapter) : ''}
              onChange={(e) => {
                if (e.target.value === '') return;
                const chap = Number(e.target.value);
                const bookIndex = activeRef?.bookIndex ?? 42;
                const nextRef: ParsedReference = {
                  bookIndex,
                  bookName: getBookDisplayName(bookIndex, version),
                  chapter: chap,
                };
                const label = formatReferenceLabel(nextRef, version);
                setActiveRef(nextRef);
                setVerseDraft('');
                setQuery(label);
                setWordResults([]);
                pushHistory(label);
              }}
              aria-label="Choose chapter"
            >
              <option value="" disabled>
                Chapter
              </option>
              {Array.from({ length: activeBookChapters }, (_, i) => i + 1).map((c) => (
                <option key={c} value={c}>
                  Ch. {c}
                </option>
              ))}
            </select>

            <input
              type="text"
              className="text-input bible-verse-input"
              aria-label="Verse or verse range (optional)"
              placeholder="Verse"
              value={verseDraft}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^\d\-–\s]/g, '');
                setVerseDraft(raw);
                const bookIndex = activeRef?.bookIndex ?? 42;
                const chapter = activeRef?.chapter ?? 1;
                const trimmed = raw.trim();
                if (!trimmed) {
                  if (!activeRef) return;
                  const nextRef: ParsedReference = {
                    bookIndex,
                    bookName: getBookDisplayName(bookIndex, version),
                    chapter,
                  };
                  setActiveRef(nextRef);
                  setQuery(formatReferenceLabel(nextRef, version));
                  return;
                }
                const rangeMatch = trimmed.match(/^(\d+)\s*[-–]\s*(\d+)$/);
                const singleMatch = trimmed.match(/^(\d+)$/);
                if (rangeMatch) {
                  const startV = Math.max(1, parseInt(rangeMatch[1], 10));
                  const endV = Math.max(startV, parseInt(rangeMatch[2], 10));
                  const nextRef: ParsedReference = {
                    bookIndex,
                    bookName: getBookDisplayName(bookIndex, version),
                    chapter,
                    startVerse: startV,
                    endVerse: endV,
                  };
                  setActiveRef(nextRef);
                  setQuery(formatReferenceLabel(nextRef, version));
                  setWordResults([]);
                } else if (singleMatch) {
                  const v = Math.max(1, parseInt(singleMatch[1], 10));
                  const nextRef: ParsedReference = {
                    bookIndex,
                    bookName: getBookDisplayName(bookIndex, version),
                    chapter,
                    startVerse: v,
                    endVerse: v,
                  };
                  setActiveRef(nextRef);
                  setQuery(formatReferenceLabel(nextRef, version));
                  setWordResults([]);
                }
              }}
              title="Enter a single verse (e.g. 16) or range (e.g. 15-19), or leave blank for the whole chapter"
            />

            <button
              type="button"
              className="btn btn--secondary btn--xs"
              onClick={() => handleStepVerse(-1)}
              disabled={!activeRef}
              title="Previous verse"
            >
              <ChevronLeft size={13} />
              Prev
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--xs"
              onClick={() => handleStepVerse(1)}
              disabled={!activeRef}
              title="Next verse (follow the pastor)"
            >
              Next
              <ChevronRight size={13} />
            </button>
          </div>

          <div className="bible-history-menu-wrap">
            <button
              type="button"
              className={`btn btn--secondary btn--xs ${showHistoryMenu ? 'target-chip--active' : ''}`}
              onClick={() => setShowHistoryMenu((prev) => !prev)}
              disabled={history.length === 0}
              title="Open recent verses to quickly jump back during the sermon"
            >
              <History size={12} />
              <span>Recent ({history.length})</span>
            </button>

            {showHistoryMenu && history.length > 0 && (
              <div className="bible-history-popover">
                <div className="bible-history-popover-head">
                  <span>Recent Verses</span>
                  <button
                    type="button"
                    className="bible-history-clear-btn"
                    onClick={() => {
                      setHistory([]);
                      setShowHistoryMenu(false);
                      try {
                        localStorage.removeItem(BIBLE_HISTORY_STORAGE);
                      } catch {
                        // Ignore
                      }
                    }}
                  >
                    Clear
                  </button>
                </div>
                <div className="bible-history-popover-list">
                  {history.map((itemRef) => (
                    <button
                      key={itemRef}
                      type="button"
                      className="bible-history-popover-item"
                      onClick={() => {
                        setQuery(itemRef);
                        handleQuerySubmit(itemRef);
                        setShowHistoryMenu(false);
                      }}
                    >
                      {itemRef}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Bible API / Offline Setup Drawer */}
        {showApiSetup && (
          <div className="bible-esv-setup">
            <div className="bible-api-grid">
              {/* ESV Status / Optional Override */}
              <div className="bible-api-card">
                {esvBooks ? (
                  <>
                    <div className="bible-api-card-head">
                      <strong>ESV — 66 Books Built-In Offline (Ready)</strong>
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        onClick={() => void handleImportLocalBible('esv')}
                        title="Replace the built-in ESV with another local JSON file"
                      >
                        <FolderOpen size={12} />
                        Replace JSON
                      </button>
                    </div>
                    <div className="bible-esv-setup-controls">
                      <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        All 66 books of ESV are already installed offline — no API key is needed.
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="bible-api-card-head">
                      <strong>ESV — Crossway Official API (Free for Churches)</strong>
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        onClick={() =>
                          void sanctuaryBridge.openExternalUrl('https://api.esv.org/account/create-application/')
                        }
                      >
                        <ExternalLink size={11} />
                        Get Free ESV Key
                      </button>
                    </div>
                    <div className="bible-esv-setup-controls">
                      <input
                        type="password"
                        className="text-input bible-api-input"
                        value={esvApiKey}
                        onChange={(e) => setEsvApiKey(e.target.value)}
                        placeholder="Paste Crossway ESV API Token..."
                      />
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        onClick={() => void handleImportLocalBible('esv')}
                        title="Or import an authorized local ESV .json file"
                      >
                        <FolderOpen size={12} />
                        Local JSON
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* NIV Status / Optional Override */}
              <div className="bible-api-card">
                {nivBooks ? (
                  <>
                    <div className="bible-api-card-head">
                      <strong>NIV — 66 Books Built-In Offline (Ready)</strong>
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        onClick={() => void handleImportLocalBible('niv')}
                        title="Replace the built-in NIV with another local JSON file"
                      >
                        <FolderOpen size={12} />
                        Replace JSON
                      </button>
                    </div>
                    <div className="bible-esv-setup-controls">
                      <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        All 66 books of NIV are already installed offline — no API key is needed.
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="bible-api-card-head">
                      <strong>NIV — API.Bible (Biblica) / Local JSON</strong>
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        onClick={() =>
                          void sanctuaryBridge.openExternalUrl('https://scripture.api.bible/signup')
                        }
                      >
                        <ExternalLink size={11} />
                        Get API.Bible Key
                      </button>
                    </div>
                    <div className="bible-esv-setup-controls">
                      <input
                        type="password"
                        className="text-input bible-api-input"
                        value={nivApiKey}
                        onChange={(e) => setNivApiKey(e.target.value)}
                        placeholder="Paste API.Bible key..."
                      />
                      <input
                        type="text"
                        className="text-input bible-id-input"
                        value={nivBibleId}
                        onChange={(e) => setNivBibleId(e.target.value)}
                        placeholder="NIV ID (auto)"
                        title="Optional API.Bible NIV ID — auto-detected if left blank"
                      />
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        onClick={() => void handleImportLocalBible('niv')}
                        title="Or import an authorized local NIV .json file"
                      >
                        <FolderOpen size={12} />
                        Local JSON
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Main Body */}
        <div className="modal-body bible-body">
          {loadingLibrary ? (
            <div className="bible-empty">
              Loading offline 66-book KJV, Hiligaynon, ESV &amp; NIV Bibles...
            </div>
          ) : wordResults.length > 0 ? (
            <div className="bible-word-results">
              <div className="bible-section-heading">
                Keyword matches in {BIBLE_VERSION_META[version].shortLabel} ({wordResults.length}) —
                click any verse to open it
              </div>
              {wordResults.map((v) => {
                const label = `${getBookDisplayName(v.bookIndex, version, true)} ${v.chapter}:${v.verse}`;
                return (
                  <button
                    key={`${v.bookIndex}-${v.chapter}-${v.verse}`}
                    type="button"
                    className="bible-word-row"
                    onClick={() => {
                      const nextRef: ParsedReference = {
                        bookIndex: v.bookIndex,
                        bookName: v.bookName,
                        chapter: v.chapter,
                        startVerse: v.verse,
                        endVerse: v.verse,
                      };
                      setActiveRef(nextRef);
                      setQuery(label);
                      setWordResults([]);
                      pushHistory(label);
                    }}
                  >
                    <strong>{label}</strong>
                    <span>{v.text}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              {esvError && needsEsv && (
                <div className="import-error-bar">
                  <span>{esvError}</span>
                </div>
              )}
              {nivError && needsNiv && (
                <div className="import-error-bar">
                  <span>{nivError}</span>
                </div>
              )}

              {(esvLoading || nivLoading) && (
                <div className="info-banner">Fetching passage from official Bible API...</div>
              )}

              {primaryPassage && generatedSlides.length > 0 ? (
                <div className="bible-slides-preview-wrap">
                  <div className="bible-section-heading bible-section-heading--split">
                    <span>
                      <strong>{primaryPassage.reference}</strong> (
                      {secondaryPassage
                        ? `${BIBLE_VERSION_META[primaryPassage.version].shortLabel} Left · ${BIBLE_VERSION_META[secondaryPassage.version].shortLabel} Right`
                        : BIBLE_VERSION_META[primaryPassage.version].fullName}
                      ) · {generatedSlides.length} readable slide
                      {generatedSlides.length === 1 ? '' : 's'}
                    </span>
                    {secondaryPassage && (
                      <button
                        type="button"
                        className="btn btn--secondary btn--xs"
                        onClick={handleSwapSides}
                        title="Drag either side onto the other, or click here to swap Left & Right"
                      >
                        <ArrowLeftRight size={12} />
                        Swap {BIBLE_VERSION_META[primaryPassage.version].shortLabel} ⇄{' '}
                        {BIBLE_VERSION_META[secondaryPassage.version].shortLabel}
                      </button>
                    )}
                  </div>

                  <div className="bible-slides-list">
                    {generatedSlides.map((slide, idx) => (
                      <div key={slide.id} className="bible-slide-preview-card">
                        <div className="bible-slide-preview-head">
                          <span className="slide-card-label">
                            Slide {idx + 1} · {slide.heading}
                          </span>
                          <div className="bible-slide-head-right">
                            {responsiveMode && (
                              <div
                                className="reader-role-picker"
                                role="group"
                                aria-label={`Reader cue for slide ${idx + 1}`}
                              >
                                {(
                                  [
                                    { id: 'leader', label: 'Leader' },
                                    { id: 'congregation', label: 'Congregation' },
                                    { id: 'all', label: 'All Together' },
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
                                      onClick={() =>
                                        setRoleOverrides((prev) => ({ ...prev, [idx]: opt.id }))
                                      }
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                            <span className="bible-slide-footer-tag">
                              {slide.dualColumns
                                ? `Drag to swap · ${slide.dualColumns.leftVersion} / ${slide.dualColumns.rightVersion}`
                                : BIBLE_VERSION_META[primaryPassage.version].shortLabel}
                            </span>
                          </div>
                        </div>
                        {slide.dualColumns ? (
                          <div className="bible-dual-preview-grid">
                            <div
                              draggable
                              onDragStart={() => setDraggedSide('left')}
                              onDragOver={(e) => {
                                e.preventDefault();
                                if (draggedSide === 'right') setDragOverSide('left');
                              }}
                              onDragLeave={() => {
                                if (dragOverSide === 'left') setDragOverSide(null);
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                if (draggedSide === 'right') {
                                  handleSwapSides();
                                }
                                setDraggedSide(null);
                                setDragOverSide(null);
                              }}
                              onDragEnd={() => {
                                setDraggedSide(null);
                                setDragOverSide(null);
                              }}
                              className={`bible-dual-col-card ${
                                draggedSide === 'left' ? 'bible-dual-col-card--dragging' : ''
                              } ${dragOverSide === 'left' ? 'bible-dual-col-card--over' : ''}`}
                              title="Drag onto the right side to swap columns"
                            >
                              <div className="bible-dual-col-head">
                                <span className="bible-dual-col-tag">
                                  <GripVertical size={11} className="bible-drag-grip" />
                                  {slide.dualColumns.leftVersion}
                                </span>
                                <span className="bible-side-badge">LEFT</span>
                              </div>
                              {slide.dualColumns.leftLines.map((l, i) => (
                                <p key={i}>{l}</p>
                              ))}
                            </div>
                            <div
                              draggable
                              onDragStart={() => setDraggedSide('right')}
                              onDragOver={(e) => {
                                e.preventDefault();
                                if (draggedSide === 'left') setDragOverSide('right');
                              }}
                              onDragLeave={() => {
                                if (dragOverSide === 'right') setDragOverSide(null);
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                if (draggedSide === 'left') {
                                  handleSwapSides();
                                }
                                setDraggedSide(null);
                                setDragOverSide(null);
                              }}
                              onDragEnd={() => {
                                setDraggedSide(null);
                                setDragOverSide(null);
                              }}
                              className={`bible-dual-col-card ${
                                draggedSide === 'right' ? 'bible-dual-col-card--dragging' : ''
                              } ${dragOverSide === 'right' ? 'bible-dual-col-card--over' : ''}`}
                              title="Drag onto the left side to swap columns"
                            >
                              <div className="bible-dual-col-head">
                                <span className="bible-dual-col-tag">
                                  <GripVertical size={11} className="bible-drag-grip" />
                                  {slide.dualColumns.rightVersion}
                                </span>
                                <span className="bible-side-badge">RIGHT</span>
                              </div>
                              {slide.dualColumns.rightLines.map((l, i) => (
                                <p key={i}>{l}</p>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="bible-slide-preview-lines">
                            {slide.lines.map((line, i) => (
                              <p key={i}>{line}</p>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bible-empty">
                  Type a Bible reference like <code>jn 3 16</code>, <code>salmo 23</code>, or search
                  words like <code>good shepherd</code> or <code>ginahigugma</code>.
                </div>
              )}
            </>
          )}
        </div>

        <div className="modal-footer modal-footer--split">
          <div className="bible-footer-status">
            {kjvBooks && hiligaynonBooks && esvBooks && nivBooks
              ? 'Offline Library · KJV · Hiligaynon · ESV · NIV (66 books each)'
              : 'Loading offline Scripture Library...'}
          </div>
          <div className="modal-footer-right">
            <button
              type="button"
              className="btn btn--secondary"
              disabled={!primaryPassage || generatedSlides.length === 0}
              onClick={() => {
                if (!primaryPassage) return;
                const built = buildBibleServiceItem(primaryPassage, secondaryPassage, {
                  layout: slideLayout,
                });
                onAddToService({
                  ...built,
                  slides: applyResponsiveRoles(built.slides),
                });
                onClose();
              }}
            >
              <Plus size={14} />
              {targetSlot ? `Use for ${targetSlot.label}` : 'Add to Service Order'}
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={!primaryPassage || generatedSlides.length === 0}
              onClick={() => {
                if (!primaryPassage) return;
                const built = buildBibleServiceItem(primaryPassage, secondaryPassage, {
                  layout: slideLayout,
                });
                onSendLiveNow({
                  ...built,
                  slides: applyResponsiveRoles(built.slides),
                });
                onClose();
              }}
            >
              <Radio size={14} />
              Live
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
