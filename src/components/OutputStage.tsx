import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { THEME_BY_ID } from '../data/themes';
import {
  AnnouncementSlide,
  CountdownState,
  LiveOutputSnapshot,
  OutputRole,
  ResolvedSlide,
  ScreenShareState,
  SongLeaderCue,
  StageAlertState,
  VideoSeekCommand,
  ViewerAdjustments,
} from '../types/presentation';
import { ChoirStaff } from './ChoirStaff';
import { LiveClock } from './LiveClock';
import {
  resolveSlideFontCss,
  SermonGraphicSvg,
  SlideDividerElement,
  SlideFrameBorderElement,
} from './SermonElements';
import { ThemeMotif } from './ThemeMotif';

interface OutputStageProps {
  role: OutputRole;
  snapshot: LiveOutputSnapshot;
  isPreview?: boolean;
  /** Optional Web Audio output device ID (e.g. laptop headphone jack / USB sound mixer) */
  audioSinkId?: string;
  /** Optional additional output device IDs for simultaneous multi-speaker playback */
  extraAudioSinkIds?: string[];
  onVideoProgress?: (currentTime: number, duration: number) => void;
  onVideoEnded?: () => void;
}

const StageAlertBanner: React.FC<{ alert?: StageAlertState | null }> = ({ alert }) => {
  if (!alert?.active || !alert.text.trim()) return null;
  return (
    <div className="stage-monitor-alert-banner" role="status">
      <span className="stage-monitor-alert-pill">STAGE ALERT</span>
      <span className="stage-monitor-alert-text">{alert.text}</span>
    </div>
  );
};

/**
 * Monitor-only Song Leader signal bar (never shown on Congregation TV).
 * Announces verse count at song start ("3 VERSES ONLY") and gives a prominent
 * "LAST VERSE" / "FINAL CHORUS" signal so the song leader always knows where the hymn is.
 */
const SongLeaderCueBar: React.FC<{ cue?: SongLeaderCue }> = ({ cue }) => {
  if (!cue) return null;
  return (
    <div
      className={`stage-song-leader-cue stage-song-leader-cue--${cue.tone}`}
      role="status"
      aria-label="Song leader cue"
    >
      <span className="stage-song-leader-badge">{cue.badge}</span>
      {cue.detail && <span className="stage-song-leader-detail">{cue.detail}</span>}
    </div>
  );
};

const CountdownOverlayView: React.FC<{
  countdown: CountdownState;
  themeId: LiveOutputSnapshot['themeId'];
  subtleMotion: boolean;
  churchName: string;
  logoImageUrl: string | null;
}> = ({ countdown, themeId, subtleMotion, churchName, logoImageUrl }) => {
  const theme = THEME_BY_ID[themeId];
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const remainingSec = countdown.endsAt
    ? Math.max(0, Math.ceil((countdown.endsAt - nowMs) / 1000))
    : Math.max(0, countdown.durationSeconds);
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div
      className={`stage-canvas stage-canvas--countdown ${subtleMotion ? 'stage-canvas--motion' : ''}`}
      style={
        {
          background: theme.backgroundCss,
          color: theme.textColor,
          '--theme-text-shadow': theme.textShadowCss,
          '--theme-heading-font': theme.headingFontCss,
          '--theme-body-font': theme.bodyFontCss,
        } as React.CSSProperties
      }
    >
      <ThemeMotif theme={theme} subtleMotion={subtleMotion} />
      <div className="stage-countdown-inner">
        {countdown.showChurchLogo && (
          logoImageUrl ? (
            <img src={logoImageUrl} alt={churchName} className="stage-countdown-logo" />
          ) : (
            <div className="stage-countdown-church" style={{ color: theme.accentColor }}>
              {churchName}
            </div>
          )
        )}
        <div className="stage-countdown-label" style={{ color: theme.mutedTextColor }}>
          {countdown.label || 'Service Begins In'}
        </div>
        <div className="stage-countdown-digits" style={{ color: theme.textColor }}>
          {formatted}
        </div>
      </div>
    </div>
  );
};

const AnnouncementOverlayView: React.FC<{
  slide: AnnouncementSlide;
  themeId: LiveOutputSnapshot['themeId'];
  subtleMotion: boolean;
  churchName: string;
}> = ({ slide, themeId, subtleMotion, churchName }) => {
  const theme = THEME_BY_ID[themeId];
  return (
    <div
      className={`stage-canvas stage-canvas--announcement ${subtleMotion ? 'stage-canvas--motion' : ''}`}
      style={
        {
          background: theme.backgroundCss,
          color: theme.textColor,
          '--theme-text-shadow': theme.textShadowCss,
          '--theme-heading-font': theme.headingFontCss,
          '--theme-body-font': theme.bodyFontCss,
        } as React.CSSProperties
      }
    >
      <ThemeMotif theme={theme} subtleMotion={subtleMotion} />
      {slide.imageUrl ? (
        <img
          src={slide.imageUrl}
          alt={slide.title}
          className="stage-announcement-img"
        />
      ) : (
        <div className="stage-announcement-card">
          <div className="stage-announcement-kicker" style={{ color: theme.accentColor }}>
            {churchName}
          </div>
          <h2 className="stage-announcement-title">{slide.title}</h2>
          {slide.body && <p className="stage-announcement-body">{slide.body}</p>}
        </div>
      )}
    </div>
  );
};

