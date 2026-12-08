import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './apkTheme.css';
import ApkApp from './ApkApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ApkApp />
  </StrictMode>
);
