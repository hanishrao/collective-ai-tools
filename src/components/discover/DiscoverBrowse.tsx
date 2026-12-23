import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { DiscoverCard } from './DiscoverCard';
import { SOURCES, adaptTool, adaptMcp, adaptPrompt, adaptSkill, adaptRepo, type SortKey } from './sources';
import { usePublicData } from '@/context/PublicDataContext';
import type { DiscoverItem, DiscoverType } from './types';
import { useAllFavorites } from '@/hooks/useFavorites';

type Filter = DiscoverType;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'tool', label: 'Tools' },
  { key: 'mcp', label: 'MCP' },
  { key: 'prompt', label: 'Prompts' },
  { key: 'skill', label: 'Skills' },
  { key: 'repo', label: 'Repos' },
  { key: 'model', label: 'Models' },
  { key: 'dataset', label: 'Datasets' },
];

const TABS: { key: SortKey; label: string }[] = [
  { key: 'newest', label: 'Latest' },
  { key: 'popular', label: 'Popular' },
];

const FEED_LIMIT = 20;

function Skeletons({ count }: { count: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="h-[76px] animate-pulse border-b border-black/5 bg-black/[0.03] dark:border-white/5 dark:bg-white/[0.04]" />
      ))}
    </div>
  );
}

export function DiscoverBrowse({ showFavorites }: { showFavorites?: boolean }) {
  const tools = usePublicData<{ data: Parameters<typeof adaptTool>[0][]; pagination?: { total: number } }>('/api/ai-tools?limit=12&sort=popular');
  const mcp = usePublicData<{ data: Parameters<typeof adaptMcp>[0][]; pagination?: { total: number } }>('/api/mcp?limit=12&sort=popular');
  const prompts = usePublicData<{ prompts: Parameters<typeof adaptPrompt>[0][]; total?: number }>('/api/prompts?limit=12&sort=rating');
  const skills = usePublicData<{ data: Parameters<typeof adaptSkill>[0][] }>('/api/skills');
  const repos = usePublicData<{ data: Parameters<typeof adaptRepo>[0][] }>('/api/trending-repos');
  const [groups, setGroups] = useState<Partial<Record<DiscoverType, DiscoverItem[]>>>(() =>
    tools
      ? {
          tool: tools.data.map(adaptTool),
          mcp: (mcp?.data ?? []).map(adaptMcp),
          prompt: (prompts?.prompts ?? []).map(adaptPrompt),
          skill: (skills?.data ?? []).slice(0, 12).map(adaptSkill),
          repo: (repos?.data ?? []).slice(0, 12).map(adaptRepo),
        }
      : {},
  );
  const [totals, setTotals] = useState<Partial<Record<DiscoverType, number>>>(() =>
    tools
      ? {
          tool: tools.pagination?.total ?? tools.data.length,
          mcp: mcp?.pagination?.total ?? mcp?.data.length ?? 0,
          prompt: prompts?.total ?? prompts?.prompts.length ?? 0,
          skill: skills?.data.length ?? 0,
          repo: repos?.data.length ?? 0,
        }
      : {},
  );
  const [filter, setFilter] = useState<Filter>('tool');
  const [sort, setSort] = useState<SortKey>('newest');
  const { isFavoriteAny } = useAllFavorites();

  const requestedLazy = useRef(new Set<DiscoverType>());
  const loadSource = useCallback((source: (typeof SOURCES)[number], sortKey: SortKey, signal: AbortSignal, isCancelled: () => boolean) => {
    source
      .browseItems(signal, sortKey)
      .then(({ items, total }) => {
        if (isCancelled()) return;
        setGroups((prev) => ({ ...prev, [source.type]: items }));
        setTotals((prev) => ({ ...prev, [source.type]: total }));
      })
      .catch(() => {
        requestedLazy.current.delete(source.type);
        if (isCancelled()) return;
        setGroups((prev) => ({ ...prev, [source.type]: prev[source.type] ?? [] }));
        setTotals((prev) => ({ ...prev, [source.type]: prev[source.type] ?? 0 }));
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    SOURCES.filter((source) => !source.lazy).forEach((source) =>
      loadSource(source, sort, controller.signal, () => cancelled),
    );
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [sort, loadSource]);

  // External CDN collections (HF Models/Datasets) load only when selected.
  useEffect(() => {
    const source = SOURCES.find((item) => item.lazy && item.type === filter);
    if (!source || requestedLazy.current.has(source.type)) return;
    requestedLazy.current.add(source.type);
    const controller = new AbortController();
    let cancelled = false;
    loadSource(source, sort, controller.signal, () => cancelled);
    return () => {
      cancelled = true;
      controller.abort();
    };
    // sort intentionally excluded: HF rank order does not change with feed sort.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, loadSource]);

  const loadedTypes = Object.keys(groups).length;
  const initialLoading = loadedTypes === 0;
  const items = useMemo(() => {
    const list = (groups[filter] ?? []).slice(0, FEED_LIMIT);
    return showFavorites ? list.filter((item) => isFavoriteAny(item.type, item.title)) : list;
  }, [filter, groups, showFavorites, isFavoriteAny]);

  const filterLoading = !(filter in groups);
  const seeAll = SOURCES.find((source) => source.type === filter)?.seeAllHref ?? '/tools';

  return (
    <section aria-labelledby="discover-feed-title">
      <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="pixel-label text-[11px] font-black text-amber-700 dark:text-amber-300">Separate collections, no repeats</p>
          <h2 id="discover-feed-title" className="mt-1 text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
            {sort === 'newest' ? 'Latest additions' : 'Popular right now'}
          </h2>
        </div>
        <div role="tablist" aria-label="Feed order" className="inline-flex w-fit rounded-lg border border-black/10 bg-white p-1 dark:border-white/10 dark:bg-[#14120e]">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={sort === tab.key}
              onClick={() => setSort(tab.key)}
              className={cn(
                'rounded-md px-4 py-1.5 text-sm font-bold transition-colors',
                sort === tab.key ? 'bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950' : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {FILTERS.map((item) => {
          const active = filter === item.key;
          const count = totals[item.key] ?? 0;
          const showCount = item.key in groups;
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.key)}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors',
                active
                  ? 'border-zinc-950 bg-zinc-950 text-white dark:border-amber-400 dark:bg-amber-400 dark:text-zinc-950'
                  : 'border-black/10 bg-white text-zinc-600 hover:border-amber-500/50 hover:text-zinc-950 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-300 dark:hover:text-zinc-50',
              )}
            >
              {item.label}
              {showCount && <span className="font-mono text-[11px] tabular-nums opacity-65">{count.toLocaleString()}</span>}
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]">
        {items.map((item, index) => (
          <DiscoverCard
            key={`${item.type}-${item.id}`}
            item={item}
            rank={index + 1}
            showType={false}
            style={{ animationDelay: `${Math.min(index, 10) * 35}ms` }}
          />
        ))}
        {filterLoading && <Skeletons count={items.length ? 3 : 8} />}
        {!filterLoading && items.length === 0 && (
          <p className="px-4 py-16 text-center text-sm text-zinc-500 dark:text-zinc-400">Nothing to show right now. Try a search above.</p>
        )}
      </div>

      {!initialLoading && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
            {`${(totals[filter] ?? 0).toLocaleString()} ${filter === 'tool' ? 'tool' : filter} listings${filter === 'model' || filter === 'dataset' ? ' · Hugging Face trending via trending-collection' : ''}`}
          </p>
          <Link to={seeAll} className="font-bold text-amber-700 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200">
            Browse all →
          </Link>
        </div>
      )}
    </section>
  );
}
