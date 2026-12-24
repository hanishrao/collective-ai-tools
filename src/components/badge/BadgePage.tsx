import { useEffect, useState } from 'react';
import { fetchAITools, fetchFilters, fetchMCPServers, type FilterOption } from '@/lib/api';
import type { BadgeKind } from '@/lib/badge';
import SEO from '../SEO';
import { BadgeEmbed, WidgetEmbed } from './BadgeEmbed';

type Pick = { kind: BadgeKind; id: string; name: string; meta: string };
const card = 'rounded-lg border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-[#14120e] sm:p-6';

export default function BadgePage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Pick[]>([]);
  const [selected, setSelected] = useState<Pick | null>(null);
  const [categories, setCategories] = useState<FilterOption[]>([]);
  const [category, setCategory] = useState('developer-tools');
  const [status, setStatus] = useState('');

  useEffect(() => {
    fetchFilters()
      .then(f => setCategories(f.categories || []))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setStatus('Searching…');
      try {
        const [tools, mcp] = await Promise.all([
          fetchAITools({ search: query.trim(), limit: 6 }).catch(() => null),
          fetchMCPServers({ search: query.trim(), limit: 6 }).catch(() => null),
        ]);
        setResults([
          ...(tools?.data || []).map(t => ({
            kind: 'tool' as const,
            id: t._id,
            name: t.name,
            meta: `Tool · ${t.pricing?.map(p => p.name).join(', ') || 'Listed'}`,
          })),
          ...(mcp?.data || []).map(s => ({
            kind: 'mcp' as const,
            id: s.id,
            name: s.name,
            meta: `MCP · ${s.stars ? `★ ${s.stars}` : s.author}`,
          })),
        ]);
        setStatus('');
      } catch {
        setStatus('Search unavailable right now.');
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <>
      <SEO
        title='Get your badge | Collective AI Tools'
        description='Claim a Featured on Collective AI Tools badge for your tool or MCP server. Dark and light badges, HTML and Markdown embeds, plus a Top Tools widget for blogs.'
        url='https://collectiveai.tools/badge'
      />
      <section className='mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14'>
        <p className='pixel-label text-[11px] font-black text-amber-700 dark:text-amber-300'>For makers</p>
        <h1 className='mt-2 text-4xl font-black tracking-tight'>Get your badge</h1>
        <p className='mt-3 max-w-2xl text-zinc-600 dark:text-zinc-300'>
          Listed here? Put the cat on your site or README. The badge updates with your real pricing and leaderboard rank — no pay-to-rank, ever.
        </p>

        <div className={`${card} mt-8 space-y-4`}>
          <h2 className='text-xl font-bold'>1. Find your listing</h2>
          <label className='block text-sm font-semibold' htmlFor='badge-search'>Search tools and MCP servers</label>
          <input
            id='badge-search'
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder='Start typing your tool name…'
            className='w-full rounded-md border border-black/15 bg-[#fbf8ef] px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-amber-500 dark:border-white/15 dark:bg-[#100e0a]'
          />
          <p role='status' className='text-sm text-zinc-500'>{status}</p>
          {results.length > 0 && (
            <ul className='divide-y divide-black/10 dark:divide-white/10'>
              {results.map(r => (
                <li key={`${r.kind}-${r.id}`}>
                  <button
                    type='button'
                    onClick={() => setSelected(r)}
                    className='flex w-full items-center justify-between gap-3 py-3 text-left font-semibold hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-amber-500 dark:hover:text-amber-300'
                  >
                    <span>{r.name}</span>
                    <span className='font-mono text-xs text-zinc-500'>{r.meta}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {selected && (
            <>
              <h3 className='pt-2 text-lg font-bold'>2. Copy your {selected.name} badge</h3>
              <BadgeEmbed kind={selected.kind} id={selected.id} name={selected.name} />
            </>
          )}
        </div>

        <div className='mt-6 grid gap-6 lg:grid-cols-2'>
          <div className={`${card} space-y-4`}>
            <h2 className='text-xl font-bold'>Category badge</h2>
            <label className='block text-sm font-semibold' htmlFor='badge-category'>Category</label>
            <select
              id='badge-category'
              value={category}
              onChange={e => setCategory(e.target.value)}
              className='w-full rounded-md border border-black/15 bg-[#fbf8ef] px-3 py-2.5 dark:border-white/15 dark:bg-[#100e0a]'
            >
              {(categories.length ? categories : [{ _id: 'dev', name: 'Developer Tools', slug: 'developer-tools' }]).map(c => (
                <option key={c._id} value={c.slug}>{c.name}</option>
              ))}
            </select>
            <BadgeEmbed kind='category' id={category} />
          </div>
          <div className={`${card} space-y-4`}>
            <h2 className='text-xl font-bold'>Top Tools widget for blogs</h2>
            <p className='text-sm text-zinc-600 dark:text-zinc-300'>A live top-5 leaderboard your readers can click through. Paste it in a sidebar or post.</p>
            <WidgetEmbed />
          </div>
        </div>
      </section>
    </>
  );
}
