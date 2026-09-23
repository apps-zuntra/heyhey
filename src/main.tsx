import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { initStore } from './lib/store';
import './index.css';

// Initialize pre-seeded stores and mock database
initStore();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
