/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, ChevronDown, Coffee, Github, LogOut, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '../context/AuthContext';
import { LanguagePicker, useLocale } from '../lib/i18n';
// @ts-ignore shared plain-JS module
import { translateCategory } from '../../ssr/i18n.mjs';

interface NavigationProps {
  currentPath: string;
}

const PRIMARY = [
  { path: '/tools', labelKey: 'tools' },
  { path: '/mcp-catalog', labelKey: 'mcpServers' },
  { path: '/leaderboard', labelKey: 'leaderboard' },
];

const CATEGORIES = [
  'Developer Tools',
  'Image Generator',
  'Video',
  'Writing',
  'Marketing',
  'Productivity',
  'Finance',
  'Education',
];

const MORE = [
  { path: '/skills', labelKey: 'skills', descriptionKey: 'skillsDesc' },
  { path: '/prompts', labelKey: 'promptsLibrary', descriptionKey: 'promptsDesc' },
  { path: '/trending', labelKey: 'trending', descriptionKey: 'trendingDesc' },
  { path: '/blog', labelKey: 'blog', descriptionKey: 'blogDesc' },
  { path: '/sponsor', labelKey: 'sponsor', descriptionKey: 'sponsorDesc' },
];

const ALL_LINKS = [
  { path: '/', labelKey: 'home' },
  ...PRIMARY,
  ...MORE,
];

function Logo() {
  return (
    <span className="flex items-center gap-2 sm:gap-2.5">
      <span className="flex h-8 w-8 items-center sm:h-9 sm:w-9 justify-center overflow-hidden rounded-[5px] bg-zinc-950 shadow-[2px_2px_0_#ffb020] dark:bg-amber-400">
        <img src="/favicon-v2.svg" alt="" width={36} height={36} className="h-full w-full object-cover [image-rendering:pixelated]" />
      </span>
      <span className="leading-none">
        <span className="block whitespace-nowrap text-[13px] font-black tracking-tight sm:text-[15px] text-zinc-950 dark:text-zinc-50">Collective AI</span>
        <span className="mt-0.5 block font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-amber-700 dark:text-amber-300">Tools</span>
      </span>
    </span>
  );
}