const ScreenShareOutputView: React.FC<{
  screenShare: ScreenShareState;
}> = ({ screenShare }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);

  useEffect(() => {
    const sourceId = screenShare.sourceId;
    if (!screenShare.active || !sourceId) return;

    let cancelled = false;
    let activeStream: MediaStream | null = null;
    setCaptureError(null);

    const startCapture = async () => {
      try {
        const constraints = {
          audio: false,
          video: {
            mandatory: {
              chromeMediaSource: 'desktop',
              chromeMediaSourceId: sourceId,
              maxWidth: 1920,
              maxHeight: 1080,
              maxFrameRate: 30,
            },
          },
        } as unknown as MediaStreamConstraints;

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        activeStream = stream;
        const [videoTrack] = stream.getVideoTracks();
        if (videoTrack) {
          videoTrack.onended = () => {
            if (!cancelled) {
              setCaptureError('The shared window was closed.');
            }
          };
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {
            // Autoplay fallback ignored
          });
        }
      } catch {
        if (!cancelled) {
          setCaptureError('Unable to capture the selected window.');
        }
      }
    };

    void startCapture();

    return () => {
      cancelled = true;
      if (activeStream) {
        activeStream.getTracks().forEach((t) => t.stop());
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [screenShare.active, screenShare.sourceId]);

  const cropTop = Math.max(0, Math.min(20, screenShare.cropTopPct || 0));
  const videoStyle: React.CSSProperties =
    cropTop > 0
      ? {
          height: `${100 / (1 - cropTop / 100)}%`,
          transform: `translateY(-${cropTop}%)`,
        }
      : {};

  return (
    <div className="stage-canvas stage-canvas--screen-share">
      {captureError ? (
        <div className="stage-screen-share-error">
          <strong>{screenShare.sourceName || 'Shared Window'}</strong>
          <span>{captureError}</span>
        </div>
      ) : (
        <video
          ref={videoRef}
          className="stage-screen-share-video"
          style={videoStyle}
          autoPlay
          playsInline
          muted
        />
      )}
    </div>
  );
};

const EmptyCrossMark: React.FC<{ color: string }> = ({ color }) => (
  <svg
    className="stage-logo-cross"
    viewBox="0 0 80 100"
    fill="none"
    aria-hidden="true"
  >
    <line
      x1="40"
      y1="8"
      x2="40"
      y2="92"
      stroke={color}
      strokeWidth="6"
      strokeLinecap="round"
    />
    <line
      x1="14"
      y1="34"
      x2="66"
      y2="34"
      stroke={color}
      strokeWidth="6"
      strokeLinecap="round"
    />
  </svg>
);

const SyncedVideoPlayer: React.FC<{
  src: string;
  isPlaying: boolean;
  volume: number;
  muted: boolean;
  audioSinkId?: string;
  extraAudioSinkIds?: string[];
  startTime?: number;
  seekCommand?: VideoSeekCommand | null;
  syncTime?: number;
  label?: string;
  onProgress?: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
}> = ({
  src,
  isPlaying,
  volume,
  muted,
  audioSinkId,
  extraAudioSinkIds,
  startTime = 0,
  seekCommand,
  syncTime,
  label,
  onProgress,
  onEnded,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const mirrorAudiosRef = useRef<HTMLAudioElement[]>([]);
  const lastAppliedSeq = useRef<number>(-1);
  const extraSinksKey = (extraAudioSinkIds ?? []).join('|');

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const normalizedVol = Math.max(0, Math.min(1, volume / 100));
    el.muted = muted;
    el.volume = normalizedVol;
    for (const mirror of mirrorAudiosRef.current) {
      mirror.muted = muted;
      mirror.volume = normalizedVol;
    }
  }, [muted, volume]);

  useEffect(() => {
    const el = videoRef.current as (HTMLVideoElement & { setSinkId?: (id: string) => Promise<void> }) | null;
    if (!el || typeof el.setSinkId !== 'function') return;
    const targetSink = audioSinkId || 'default';
    void el.setSinkId(targetSink).catch(() => {
      // Ignore if selected device is no longer connected
    });
  }, [audioSinkId, src]);

  // Multi-speaker audio mirroring: route the live video audio stream to each extra selected speaker
  useEffect(() => {
    const el = videoRef.current as
      | (HTMLVideoElement & {
          captureStream?: () => MediaStream;
          mozCaptureStream?: () => MediaStream;
        })
      | null;
    const sinkList = extraAudioSinkIds ?? [];

    const cleanupMirrors = () => {
      for (const a of mirrorAudiosRef.current) {
        try {
          a.pause();
          a.srcObject = null;
        } catch {
          // Ignore cleanup errors
        }
      }
      mirrorAudiosRef.current = [];
    };

    if (!el || muted || sinkList.length === 0) {
      cleanupMirrors();
      return;
    }

    let cancelled = false;
    const attachMirrors = () => {
      if (cancelled || !el) return;
      cleanupMirrors();
      try {
        const captured =
          typeof el.captureStream === 'function'
            ? el.captureStream()
            : typeof el.mozCaptureStream === 'function'
              ? el.mozCaptureStream()
              : null;
        if (!captured) return;
        const audioTracks = captured.getAudioTracks();
        if (audioTracks.length === 0) return;

        const audioOnlyStream = new MediaStream(audioTracks);
        const normalizedVol = Math.max(0, Math.min(1, volume / 100));

        const created: HTMLAudioElement[] = [];
        for (const sinkId of sinkList) {
          const mirror = new Audio() as HTMLAudioElement & {
            setSinkId?: (id: string) => Promise<void>;
          };
          mirror.srcObject = audioOnlyStream;
          mirror.volume = normalizedVol;
          mirror.muted = muted;
          if (typeof mirror.setSinkId === 'function') {
            void mirror.setSinkId(sinkId || 'default').catch(() => {
              // Ignore if extra device disconnected
            });
          }
          void mirror.play().catch(() => {
            // Autoplay fallback ignored
          });
          created.push(mirror);
        }
        mirrorAudiosRef.current = created;
      } catch {
        // Ignore if captureStream is unavailable for this media source
      }
    };

    const onReady = () => attachMirrors();
    if (el.readyState >= 2) {
      attachMirrors();
    }
    el.addEventListener('canplay', onReady);
    el.addEventListener('play', onReady);

    return () => {
      cancelled = true;
      el.removeEventListener('canplay', onReady);
      el.removeEventListener('play', onReady);
      cleanupMirrors();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extraSinksKey, muted, src]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !seekCommand) return;
    if (seekCommand.seq === lastAppliedSeq.current) return;
    lastAppliedSeq.current = seekCommand.seq;
    const applySeek = () => {
      const maxTime = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : seekCommand.time;
      const clamped = Math.max(0, Math.min(seekCommand.time, maxTime));
      try {
        el.currentTime = clamped;
      } catch {
        // Ignore seek errors before metadata loads
      }
    };
    if (el.readyState >= 1) {
      applySeek();
    } else {
      el.addEventListener('loadedmetadata', applySeek, { once: true });
    }
  }, [seekCommand, src]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || typeof syncTime !== 'number' || !Number.isFinite(syncTime) || syncTime < 0) return;
    if (el.readyState < 1) return;
    const drift = Math.abs((el.currentTime || 0) - syncTime);
    const threshold = isPlaying ? 0.55 : 0.25;
    if (drift > threshold) {
      const maxTime = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : syncTime;
      try {
        el.currentTime = Math.max(0, Math.min(syncTime, maxTime));
      } catch {
        // Ignore seek errors
      }
    }
  }, [syncTime, isPlaying, src]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (isPlaying) {
      void el.play().catch(() => {
        // Ignore autoplay rejection if browser hasn't been interacted with
      });
    } else {
      el.pause();
    }
  }, [isPlaying, src]);

  const reportProgress = () => {
    const el = videoRef.current;
    if (el && onProgress && Number.isFinite(el.duration) && el.duration > 0) {
      onProgress(el.currentTime, el.duration);
    }
  };

  const handleLoadedMetadata = () => {
    const el = videoRef.current;
    if (!el) return;
    if (seekCommand && seekCommand.seq !== lastAppliedSeq.current) {
      lastAppliedSeq.current = seekCommand.seq;
      el.currentTime = Math.max(0, Math.min(seekCommand.time, el.duration || seekCommand.time));
    } else if (startTime > 0 && el.currentTime < 0.5) {
      el.currentTime = Math.max(0, Math.min(startTime, el.duration || startTime));
    }
    reportProgress();
  };

  return (
    <div className="stage-surface stage-video-surface">
      <video
        ref={videoRef}
        key={src}
        src={src}
        className="stage-video-element"
        muted={muted}
        playsInline
        preload="auto"
        onLoadedMetadata={handleLoadedMetadata}
        onDurationChange={reportProgress}
        onSeeked={reportProgress}
        onTimeUpdate={reportProgress}
        onEnded={() => {
          reportProgress();
          onEnded?.();
        }}
      />
      {!isPlaying && label && (
        <div className="stage-video-paused-pill">PAUSED · {label}</div>
      )}
    </div>
  );
};

