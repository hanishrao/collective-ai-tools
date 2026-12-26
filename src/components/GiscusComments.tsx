/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import { useEffect, useRef } from 'react';

// Blog comments powered by giscus (GitHub Discussions). Public config only:
// repo + repoId are known; the Discussion category ID is set via Vercel env
// (VITE_GISCUS_CATEGORY_ID, optionally VITE_GISCUS_REPO_ID /
// VITE_GISCUS_CATEGORY). Until it is set this renders nothing, so the blog
// never shows a broken widget. Setup steps: docs/blog-comments.md.
const REPO = 'hanishrao/collective-ai-tools';
const REPO_ID = import.meta.env.VITE_GISCUS_REPO_ID || 'R_kgDOKcVlZA';
const CATEGORY = import.meta.env.VITE_GISCUS_CATEGORY || 'Blog';
const CATEGORY_ID = import.meta.env.VITE_GISCUS_CATEGORY_ID;

function siteTheme(): 'light' | 'dark' {
  return document.body.dataset.theme === 'dark' ? 'dark' : 'light';
}

export default function GiscusComments() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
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
  }, []);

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
      {/* Reserved height so the lazy widget does not shift the page. */}
      <div ref={containerRef} className='giscus mt-5 min-h-[280px]' />
    </section>
  );
}
