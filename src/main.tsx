import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { initStore } from './lib/store';
import './index.css';

// Initialize empty local storage and remove legacy sample records
initStore();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