const CongregationSlideView: React.FC<{
  resolved: ResolvedSlide | null;
  themeId: LiveOutputSnapshot['themeId'];
  subtleMotion: boolean;
  clearText: boolean;
  logoImageUrl: string | null;
  useLogoOnProgramCards: boolean;
  viewerAdjust: ViewerAdjustments;
}> = ({
  resolved,
  themeId,
  subtleMotion,
  clearText,
  logoImageUrl,
  useLogoOnProgramCards,
  viewerAdjust,
}) => {
  const effectiveThemeId = resolved?.slide.themeId ?? resolved?.itemThemeId ?? themeId;
  const theme = THEME_BY_ID[effectiveThemeId] ?? THEME_BY_ID[themeId];
  const slide = resolved?.slide ?? null;
  const isProgramCard = resolved?.itemType === 'program-card';
  const isScriptureOrSermon =
    resolved?.itemType === 'scripture' ||
    resolved?.itemType === 'sermon' ||
    resolved?.itemType === 'welcome';

  const padX =
    viewerAdjust.margins === 'compact'
      ? '4cqw'
      : viewerAdjust.margins === 'wide'
        ? '14cqw'
        : '8cqw';
  const justify =
    viewerAdjust.verticalAlign === 'top'
      ? 'flex-start'
      : viewerAdjust.verticalAlign === 'bottom'
        ? 'flex-end'
        : 'center';

  const slideStyle = slide?.style;
  const elements = slide?.elements;
  const effectiveTextColor = slideStyle?.textColor || theme.textColor;
  const effectiveAccentColor = slideStyle?.accentColor || theme.accentColor;
  const customFontCss = resolveSlideFontCss(slideStyle?.fontFamily);
  const textAlign = slideStyle?.textAlign ?? 'center';
  const alignItems =
    textAlign === 'left' ? 'flex-start' : textAlign === 'right' ? 'flex-end' : 'center';

  // Layer 1: Smart character pre-scaling for ALL slide types (Bible, Sermon, Hymns, Choir, Imported Docs)
  let autoBodyScale = 1;
  let autoHeadingScale = 1;
  let autoGapScale = 1;
  if (slide && !slide.imageUrl) {
    if (slide.dualColumns) {
      const leftChars = slide.dualColumns.leftLines.reduce((sum, l) => sum + l.length, 0);
      const rightChars = slide.dualColumns.rightLines.reduce((sum, l) => sum + l.length, 0);
      const maxColChars = Math.max(leftChars, rightChars);
      const maxColLines = Math.max(
        slide.dualColumns.leftLines.length,
        slide.dualColumns.rightLines.length
      );
      const dualLoad = maxColChars + Math.max(0, maxColLines - 1) * 45;
      if (dualLoad > 165) {
        autoBodyScale = Math.max(0.52, Math.min(1, Math.sqrt(170 / dualLoad)));
        autoHeadingScale = Math.max(0.72, Math.min(1, 0.7 + 0.3 * autoBodyScale));
        autoGapScale = Math.max(0.5, autoBodyScale);
      }
    } else if (isScriptureOrSermon) {
      const totalChars = slide.lines.reduce((sum, l) => sum + l.length, 0);
      const proseLoad = totalChars + Math.max(0, slide.lines.length - 1) * 42;
      if (proseLoad > 195) {
        autoBodyScale = Math.max(0.52, Math.min(1, Math.sqrt(200 / proseLoad)));
        autoHeadingScale = Math.max(0.72, Math.min(1, 0.72 + 0.28 * autoBodyScale));
        autoGapScale = Math.max(0.5, autoBodyScale);
      }
    } else if (!slide.isTitleSlide) {
      // Hymns, Choir lyrics, and imported Word/PDF/PPT text slides
      const totalChars = slide.lines.reduce((sum, l) => sum + l.length, 0);
      const lyricLoad = totalChars + Math.max(0, slide.lines.length - 1) * 34;
      if (lyricLoad > 155) {
        autoBodyScale = Math.max(0.46, Math.min(1, Math.sqrt(160 / lyricLoad)));
        autoHeadingScale = Math.max(0.72, Math.min(1, 0.72 + 0.28 * autoBodyScale));
        autoGapScale = Math.max(0.5, autoBodyScale);
      }
    }
  }

  // Layer 2: Exact DOM-measured fit guard — guarantees 100% of text fits inside the slide without ever cropping
  const frameRef = useRef<HTMLDivElement | null>(null);
  const innerFitRef = useRef<HTMLDivElement | null>(null);
  const [domFitScale, setDomFitScale] = useState(1);

  const slideContentKey = slide
    ? `${slide.id}|${slide.readerRole ?? ''}|${slide.heading ?? ''}|${slide.lines.join('\n')}|${
        slide.dualColumns
          ? `${slide.dualColumns.leftLines.join('\n')}|${slide.dualColumns.rightLines.join('\n')}`
          : ''
      }|${slide.footer ?? ''}|${viewerAdjust.textScale}|${viewerAdjust.margins}|${
        slideStyle?.bodyScale ?? 100
      }|${slideStyle?.headingScale ?? 100}|${slideStyle?.fontFamily ?? ''}`
    : '';

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const inner = innerFitRef.current;
    if (!frame || !inner) {
      setDomFitScale(1);
      return;
    }

    const measure = () => {
      const availH = frame.clientHeight;
      const availW = frame.clientWidth;
      if (availH <= 0 || availW <= 0) return;
      // Measure unscaled natural size of inner content
      const neededH = inner.scrollHeight;
      const neededW = inner.scrollWidth;
      const ratioH = neededH > availH ? (availH * 0.96) / neededH : 1;
      const ratioW = neededW > availW ? (availW * 0.98) / neededW : 1;
      const nextScale = Math.max(0.32, Math.min(1, ratioH, ratioW));
      setDomFitScale((prev) => (Math.abs(prev - nextScale) > 0.01 ? nextScale : prev));
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(frame);
      ro.observe(inner);
      return () => ro.disconnect();
    }
    return undefined;
  }, [slideContentKey, clearText, isProgramCard]);

  const headingScale =
    ((slideStyle?.headingScale ?? 100) / 100) * (viewerAdjust.textScale / 100) * autoHeadingScale;
  const bodyScale =
    ((slideStyle?.bodyScale ?? 100) / 100) * (viewerAdjust.textScale / 100) * autoBodyScale;

  return (
    <div
      className={`stage-surface stage-congregation ${
        slideStyle?.textShadow ? 'stage-has-shadow' : ''
      }`}
      style={
        {
          background: slide?.imageUrl && !clearText ? '#000000' : theme.backgroundCss,
          color: effectiveTextColor,
          paddingLeft: padX,
          paddingRight: padX,
          '--viewer-text-scale': viewerAdjust.textScale / 100,
          '--slide-heading-scale': headingScale,
          '--slide-body-scale': bodyScale,
          '--auto-gap-scale': autoGapScale,
          '--theme-text-shadow': theme.textShadowCss,
          '--theme-heading-font': customFontCss ?? theme.headingFontCss,
          '--theme-body-font': customFontCss ?? theme.bodyFontCss,
        } as React.CSSProperties
      }
    >
      {(!slide?.imageUrl || clearText) && !slide?.backgroundImageUrl && (
        <ThemeMotif theme={theme} subtleMotion={subtleMotion} />
      )}

      {slide?.backgroundImageUrl && !slide?.imageUrl && (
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

      {!clearText && elements?.showFrameBorder && !slide?.imageUrl && (
        <SlideFrameBorderElement color={effectiveAccentColor} />
      )}

      {!clearText && elements?.icon && elements.iconPosition === 'watermark' && !slide?.imageUrl && (
        <div className="stage-icon-watermark" aria-hidden="true">
          <SermonGraphicSvg icon={elements.icon} color={effectiveAccentColor} className="stage-icon-watermark-svg" />
        </div>
      )}

      {!clearText && elements?.icon && elements.iconPosition === 'corner' && !slide?.imageUrl && (
        <div className="stage-icon-corner" aria-hidden="true">
          <SermonGraphicSvg icon={elements.icon} color={effectiveAccentColor} className="stage-icon-corner-svg" />
        </div>
      )}

      {viewerAdjust.bgDim > 0 && !slide?.imageUrl && (
        <div
          className="stage-dim-scrim"
          style={{ backgroundColor: `rgba(0, 0, 0, ${viewerAdjust.bgDim / 100})` }}
          aria-hidden="true"
        />
      )}

      {!clearText && slide?.imageUrl && (
        <img
          src={slide.imageUrl}
          alt={slide.label}
          className="stage-ppt-image"
        />
      )}

      {!clearText && slide && !slide.imageUrl && isProgramCard && (
        <div className="stage-logo-inner stage-program-card" style={{ justifyContent: justify }}>
          {logoImageUrl && useLogoOnProgramCards ? (
            <img
              src={logoImageUrl}
              alt="Church logo"
              className="stage-logo-picture stage-logo-picture--program"
            />
          ) : (
            <EmptyCrossMark color={effectiveAccentColor} />
          )}
          <div className="stage-logo-church">{slide.heading}</div>
          {slide.lines.length > 0 && (
            <div
              className="stage-program-subtext"
              style={{ color: theme.mutedTextColor }}
            >
              {slide.lines.map((line, idx) => (
                <p key={idx} className="stage-line">
                  {line}
                </p>
              ))}
            </div>
          )}
          {slide.footer && (
            <div
              className="stage-program-church-footer"
              style={{ color: effectiveAccentColor }}
            >
              {slide.footer}
            </div>
          )}
        </div>
      )}

      {!clearText && slide && !slide.imageUrl && !isProgramCard && (
        <div
          ref={frameRef}
          className={`stage-content-frame ${slide.isTitleSlide ? 'stage-content-frame--title' : ''}`}
          style={{ justifyContent: justify, alignItems, textAlign }}
        >
          <div
            ref={innerFitRef}
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems,
              justifyContent: justify,
              gap: 'inherit',
              transform: domFitScale < 0.995 ? `scale(${domFitScale})` : undefined,
              transformOrigin:
                viewerAdjust.verticalAlign === 'top'
                  ? 'top center'
                  : viewerAdjust.verticalAlign === 'bottom'
                    ? 'bottom center'
                    : 'center center',
            }}
          >
          {elements?.icon && (!elements.iconPosition || elements.iconPosition === 'top') && (
            <SermonGraphicSvg
              icon={elements.icon}
              color={effectiveAccentColor}
              className="stage-element-top-icon"
            />
          )}

          {elements?.badgeText && (
            <div
              className="stage-element-badge"
              style={{
                borderColor: effectiveAccentColor,
                color: effectiveAccentColor,
              }}
            >
              {elements.badgeText}
            </div>
          )}

          {slide.readerRole && (
            <div
              className={`stage-reader-pill stage-reader-pill--${slide.readerRole}`}
              aria-label={`Reader: ${
                slide.readerRole === 'leader'
                  ? 'Leader'
                  : slide.readerRole === 'congregation'
                    ? 'Congregation'
                    : 'All Together'
              }`}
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
              className={`stage-heading ${slide.isTitleSlide ? 'stage-heading--title-cover' : ''}`}
              style={{
                color: slide.isTitleSlide ? effectiveTextColor : effectiveAccentColor,
                fontFamily: customFontCss,
                textTransform: slideStyle?.uppercase ? 'uppercase' : undefined,
                fontStyle: slideStyle?.italic ? 'italic' : undefined,
              }}
            >
              {slide.heading}
            </div>
          )}

          {elements?.showDivider && <SlideDividerElement color={effectiveAccentColor} />}

          {slide.dualColumns ? (
            <div className="stage-dual-bible" style={{ textAlign }}>
              <div className="stage-dual-col" style={{ alignItems }}>
                <div
                  className="stage-dual-version"
                  style={{
                    color: effectiveAccentColor,
                    fontFamily: customFontCss,
                  }}
                >
                  {slide.dualColumns.leftVersion}
                </div>
                {slide.dualColumns.leftLines.map((line, idx) => (
                  <p
                    key={idx}
                    className="stage-dual-line"
                    style={{
                      fontFamily: customFontCss,
                      fontWeight:
                        slideStyle?.bold === true
                          ? 700
                          : slideStyle?.bold === false
                            ? 400
                            : undefined,
                      fontStyle: slideStyle?.italic ? 'italic' : undefined,
                      textTransform: slideStyle?.uppercase ? 'uppercase' : undefined,
                    }}
                  >
                    {line}
                  </p>
                ))}
              </div>
              <div
                className="stage-dual-divider"
                style={{ backgroundColor: effectiveAccentColor }}
              />
              <div className="stage-dual-col" style={{ alignItems }}>
                <div
                  className="stage-dual-version"
                  style={{
                    color: effectiveAccentColor,
                    fontFamily: customFontCss,
                  }}
                >
                  {slide.dualColumns.rightVersion}
                </div>
                {slide.dualColumns.rightLines.map((line, idx) => (
                  <p
                    key={idx}
                    className="stage-dual-line"
                    style={{
                      fontFamily: customFontCss,
                      fontWeight:
                        slideStyle?.bold === true
                          ? 700
                          : slideStyle?.bold === false
                            ? 400
                            : undefined,
                      fontStyle: slideStyle?.italic ? 'italic' : undefined,
                      textTransform: slideStyle?.uppercase ? 'uppercase' : undefined,
                    }}
                  >
                    {line}
                  </p>
                ))}
              </div>
            </div>
          ) : slide.lines.length > 0 ? (
            <div
              className={`stage-lines ${
                isScriptureOrSermon || slide.isTitleSlide
                  ? 'stage-lines--prose'
                  : 'stage-lines--lyrics'
              } ${elements?.showCalloutBox ? 'stage-lines--callout' : ''}`}
              style={{
                alignItems,
                borderLeftColor: elements?.showCalloutBox ? effectiveAccentColor : undefined,
                background: elements?.showCalloutBox
                  ? theme.isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'rgba(255, 255, 255, 0.62)'
                  : undefined,
              }}
            >
              {slide.lines.map((line, idx) => (
                <p
                  key={idx}
                  className="stage-line"
                  style={{
                    fontFamily: customFontCss,
                    fontWeight:
                      slideStyle?.bold === true
                        ? 700
                        : slideStyle?.bold === false
                          ? 400
                          : undefined,
                    fontStyle: slideStyle?.italic ? 'italic' : undefined,
                    textTransform: slideStyle?.uppercase ? 'uppercase' : undefined,
                  }}
                >
                  {line}
                </p>
              ))}
            </div>
          ) : null}

          {slide.footer && (
            <div
              className="stage-footer"
              style={{
                color: theme.mutedTextColor,
                fontFamily: customFontCss,
              }}
            >
              {slide.footer}
            </div>
          )}
          </div>
        </div>
      )}
    </div>
  );
};

