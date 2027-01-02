import React, { useState } from 'react';
import {
  BookOpen,
  FileText,
  Film,
  Music,
  Plus,
  Presentation,
  Sparkles,
  Trash2,
  Type,
  Upload,
  User,
  Video,
  X,
} from 'lucide-react';
import { THEME_BY_ID } from '../data/themes';
import { sanctuaryBridge } from '../lib/bridge';
import { buildSlidesFromLyricsText } from '../lib/lyricsSlideBuilder';
import {
  ProgramPart,
  ProgramPartType,
  ScreenMode,
  ServiceItem,
  ServiceItemType,
  ThemeId,
} from '../types/presentation';

interface ProgramPartModalProps {
  part: ProgramPart | null; // null when creating a new program part
  items: ServiceItem[];
  themeId: ThemeId;
  churchName: string;
  onSave: (part: ProgramPart, isNew: boolean, newServiceItem?: ServiceItem) => void;
  onDelete?: (partId: string) => void;
  onCreateAndAttachItem?: (partId: string) => void;
  onClose: () => void;
}

type SpecialNumberMode = 'name-only' | 'media' | 'lyrics';

const PART_TYPE_OPTIONS: Array<{
  id: ProgramPartType;
  label: string;
  defaultName: string;
  defaultLeader: string;
  serviceType: ServiceItemType;
  preferredMode: ScreenMode;
  autoAddToService: boolean;
  icon: React.ReactNode;
}> = [
  {
    id: 'hymn',
    label: 'Hymn',
    defaultName: 'Hymn',
    defaultLeader: 'Congregation',
    serviceType: 'hymn',
    preferredMode: 'same',
    autoAddToService: true,
    icon: <Music size={14} />,
  },
  {
    id: 'special-number',
    label: 'Special Number',
    defaultName: 'Special Number',
    defaultLeader: '',
    serviceType: 'hymn',
    preferredMode: 'same',
    autoAddToService: false,
    icon: <Sparkles size={14} />,
  },
  {
    id: 'scripture',
    label: 'Scripture / Reading',
    defaultName: 'Scripture Reading',
    defaultLeader: 'Leader & Congregation',
    serviceType: 'scripture',
    preferredMode: 'same',
    autoAddToService: true,
    icon: <BookOpen size={14} />,
  },
  {
    id: 'choir',
    label: 'Choir',
    defaultName: 'Choir',
    defaultLeader: 'Church Choir',
    serviceType: 'choir',
    preferredMode: 'choir',
    autoAddToService: true,
    icon: <Music size={14} />,
  },
  {
    id: 'sermon',
    label: 'Message / Sermon',
    defaultName: 'Message',
    defaultLeader: 'Pastor',
    serviceType: 'sermon',
    preferredMode: 'stage',
    autoAddToService: true,
    icon: <Presentation size={14} />,
  },
  {
    id: 'media',
    label: 'Video / Media',
    defaultName: 'Video Presentation',
    defaultLeader: 'Video',
    serviceType: 'media',
    preferredMode: 'same',
    autoAddToService: true,
    icon: <Film size={14} />,
  },
  {
    id: 'holding',
    label: 'Prayer / Title Card',
    defaultName: '',
    defaultLeader: '',
    serviceType: 'program-card',
    preferredMode: 'same',
    autoAddToService: false,
    icon: <Type size={14} />,
  },
];

function inferPartType(part: ProgramPart | null, items: ServiceItem[]): ProgramPartType {
  if (!part) return 'holding';
  if (part.partType) return part.partType;
  const linked = part.linkedItemId ? items.find((i) => i.id === part.linkedItemId) : null;
  if (linked) {
    if (linked.type === 'hymn') return 'hymn';
    if (linked.type === 'scripture') return 'scripture';
    if (linked.type === 'choir') return 'choir';
    if (linked.type === 'sermon') return 'sermon';
    if (linked.type === 'media') return 'media';
  }
  const lower = part.name.toLowerCase();
  if (lower.includes('special')) return 'special-number';
  if (lower.includes('hymn') || lower.includes('praise')) return 'hymn';
  if (lower.includes('choir')) return 'choir';
  if (lower.includes('reading') || lower.includes('scripture')) return 'scripture';
  if (lower.includes('message') || lower.includes('sermon')) return 'sermon';
  if (lower.includes('video')) return 'media';
  return 'holding';
}

