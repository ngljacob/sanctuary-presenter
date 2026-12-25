import React, { useEffect, useState } from 'react';
import { LowerThirdWindowApp } from './components/LowerThirdWindowApp';
import { OperatorConsole } from './components/OperatorConsole';
import { OutputWindowApp } from './components/OutputWindowApp';

function getHashRoute(): string {
  return window.location.hash.replace(/^#/, '');
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<string>(() => getHashRoute());

  useEffect(() => {
    const onHashChange = () => setRoute(getHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (route === '/output/tv') {
    return <OutputWindowApp role="tv" />;
  }

  if (route === '/output/monitor') {
    return <OutputWindowApp role="monitor" />;
  }

  if (route.startsWith('/output/lower-third')) {
    return <LowerThirdWindowApp />;
  }

  return <OperatorConsole />;
};

export default App;
