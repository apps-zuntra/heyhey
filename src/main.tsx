import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { initStore } from './lib/store';
import { startLeadSync } from './lib/lead-sync';
import './index.css';

// Initialize empty local storage and remove legacy sample records
initStore();

startLeadSync();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js'); });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
