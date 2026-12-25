/**
 * Copyright (c) 2025 Hanish. All rights reserved.
 * Licensed under the MIT License.
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './app';
import { AppProviders } from './AppProviders';
import './styles/globals.css';
import { registerServiceWorker } from './lib/pwa';
// @ts-ignore shared plain-JS module also used by SSR
import { parseLocalePath, localeByCode } from '../ssr/i18n.mjs';
import { STORAGE_KEY, type LocaleCode } from './lib/i18n';

// Mocked API by default in dev, so contributors without backend access get a
// working app out of the box (see src/mocks). Opt out with VITE_USE_REAL_API=true
// in .env.local if you have a real backend running and want live data.
async function enableMocksIfNeeded() {
  if (!import.meta.env.DEV || import.meta.env.VITE_USE_REAL_API === 'true') return;
  const { worker } = await import('./mocks/browser');
  await worker.start({ onUnhandledRequest: 'bypass' });
}

async function bootstrap() {
  // Persisted language choice: only the bare English home redirects, so
  // shared English deep links keep working for returning visitors.
  const { locale } = parseLocalePath(window.location.pathname) as { locale: LocaleCode };
  if (locale === 'en' && window.location.pathname === '/') {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && saved !== 'en' && localeByCode(saved).code === saved) {
        window.location.replace(`/${saved}/${window.location.search}${window.location.hash}`);
        return;
      }
    } catch { /* storage blocked */ }
  }
  try { localStorage.setItem(STORAGE_KEY, locale); } catch { /* storage blocked */ }
  document.documentElement.lang = localeByCode(locale).htmlLang;
  await enableMocksIfNeeded();

  const container = document.getElementById('root') as HTMLElement;
  const state = document.getElementById('public-page-data');
  const snapshot = state ? JSON.parse(state.textContent || 'null') : null;
  const app = (
    <React.StrictMode>
      <BrowserRouter basename={locale === 'en' ? undefined : `/${locale}`}>
        <AppProviders snapshot={snapshot} locale={locale}><App /></AppProviders>
      </BrowserRouter>
    </React.StrictMode>
  );
  if (snapshot && container.dataset.rendered === 'react') ReactDOM.hydrateRoot(container, app);
  else ReactDOM.createRoot(container).render(app);
}

bootstrap();
registerServiceWorker();
