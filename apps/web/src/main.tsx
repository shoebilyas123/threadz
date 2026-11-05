import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './globals/shell/app';
import './globals/styles/theme.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root is missing');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
