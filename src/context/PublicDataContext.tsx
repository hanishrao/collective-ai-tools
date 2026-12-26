import { createContext, useContext } from 'react';
import { useLocation } from 'react-router-dom';
import { useLocale } from '@/lib/i18n';
// @ts-ignore shared plain-JS module also used by SSR
import { withAiToolsLang } from '../../ssr/i18n.mjs';

export type PublicData = Record<string, unknown>;
export const PublicDataContext = createContext<{
  path: string;
  data: PublicData;
} | null>(null);

// Scope the snapshot to its original route: client navigation must not reuse
// another page's stale data. The server and first client render share this value.
export function usePublicData<T>(endpoint: string): T | undefined {
  const snapshot = useContext(PublicDataContext);
  const { pathname } = useLocation();
  const { locale } = useLocale();
  // SSR stores zh ai-tools reads under their lang=zh endpoint; look up the
  // same key so hydration reuses the Chinese descriptions.
  const key = withAiToolsLang(endpoint, locale) as string;
  return snapshot?.path === pathname
    ? (snapshot.data[key] as T | undefined)
    : undefined;
}
