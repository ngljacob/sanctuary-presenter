import React, { useState } from 'react';
import {
  CheckCircle2,
  GripVertical,
  ListPlus,
  Pencil,
  Plus,
  Printer,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { makeProgramItemId } from '../state/presentationReducer';
import { ProgramPart, ServiceItem, SlideRef } from '../types/presentation';

interface ProgramSidebarProps {
  program: ProgramPart[];
  items: ServiceItem[];
  selectedProgramPartId: string | null;
  liveTv: SlideRef | null;
  onSelectPart: (partId: string) => void;
  onGoLivePart: (partId: string) => void;
  onEditPart: (part: ProgramPart) => void;
  onInsertToServiceOrder: (part: ProgramPart) => void;
  onRemovePart: (partId: string) => void;
  onAddPart: () => void;
  onOpenBulletinMaker: () => void;
  onMovePart: (fromIndex: number, toIndex: number) => void;
  onCloseSidebar: () => void;
}

export const ProgramSidebar: React.FC<ProgramSidebarProps> = ({
  program,
  items,
  selectedProgramPartId,
  liveTv,
  onSelectPart,
  onGoLivePart,
  onEditPart,
  onInsertToServiceOrder,
  onRemovePart,
  onAddPart,
  onOpenBulletinMaker,
  onMovePart,
  onCloseSidebar,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const preparedCount = program.filter((part) =>
    Boolean(part.linkedItemId && items.some((i) => i.id === part.linkedItemId))
  ).length;

  return (
    <aside className="panel panel--program" aria-label="Church Program">
      <div className="panel-header">
        <div className="program-header-title">
          <span className="panel-title">CHURCH PROGRAM</span>
          <span className="panel-count">
            {preparedCount}/{program.length} linked
          </span>
        </div>
        <button
          type="button"
          className="icon-btn icon-btn--xs"
          onClick={onCloseSidebar}
          title="Hide Church Program sidebar"
          aria-label="Hide Church Program sidebar"
        >
          <X size={13} />
        </button>
      </div>

      <div className="program-hint">
        Follow your order of worship. Unlinked parts display holding titles automatically.
      </div>

      <div className="program-list">
        {program.map((part, idx) => {
          const linkedItem = part.linkedItemId
            ? items.find((i) => i.id === part.linkedItemId) ?? null
            : null;
          const isSelected = selectedProgramPartId === part.id;
          const virtualId = makeProgramItemId(part.id);
          const isLive =
            liveTv?.itemId === virtualId ||
            (linkedItem !== null && liveTv?.itemId === linkedItem.id);

          return (
            <div
              key={part.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== idx) {
                  onMovePart(dragIndex, idx);
                }
                setDragIndex(null);
              }}
              onDragEnd={() => setDragIndex(null)}
              className={`program-item ${isSelected ? 'program-item--selected' : ''} ${
                isLive ? 'program-item--live' : ''
              }`}
              onClick={() => onSelectPart(part.id)}
              onDoubleClick={() => onGoLivePart(part.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  onGoLivePart(part.id);
                }
              }}
            >
              <span className="service-item-grip" aria-hidden="true">
                <GripVertical size={12} />
              </span>

              <span className="program-item-num">{idx + 1}</span>

              <div className="program-item-body">
                <div className="program-item-top">
                  <span className="program-item-name">{part.name}</span>
                  {isLive && <span className="live-dot-badge live-dot-badge--tv">LIVE</span>}
                </div>

                {linkedItem ? (
                  <div className="program-item-meta program-item-meta--linked">
                    <CheckCircle2 size={11} />
                    <span>
                      {linkedItem.videoFileName
                        ? `Video: ${linkedItem.videoFileName}`
                        : linkedItem.choirVideoFileName
                          ? `Lyrics + ${linkedItem.choirVideoFileName}`
                          : `${linkedItem.title} (${linkedItem.slides.length})`}
                    </span>
                  </div>
                ) : (
                  <div className="program-item-meta program-item-meta--words">
                    <Type size={11} />
                    <span>Words: “{part.fallbackHeading || part.name}”</span>
                  </div>
                )}

                {(part.leader || part.preferredMode === 'choir') && (
                  <div className="program-item-leader">
                    {part.preferredMode === 'choir'
                      ? 'TV: Lyrics · Monitor: Notes Video'
                      : part.leader}
                  </div>
                )}
              </div>

              <div className="program-row-actions">
                {!linkedItem && (
                  <button
                    type="button"
                    className="program-insert-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onInsertToServiceOrder(part);
                    }}
                    title={`Insert "${part.name}" into Service Order`}
                    aria-label={`Insert ${part.name} into Service Order`}
                  >
                    <ListPlus size={12} />
                  </button>
                )}
                <button
                  type="button"
                  className="program-edit-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditPart(part);
                  }}
                  title="Edit words or attach slides"
                  aria-label={`Edit ${part.name}`}
                >
                  <Pencil size={12} />
                </button>
                <button
                  type="button"
                  className="row-remove-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemovePart(part.id);
                  }}
                  title={`Remove "${part.name}" from Church Program`}
                  aria-label={`Remove ${part.name}`}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="service-footer" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <button
          type="button"
          className="btn btn--secondary btn--full"
          onClick={onAddPart}
        >
          <Plus size={15} />
          Add Program Part
        </button>
        <button
          type="button"
          className="btn btn--primary btn--full"
          onClick={onOpenBulletinMaker}
          title="Generate a creative 4-side folded A4 landscape Church Program (PDF & Canva SVG)"
        >
          <Printer size={14} />
          Program / Bulletin Maker
        </button>
      </div>
    </aside>
  );
};
