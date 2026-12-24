import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { FeelCard } from './components/FeelCard';
import { GoalToast } from './components/Today';
import './styles.css';
import './looks.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <GoalToast />
    <FeelCard />
  </StrictMode>,
);

// Offline and home-screen install, where the app has an address of its own
// (not inside the one-file build, which has no files beside it to keep).
if (import.meta.env.MODE !== 'single' && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        const urls = [location.href, ...performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin))];
        reg.active?.postMessage({ type: 'keep', urls });
      })
      .catch(() => undefined);
  });
}
