import React, { useState } from 'react';
import {
  BookmarkPlus,
  Calendar,
  Check,
  Copy,
  Download,
  FolderOpen,
  LayoutTemplate,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  defaultServiceNameForDate,
  formatServiceDateBadge,
  getNextSundayDateString,
  SavedServicePlan,
  SavedServiceTemplate,
} from '../lib/serviceStorage';

interface ServicesManagerModalProps {
  activeServiceId: string | null;
  activeServiceName: string | null;
  activeServiceDate: string | null;
  savedServices: SavedServicePlan[];
  customTemplate: SavedServiceTemplate | null;
  onSaveNewService: (serviceDate: string, name: string) => void;
  onUpdateActiveService: () => void;
  onOpenService: (plan: SavedServicePlan) => void;
  onDuplicateService: (plan: SavedServicePlan) => void;
  onDeleteService: (id: string) => void;
  onStartFreshTemplate: () => void;
  onSaveAsCustomTemplate: () => void;
  onClearCustomTemplate: () => void;
  onExportServiceFile: () => Promise<string | null>;
  onImportServiceFile: () => Promise<string | null>;
  onClose: () => void;
}

export const ServicesManagerModal: React.FC<ServicesManagerModalProps> = ({
  activeServiceId,
  activeServiceName,
  activeServiceDate,
  savedServices,
  customTemplate,
  onSaveNewService,
  onUpdateActiveService,
  onOpenService,
  onDuplicateService,
  onDeleteService,
  onStartFreshTemplate,
  onSaveAsCustomTemplate,
  onClearCustomTemplate,
  onExportServiceFile,
  onImportServiceFile,
  onClose,
}) => {
  const defaultDate = getNextSundayDateString();
  const [dateInput, setDateInput] = useState(defaultDate);
  const [nameInput, setNameInput] = useState(defaultServiceNameForDate(defaultDate));
  const [nameWasEdited, setNameWasEdited] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const flashStatus = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 2600);
  };

  const handleDateChange = (nextDate: string) => {
    setDateInput(nextDate);
    if (!nameWasEdited && nextDate) {
      setNameInput(defaultServiceNameForDate(nextDate));
    }
  };

  const handleSaveNewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateInput) return;
    const finalName = nameInput.trim() || defaultServiceNameForDate(dateInput);
    onSaveNewService(dateInput, finalName);
    flashStatus(`Saved "${finalName}"!`);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-card--wide modal-card--services"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="services-modal-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="services-modal-title" className="gallery-title">
              <Calendar size={17} className="gallery-title-icon" />
              Sunday Services &amp; Template Manager
            </h2>
            <p className="modal-subtitle">
              Save your prepared hymns, choir lyrics, videos, and PPTs for a specific Sunday (e.g.
              Dec 27), then switch back to the clean template or edit another week anytime.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body services-modal-body">
          {/* Active Workspace Status Banner */}
          <div className="services-active-banner">
            <div className="services-active-info">
              <span className="services-active-eyebrow">CURRENTLY OPEN</span>
              {activeServiceId && activeServiceName ? (
                <div className="services-active-title">
                  <strong>{activeServiceName}</strong>
                  {activeServiceDate && (
                    <span className="services-date-pill">
                      {formatServiceDateBadge(activeServiceDate)}
                    </span>
                  )}
                </div>
              ) : (
                <div className="services-active-title">
                  <strong>Fresh Church Template</strong>
                  <span className="services-date-pill services-date-pill--template">
                    Unsaved / Template
                  </span>
                </div>
              )}
            </div>

            <div className="services-active-actions">
              {activeServiceId && (
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => {
                    onUpdateActiveService();
                    flashStatus(`Updated "${activeServiceName}"!`);
                  }}
                >
                  <Save size={13} />
                  Save Changes
                </button>
              )}
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  onStartFreshTemplate();
                  flashStatus('Loaded fresh Church Template — ready for a new Sunday.');
                }}
                title="Return to a clean Church Program template (your saved Sundays stay safe)"
              >
                <LayoutTemplate size={13} />
                Back to Template
              </button>
            </div>
          </div>

          {statusMessage && (
            <div className="services-status-toast">
              <Check size={14} />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Save Current Preparation for a Specific Sunday / Date */}
          <form className="services-save-card" onSubmit={handleSaveNewSubmit}>
            <div className="services-section-title">
              <BookmarkPlus size={14} />
              <span>Save Current Service for a Specific Date</span>
            </div>
            <div className="services-save-grid">
              <label className="field">
                <span className="field-label">Service Date</span>
                <input
                  type="date"
                  className="text-input"
                  value={dateInput}
                  onChange={(e) => handleDateChange(e.target.value)}
                  required
                />
              </label>

              <label className="field">
                <span className="field-label">Service Name</span>
                <input
                  type="text"
                  className="text-input"
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    setNameWasEdited(true);
                  }}
                  placeholder="e.g. Sunday Worship — Dec 27, 2026"
                />
              </label>

              <div className="services-save-btn-wrap">
                <button type="submit" className="btn btn--primary">
                  <Save size={14} />
                  Save for {dateInput ? formatServiceDateBadge(dateInput) : 'Date'}
                </button>
              </div>
            </div>
          </form>

          {/* Saved Sundays List */}
          <div className="services-list-section">
            <div className="services-section-title">
              <FolderOpen size={14} />
              <span>Saved Sundays &amp; Services ({savedServices.length})</span>
            </div>

            {savedServices.length === 0 ? (
              <div className="services-empty-box">
                No Sundays saved yet. Pick a date above (like{' '}
                <strong>{formatServiceDateBadge(defaultDate)}</strong>) and click{' '}
                <strong>Save</strong> to store your prepared videos, hymns, choir lyrics, and slides.
              </div>
            ) : (
              <div className="services-list">
                {savedServices.map((plan) => {
                  const isActive = plan.id === activeServiceId;
                  const linkedCount = plan.program.filter((p) => Boolean(p.linkedItemId)).length;
                  const savedTime = new Date(plan.updatedAt).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <div
                      key={plan.id}
                      className={`service-plan-row ${isActive ? 'service-plan-row--active' : ''}`}
                    >
                      <div className="service-plan-date">
                        <strong>{formatServiceDateBadge(plan.serviceDate)}</strong>
                        {isActive && <span className="service-plan-active-tag">OPEN</span>}
                      </div>

                      <div className="service-plan-main">
                        <div className="service-plan-name">{plan.name}</div>
                        <div className="service-plan-meta">
                          {plan.items.length} items · {linkedCount}/{plan.program.length} program
                          parts · Saved {savedTime}
                        </div>
                      </div>

                      <div className="service-plan-actions">
                        {!isActive && (
                          <button
                            type="button"
                            className="btn btn--primary btn--xs"
                            onClick={() => {
                              onOpenService(plan);
                              onClose();
                            }}
                          >
                            <FolderOpen size={12} />
                            Open
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn--secondary btn--xs"
                          onClick={() => {
                            onDuplicateService(plan);
                            flashStatus(`Duplicated "${plan.name}" for next week!`);
                          }}
                          title="Make a copy of this Sunday for another date (+7 days)"
                        >
                          <Copy size={12} />
                          Copy +7d
                        </button>
                        {confirmDeleteId === plan.id ? (
                          <button
                            type="button"
                            className="btn btn--danger btn--xs"
                            onClick={() => {
                              onDeleteService(plan.id);
                              setConfirmDeleteId(null);
                              flashStatus(`Deleted "${plan.name}".`);
                            }}
                          >
                            Confirm?
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn--secondary btn--xs"
                            onClick={() => setConfirmDeleteId(plan.id)}
                            title="Delete this saved Sunday"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Shareable .sanctuary Service File (Windows & MacBook) */}
          <div className="services-template-section">
            <div className="services-section-title">
              <Download size={14} />
              <span>Export &amp; Share Sunday Service File (.sanctuary)</span>
            </div>
            <p className="services-template-desc">
              Prepare hymns, scripture verses, and slides on any Windows laptop or MacBook, export
              a single <code>.sanctuary</code> file, and load it on the church laptop in 1 click.
            </p>
            <div className="services-template-actions">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={async () => {
                  const fileName = await onExportServiceFile();
                  if (fileName) flashStatus(`Exported "${fileName}" — ready to share!`);
                }}
              >
                <Download size={13} />
                Export .sanctuary File
              </button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={async () => {
                  const msg = await onImportServiceFile();
                  if (msg) {
                    flashStatus(msg);
                    onClose();
                  }
                }}
              >
                <Upload size={13} />
                Import .sanctuary File
              </button>
            </div>
          </div>

          {/* Church Program Template Controls */}
          <div className="services-template-section">
            <div className="services-section-title">
              <LayoutTemplate size={14} />
              <span>Reusable Church Template</span>
            </div>
            <p className="services-template-desc">
              {customTemplate
                ? 'Using your saved Custom Default Template when you click "Back to Template". Your Church Logo and Church Name always stay preserved.'
                : 'Uses the built-in 12-part Redeemed Community Baptist Church order of worship (with Choir clean and ready for each week).'}
            </p>
            <div className="services-template-actions">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  onStartFreshTemplate();
                  onClose();
                }}
              >
                <LayoutTemplate size={13} />
                Start Fresh from Template
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => {
                  onSaveAsCustomTemplate();
                  flashStatus('Saved current layout as your Custom Default Template!');
                }}
                title="Save your current order of worship & default theme as your reusable starting template"
              >
                <BookmarkPlus size={13} />
                Save Current as Default Template
              </button>
              {customTemplate && (
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => {
                    onClearCustomTemplate();
                    flashStatus('Restored built-in 12-part church template.');
                  }}
                >
                  <RotateCcw size={13} />
                  Restore Built-In Template
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
