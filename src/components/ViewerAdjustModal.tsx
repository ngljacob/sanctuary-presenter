import React from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { ViewerAdjustments } from '../types/presentation';

interface ViewerAdjustModalProps {
  adjust: ViewerAdjustments;
  onChange: (patch: Partial<ViewerAdjustments>) => void;
  onReset: () => void;
  onClose: () => void;
}

export const ViewerAdjustModal: React.FC<ViewerAdjustModalProps> = ({
  adjust,
  onChange,
  onReset,
  onClose,
}) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="viewer-adjust-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="viewer-adjust-title" className="gallery-title">
              <SlidersHorizontal size={16} className="gallery-title-icon" />
              Viewer Screen Adjustments
            </h2>
            <p className="modal-subtitle">
              Fine-tune text size, placement, contrast dimming, and margins on the congregation
              screen from the operator desk.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <label className="field">
            <div className="adjust-label-row">
              <span className="field-label">Text Size</span>
              <span className="adjust-value">{adjust.textScale}%</span>
            </div>
            <input
              type="range"
              className="adjust-slider"
              min={80}
              max={140}
              step={5}
              value={adjust.textScale}
              onChange={(e) => onChange({ textScale: Number(e.target.value) })}
            />
          </label>

          <div className="field">
            <span className="field-label">Text Vertical Position</span>
            <div className="logo-style-segmented">
              {(['top', 'center', 'bottom'] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  className={`target-chip ${adjust.verticalAlign === pos ? 'target-chip--active' : ''}`}
                  onClick={() => onChange({ verticalAlign: pos })}
                >
                  {pos === 'top' ? 'Top' : pos === 'center' ? 'Center' : 'Bottom'}
                </button>
              ))}
            </div>
          </div>

          <label className="field">
            <div className="adjust-label-row">
              <span className="field-label">Background Dimming (for brighter rooms)</span>
              <span className="adjust-value">{adjust.bgDim}%</span>
            </div>
            <input
              type="range"
              className="adjust-slider"
              min={0}
              max={60}
              step={5}
              value={adjust.bgDim}
              onChange={(e) => onChange({ bgDim: Number(e.target.value) })}
            />
          </label>

          <div className="field">
            <span className="field-label">Side Margins</span>
            <div className="logo-style-segmented">
              {(['compact', 'standard', 'wide'] as const).map((margin) => (
                <button
                  key={margin}
                  type="button"
                  className={`target-chip ${adjust.margins === margin ? 'target-chip--active' : ''}`}
                  onClick={() => onChange({ margins: margin })}
                >
                  {margin === 'compact'
                    ? 'Compact'
                    : margin === 'standard'
                      ? 'Standard'
                      : 'Wide'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="modal-footer modal-footer--split">
          <button type="button" className="btn btn--secondary btn--sm" onClick={onReset}>
            <RotateCcw size={13} />
            Reset Defaults
          </button>
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
