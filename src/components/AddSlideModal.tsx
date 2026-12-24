import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ServiceItem, ServiceItemType } from '../types/presentation';

interface AddSlideModalProps {
  onAdd: (item: ServiceItem) => void;
  onClose: () => void;
}

export const AddSlideModal: React.FC<AddSlideModalProps> = ({ onAdd, onClose }) => {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ServiceItemType>('welcome');
  const [heading, setHeading] = useState('');
  const [body, setBody] = useState('');
  const [stageNotes, setStageNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim() || 'Untitled Item';
    const rawBlocks = body
      .split(/\n\s*\n/)
      .map((block) =>
        block
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
      )
      .filter((lines) => lines.length > 0);

    const contentSlides = rawBlocks.map((lines, idx) => ({
      id: `custom-slide-${Date.now()}-${idx}`,
      label:
        type === 'hymn' || type === 'choir'
          ? `V${idx + 1}`
          : rawBlocks.length === 1
            ? 'Slide 1'
            : `Part ${idx + 1}`,
      heading: heading.trim() || undefined,
      lines,
      stageNotes: stageNotes.trim() || undefined,
    }));

    const slides =
      type === 'hymn' || type === 'choir'
        ? rawBlocks.length > 0
          ? [
              {
                id: `custom-title-${Date.now()}`,
                label: 'Title',
                isTitleSlide: true,
                heading: cleanTitle,
                lines: [],
                elements: { showDivider: true, icon: 'cross' as const, iconPosition: 'top' as const },
              },
              ...contentSlides,
            ]
          : []
        : contentSlides;

    const item: ServiceItem = {
      id: `custom-${Date.now()}`,
      title: cleanTitle,
      subtitle: type === 'hymn' ? 'Custom Hymn' : type === 'scripture' ? 'Scripture' : 'Custom Slide',
      type,
      slides,
    };

    onAdd(item);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-item-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="add-item-title">Add to Service Order</h2>
            <p className="modal-subtitle">
              Separate slides with a blank line. Keep each slide to 4–6 lines for easy reading.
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
                <span className="field-label">Title</span>
                <input
                  type="text"
                  className="text-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Opening Prayer or Hymn Title"
                  autoFocus
                  required
                />
              </label>

              <label className="field">
                <span className="field-label">Type</span>
                <select
                  className="select-input"
                  value={type}
                  onChange={(e) => setType(e.target.value as ServiceItemType)}
                >
                  <option value="welcome">Welcome / Announcement</option>
                  <option value="hymn">Hymn</option>
                  <option value="scripture">Scripture</option>
                  <option value="choir">Choir Song</option>
                  <option value="sermon">Sermon Point</option>
                </select>
              </label>
            </div>

            <label className="field">
              <span className="field-label">Slide Heading (optional, shown in serif)</span>
              <input
                type="text"
                className="text-input"
                value={heading}
                onChange={(e) => setHeading(e.target.value)}
                placeholder="e.g. Psalm 121:1–2"
              />
            </label>

            <label className="field">
              <span className="field-label">Song Verse / Slide Words (optional — blank line starts a new slide)</span>
              <textarea
                className="textarea-input"
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={'Leave blank to add lyrics/slides later, or type verses here:\n\nVerse 1 line 1\nVerse 1 line 2'}
              />
            </label>

            <label className="field">
              <span className="field-label">Stage / Speaker Notes (optional)</span>
              <input
                type="text"
                className="text-input"
                value={stageNotes}
                onChange={(e) => setStageNotes(e.target.value)}
                placeholder="Visible on Monitor when Stage mode is active"
              />
            </label>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn--secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary">
              Add to Service
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
