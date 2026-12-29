import React, { useEffect, useState } from 'react';
import { sanctuaryBridge } from '../lib/bridge';
import { buildLiveSnapshot, createInitialPresentationState } from '../state/presentationReducer';
import { LiveOutputSnapshot, OutputRole } from '../types/presentation';
import { OutputStage } from './OutputStage';

interface OutputWindowAppProps {
  role: OutputRole;
}

export const OutputWindowApp: React.FC<OutputWindowAppProps> = ({ role }) => {
  const [snapshot, setSnapshot] = useState<LiveOutputSnapshot>(() =>
    buildLiveSnapshot(createInitialPresentationState())
  );

  useEffect(() => {
    document.title =
      role === 'tv' ? 'Sanctuary — TV (Congregation)' : 'Sanctuary — Monitor (Choir)';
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

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      let enabled = true;
      let presentKey = 'P';
      try {
        const raw = localStorage.getItem('sanctuary:shortcuts-v1');
        if (raw) {
          const parsed = JSON.parse(raw) as { enabled?: boolean; present?: string };
          if (typeof parsed.enabled === 'boolean') enabled = parsed.enabled;
          if (typeof parsed.present === 'string' && parsed.present.trim()) {
            presentKey = parsed.present.trim();
          }
        }
      } catch {
        // Ignore storage errors
      }
      if (enabled && e.key.toUpperCase() === presentKey.toUpperCase()) {
        e.preventDefault();
        void sanctuaryBridge.setOutputsLive(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      mounted = false;
      document.body.classList.remove('output-body');
      window.removeEventListener('keydown', handleKeyDown);
      unsubscribe();
    };
  }, [role]);

  return (
    <div className="output-fullscreen-root">
      <div className="output-aspect-box">
        <OutputStage role={role} snapshot={snapshot} />
      </div>
    </div>
  );
};
