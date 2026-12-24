import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookmarkCheck, Clock, Film, Pause, Play, RotateCcw } from 'lucide-react';

interface VideoThumbnailPreviewProps {
  src: string;
  fileName?: string;
  compact?: boolean;
  startTime?: number;
  isLive?: boolean;
  onSetStartTime?: (seconds: number) => void;
  onJumpLiveTo?: (seconds: number) => void;
}

export function formatTimeSec(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatDurationLong(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0s';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs.toString().padStart(2, '0')}s`;
  return `${secs}s`;
}

/**
 * Parses operator timestamp inputs like "1:15", "2:13", "0:45", "1:02:10", "2m 13s", or "90".
 */
export function parseTimestampInput(raw: string): number | null {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return null;

  // Colon format: M:SS or H:MM:SS
  if (trimmed.includes(':')) {
    const parts = trimmed.split(':').map((p) => p.trim());
    if (parts.some((p) => !/^\d+$/.test(p))) return null;
    if (parts.length === 2) {
      return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
    }
    if (parts.length === 3) {
      return (
        parseInt(parts[0], 10) * 3600 +
        parseInt(parts[1], 10) * 60 +
        parseInt(parts[2], 10)
      );
    }
    return null;
  }

  // Human format: "2m 13s" or "1m" or "45s"
  const humanMatch = trimmed.match(/^(?:(\d+)\s*m(?:in)?s?)?\s*(?:(\d+)\s*s(?:ec)?s?)?$/);
  if (humanMatch && (humanMatch[1] || humanMatch[2])) {
    const mins = humanMatch[1] ? parseInt(humanMatch[1], 10) : 0;
    const secs = humanMatch[2] ? parseInt(humanMatch[2], 10) : 0;
    return mins * 60 + secs;
  }

  // Raw seconds: "90"
  if (/^\d+$/.test(trimmed)) {
    return parseInt(trimmed, 10);
  }

  return null;
}

/**
 * Builds evenly spaced clickable timestamp markers spanning the entire song (0% .. 100%).
 */
export function buildTimelineMarkers(duration: number, count = 5): number[] {
  if (!Number.isFinite(duration) || duration <= 0) return [];
  const total = Math.floor(duration);
  if (total < 4) return [0, total];
  const segments = Math.max(2, count - 1);
  const markers: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i === segments ? total : Math.round((total * i) / segments);
    if (markers.length === 0 || markers[markers.length - 1] !== t) {
      markers.push(t);
    }
  }
  return markers;
}

/**
 * Private operator video preview & full-song timestamp navigator.
 * Displays the entire song length (e.g. 2m 13s), clickable timestamp markers,
 * direct MM:SS navigation, and silent preview without viewers seeing.
 */
