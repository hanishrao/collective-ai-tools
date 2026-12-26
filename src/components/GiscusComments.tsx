/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import { useEffect, useRef, useState } from 'react';

// Blog comments powered by giscus (GitHub Discussions). Public config only,
// hardcoded as defaults; Vercel env can override (VITE_GISCUS_CATEGORY_ID,
// VITE_GISCUS_REPO_ID, VITE_GISCUS_CATEGORY). Setup: docs/blog-comments.md.
const REPO = 'hanishrao/collective-ai-tools';
const REPO_ID = import.meta.env.VITE_GISCUS_REPO_ID || 'R_kgDOKcVlZA';
const CATEGORY = import.meta.env.VITE_GISCUS_CATEGORY || 'Blog';
const CATEGORY_ID = import.meta.env.VITE_GISCUS_CATEGORY_ID || 'DIC_kwDOKcVlZM4DOaIm';

function siteTheme(): 'light' | 'dark' {
  return document.body.dataset.theme === 'dark' ? 'dark' : 'light';
}

const CONSENT_KEY = 'giscus-consent';

export default function GiscusComments() {
  const containerRef = useRef<HTMLDivElement>(null);
  // Click-to-load: no giscus/GitHub request until the reader consents.
  const [consented, setConsented] = useState(
    () => typeof localStorage !== 'undefined' && localStorage.getItem(CONSENT_KEY) === '1',
  );

  useEffect(() => {
    if (!consented) return;
    const container = containerRef.current;
    if (!container || !CATEGORY_ID) return;

    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    Object.assign(script.dataset, {
      repo: REPO,
      repoId: REPO_ID,
      category: CATEGORY,
      categoryId: CATEGORY_ID,
      mapping: 'pathname',
      strict: '0',
      reactionsEnabled: '1',
      emitMetadata: '0',
      inputPosition: 'top',
      theme: siteTheme(),
      lang: 'en',
      loading: 'lazy',
    });
    container.replaceChildren(script);

    // Follow the site light/dark toggle without reloading the widget.
    const observer = new MutationObserver(() => {
      container
        .querySelector<HTMLIFrameElement>('iframe.giscus-frame')
        ?.contentWindow?.postMessage(
          { giscus: { setConfig: { theme: siteTheme() } } },
          'https://giscus.app',
        );
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, [consented]);

  if (!CATEGORY_ID) return null;

  return (
    <section
      aria-label='Comments'
      className='mt-14 border-t border-black/10 pt-8 dark:border-white/10'
    >
      <h2 className='text-xl font-black tracking-tight'>Comments</h2>
      <p className='mt-1.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400'>
        Sign in with GitHub to join the discussion. Comments live in the repo's GitHub
        Discussions.
      </p>
      {consented ? (
        <div ref={containerRef} className='giscus mt-5 min-h-[280px]' />
      ) : (
        <div className='mt-5 rounded-xl border border-dashed border-black/20 p-5 dark:border-white/20'>
          <p className='text-sm leading-relaxed text-zinc-600 dark:text-zinc-400'>
            Comments are powered by giscus and stored as GitHub Discussions. Nothing
            loads from giscus or GitHub until you choose to load them.
          </p>
          <button
            className='mt-3 min-h-[44px] rounded-md bg-zinc-950 px-4 py-2.5 text-sm font-bold text-amber-300 dark:bg-amber-400 dark:text-zinc-950'
            onClick={() => { localStorage.setItem(CONSENT_KEY, '1'); setConsented(true); }}
          >
            Load comments
          </button>
        </div>
      )}
    </section>
  );
}
