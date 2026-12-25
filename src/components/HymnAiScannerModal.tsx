import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Camera, Check, KeyRound, Sparkles, Wand2, WifiOff, X } from 'lucide-react';
import { sanctuaryBridge } from '../lib/bridge';
import {
  baptistHymnToScannedResult,
  buildSlidesFromScannedHymn,
  findBestHymnalMatchFromOcr,
  parseRawOcrTextToScannedHymn,
  parseScannedHymnJson,
  ScannedHymnResult,
} from '../lib/hymnAiParser';
import { BaptistHymn, getBaptistHymnal } from '../lib/hymnalEngine';
import { Slide } from '../types/presentation';

const GEMINI_KEY_STORAGE = 'sanctuary:gemini-api-key';
const SCAN_MODE_STORAGE = 'sanctuary:photo-scan-mode';

type ScanMode = 'offline' | 'gemini';

interface HymnAiScannerModalProps {
  targetItemTitle: string;
  onApplySlides: (result: {
    title: string;
    subtitle?: string;
    author?: string;
    slides: Slide[];
  }) => void;
  onClose: () => void;
}

export const HymnAiScannerModal: React.FC<HymnAiScannerModalProps> = ({
  targetItemTitle,
  onApplySlides,
  onClose,
}) => {
  const [scanMode, setScanMode] = useState<ScanMode>(() => {
    try {
      const saved = localStorage.getItem(SCAN_MODE_STORAGE);
      return saved === 'gemini' ? 'gemini' : 'offline';
    } catch {
      return 'offline';
    }
  });

  const [apiKey, setApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(GEMINI_KEY_STORAGE) ?? '';
    } catch {
      return '';
    }
  });
  const [showKeyInput, setShowKeyInput] = useState(false);

  const [pickedImage, setPickedImage] = useState<{
    filePath: string;
    fileName: string;
    mediaUrl: string;
  } | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [scanned, setScanned] = useState<ScannedHymnResult | null>(null);
  const [rawOcrFallback, setRawOcrFallback] = useState<ScannedHymnResult | null>(null);
  const [matchedHymnal, setMatchedHymnal] = useState<BaptistHymn | null>(null);
  const [usingHymnalMatch, setUsingHymnalMatch] = useState(false);
  const [includeTitleSlide, setIncludeTitleSlide] = useState(true);
  const [repeatChorus, setRepeatChorus] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem(GEMINI_KEY_STORAGE, apiKey);
    } catch {
      // Ignore
    }
  }, [apiKey]);

  useEffect(() => {
    try {
      localStorage.setItem(SCAN_MODE_STORAGE, scanMode);
    } catch {
      // Ignore
    }
  }, [scanMode]);

  const previewSlides = useMemo(() => {
    if (!scanned) return [];
    return buildSlidesFromScannedHymn(scanned, {
      includeTitleSlide,
      repeatChorusAfterEachVerse: repeatChorus,
    });
  }, [scanned, includeTitleSlide, repeatChorus]);

  const handlePickPhoto = async () => {
    setError(null);
    setScanNotice(null);
    const picked = await sanctuaryBridge.pickImageFile();
    if (!picked) return;
    setPickedImage(picked);
    setScanned(null);
    setRawOcrFallback(null);
    setMatchedHymnal(null);
    setUsingHymnalMatch(false);
  };

  const handleScanOffline = async () => {
    if (!pickedImage) return;
    setIsScanning(true);
    setError(null);
    setScanNotice(null);
    setMatchedHymnal(null);
    setUsingHymnalMatch(false);
    setRawOcrFallback(null);

    try {
      const ocr = await sanctuaryBridge.scanHymnImageOffline(pickedImage.filePath);
      const fallbackTitle = pickedImage.fileName.replace(/\.[^.]+$/, '').trim() || 'Scanned Song';
      const parsedOcr = parseRawOcrTextToScannedHymn(ocr.text, fallbackTitle);
      setRawOcrFallback(parsedOcr);

      // Automatically check Sanctuary's 1,411-song offline Baptist Hymnal for a spotless lyrics match
      const hymnal = await getBaptistHymnal();
      const matched = findBestHymnalMatchFromOcr(ocr.text, hymnal);
      const rotNote = ocr.rotationDegrees ? ` · auto-rotated ${ocr.rotationDegrees}°` : '';

      if (matched) {
        setMatchedHymnal(matched);
        setUsingHymnalMatch(true);
        setScanned(baptistHymnToScannedResult(matched));
        setScanNotice(
          `100% Offline Scan matched "${matched.title}" in Sanctuary's Baptist Hymnal${rotNote}.`
        );
      } else {
        setScanned(parsedOcr);
        setScanNotice(
          `Scanned 100% offline with built-in Windows OCR (${ocr.lines.length} lines read${rotNote}).`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to scan lyrics offline.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleScanGemini = async () => {
    if (!pickedImage) return;
    if (!apiKey.trim()) {
      setShowKeyInput(true);
      setError(
        'Paste your free Gemini API key (aistudio.google.com/apikey), or switch to "Offline Scan" above.'
      );
      return;
    }

    setIsScanning(true);
    setError(null);
    setScanNotice(null);
    setMatchedHymnal(null);
    setUsingHymnalMatch(false);
    setRawOcrFallback(null);

    try {
      const { rawJsonText, modelUsed } = await sanctuaryBridge.scanHymnImage(
        pickedImage.filePath,
        apiKey
      );
      const parsed = parseScannedHymnJson(rawJsonText);
      setScanned(parsed);
      setScanNotice(
        modelUsed
          ? `Scanned with Gemini Vision AI (${modelUsed}).`
          : 'Scanned with Gemini Vision AI.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to scan lyrics with Gemini AI.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleScan = () => {
    if (scanMode === 'offline') {
      void handleScanOffline();
    } else {
      void handleScanGemini();
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card--scanner"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-scanner-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="ai-scanner-title" className="gallery-title">
              <Sparkles size={17} className="gallery-title-icon" />
              Song Photo Scanner → {targetItemTitle}
            </h2>
            <p className="modal-subtitle">
              Upload a photo of a hymnal page or lyric sheet — automatically creates clean
              Title, Verse, Chorus, Verse, Chorus slides (100% offline or with Gemini Vision AI).
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close scanner">
            <X size={18} />
          </button>
        </div>

        {/* Scanner Engine Mode Switcher: 100% Offline OCR vs Online Gemini Vision AI */}
        <div className="scanner-key-bar">
          <div className="bible-version-segmented" role="group" aria-label="Photo scanner engine">
            <button
              type="button"
              className={`bible-seg-btn ${scanMode === 'offline' ? 'active' : ''}`}
              onClick={() => {
                setScanMode('offline');
                setError(null);
              }}
            >
              <WifiOff size={12} style={{ marginRight: 5, verticalAlign: -2 }} />
              Offline Scan (No Internet)
            </button>
            <button
              type="button"
              className={`bible-seg-btn ${scanMode === 'gemini' ? 'active' : ''}`}
              onClick={() => {
                setScanMode('gemini');
                setError(null);
                if (!apiKey.trim()) setShowKeyInput(true);
              }}
            >
              <Sparkles size={12} style={{ marginRight: 5, verticalAlign: -2 }} />
              Gemini Vision AI (Online)
            </button>
          </div>

          {scanMode === 'offline' ? (
            <div className="scanner-key-status">
              <BookOpen size={13} />
              <span>Built-in Windows OCR + 1,411-Hymn Auto-Match · Zero API key needed</span>
            </div>
          ) : (
            <div className="scanner-key-actions">
              <div className="scanner-key-status">
                <KeyRound size={13} />
                <span>
                  {apiKey.trim()
                    ? 'Gemini Vision AI connected (auto-model discovery)'
                    : 'Needs a free Gemini API key'}
                </span>
              </div>
              <button
                type="button"
                className="btn btn--secondary btn--xs"
                onClick={() => setShowKeyInput((prev) => !prev)}
              >
                {showKeyInput ? 'Hide Key' : 'API Key'}
              </button>
            </div>
          )}
        </div>

        {scanMode === 'gemini' && showKeyInput && (
          <div className="bible-esv-setup">
            <div className="bible-esv-setup-text">
              Get a free Gemini API key at <code>aistudio.google.com/apikey</code> and paste it
              below. Sanctuary automatically selects the newest active Gemini model for your key.
            </div>
            <input
              type="password"
              className="text-input"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste Gemini API key (AIza...)..."
            />
          </div>
        )}

        {scanNotice && (
          <div className="scanner-success-bar">
            <span>{scanNotice}</span>
            {matchedHymnal && rawOcrFallback && (
              <button
                type="button"
                className="btn btn--secondary btn--xs"
                onClick={() => {
                  if (usingHymnalMatch) {
                    setUsingHymnalMatch(false);
                    setScanned(rawOcrFallback);
                  } else {
                    setUsingHymnalMatch(true);
                    setScanned(baptistHymnToScannedResult(matchedHymnal));
                  }
                }}
              >
                {usingHymnalMatch ? 'Switch to Raw Photo OCR' : 'Use Clean Hymnal Lyrics'}
              </button>
            )}
          </div>
        )}

        {error && (
          <div className="import-error-bar">
            <span>{error}</span>
            {scanMode === 'gemini' && (
              <button
                type="button"
                className="btn btn--secondary btn--xs"
                onClick={() => {
                  setScanMode('offline');
                  setError(null);
                }}
              >
                Use Offline Scan Instead
              </button>
            )}
          </div>
        )}

        <div className="scanner-layout">
          {/* Left: Uploaded Song Photo */}
          <div className="scanner-photo-pane">
            <div className="scanner-pane-head">
              <span>1. Song / Hymnal Photo</span>
              <button
                type="button"
                className="btn btn--secondary btn--xs"
                onClick={() => void handlePickPhoto()}
              >
                <Camera size={12} />
                {pickedImage ? 'Change Photo' : 'Choose Photo'}
              </button>
            </div>

            {pickedImage ? (
              <div className="scanner-photo-wrap">
                <img
                  src={pickedImage.mediaUrl}
                  alt={pickedImage.fileName}
                  className="scanner-photo-img"
                />
                <div className="scanner-photo-caption">{pickedImage.fileName}</div>
              </div>
            ) : (
              <button
                type="button"
                className="scanner-dropzone"
                onClick={() => void handlePickPhoto()}
              >
                <Camera size={28} />
                <strong>Choose a picture of the hymn or song lyrics</strong>
                <span>Supports PNG, JPG, WEBP — upright or sideways hymnal photos</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn--primary btn--full"
              disabled={!pickedImage || isScanning}
              onClick={handleScan}
            >
              <Wand2 size={15} />
              {isScanning
                ? scanMode === 'offline'
                  ? 'Scanning offline (auto-rotating if sideways)...'
                  : 'Reading lyrics with Gemini AI...'
                : scanMode === 'offline'
                  ? 'Scan & Format Lyrics (100% Offline)'
                  : 'Scan & Format Lyrics with Gemini AI'}
            </button>
          </div>

          {/* Right: Clean Generated Slides Preview */}
          <div className="scanner-result-pane">
            <div className="scanner-pane-head">
              <span>2. Auto-Formatted Slides ({previewSlides.length})</span>
              <div className="scanner-toggles">
                <label className="scanner-mini-check">
                  <input
                    type="checkbox"
                    checked={includeTitleSlide}
                    onChange={(e) => setIncludeTitleSlide(e.target.checked)}
                  />
                  Title Page 1
                </label>
                <label className="scanner-mini-check">
                  <input
                    type="checkbox"
                    checked={repeatChorus}
                    onChange={(e) => setRepeatChorus(e.target.checked)}
                  />
                  V1 → C → V2 → C
                </label>
              </div>
            </div>

            {scanned ? (
              <div className="scanner-slides-scroll">
                <label className="field">
                  <span className="field-label">Detected Song Title</span>
                  <input
                    type="text"
                    className="text-input"
                    value={scanned.title}
                    onChange={(e) => setScanned({ ...scanned, title: e.target.value })}
                  />
                </label>

                <div className="bible-slides-list">
                  {previewSlides.map((slide) => (
                    <div key={slide.id} className="bible-slide-preview-card">
                      <div className="bible-slide-preview-head">
                        <span className="slide-card-label">{slide.label}</span>
                        {slide.isTitleSlide && (
                          <span className="meta-pill">Title Page 1</span>
                        )}
                      </div>
                      <div className="bible-slide-preview-lines">
                        {slide.heading && <strong>{slide.heading}</strong>}
                        {slide.lines.map((line, i) => (
                          <p key={i}>{line}</p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bible-empty">
                Pick a photo on the left and click{' '}
                <strong>
                  {scanMode === 'offline'
                    ? 'Scan & Format Lyrics (100% Offline)'
                    : 'Scan & Format Lyrics with Gemini AI'}
                </strong>
                . Sanctuary will automatically create a Title slide on page 1 followed by clean
                Verse → Chorus → Verse → Chorus slides.
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer modal-footer--split">
          <div className="bible-footer-status">
            Tip: Offline Scan works with zero internet and automatically recognizes hymns from
            Sanctuary&apos;s 1,411-song Baptist Hymnal!
          </div>
          <div className="modal-footer-right">
            <button type="button" className="btn btn--secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={!scanned || previewSlides.length === 0}
              onClick={() => {
                if (!scanned) return;
                onApplySlides({
                  title: scanned.title,
                  subtitle:
                    scanned.subtitle ||
                    (scanMode === 'offline'
                      ? `Offline Scanned (${previewSlides.length} slides)`
                      : `AI Scanned (${previewSlides.length} slides)`),
                  author: scanned.author,
                  slides: previewSlides,
                });
                onClose();
              }}
            >
              <Check size={14} />
              Apply {previewSlides.length} Slides to Hymn
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
