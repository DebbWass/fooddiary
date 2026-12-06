import { render } from 'preact';
import { App } from './app';
import './styles/app.css';

render(<App />, document.getElementById('app')!);

// Offline support (NFR-004). Only in production builds, so development is never served stale files.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}
