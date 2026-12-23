import React, { useEffect, useRef, useState } from 'react';
import {
  dismissInstall,
  installDismissed,
  isIosSafari,
  isStandalone,
  type BeforeInstallPromptEvent,
} from '../../lib/pwa';
import CatLoading from './CatLoading';

type Mode = 'hidden' | 'install' | 'ios' | 'update';

/** Install prompt (dismissible), iOS hint, SW update prompt, standalone splash. */
const PwaManager: React.FC = () => {
  const [mode, setMode] = useState<Mode>('hidden');
  const [splash, setSplash] = useState(false);
  const deferred = useRef<BeforeInstallPromptEvent | null>(null);
  const waiting = useRef<ServiceWorker | null>(null);

  useEffect(() => {
    if (isStandalone()) {
      setSplash(true);
      const t = setTimeout(() => setSplash(false), 900);
      return () => clearTimeout(t);
    }
    if (installDismissed()) return;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      deferred.current = e as BeforeInstallPromptEvent;
      setTimeout(() => setMode((m) => (m === 'hidden' ? 'install' : m)), 2500);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    let iosTimer: ReturnType<typeof setTimeout> | undefined;
    if (isIosSafari()) iosTimer = setTimeout(() => setMode((m) => (m === 'hidden' ? 'ios' : m)), 2500);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      if (iosTimer) clearTimeout(iosTimer);
    };
  }, []);

  useEffect(() => {
    const onUpdate = (e: Event) => {
      waiting.current = (e as CustomEvent<{ worker: ServiceWorker }>).detail.worker;
      setMode('update');
    };
    window.addEventListener('pwa:update-available', onUpdate);
    return () => window.removeEventListener('pwa:update-available', onUpdate);
  }, []);

  const close = () => {
    dismissInstall();
    setMode('hidden');
  };

  const install = async () => {
    const prompt = deferred.current;
    setMode('hidden');
    if (!prompt) return;
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === 'dismissed') dismissInstall();
    deferred.current = null;
  };

  const refresh = () => {
    waiting.current?.postMessage({ type: 'SKIP_WAITING' });
    navigator.serviceWorker?.addEventListener('controllerchange', () => window.location.reload(), {
      once: true,
    });
    setMode('hidden');
  };

  return (
    <>
      {splash && (
        <div
          className="fixed inset-0 z-[90] grid place-items-center bg-[#100e0a] transition-opacity duration-300"
          aria-hidden="true"
          data-testid="pwa-splash"
        >
          <CatLoading label="Collective AI Tools" size={180} />
        </div>
      )}
      {mode !== 'hidden' && (
        <div
          className="fixed inset-x-3 bottom-3 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-xl border-2 border-amber-400 bg-zinc-950 p-3 text-zinc-50 shadow-[4px_4px_0_#ffb020] sm:inset-x-auto sm:right-5 sm:bottom-5"
          role="dialog"
          aria-label={mode === 'update' ? 'Update available' : 'Install Collective AI Tools'}
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          <img src="/icons/cat-any-v2.svg" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-[10px]" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-black">
              {mode === 'update' ? 'New version ready' : 'Install Collective AI Tools'}
            </p>
            <p className="text-xs leading-snug text-zinc-400">
              {mode === 'update'
                ? 'Refresh to get the latest index.'
                : mode === 'ios'
                  ? 'Tap Share, then “Add to Home Screen”.'
                  : 'Tools, MCP servers and prompts — one tap away, works offline.'}
            </p>
          </div>
          {mode !== 'ios' && (
            <button
              type="button"
              onClick={mode === 'update' ? refresh : install}
              className="shrink-0 rounded-md bg-amber-400 px-3 py-2 text-sm font-black text-zinc-950 hover:bg-amber-300"
            >
              {mode === 'update' ? 'Refresh' : 'Install'}
            </button>
          )}
          <button
            type="button"
            onClick={close}
            aria-label="Dismiss"
            className="shrink-0 rounded-md px-2 py-2 text-zinc-400 hover:text-zinc-50"
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
};

export default PwaManager;
