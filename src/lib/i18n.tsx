import { createContext, useContext, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { LOCALES, localizePath, t as translate } from '../../ssr/i18n.mjs';

export type LocaleCode = 'en' | 'es' | 'hi' | 'zh' | 'ja';
export const STORAGE_KEY = 'collective-locale';

const LocaleContext = createContext<LocaleCode>('en');

export function LocaleProvider({ locale, children }: { locale: LocaleCode; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const locale = useContext(LocaleContext);
  return {
    locale,
    t: (key: string, vars?: Record<string, string>) => translate(locale, key, vars) as string,
  };
}

export { LOCALES, localizePath };

export function LanguagePicker({ compact = false }: { compact?: boolean }) {
  const { locale, t } = useLocale();
  const location = useLocation();
  return (
    <label className="inline-flex items-center gap-1.5">
      <span className={compact ? 'sr-only' : 'text-xs font-bold text-zinc-400'}>{t('language')}</span>
      <select
        aria-label={t('language')}
        value={locale}
        onChange={event => {
          const next = event.target.value as LocaleCode;
          try { localStorage.setItem(STORAGE_KEY, next); } catch { /* storage blocked */ }
          const target = localizePath(next, `${location.pathname}${location.search}${location.hash}`) as string;
          window.location.assign(target);
        }}
        className={
          compact
            ? 'h-9 w-[50px] shrink-0 rounded-md border border-black/10 bg-white px-1 text-[11px] sm:w-[76px] sm:px-1.5 sm:text-xs font-bold text-zinc-700 dark:border-white/10 dark:bg-[#1a1711] dark:text-zinc-200'
            : 'rounded-md border border-white/15 bg-zinc-900 px-2 py-1.5 text-sm font-semibold text-zinc-100'
        }
      >
        {(LOCALES as Array<{ code: string; label: string; short: string }>).map(item => (
          <option key={item.code} value={item.code}>
            {compact ? item.short : item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
