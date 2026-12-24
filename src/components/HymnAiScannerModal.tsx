import React, { useEffect, useMemo, useState } from 'react';
import { Camera, Check, KeyRound, Sparkles, Wand2, X } from 'lucide-react';
import { sanctuaryBridge } from '../lib/bridge';
import {
  buildSlidesFromScannedHymn,
  parseScannedHymnJson,
  ScannedHymnResult,
} from '../lib/hymnAiParser';
import { Slide } from '../types/presentation';

const GEMINI_KEY_STORAGE = 'sanctuary:gemini-api-key';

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
  const [apiKey, setApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(GEMINI_KEY_STORAGE) ?? '';
    } catch {
      return '';
    }
  });
  const [showKeyInput, setShowKeyInput] = useState(() => !apiKey.trim());

  const [pickedImage, setPickedImage] = useState<{
    filePath: string;
    fileName: string;
    mediaUrl: string;
  } | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanned, setScanned] = useState<ScannedHymnResult | null>(null);
  const [includeTitleSlide, setIncludeTitleSlide] = useState(true);
  const [repeatChorus, setRepeatChorus] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem(GEMINI_KEY_STORAGE, apiKey);
    } catch {
      // Ignore
    }
  }, [apiKey]);

  const previewSlides = useMemo(() => {
    if (!scanned) return [];
    return buildSlidesFromScannedHymn(scanned, {
      includeTitleSlide,
      repeatChorusAfterEachVerse: repeatChorus,
    });
  }, [scanned, includeTitleSlide, repeatChorus]);

  const handlePickPhoto = async () => {
    setError(null);
    const picked = await sanctuaryBridge.pickImageFile();
    if (!picked) return;
    setPickedImage(picked);
    setScanned(null);
  };

  const handleScan = async () => {
    if (!pickedImage) return;
    if (!apiKey.trim()) {
      setShowKeyInput(true);
      setError('Paste your free Gemini API key (aistudio.google.com/apikey) to scan song photos.');
      return;
    }

    setIsScanning(true);
    setError(null);
    try {
      const { rawJsonText } = await sanctuaryBridge.scanHymnImage(pickedImage.filePath, apiKey);
      const parsed = parseScannedHymnJson(rawJsonText);
      setScanned(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to scan lyrics from image.');
    } finally {
      setIsScanning(false);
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
              AI Song Photo Scanner → {targetItemTitle}
            </h2>
            <p className="modal-subtitle">
              Upload a photo of a hymnal page or lyric sheet — AI automatically types clean
              Title, Verse, Chorus, Verse, Chorus slides for you.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close scanner">
            <X size={18} />
          </button>
        </div>

        {/* Optional Gemini API key setup */}
        <div className="scanner-key-bar">
          <div className="scanner-key-status">
            <KeyRound size={13} />
            <span>
              {apiKey.trim()
                ? 'Gemini Vision AI connected (key saved locally)'
                : 'Needs a free Gemini API key from aistudio.google.com/apikey'}
            </span>
          </div>
          <button
            type="button"
            className="btn btn--secondary btn--xs"
            onClick={() => setShowKeyInput((prev) => !prev)}
          >
            {showKeyInput ? 'Hide API Key' : 'Configure API Key'}
          </button>
        </div>

        {showKeyInput && (
          <div className="bible-esv-setup">
            <div className="bible-esv-setup-text">
              Get a free Gemini API key at <code>aistudio.google.com/apikey</code> and paste it
              below. It stays private on this laptop.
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

        {error && (
          <div className="import-error-bar">
            <span>{error}</span>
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
                <span>Supports PNG, JPG, WEBP — photos of hymnals or printed sheets</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn--primary btn--full"
              disabled={!pickedImage || isScanning}
              onClick={() => void handleScan()}
            >
              <Wand2 size={15} />
              {isScanning ? 'Reading lyrics with AI...' : 'Scan & Format Lyrics with AI'}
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
                Pick a photo on the left and click <strong>Scan &amp; Format Lyrics with AI</strong>
                . Sanctuary will automatically create a Title slide on page 1 followed by clean
                Verse → Chorus → Verse → Chorus slides.
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer modal-footer--split">
          <div className="bible-footer-status">
            Tip: After applying, you can fine-tune any slide in Edit Slides.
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
                  subtitle: scanned.subtitle || `AI Scanned (${previewSlides.length} slides)`,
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