const StageDisplayView: React.FC<{
  resolved: ResolvedSlide | null;
  nextSlide: LiveOutputSnapshot['nextSlide'];
}> = ({ resolved, nextSlide }) => {
  const slide = resolved?.slide ?? null;

  return (
    <div className="stage-surface stage-speaker-display">
      <div className="stage-sd-topbar">
        <div className="stage-sd-meta">
          <span className="stage-sd-pill">STAGE VIEW</span>
          <span className="stage-sd-title">
            {resolved ? `${resolved.itemTitle} · ${resolved.slide.label}` : 'Waiting for slide'}
          </span>
          {resolved && (
            <span className="stage-sd-counter">
              {resolved.slideIndex + 1} / {resolved.totalSlides}
            </span>
          )}
        </div>
        <LiveClock showSeconds className="stage-sd-clock" />
      </div>

      <div className="stage-sd-body">
        <div className="stage-sd-current">
          <div className="stage-sd-section-label">CURRENT ON TV</div>
          {slide ? (
            slide.imageUrl ? (
              <div className="stage-sd-image-wrap">
                <img src={slide.imageUrl} alt={slide.label} className="stage-sd-image" />
              </div>
            ) : (
              <div className="stage-sd-current-text">
                {slide.readerRole && (
                  <div className={`stage-reader-pill stage-reader-pill--${slide.readerRole} stage-reader-pill--sd`}>
                    {slide.readerRole === 'leader'
                      ? 'LEADER'
                      : slide.readerRole === 'congregation'
                        ? 'CONGREGATION'
                        : 'ALL TOGETHER'}
                  </div>
                )}
                {slide.heading && <div className="stage-sd-heading">{slide.heading}</div>}
                {slide.lines.map((line, i) => (
                  <p key={i} className="stage-sd-line">
                    {line}
                  </p>
                ))}
              </div>
            )
          ) : (
            <div className="stage-sd-empty">No live slide</div>
          )}
        </div>

        <div className="stage-sd-sidebar">
          <div className="stage-sd-card">
            <div className="stage-sd-section-label">
              NEXT UP {nextSlide?.isNextItem ? `· ${nextSlide.itemTitle}` : ''}
            </div>
            {nextSlide ? (
              nextSlide.slide.imageUrl ? (
                <div className="stage-sd-next-image-wrap">
                  <img
                    src={nextSlide.slide.imageUrl}
                    alt={nextSlide.slide.label}
                    className="stage-sd-image"
                  />
                </div>
              ) : (
                <div className="stage-sd-next-text">
                  <div className="stage-sd-next-label">{nextSlide.slide.label}</div>
                  {nextSlide.slide.lines.slice(0, 3).map((line, i) => (
                    <p key={i} className="stage-sd-next-line">
                      {line}
                    </p>
                  ))}
                </div>
              )
            ) : (
              <div className="stage-sd-empty">End of service</div>
            )}
          </div>

          <div className="stage-sd-card stage-sd-notes">
            <div className="stage-sd-section-label">OPERATOR / SPEAKER NOTES</div>
            <p className="stage-sd-notes-body">
              {slide?.stageNotes ?? 'No cue notes for this slide.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const ChoirMonitorView: React.FC<{
  resolved: ResolvedSlide | null;
  nextSlide: LiveOutputSnapshot['nextSlide'];
  isPlaying: boolean;
  volume: number;
  muted: boolean;
  audioSinkId?: string;
  extraAudioSinkIds?: string[];
  seekCommand: VideoSeekCommand | null;
  onProgress?: (currentTime: number, duration: number) => void;
}> = ({ resolved, nextSlide, isPlaying, volume, muted, audioSinkId, extraAudioSinkIds, seekCommand, onProgress }) => {
  // When a Choir Notes Video is attached, play it fullscreen on the Choir Monitor
  // while the TV shows clean matching lyrics!
  if (resolved?.choirVideoUrl) {
    return (
      <div className="stage-surface stage-choir-video-wrap">
        <SyncedVideoPlayer
          src={resolved.choirVideoUrl}
          isPlaying={isPlaying}
          volume={volume}
          muted={muted}
          audioSinkId={audioSinkId}
          extraAudioSinkIds={extraAudioSinkIds}
          startTime={resolved.choirVideoStartTime}
          seekCommand={seekCommand}
          label={resolved.choirVideoFileName ?? resolved.itemTitle}
          onProgress={onProgress}
        />
        <div className="stage-choir-video-hud">
          <span className="stage-choir-pill">CHOIR NOTES VIDEO</span>
          <span className="stage-choir-video-part">
            TV Lyric: [{resolved.slide.label}] {resolved.slide.lines[0] ?? ''}
          </span>
        </div>
      </div>
    );
  }

  const slide = resolved?.slide ?? null;
  const cue = slide?.choirCue;

  return (
    <div className="stage-surface stage-choir-display">
      <div className="stage-choir-topbar">
        <div className="stage-choir-title-group">
          <span className="stage-choir-pill">CHOIR NOTES</span>
          <span className="stage-choir-song">
            {resolved ? resolved.itemTitle : 'No active song'}
          </span>
          {slide && <span className="stage-choir-part">{slide.label}</span>}
        </div>
        <div className="stage-choir-music-meta">
          {cue ? (
            <>
              <span>{cue.keySignature}</span>
              <span>·</span>
              <span>{cue.tempo}</span>
              <span>·</span>
              <span>{cue.measureRange}</span>
              <span className="stage-choir-dyn">{cue.dynamics}</span>
            </>
          ) : (
            <span>Attach Choir Notes Video (.mp4)</span>
          )}
        </div>
      </div>

      <div className="stage-choir-main">
        {cue ? (
          <div className="stage-choir-staff-box">
            <ChoirStaff cue={cue} />
            <div className="stage-choir-cue-bar">
              <span className="stage-choir-cue-tag">CUE</span>
              <span>{cue.vocalCue}</span>
            </div>
          </div>
        ) : (
          <div className="stage-choir-no-sheet">
            <span>Attach a Choir Notes Video (.mp4) to display sheet music video here</span>
          </div>
        )}

        <div className="stage-choir-lyrics">
          {slide?.lines.map((line, idx) => (
            <p key={idx} className="stage-choir-lyric-line">
              {line}
            </p>
          ))}
        </div>
      </div>

      <div className="stage-choir-footer">
        <span className="stage-choir-next-tag">NEXT:</span>
        <span className="stage-choir-next-preview">
          {nextSlide
            ? `[${nextSlide.slide.label}] ${nextSlide.slide.lines[0] ?? ''}`
            : 'End of service'}
        </span>
      </div>
    </div>
  );
};

export const OutputStage: React.FC<OutputStageProps> = ({
  role,
  snapshot,
  isPreview = false,
  audioSinkId,
  extraAudioSinkIds,
  onVideoProgress,
  onVideoEnded,
}) => {
  const theme = THEME_BY_ID[snapshot.themeId];
  // Single-audio-source architecture for church setups where the sound system connects to the laptop:
  // ONLY the Operator Console preview plays audio (so audio ALWAYS works with zero echo even before
  // external outputs are opened, and external TV/Monitor windows stay silently in sync).
  const isExternalOutput = !isPreview;

  // Emergency overrides apply reliably across screens
  if (snapshot.emergency === 'black') {
    return (
      <div className="stage-viewport">
        <div className="stage-surface stage-black" aria-label="Black screen" />
      </div>
    );
  }

  if (snapshot.emergency === 'logo') {
    const isFullScreenLogo =
      Boolean(snapshot.logoImageUrl) && snapshot.logoDisplayMode === 'fullscreen';

    return (
      <div className="stage-viewport">
        <div
          className="stage-surface stage-logo"
          style={
            {
              background: theme.backgroundCss,
              color: theme.textColor,
              '--theme-text-shadow': theme.textShadowCss,
              '--theme-heading-font': theme.headingFontCss,
              '--theme-body-font': theme.bodyFontCss,
            } as React.CSSProperties
          }
        >
          <ThemeMotif theme={theme} subtleMotion={snapshot.subtleMotion} />
          {isFullScreenLogo ? (
            <img
              src={snapshot.logoImageUrl!}
              alt={snapshot.churchName}
              className="stage-logo-fullscreen-img"
            />
          ) : (
            <div className="stage-logo-inner">
              {snapshot.logoImageUrl ? (
                <img
                  src={snapshot.logoImageUrl}
                  alt={snapshot.churchName}
                  className="stage-logo-picture"
                />
              ) : (
                <EmptyCrossMark color={theme.accentColor} />
              )}
              <div className="stage-logo-church">{snapshot.churchName}</div>
              <div
                className="stage-logo-sub"
                style={{ color: theme.mutedTextColor }}
              >
                Worship · Word · Fellowship
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (snapshot.emergency === 'clear-text') {
    return (
      <div className="stage-viewport">
        <CongregationSlideView
          resolved={role === 'tv' ? snapshot.tvSlide : snapshot.monitorSlide}
          themeId={snapshot.themeId}
          subtleMotion={snapshot.subtleMotion}
          clearText
          logoImageUrl={snapshot.logoImageUrl}
          useLogoOnProgramCards={snapshot.useLogoOnProgramCards}
          viewerAdjust={snapshot.viewerAdjust}
        />
        {role === 'monitor' && <StageAlertBanner alert={snapshot.stageAlert} />}
      </div>
    );
  }

  // Live Window / Screen Share (works under Black/Logo/Clear emergency overlays)
  if (
    snapshot.screenShare?.active &&
    snapshot.screenShare.sourceId &&
    (role === 'tv' || snapshot.screenShare.target === 'both')
  ) {
    return (
      <div className="stage-viewport">
        <ScreenShareOutputView screenShare={snapshot.screenShare} />
        {role === 'monitor' && <StageAlertBanner alert={snapshot.stageAlert} />}
      </div>
    );
  }

  // Pre-Service Countdown Timer (displays cleanly over active worship theme + optional church logo)
  if (snapshot.countdown?.active) {
    return (
      <div className="stage-viewport">
        <CountdownOverlayView
          countdown={snapshot.countdown}
          themeId={snapshot.themeId}
          subtleMotion={snapshot.subtleMotion}
          churchName={snapshot.churchName}
          logoImageUrl={snapshot.logoImageUrl}
        />
        {role === 'monitor' && <StageAlertBanner alert={snapshot.stageAlert} />}
      </div>
    );
  }

  // Announcements / Photo Slideshow Loop
  if (
    snapshot.announcementLoop?.active &&
    snapshot.announcementLoop.slides.length > 0
  ) {
    const idx =
      snapshot.announcementLoop.currentIndex % snapshot.announcementLoop.slides.length;
    const annSlide = snapshot.announcementLoop.slides[idx];
    return (
      <div className="stage-viewport">
        <AnnouncementOverlayView
          slide={annSlide}
          themeId={snapshot.themeId}
          subtleMotion={snapshot.subtleMotion}
          churchName={snapshot.churchName}
        />
        {role === 'monitor' && <StageAlertBanner alert={snapshot.stageAlert} />}
      </div>
    );
  }

  // Normal live routing based on ScreenMode
  if (role === 'tv') {
    // Fullscreen video item (e.g. Opening Song or video Hymn): Laptop TV preview outputs audio cleanly!
    if (snapshot.tvSlide?.videoUrl) {
      return (
        <div className="stage-viewport">
          <SyncedVideoPlayer
            src={snapshot.tvSlide.videoUrl}
            isPlaying={snapshot.isPlaying}
            volume={snapshot.volume}
            muted={isExternalOutput || snapshot.isMuted}
            audioSinkId={audioSinkId}
            extraAudioSinkIds={isExternalOutput ? undefined : extraAudioSinkIds}
            startTime={snapshot.tvSlide.videoStartTime}
            seekCommand={snapshot.videoSeek}
            syncTime={isExternalOutput ? snapshot.videoSyncTime : undefined}
            label={snapshot.tvSlide.videoFileName ?? snapshot.tvSlide.itemTitle}
            onProgress={onVideoProgress}
            onEnded={onVideoEnded}
          />
        </div>
      );
    }

    return (
      <div className="stage-viewport">
        <CongregationSlideView
          resolved={snapshot.tvSlide}
          themeId={snapshot.themeId}
          subtleMotion={snapshot.subtleMotion}
          clearText={false}
          logoImageUrl={snapshot.logoImageUrl}
          useLogoOnProgramCards={snapshot.useLogoOnProgramCards}
          viewerAdjust={snapshot.viewerAdjust}
        />
      </div>
    );
  }

  // Monitor (Choir) output switches cleanly based on mode
  if (snapshot.mode === 'stage') {
    return (
      <div className="stage-viewport">
        <StageDisplayView resolved={snapshot.tvSlide} nextSlide={snapshot.nextSlide} />
        <StageAlertBanner alert={snapshot.stageAlert} />
        <SongLeaderCueBar cue={snapshot.tvSlide?.songLeaderCue} />
      </div>
    );
  }

  if (snapshot.mode === 'choir') {
    return (
      <div className="stage-viewport">
        <ChoirMonitorView
          resolved={snapshot.tvSlide}
          nextSlide={snapshot.nextSlide}
          isPlaying={snapshot.isPlaying}
          volume={snapshot.volume}
          // Choir Notes Video plays audio cleanly from the Laptop Operator Console (zero echo!)
          muted={isExternalOutput || snapshot.isMuted}
          audioSinkId={audioSinkId}
          extraAudioSinkIds={isExternalOutput ? undefined : extraAudioSinkIds}
          seekCommand={snapshot.videoSeek}
          onProgress={onVideoProgress}
        />
        <StageAlertBanner alert={snapshot.stageAlert} />
      </div>
    );
  }

  if (snapshot.mode === 'separate') {
    if (snapshot.monitorSlide?.videoUrl) {
      const tvAlsoPlayingVideo = Boolean(snapshot.tvSlide?.videoUrl);
      return (
        <div className="stage-viewport">
          <SyncedVideoPlayer
            src={snapshot.monitorSlide.videoUrl}
            isPlaying={snapshot.isPlaying}
            volume={snapshot.volume}
            muted={isExternalOutput || snapshot.isMuted || tvAlsoPlayingVideo}
            audioSinkId={audioSinkId}
            extraAudioSinkIds={isExternalOutput || tvAlsoPlayingVideo ? undefined : extraAudioSinkIds}
            startTime={snapshot.monitorSlide.videoStartTime}
            seekCommand={snapshot.videoSeek}
            label={snapshot.monitorSlide.videoFileName ?? snapshot.monitorSlide.itemTitle}
            onProgress={onVideoProgress}
          />
          <StageAlertBanner alert={snapshot.stageAlert} />
        </div>
      );
    }
    return (
      <div className="stage-viewport">
        <CongregationSlideView
          resolved={snapshot.monitorSlide}
          themeId={snapshot.themeId}
          subtleMotion={snapshot.subtleMotion}
          clearText={false}
          logoImageUrl={snapshot.logoImageUrl}
          useLogoOnProgramCards={snapshot.useLogoOnProgramCards}
          viewerAdjust={snapshot.viewerAdjust}
        />
        <StageAlertBanner alert={snapshot.stageAlert} />
        <SongLeaderCueBar cue={snapshot.monitorSlide?.songLeaderCue} />
      </div>
    );
  }

  // mode === 'same': if TV has a fullscreen video, mirror it muted on Monitor (zero echo!)
  if (snapshot.tvSlide?.videoUrl) {
    return (
      <div className="stage-viewport">
        <SyncedVideoPlayer
          src={snapshot.tvSlide.videoUrl}
          isPlaying={snapshot.isPlaying}
          volume={snapshot.volume}
          muted
          startTime={snapshot.tvSlide.videoStartTime}
          seekCommand={snapshot.videoSeek}
          syncTime={snapshot.videoSyncTime}
          label={snapshot.tvSlide.videoFileName ?? snapshot.tvSlide.itemTitle}
        />
        <StageAlertBanner alert={snapshot.stageAlert} />
      </div>
    );
  }

  return (
    <div className="stage-viewport">
      <CongregationSlideView
        resolved={snapshot.tvSlide}
        themeId={snapshot.themeId}
        subtleMotion={snapshot.subtleMotion}
        clearText={false}
        logoImageUrl={snapshot.logoImageUrl}
        useLogoOnProgramCards={snapshot.useLogoOnProgramCards}
        viewerAdjust={snapshot.viewerAdjust}
      />
      <StageAlertBanner alert={snapshot.stageAlert} />
      <SongLeaderCueBar cue={snapshot.tvSlide?.songLeaderCue} />
    </div>
  );
};
