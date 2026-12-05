import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/outfit';
import '@fontsource-variable/orbitron';
import '@fontsource/cinzel/700.css';
import '@fontsource/cinzel/900.css';
import './index.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

// Development-only hook used by the automated end-to-end test (never in production builds).
if (import.meta.env.DEV) {
  void Promise.all([import('./state/store'), import('./engine/features'), import('./machines/math'), import('./engine/rng')]).then(([store, features, math, rng]) => {
    (window as unknown as Record<string, unknown>).__LD__ = { useGame: store.useGame, setRng: store.setRng, features, math, rng };
  });
}
