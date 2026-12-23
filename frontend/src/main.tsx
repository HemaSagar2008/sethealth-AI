import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/design-system.css';
import { LanguageProvider } from './lib/i18n.tsx';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>
);
