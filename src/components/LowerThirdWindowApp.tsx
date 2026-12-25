import React, { useEffect, useState } from 'react';
import { sanctuaryBridge } from '../lib/bridge';
import { buildLiveSnapshot, createInitialPresentationState } from '../state/presentationReducer';
import { LiveOutputSnapshot, LowerThirdBgMode } from '../types/presentation';

function getInitialBgMode(): LowerThirdBgMode {
  const hash = window.location.hash;
  const qIdx = hash.indexOf('?');
  if (qIdx >= 0) {
    const params = new URLSearchParams(hash.slice(qIdx + 1));
    const bg = params.get('bg');
    if (bg === 'blue' || bg === 'transparent' || bg === 'green') return bg;
  }
  return 'green';
}

export const LowerThirdWindowApp: React.FC = () => {
  const [snapshot, setSnapshot] = useState<LiveOutputSnapshot>(() =>
    buildLiveSnapshot(createInitialPresentationState())
  );
  const [bgMode, setBgMode] = useState<LowerThirdBgMode>(getInitialBgMode);

  useEffect(() => {
    document.title = 'Sanctuary — Livestream Lower-Third (OBS / Facebook / YouTube)';
    document.body.classList.add('output-body');

    let mounted = true;
    void sanctuaryBridge.getState().then((initial) => {
      if (mounted && initial) {
        setSnapshot(initial);
      }
    });

    const unsubscribe = sanctuaryBridge.onStateUpdate((next) => {
      if (mounted) {
        setSnapshot(next);
      }
    });

    return () => {
      mounted = false;
      document.body.classList.remove('output-body');
      unsubscribe();
    };
  }, []);

  const bgCss =
    bgMode === 'green'
      ? '#00B140'
      : bgMode === 'blue'
        ? '#0047BB'
        : 'transparent';

  const tvSlide = snapshot.tvSlide;
  const isHidden =
    snapshot.emergency !== 'none' ||
    snapshot.countdown?.active ||
    snapshot.announcementLoop?.active ||
    !tvSlide ||
    Boolean(tvSlide.videoUrl) ||
    Boolean(tvSlide.slide.imageUrl);

  const slide = tvSlide?.slide;
  const hasDual = Boolean(slide?.dualColumns);
  const hasText = Boolean(
    slide && (slide.heading || slide.lines.length > 0 || slide.dualColumns)
  );

  return (
    <div
      className="lower-third-root"
      style={{ background: bgCss }}
    >
      {/* Hover-only chroma key mode switcher for OBS / StreamYard / vMix */}
      <div className="lower-third-toolbar">
        <button
          type="button"
          className={`lt-chip ${bgMode === 'green' ? 'active' : ''}`}
          onClick={() => setBgMode('green')}
        >
          Chroma Green
        </button>
        <button
          type="button"
          className={`lt-chip ${bgMode === 'blue' ? 'active' : ''}`}
          onClick={() => setBgMode('blue')}
        >
          Chroma Blue
        </button>
        <button
          type="button"
          className={`lt-chip ${bgMode === 'transparent' ? 'active' : ''}`}
          onClick={() => setBgMode('transparent')}
        >
          Transparent
        </button>
      </div>

      {!isHidden && hasText && slide && (
        <div className="lower-third-bar">
          <div className="lower-third-accent" />
          <div className="lower-third-body">
            {slide.heading && (
              <div className="lower-third-heading">{slide.heading}</div>
            )}
            {hasDual && slide.dualColumns ? (
              <div className="lower-third-dual">
                <div className="lower-third-dual-col">
                  <span className="lower-third-ver">{slide.dualColumns.leftVersion}</span>
                  <div className="lower-third-lines">
                    {slide.dualColumns.leftLines.join(' ')}
                  </div>
                </div>
                <div className="lower-third-dual-col">
                  <span className="lower-third-ver">{slide.dualColumns.rightVersion}</span>
                  <div className="lower-third-lines">
                    {slide.dualColumns.rightLines.join(' ')}
                  </div>
                </div>
              </div>
            ) : (
              <div className="lower-third-lines">
                {slide.lines.map((line, idx) => (
                  <div key={idx}>{line}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
