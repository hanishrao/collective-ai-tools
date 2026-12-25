import type { ReactNode } from 'react';
import { LocaleProvider, type LocaleCode } from './lib/i18n';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from './context/AuthContext';
import { FavoritesProvider } from './context/FavoritesContext';
import {
  PublicDataContext,
  type PublicData,
} from './context/PublicDataContext';

export function AppProviders({
  children,
  snapshot,
  locale = 'en',
}: {
  children: ReactNode;
  snapshot: { path: string; data: PublicData } | null;
  locale?: LocaleCode;
}) {
  return (
    <LocaleProvider locale={locale}>
    <PublicDataContext.Provider value={snapshot}>
      <GoogleOAuthProvider
        clientId={
          import.meta.env.VITE_GOOGLE_CLIENT_ID || 'your-google-client-id'
        }
      >
        <AuthProvider>
          <FavoritesProvider>{children}</FavoritesProvider>
        </AuthProvider>
      </GoogleOAuthProvider>
    </PublicDataContext.Provider>
    </LocaleProvider>
  );
}
