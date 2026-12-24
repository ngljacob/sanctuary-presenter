import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { THEME_BY_ID } from '../data/themes';
import { ProgramPart, ServiceItem, ThemeId } from '../types/presentation';

interface ProgramPartModalProps {
  part: ProgramPart | null; // null when creating a new program part
  items: ServiceItem[];
  themeId: ThemeId;
  churchName: string;
  onSave: (part: ProgramPart, isNew: boolean) => void;
  onDelete?: (partId: string) => void;
  onCreateAndAttachItem?: (partId: string) => void;
  onClose: () => void;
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
  const [name, setName] = useState(part?.name ?? '');
  const [leader, setLeader] = useState(part?.leader ?? '');
  const [linkedItemId, setLinkedItemId] = useState<string>(part?.linkedItemId ?? '');
  const [fallbackHeading, setFallbackHeading] = useState(part?.fallbackHeading ?? '');
  const [fallbackSubtext, setFallbackSubtext] = useState(part?.fallbackSubtext ?? '');
  const [stageNotes, setStageNotes] = useState(part?.stageNotes ?? '');

  const theme = THEME_BY_ID[themeId];
  const displayHeading = fallbackHeading.trim() || name.trim() || 'Program Title';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || 'Untitled Program Part';
    const saved: ProgramPart = {
      id: part?.id ?? `prog-${Date.now()}`,
      name: cleanName,
      leader: leader.trim() || undefined,
      linkedItemId: linkedItemId || null,
      fallbackHeading: fallbackHeading.trim() || cleanName,
      fallbackSubtext: fallbackSubtext.trim() || undefined,
      stageNotes: stageNotes.trim() || undefined,
    };
    onSave(saved, isNew);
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
              Attach a prepared hymn/sermon from your Service Order, or leave unlinked to display
              clean holding words (like the church logo screen).
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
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
                  placeholder="e.g. Silent Meditation, Opening Hymn"
                  autoFocus
                  required
                />
              </label>

              <label className="field">
                <span className="field-label">Led By / Role (optional)</span>
                <input
                  type="text"
                  className="text-input"
                  value={leader}
                  onChange={(e) => setLeader(e.target.value)}
                  placeholder="e.g. Pianist, Elder John, Choir"
                />
              </label>
            </div>

            <div className="field">
              <span className="field-label">Prepared Slides / Song (Optional)</span>
              <div className="attach-row">
                <select
                  className="select-input"
                  value={linkedItemId}
                  onChange={(e) => setLinkedItemId(e.target.value)}
                >
                  <option value="">None — show holding words below</option>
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

            <div className="settings-section">
              <h3>Holding Words (when no slides are attached)</h3>

              <label className="field">
                <span className="field-label">Screen Title Words</span>
                <input
                  type="text"
                  className="text-input"
                  value={fallbackHeading}
                  onChange={(e) => setFallbackHeading(e.target.value)}
                  placeholder="e.g. Silent Meditation"
                />
              </label>

              <label className="field">
                <span className="field-label">Subtitle or Scripture Line (optional)</span>
                <textarea
                  className="textarea-input"
                  rows={2}
                  value={fallbackSubtext}
                  onChange={(e) => setFallbackSubtext(e.target.value)}
                  placeholder="e.g. “Be still, and know that I am God.” — Psalm 46:10"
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
                {fallbackSubtext.trim() && (
                  <div
                    className="holding-mini-sub"
                    style={{ color: theme.mutedTextColor }}
                  >
                    {fallbackSubtext.trim()}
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
