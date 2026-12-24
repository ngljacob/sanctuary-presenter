import React from 'react';
import { ChoirCue } from '../types/presentation';

interface ChoirStaffProps {
  cue: ChoirCue;
}

const NOTE_Y: Record<string, number> = {
  C4: 108,
  'C#4': 108,
  D4: 100,
  'D#4': 100,
  E4: 92,
  F4: 84,
  'F#4': 84,
  G4: 76,
  'G#4': 76,
  A4: 68,
  'A#4': 68,
  B4: 60,
  C5: 52,
  'C#5': 52,
  D5: 44,
  E5: 36,
};

/**
 * Clean SVG musical staff rendering the hymn/choir melody contour and cues
 * for the Choir Monitor view (Stage 1 foundation for Stage 4 synced sheet video).
 */
export const ChoirStaff: React.FC<ChoirStaffProps> = ({ cue }) => {
  const staffLines = [36, 52, 68, 84, 100];
  const notes = cue.melodyNotes.length > 0 ? cue.melodyNotes : ['G4', 'A4', 'B4', 'G4'];
  const startX = 115;
  const endX = 760;
  const stepX = notes.length > 1 ? (endX - startX) / (notes.length - 1) : 0;

  return (
    <svg
      className="choir-staff-svg"
      viewBox="0 0 820 132"
      preserveAspectRatio="xMidYMid meet"
      aria-label={`Musical staff in ${cue.keySignature}`}
    >
      {/* 5-line treble staff */}
      {staffLines.map((y) => (
        <line
          key={y}
          x1="20"
          y1={y}
          x2="800"
          y2={y}
          stroke="rgba(226, 232, 240, 0.35)"
          strokeWidth="1.5"
        />
      ))}

      {/* Bar lines */}
      <line x1="20" y1="36" x2="20" y2="100" stroke="rgba(226, 232, 240, 0.55)" strokeWidth="2.5" />
      <line x1="415" y1="36" x2="415" y2="100" stroke="rgba(226, 232, 240, 0.3)" strokeWidth="1.5" />
      <line x1="794" y1="36" x2="794" y2="100" stroke="rgba(226, 232, 240, 0.45)" strokeWidth="1.5" />
      <line x1="800" y1="36" x2="800" y2="100" stroke="rgba(226, 232, 240, 0.7)" strokeWidth="3.5" />

      {/* Stylized clef & time signature */}
      <text
        x="34"
        y="86"
        fill="#F2D27A"
        fontSize="54"
        fontFamily="Georgia, serif"
        fontWeight="600"
      >
        𝄞
      </text>
      <text
        x="76"
        y="66"
        fill="#E2E8F0"
        fontSize="20"
        fontWeight="700"
        fontFamily="Inter, sans-serif"
      >
        {cue.timeSignature.split('/')[0] ?? '4'}
      </text>
      <text
        x="76"
        y="94"
        fill="#E2E8F0"
        fontSize="20"
        fontWeight="700"
        fontFamily="Inter, sans-serif"
      >
        {cue.timeSignature.split('/')[1] ?? '4'}
      </text>

      {/* Subtle melodic contour path */}
      <polyline
        fill="none"
        stroke="rgba(143, 208, 224, 0.28)"
        strokeWidth="2"
        points={notes
          .map((n, i) => `${startX + i * stepX},${NOTE_Y[n] ?? 76}`)
          .join(' ')}
      />

      {/* Notes */}
      {notes.map((note, idx) => {
        const cx = startX + idx * stepX;
        const cy = NOTE_Y[note] ?? 76;
        const isSharp = note.includes('#');
        const stemUp = cy >= 68;
        const needsLedger = cy >= 108;

        return (
          <g key={`${note}-${idx}`}>
            {needsLedger && (
              <line
                x1={cx - 14}
                y1={108}
                x2={cx + 14}
                y2={108}
                stroke="rgba(226, 232, 240, 0.5)"
                strokeWidth="1.5"
              />
            )}
            {isSharp && (
              <text
                x={cx - 21}
                y={cy + 5}
                fill="#8FD0E0"
                fontSize="16"
                fontWeight="700"
              >
                ♯
              </text>
            )}
            <ellipse
              cx={cx}
              cy={cy}
              rx="8.5"
              ry="6"
              transform={`rotate(-18 ${cx} ${cy})`}
              fill="#F8FAFC"
            />
            <line
              x1={stemUp ? cx + 7.5 : cx - 7.5}
              y1={cy}
              x2={stemUp ? cx + 7.5 : cx - 7.5}
              y2={stemUp ? cy - 34 : cy + 34}
              stroke="#F8FAFC"
              strokeWidth="1.8"
            />
            <text
              x={cx}
              y="124"
              textAnchor="middle"
              fill="rgba(148, 163, 184, 0.85)"
              fontSize="11"
              fontFamily="Inter, sans-serif"
            >
              {note.replace(/[0-9]/g, '')}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
