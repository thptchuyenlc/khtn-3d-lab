import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Recover cleanly from stale hashed chunk URLs after a new Vercel deployment
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  const guardKey = 'khoahoc3d_chunk_reload_at';
  const lastReload = Number(sessionStorage.getItem(guardKey) || '0');
  if (Date.now() - lastReload > 15_000) {
    sessionStorage.setItem(guardKey, String(Date.now()));
    window.location.reload();
  }
});

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
