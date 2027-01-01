import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { LangProvider } from '@/lib/LangContext';
import { MarketplaceProvider } from '@/lib/store';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LangProvider>
      <MarketplaceProvider>
        <App />
      </MarketplaceProvider>
    </LangProvider>
  </StrictMode>
);
