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

    return () => {
      mounted = false;
      document.body.classList.remove('output-body');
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