export const ProgramPartModal: React.FC<ProgramPartModalProps> = ({
  part,
  items,
  themeId,
  churchName,
  onSave,
  onDelete,
  onCreateAndAttachItem,
  onClose,
}) => {
  const isNew = part === null;
  const [partType, setPartType] = useState<ProgramPartType>(() => inferPartType(part, items));
  const [name, setName] = useState(part?.name ?? '');
  const [leader, setLeader] = useState(part?.leader ?? '');
  const [linkedItemId, setLinkedItemId] = useState<string>(part?.linkedItemId ?? '');
  const [fallbackHeading, setFallbackHeading] = useState(part?.fallbackHeading ?? '');
  const [fallbackSubtext, setFallbackSubtext] = useState(part?.fallbackSubtext ?? '');
  const [stageNotes, setStageNotes] = useState(part?.stageNotes ?? '');

  // Special Number options
  const [specialMode, setSpecialMode] = useState<SpecialNumberMode>('name-only');
  const [specialSongTitle, setSpecialSongTitle] = useState('');
  const [specialLyrics, setSpecialLyrics] = useState('');
  const [specialMediaUrl, setSpecialMediaUrl] = useState<string | null>(null);
  const [specialMediaFileName, setSpecialMediaFileName] = useState<string | null>(null);

  // Whether to also create and insert a linked Service Order item when adding a new part
  const [addToServiceOrder, setAddToServiceOrder] = useState<boolean>(false);

  const theme = THEME_BY_ID[themeId];
  const displayHeading = fallbackHeading.trim() || name.trim() || 'Program Title';
  const effectiveSubtext =
    fallbackSubtext.trim() ||
    (partType === 'special-number' && leader.trim() ? `Rendered by ${leader.trim()}` : '');

  const handleSelectType = (nextType: ProgramPartType) => {
    const prevMeta = PART_TYPE_OPTIONS.find((o) => o.id === partType);
    const nextMeta = PART_TYPE_OPTIONS.find((o) => o.id === nextType)!;
    setPartType(nextType);

    if (isNew) {
      // Only auto-fill name/leader if empty or still matching the previous type's default
      if (!name.trim() || (prevMeta && name.trim() === prevMeta.defaultName)) {
        setName(nextMeta.defaultName);
        setFallbackHeading(nextMeta.defaultName);
      }
      if (!leader.trim() || (prevMeta && leader.trim() === prevMeta.defaultLeader)) {
        setLeader(nextMeta.defaultLeader);
      }
      if (nextType === 'special-number') {
        setAddToServiceOrder(specialMode !== 'name-only');
      } else {
        setAddToServiceOrder(nextMeta.autoAddToService);
      }
    }
  };

  const handleSelectSpecialMode = (mode: SpecialNumberMode) => {
    setSpecialMode(mode);
    if (isNew) {
      setAddToServiceOrder(mode !== 'name-only');
    }
  };

  const handlePickSpecialMedia = async (kind: 'video' | 'audio') => {
    const picked =
      kind === 'video'
        ? await sanctuaryBridge.pickVideoFile()
        : await sanctuaryBridge.pickAudioFile();
    if (!picked) return;
    setSpecialMediaUrl(picked.mediaUrl);
    setSpecialMediaFileName(picked.fileName);
    if (!specialSongTitle.trim()) {
      setSpecialSongTitle(picked.fileName.replace(/\.[^.]+$/, ''));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const meta = PART_TYPE_OPTIONS.find((o) => o.id === partType) ?? PART_TYPE_OPTIONS[0];
    const cleanName = name.trim() || meta.defaultName || 'Untitled Program Part';
    const cleanLeader = leader.trim();
    const cleanSubtext =
      fallbackSubtext.trim() ||
      (partType === 'special-number' && cleanLeader ? `Rendered by ${cleanLeader}` : '');

    let finalLinkedItemId: string | null = linkedItemId || null;
    let createdServiceItem: ServiceItem | undefined;

    // When creating a new part without an existing linked item, optionally create & insert a Service Order item
    const shouldCreateServiceItem =
      isNew &&
      !finalLinkedItemId &&
      (addToServiceOrder || (partType === 'special-number' && specialMode !== 'name-only'));

    if (shouldCreateServiceItem) {
      const newItemId = `svc-part-${Date.now()}`;
      if (partType === 'special-number') {
        const songLabel = specialSongTitle.trim() || cleanName;
        const itemTitle =
          specialSongTitle.trim() && specialSongTitle.trim().toLowerCase() !== cleanName.toLowerCase()
            ? `${cleanName}: ${specialSongTitle.trim()}`
            : cleanName;

        if (specialMode === 'lyrics' && specialLyrics.trim()) {
          const built = buildSlidesFromLyricsText({
            rawText: specialLyrics,
            explicitTitle: songLabel,
            fallbackTitle: cleanName,
            itemType: 'hymn',
            includeTitleSlide: true,
            repeatChorusAfterEachVerse: false,
          });
          createdServiceItem = {
            id: newItemId,
            title: itemTitle,
            subtitle: cleanLeader ? `Special Number · ${cleanLeader}` : 'Special Number Lyrics',
            type: 'hymn',
            author: cleanLeader || undefined,
            slides: built.slides,
          };
        } else if (specialMode === 'media') {
          createdServiceItem = {
            id: newItemId,
            title: itemTitle,
            subtitle: specialMediaFileName
              ? `Music/Video: ${specialMediaFileName}`
              : cleanLeader
                ? `Special Number · ${cleanLeader} (attach music/video)`
                : 'Attach music or video file when ready',
            type: 'media',
            author: cleanLeader || undefined,
            videoUrl: specialMediaUrl ?? undefined,
            videoFileName: specialMediaFileName ?? undefined,
            slides: [],
          };
        } else {
          // Lyrics mode chosen with empty text yet — create ready slot in Service Order
          createdServiceItem = {
            id: newItemId,
            title: itemTitle,
            subtitle: cleanLeader
              ? `Special Number · ${cleanLeader} (add lyrics)`
              : 'Add special number lyrics or pick from hymnal',
            type: 'hymn',
            author: cleanLeader || undefined,
            slides: [],
          };
        }
      } else {
        const subtitleByType: Record<ProgramPartType, string> = {
          hymn: 'Select from Baptist Hymnal, import, or enter lyrics',
          'special-number': cleanLeader ? `Special Number · ${cleanLeader}` : 'Special Number',
          scripture: 'Choose passage from Bible · Leader & Congregation',
          choir: 'TV: Add choir lyrics · Monitor: Attach choir video',
          sermon: 'Import PowerPoint, Word, or PDF, or create slides',
          media: 'Attach a video or audio file when ready',
          holding: cleanSubtext || 'Holding title slide',
        };
        createdServiceItem = {
          id: newItemId,
          title: cleanName,
          subtitle: subtitleByType[partType],
          type: meta.serviceType,
          slides:
            partType === 'holding'
              ? [
                  {
                    id: `${newItemId}-slide-1`,
                    label: cleanName,
                    heading: fallbackHeading.trim() || cleanName,
                    lines: cleanSubtext ? [cleanSubtext] : [],
                  },
                ]
              : [],
        };
      }
      finalLinkedItemId = newItemId;
    }

    const saved: ProgramPart = {
      id: part?.id ?? `prog-${Date.now()}`,
      name: cleanName,
      partType,
      leader: cleanLeader || undefined,
      linkedItemId: finalLinkedItemId,
      preferredMode: part?.preferredMode ?? meta.preferredMode,
      fallbackHeading: fallbackHeading.trim() || cleanName,
      fallbackSubtext: cleanSubtext || undefined,
      stageNotes: stageNotes.trim() || undefined,
    };
    onSave(saved, isNew, createdServiceItem);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card--wide"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="program-part-modal-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="program-part-modal-title">
              {isNew ? 'Add Church Program Part' : `Edit: ${part.name}`}
            </h2>
            <p className="modal-subtitle">
              Choose what kind of program part to add, attach slides/music/video, or display clean
              holding words.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {/* Program Part Type Picker */}
            <div className="field">
              <span className="field-label">Program Part Type</span>
              <div className="program-type-grid">
                {PART_TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`program-type-chip ${
                      partType === opt.id ? 'program-type-chip--active' : ''
                    }`}
                    onClick={() => handleSelectType(opt.id)}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="assignment-grid">
              <label className="field">
                <span className="field-label">Program Part Name</span>
                <input
                  type="text"
                  className="text-input"
                  value={name}
                  onChange={(e) => {
                    const next = e.target.value;
                    if (!fallbackHeading || fallbackHeading === name) {
                      setFallbackHeading(next);
                    }
                    setName(next);
                  }}
                  placeholder={
                    partType === 'special-number'
                      ? 'e.g. Special Number, Offertory Song'
                      : 'e.g. Hymn 3, Silent Meditation'
                  }
                  autoFocus
                  required
                />
              </label>

              <label className="field">
                <span className="field-label">
                  {partType === 'special-number'
                    ? 'Rendered By / Performer Name'
                    : 'Led By / Role (optional)'}
                </span>
                <input
                  type="text"
                  className="text-input"
                  value={leader}
                  onChange={(e) => setLeader(e.target.value)}
                  placeholder={
                    partType === 'special-number'
                      ? 'e.g. Sis. Maria Santos, Youth Quartet'
                      : 'e.g. Pianist, Elder John, Choir'
                  }
                />
              </label>
            </div>

            {/* Special Number Presentation Options */}
            {partType === 'special-number' && isNew && !linkedItemId && (
              <div className="settings-section special-number-section">
                <h3>How will this Special Number be presented?</h3>
                <div className="special-mode-grid">
                  <button
                    type="button"
                    className={`special-mode-card ${
                      specialMode === 'name-only' ? 'special-mode-card--active' : ''
                    }`}
                    onClick={() => handleSelectSpecialMode('name-only')}
                  >
                    <User size={16} />
                    <strong>Name Only</strong>
                    <small>Just show title &amp; performer name</small>
                  </button>
                  <button
                    type="button"
                    className={`special-mode-card ${
                      specialMode === 'media' ? 'special-mode-card--active' : ''
                    }`}
                    onClick={() => handleSelectSpecialMode('media')}
                  >
                    <Video size={16} />
                    <strong>Music / Video</strong>
                    <small>Play an MP4 video or MP3 track</small>
                  </button>
                  <button
                    type="button"
                    className={`special-mode-card ${
                      specialMode === 'lyrics' ? 'special-mode-card--active' : ''
                    }`}
                    onClick={() => handleSelectSpecialMode('lyrics')}
                  >
                    <FileText size={16} />
                    <strong>Lyrics Only</strong>
                    <small>Show song lyrics on screen</small>
                  </button>
                </div>

                {specialMode === 'media' && (
                  <div className="special-mode-body">
                    <label className="field">
                      <span className="field-label">Song Title (optional)</span>
                      <input
                        type="text"
                        className="text-input"
                        value={specialSongTitle}
                        onChange={(e) => setSpecialSongTitle(e.target.value)}
                        placeholder="e.g. Goodness of God"
                      />
                    </label>
                    <div className="logo-picker-row">
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => void handlePickSpecialMedia('video')}
                      >
                        <Upload size={13} />
                        Choose Video (.mp4)
                      </button>
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => void handlePickSpecialMedia('audio')}
                      >
                        <Music size={13} />
                        Choose Music (.mp3 / .wav)
                      </button>
                      {specialMediaFileName && (
                        <span className="logo-file-name" title={specialMediaFileName}>
                          Selected: {specialMediaFileName}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {specialMode === 'lyrics' && (
                  <div className="special-mode-body">
                    <label className="field">
                      <span className="field-label">Song Title</span>
                      <input
                        type="text"
                        className="text-input"
                        value={specialSongTitle}
                        onChange={(e) => setSpecialSongTitle(e.target.value)}
                        placeholder="e.g. Goodness of God"
                      />
                    </label>
                    <label className="field">
                      <span className="field-label">
                        Lyrics (separate each slide with a blank line)
                      </span>
                      <textarea
                        className="textarea-input"
                        rows={4}
                        value={specialLyrics}
                        onChange={(e) => setSpecialLyrics(e.target.value)}
                        placeholder={'Verse 1 line 1\nVerse 1 line 2\n\nChorus line 1\nChorus line 2'}
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            <div className="field">
              <span className="field-label">Link to Existing Service Order Item (Optional)</span>
              <div className="attach-row">
                <select
                  className="select-input"
                  value={linkedItemId}
                  onChange={(e) => setLinkedItemId(e.target.value)}
                >
                  <option value="">
                    {isNew && addToServiceOrder
                      ? 'Create new item automatically in Service Order'
                      : 'None — show holding words below'}
                  </option>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title} ({item.slides.length} slides)
                    </option>
                  ))}
                </select>
                {!isNew && onCreateAndAttachItem && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => onCreateAndAttachItem(part.id)}
                    title="Create a new hymn or slide item and attach it to this part"
                  >
                    <Plus size={13} />
                    New Item
                  </button>
                )}
              </div>
            </div>

            {isNew && !linkedItemId && !(partType === 'special-number' && specialMode !== 'name-only') && (
              <label className="checkbox-row" style={{ marginBottom: 12 }}>
                <input
                  type="checkbox"
                  checked={addToServiceOrder}
                  onChange={(e) => setAddToServiceOrder(e.target.checked)}
                />
                <span>Also insert into Service Order (so you can attach slides, hymns, or media)</span>
              </label>
            )}

            <div className="settings-section">
              <h3>Holding Words (when no slides are attached)</h3>

              <label className="field">
                <span className="field-label">Screen Title Words</span>
                <input
                  type="text"
                  className="text-input"
                  value={fallbackHeading}
                  onChange={(e) => setFallbackHeading(e.target.value)}
                  placeholder="e.g. Special Number, Silent Meditation"
                />
              </label>

              <label className="field">
                <span className="field-label">Subtitle / Performer or Scripture Line (optional)</span>
                <textarea
                  className="textarea-input"
                  rows={2}
                  value={fallbackSubtext}
                  onChange={(e) => setFallbackSubtext(e.target.value)}
                  placeholder={
                    partType === 'special-number'
                      ? 'Leave blank to auto-show "Rendered by [Performer Name]"'
                      : 'e.g. “Be still, and know that I am God.” — Psalm 46:10'
                  }
                />
              </label>

              {/* Live preview of the holding card */}
              <div
                className="holding-mini-preview"
                style={{
                  background: theme.backgroundCss,
                  color: theme.textColor,
                  borderColor: theme.accentColor,
                }}
              >
                <svg width="20" height="26" viewBox="0 0 80 100" fill="none" aria-hidden="true">
                  <line
                    x1="40"
                    y1="8"
                    x2="40"
                    y2="92"
                    stroke={theme.accentColor}
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  <line
                    x1="14"
                    y1="34"
                    x2="66"
                    y2="34"
                    stroke={theme.accentColor}
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="holding-mini-title">{displayHeading}</div>
                {effectiveSubtext && (
                  <div
                    className="holding-mini-sub"
                    style={{ color: theme.mutedTextColor }}
                  >
                    {effectiveSubtext}
                  </div>
                )}
                <div
                  className="holding-mini-church"
                  style={{ color: theme.accentColor }}
                >
                  {churchName}
                </div>
              </div>
            </div>

            <label className="field">
              <span className="field-label">Stage / Operator Cue Notes (optional)</span>
              <input
                type="text"
                className="text-input"
                value={stageNotes}
                onChange={(e) => setStageNotes(e.target.value)}
                placeholder="Shown on Monitor in Stage mode"
              />
            </label>
          </div>

          <div className="modal-footer modal-footer--split">
            <div>
              {!isNew && onDelete && (
                <button
                  type="button"
                  className="btn btn--danger"
                  onClick={() => {
                    onDelete(part.id);
                    onClose();
                  }}
                >
                  <Trash2 size={14} />
                  Remove Part
                </button>
              )}
            </div>
            <div className="modal-footer-right">
              <button type="button" className="btn btn--secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn--primary">
                {isNew ? 'Add Part' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