export const VideoThumbnailPreview: React.FC<VideoThumbnailPreviewProps> = ({
  src,
  fileName,
  compact = false,
  startTime = 0,
  isLive = false,
  onSetStartTime,
  onJumpLiveTo,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState<number>(0);
  const [previewTime, setPreviewTime] = useState<number>(startTime);
  const [localPreviewing, setLocalPreviewing] = useState(false);
  const [jumpInput, setJumpInput] = useState('');

  useEffect(() => {
    setLocalPreviewing(false);
    setDuration(0);
    setPreviewTime(startTime);
    setJumpInput('');
  }, [src]);

  useEffect(() => {
    setPreviewTime(startTime);
    const el = videoRef.current;
    if (el && el.readyState >= 1 && !localPreviewing) {
      try {
        el.currentTime = startTime;
      } catch {
        // Ignore
      }
    }
  }, [startTime]);

  const syncDurationFromElement = () => {
    const el = videoRef.current;
    if (!el) return;
    if (Number.isFinite(el.duration) && el.duration > 0) {
      setDuration(el.duration);
    }
  };

  const handleLoadedMetadata = () => {
    const el = videoRef.current;
    if (!el) return;
    if (Number.isFinite(el.duration) && el.duration > 0) {
      setDuration(el.duration);
      const targetTime =
        startTime > 0
          ? Math.min(startTime, el.duration)
          : el.duration > 4
            ? Math.min(3, el.duration * 0.1)
            : 0;
      if (targetTime > 0) {
        try {
          el.currentTime = targetTime;
          setPreviewTime(targetTime);
        } catch {
          // Ignore seek errors
        }
      }
    }
  };

  const seekLocal = (nextTime: number) => {
    const el = videoRef.current;
    const clamped = Math.max(0, Math.min(nextTime, duration || nextTime));
    setPreviewTime(clamped);
    if (el) {
      try {
        el.currentTime = clamped;
      } catch {
        // Ignore
      }
    }
  };

  const toggleLocalPreview = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    if (localPreviewing) {
      el.pause();
      setLocalPreviewing(false);
    } else {
      el.muted = true;
      void el
        .play()
        .then(() => setLocalPreviewing(true))
        .catch(() => {});
    }
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseTimestampInput(jumpInput);
    if (parsed === null) return;
    seekLocal(parsed);
    setJumpInput('');
  };

  const markers = useMemo(() => buildTimelineMarkers(duration, 5), [duration]);
  const remaining = Math.max(0, duration - previewTime);

  if (compact) {
    return (
      <div className="video-thumb-compact" title={fileName ?? 'Attached video preview'}>
        <video
          ref={videoRef}
          key={src}
          src={src}
          muted
          playsInline
          preload="metadata"
          onLoadedMetadata={handleLoadedMetadata}
          onDurationChange={syncDurationFromElement}
          className="video-thumb-media"
        />
        {duration > 0 && <span className="video-thumb-duration">{formatTimeSec(duration)}</span>}
      </div>
    );
  }

  return (
    <div className="video-cue-container" onClick={(e) => e.stopPropagation()}>
      <div className="video-thumb-stage">
        <video
          ref={videoRef}
          key={src}
          src={src}
          muted
          playsInline
          preload="metadata"
          onLoadedMetadata={handleLoadedMetadata}
          onDurationChange={syncDurationFromElement}
          onSeeked={() => {
            if (videoRef.current) {
              setPreviewTime(videoRef.current.currentTime);
            }
          }}
          onTimeUpdate={() => {
            if (videoRef.current && localPreviewing) {
              setPreviewTime(videoRef.current.currentTime);
            }
          }}
          onEnded={() => setLocalPreviewing(false)}
          className="video-thumb-media"
        />
        <div className="video-thumb-overlay">
          <span className="video-thumb-badge">
            <Film size={11} />
            {startTime > 0 ? `CUED AT ${formatTimeSec(startTime)}` : 'PRIVATE PREVIEW'}
          </span>
          {duration > 0 && (
            <span className="video-thumb-duration">
              Full Length: {formatTimeSec(duration)}
            </span>
          )}
        </div>
        <button
          type="button"
          className="video-thumb-preview-btn"
          onClick={toggleLocalPreview}
          title="Watch silently on operator screen only (viewers cannot see)"
        >
          {localPreviewing ? <Pause size={11} /> : <Play size={11} />}
          <span>{localPreviewing ? 'Pause Preview' : 'Silent Preview'}</span>
        </button>
        {fileName && (
          <div className="video-thumb-filename" title={fileName}>
            {fileName}
          </div>
        )}
      </div>

      {/* Private operator full-song timeline scrubber & timestamp navigator */}
      {duration > 0 && (
        <div
          className="video-cue-controls"
          onDoubleClick={(e) => e.stopPropagation()}
        >
          <div className="video-length-summary">
            <span className="video-length-current">
              <Clock size={12} />
              <strong>{formatTimeSec(previewTime)}</strong>
              <span className="video-length-sep">/</span>
              <span>{formatTimeSec(duration)}</span>
            </span>
            <span className="video-length-meta">
              Total: <strong>{formatDurationLong(duration)}</strong> · -{formatTimeSec(remaining)} left
            </span>
          </div>

          <div className="video-cue-slider-wrap">
            <input
              type="range"
              className="video-cue-slider"
              min={0}
              max={duration}
              step={0.5}
              value={Math.min(previewTime, duration)}
              onChange={(e) => seekLocal(Number(e.target.value))}
              aria-label="Private video cue position"
            />
            {startTime > 0 && duration > 0 && (
              <span
                className="video-cue-pin"
                style={{ left: `${Math.min(100, (startTime / duration) * 100)}%` }}
                title={`Saved start cue: ${formatTimeSec(startTime)}`}
              />
            )}
          </div>

          {/* Clickable full-song timestamp ruler */}
          {markers.length > 0 && (
            <div className="video-timeline-ruler" aria-label="Jump to song timestamp">
              {markers.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`timeline-tick-btn ${
                    Math.abs(previewTime - t) <= Math.max(2, duration * 0.03)
                      ? 'timeline-tick-btn--active'
                      : ''
                  }`}
                  onClick={() => seekLocal(t)}
                  title={`Jump preview to ${formatTimeSec(t)}`}
                >
                  {formatTimeSec(t)}
                </button>
              ))}
            </div>
          )}

          <div className="video-cue-actions">
            <button
              type="button"
              className="btn btn--secondary btn--xs"
              onClick={() => seekLocal(previewTime - 30)}
              title="Rewind 30 seconds"
            >
              -30s
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--xs"
              onClick={() => seekLocal(previewTime - 10)}
              title="Rewind 10 seconds"
            >
              -10s
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--xs"
              onClick={() => seekLocal(previewTime + 10)}
              title="Forward 10 seconds"
            >
              +10s
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--xs"
              onClick={() => seekLocal(previewTime + 30)}
              title="Forward 30 seconds"
            >
              +30s
            </button>

            <form className="video-jump-form" onSubmit={handleJumpSubmit}>
              <input
                type="text"
                className="video-jump-input"
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                placeholder="e.g. 1:15"
                aria-label="Jump to exact timestamp (MM:SS)"
              />
              <button type="submit" className="btn btn--secondary btn--xs">
                Go
              </button>
            </form>

            {onSetStartTime && (
              <button
                type="button"
                className="btn btn--secondary btn--xs btn--cue"
                onClick={() => onSetStartTime(Math.floor(previewTime))}
                title="Save this timestamp so the video starts here when sent live"
              >
                <BookmarkCheck size={12} />
                Set Start ({formatTimeSec(previewTime)})
              </button>
            )}

            {startTime > 0 && onSetStartTime && (
              <button
                type="button"
                className="btn btn--secondary btn--xs"
                onClick={() => {
                  onSetStartTime(0);
                  seekLocal(0);
                }}
                title="Reset cue back to 0:00"
              >
                <RotateCcw size={11} />
                0:00
              </button>
            )}

            {isLive && onJumpLiveTo && (
              <button
                type="button"
                className="btn btn--live-send btn--xs"
                onClick={() => onJumpLiveTo(Math.floor(previewTime))}
                title="Jump the live TV/Monitor video straight to this timestamp"
              >
                Jump Live Here
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