const Navigation: React.FC<NavigationProps> = ({ currentPath }) => {
  const { user, logout } = useAuth();
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'categories' | 'more' | null>(null);
  const [prevPath, setPrevPath] = useState(currentPath);
  const headerRef = useRef<HTMLElement>(null);

  if (currentPath !== prevPath) {
    setPrevPath(currentPath);
    setIsMobileMenuOpen(false);
    setOpenMenu(null);
  }

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (currentPath !== '/') navigate('/');
        window.setTimeout(() => {
          document.querySelector<HTMLInputElement>('[data-global-search]')?.focus();
        }, currentPath === '/' ? 0 : 80);
      }
      if (event.key === 'Escape') {
        setOpenMenu(null);
        setIsMobileMenuOpen(false);
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [currentPath, navigate]);

  const toggleTheme = () => {
    const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
    document.body.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Theme still applies for this session when storage is blocked.
    }
  };

  const navLinkClass = (path: string) =>
    cn(
      'whitespace-nowrap rounded-md px-2 py-2 text-[13px] font-semibold transition-colors xl:px-3 xl:text-sm',
      currentPath === path
        ? 'bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950'
        : 'text-zinc-700 hover:bg-black/5 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/8 dark:hover:text-zinc-50',
    );

  return (
    <header ref={headerRef} className="sticky top-0 z-50 w-full border-b border-black/10 bg-[#fbf8ef]/95 backdrop-blur dark:border-white/10 dark:bg-[#100e0a]/95">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-1.5 px-3 sm:gap-2 sm:px-6 lg:px-6">
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(true)}
          className="-ml-1.5 rounded-md p-1.5 text-zinc-700 hover:bg-black/5 dark:text-zinc-200 dark:hover:bg-white/8 lg:hidden"
          aria-label={t('openMenu')}
        >
          <Menu className="h-6 w-6" />
        </button>

        <Link to="/" aria-label="Collective AI Tools home" className="shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-amber-500">
          <Logo />
        </Link>

        <nav aria-label={t('menu')} className="ml-2 hidden shrink-0 items-center gap-0.5 lg:flex">
          {PRIMARY.map((item) => (
            <Link key={item.path} to={item.path} aria-current={currentPath === item.path ? 'page' : undefined} className={navLinkClass(item.path)}>
              {t(item.labelKey)}
            </Link>
          ))}

          <div className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={openMenu === 'categories'}
              onClick={() => setOpenMenu(openMenu === 'categories' ? null : 'categories')}
              className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-md px-2 py-2 text-[13px] font-semibold xl:px-3 xl:text-sm text-zinc-700 hover:bg-black/5 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/8 dark:hover:text-zinc-50"
            >
              {t('categories')} <ChevronDown aria-hidden="true" className="h-4 w-4" />
            </button>
            {openMenu === 'categories' && (
              <div role="menu" className="absolute left-0 top-full mt-2 w-60 rounded-xl border border-black/10 bg-white p-2 shadow-[4px_4px_0_rgb(255_176_32/0.45)] dark:border-white/10 dark:bg-[#1a1711]">
                {CATEGORIES.map((category) => (
                  <Link
                    key={category}
                    role="menuitem"
                    to={`/tools?category=${encodeURIComponent(category)}`}
                    className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-amber-50 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50"
                  >
                    {translateCategory(locale, category)}
                  </Link>
                ))}
                <Link role="menuitem" to="/tools" className="mt-1 block rounded-md border-t border-black/8 px-3 py-2 text-sm font-bold text-amber-700 dark:border-white/10 dark:text-amber-300">
                  {t('allCategories')} →
                </Link>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={openMenu === 'more'}
              onClick={() => setOpenMenu(openMenu === 'more' ? null : 'more')}
              className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-md px-2 py-2 text-[13px] font-semibold xl:px-3 xl:text-sm text-zinc-700 hover:bg-black/5 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/8 dark:hover:text-zinc-50"
            >
              {t('more')} <ChevronDown aria-hidden="true" className="h-4 w-4" />
            </button>
            {openMenu === 'more' && (
              <div role="menu" className="absolute left-0 top-full mt-2 w-72 rounded-xl border border-black/10 bg-white p-2 shadow-[4px_4px_0_rgb(255_176_32/0.45)] dark:border-white/10 dark:bg-[#1a1711]">
                {MORE.map((item) => (
                  <Link key={item.path} role="menuitem" to={item.path} className="block rounded-md px-3 py-2 hover:bg-amber-50 dark:hover:bg-amber-400/10">
                    <span className="block text-sm font-bold text-zinc-900 dark:text-zinc-50">{t(item.labelKey)}</span>
                    <span className="block text-xs text-zinc-500 dark:text-zinc-400">{t(item.descriptionKey)}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              if (currentPath !== '/') navigate('/');
              window.setTimeout(() => document.querySelector<HTMLInputElement>('[data-global-search]')?.focus(), currentPath === '/' ? 0 : 80);
            }}
            className="hidden items-center gap-2 rounded-md border border-black/10 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-500 hover:border-amber-500/60 dark:border-white/10 dark:bg-[#1a1711] dark:text-zinc-400 xl:inline-flex"
            aria-label={`${t('search')} (Control K)`}
          >
            <Search aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /> <span className="whitespace-nowrap">Ctrl K</span>
          </button>
          <Link to="/?saved=1" className="hidden items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-2 text-sm font-semibold text-zinc-700 hover:bg-black/5 dark:text-zinc-200 dark:hover:bg-white/8 sm:inline-flex" aria-label={t('saved')}>
            <Bookmark aria-hidden="true" className="h-4 w-4 shrink-0" /> <span className="hidden xl:inline">{t('saved')}</span>
          </Link>
          <LanguagePicker compact />
          <Link
            to={user ? '/submit' : '/login'}
            state={!user ? { from: '/submit' } : undefined}
            className="whitespace-nowrap rounded-md bg-zinc-950 px-2 py-2 text-[11px] font-bold text-amber-300 shadow-[2px_2px_0_#ffb020] transition-transform hover:-translate-y-px dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)] sm:px-4 sm:text-sm"
          >
            {t('submitTool')}
          </Link>
          <button type="button" onClick={toggleTheme} className="-mr-1 rounded-md p-1.5 text-zinc-600 hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/8 sm:mr-0 sm:p-2" aria-label={t('toggleTheme')} title={t('toggleTheme')}>
            <Sun aria-hidden="true" className="h-5 w-5 dark:hidden" />
            <Moon aria-hidden="true" className="hidden h-5 w-5 dark:block" />
          </button>

          {user && (
            <div className="hidden shrink-0 items-center gap-1.5 border-l border-black/10 pl-2 dark:border-white/10 md:flex">
              <Link to="/dashboard" className="whitespace-nowrap text-[13px] font-semibold xl:text-sm text-amber-700 dark:text-amber-300">{t('dashboard')}</Link>
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="h-8 w-8 shrink-0 rounded-full border border-black/10 object-cover dark:border-white/10" title={user.name} />
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 font-bold text-amber-800 dark:bg-amber-400/15 dark:text-amber-200" title={user.name}>
                  {user.name.charAt(0).toUpperCase()}
                </span>
              )}
              {user.role === 'admin' && <Link to="/admin" className="whitespace-nowrap text-xs font-bold text-amber-700 dark:text-amber-300">Admin</Link>}
              {user.role === 'maintainer' && <Link to="/admin/submissions" className="whitespace-nowrap text-xs font-bold text-amber-700 dark:text-amber-300">Submissions</Link>}
              <button type="button" onClick={() => void logout().catch(() => undefined)} className="p-1.5 text-zinc-500 hover:text-red-600" title={t('logOut')} aria-label={t('logOut')}>
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {isMobileMenuOpen &&
        createPortal(
          <>
            <div className="fixed inset-0 z-[60] bg-black/55" onClick={() => setIsMobileMenuOpen(false)} />
            <div className="fixed left-0 top-0 z-[70] h-full w-[300px] overflow-y-auto border-r border-black/10 bg-[#fbf8ef] shadow-2xl dark:border-white/10 dark:bg-[#100e0a]">
              <div className="flex min-h-full flex-col p-4">
                <div className="mb-6 flex items-center justify-between">
                  <Link to="/" onClick={() => setIsMobileMenuOpen(false)} aria-label="Collective AI Tools home">
                    <Logo />
                  </Link>
                  <button type="button" onClick={() => setIsMobileMenuOpen(false)} className="rounded-md p-2 text-zinc-600 hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/8" aria-label={t('closeMenu')}>
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <Link
                  to={user ? '/submit' : '/login'}
                  state={!user ? { from: '/submit' } : undefined}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="mb-6 flex items-center justify-center rounded-lg bg-zinc-950 p-3 font-bold text-amber-300 shadow-[3px_3px_0_#ffb020] dark:bg-amber-400 dark:text-zinc-950"
                >
                  {t('submitTool')}
                </Link>
                <nav aria-label={t('menu')} className="flex-1 space-y-1">
                  <p className="pixel-label mb-2 pl-3 text-[11px] font-black text-zinc-400">{t('menu')}</p>
                  {ALL_LINKS.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setIsMobileMenuOpen(false)}
                      aria-current={currentPath === item.path ? 'page' : undefined}
                      className={cn(
                        'flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-semibold',
                        currentPath === item.path ? 'bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950' : 'text-zinc-700 hover:bg-black/5 dark:text-zinc-200 dark:hover:bg-white/8',
                      )}
                    >
                      {t(item.labelKey)}
                      {currentPath === item.path && <span className="h-1.5 w-1.5 rounded-full bg-amber-400 dark:bg-zinc-950" />}
                    </Link>
                  ))}
                  <p className="pixel-label mb-2 mt-6 pl-3 text-[11px] font-black text-zinc-400">{t('categories')}</p>
                  {CATEGORIES.map((category) => (
                    <Link key={category} to={`/tools?category=${encodeURIComponent(category)}`} onClick={() => setIsMobileMenuOpen(false)} className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-black/5 dark:text-zinc-200 dark:hover:bg-white/8">
                      {translateCategory(locale, category)}
                    </Link>
                  ))}
                </nav>
                <div className="space-y-4 border-t border-black/10 pt-5 dark:border-white/10">
                  <LanguagePicker compact />
                  <div className="grid grid-cols-2 gap-2">
                    <a href="https://github.com/hanishrao/collective-ai-tools" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-md bg-black/5 p-2 text-xs font-bold text-zinc-700 dark:bg-white/8 dark:text-zinc-200">
                      <Github className="h-4 w-4" /> {t('contribute')}
                    </a>
                    <a href="https://ko-fi.com/hanish" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-md bg-black/5 p-2 text-xs font-bold text-zinc-700 dark:bg-white/8 dark:text-zinc-200">
                      <Coffee className="h-4 w-4" /> {t('donate')}
                    </a>
                  </div>
                  {user ? (
                    <div className="flex items-center justify-between rounded-lg bg-black/5 p-3 dark:bg-white/8">
                      <div>
                        <p className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{user.name}</p>
                        <Link to="/dashboard" onClick={() => setIsMobileMenuOpen(false)} className="block text-sm font-semibold text-amber-700 dark:text-amber-300">{t('myDashboard')}</Link>
                        {user.role === 'admin' && <Link to="/admin" onClick={() => setIsMobileMenuOpen(false)} className="block text-sm font-semibold text-amber-700 dark:text-amber-300">Admin</Link>}
                        {user.role === 'maintainer' && <Link to="/admin/submissions" onClick={() => setIsMobileMenuOpen(false)} className="block text-sm font-semibold text-amber-700 dark:text-amber-300">Submissions</Link>}
                      </div>
                      <button type="button" onClick={() => void logout().catch(() => undefined)} className="p-2 text-zinc-500 hover:text-red-600" aria-label={t('logOut')}>
                        <LogOut className="h-5 w-5" />
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Link to="/login" onClick={() => setIsMobileMenuOpen(false)} className="rounded-md bg-black/5 p-2.5 text-center text-sm font-bold text-zinc-800 dark:bg-white/8 dark:text-zinc-100">{t('logIn')}</Link>
                      <Link to="/register" onClick={() => setIsMobileMenuOpen(false)} className="rounded-md bg-zinc-950 p-2.5 text-center text-sm font-bold text-amber-300 dark:bg-amber-400 dark:text-zinc-950">{t('signUp')}</Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>,
          document.body,
        )}
    </header>
  );
};

export default Navigation;
