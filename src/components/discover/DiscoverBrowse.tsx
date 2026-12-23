import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { DiscoverCard } from './DiscoverCard';
import { SOURCES, adaptTool, adaptMcp, adaptPrompt, adaptSkill, adaptRepo, type SortKey } from './sources';
import { usePublicData } from '@/context/PublicDataContext';
import type { DiscoverItem, DiscoverType } from './types';
import { useAllFavorites } from '@/hooks/useFavorites';
import CatLoading from '@/components/pwa/CatLoading';

type Filter = 'all' | DiscoverType;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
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

const PAGE_SIZE = 20;
const ALL_PAGE_SIZE = 6; // per source, per round: 7 sources ≈ 42 mixed rows
const RENDER_CAP = 240;

interface SourceState {
  items: DiscoverItem[];
  total: number;
  page: number;
  hasMore: boolean;
  loaded: boolean;
}

const emptyState = (): SourceState => ({ items: [], total: 0, page: 0, hasMore: true, loaded: false });

/** Round-robin interleave so every collection shows in the mixed feed. */
export function interleave(groups: DiscoverItem[][]): DiscoverItem[] {
  const out: DiscoverItem[] = [];
  const seen = new Set<string>();
  const max = Math.max(0, ...groups.map((g) => g.length));
  for (let i = 0; i < max; i++) {
    for (const group of groups) {
      const item = group[i];
      if (!item) continue;
      const key = `${item.type}:${item.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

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

  // SSR snapshot seeds the first mixed screen; client fetch replaces it with
  // the chosen sort and adds Models/Datasets.
  const [state, setState] = useState<Partial<Record<DiscoverType, SourceState>>>(() =>
    tools
      ? {
          tool: { items: tools.data.map(adaptTool), total: tools.pagination?.total ?? tools.data.length, page: 1, hasMore: true, loaded: true },
          mcp: { items: (mcp?.data ?? []).map(adaptMcp), total: mcp?.pagination?.total ?? mcp?.data.length ?? 0, page: 1, hasMore: true, loaded: true },
          prompt: { items: (prompts?.prompts ?? []).map(adaptPrompt), total: prompts?.total ?? prompts?.prompts.length ?? 0, page: 1, hasMore: true, loaded: true },
          skill: { items: (skills?.data ?? []).slice(0, 12).map(adaptSkill), total: skills?.data.length ?? 0, page: 1, hasMore: (skills?.data.length ?? 0) > 12, loaded: true },
          repo: { items: (repos?.data ?? []).slice(0, 12).map(adaptRepo), total: repos?.data.length ?? 0, page: 1, hasMore: (repos?.data.length ?? 0) > 12, loaded: true },
        }
      : {},
  );
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<SortKey>('newest');
  const [loadingMore, setLoadingMore] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const { isFavoriteAny } = useAllFavorites();
  const stateRef = useRef(state);
  stateRef.current = state;
  const loadingRef = useRef(false);
  const generationRef = useRef(0);

  const fetchPage = useCallback(
    async (type: DiscoverType, page: number, limit: number, sortKey: SortKey, generation: number) => {
      const source = SOURCES.find((s) => s.type === type);
      if (!source) return;
      try {
        const { items, total, hasMore } = await source.browseItems(new AbortController().signal, sortKey, page, limit);
        if (generation !== generationRef.current) return;
        setState((prev) => {
          const existing = page === 1 ? [] : (prev[type]?.items ?? []);
          const seen = new Set(existing.map((i) => i.id));
          const fresh = items.filter((i) => !seen.has(i.id));
          return {
            ...prev,
            [type]: {
              items: [...existing, ...fresh],
              total,
              page,
              // An API that ignores `page` returns duplicates: stop there.
              hasMore: hasMore && fresh.length > 0,
              loaded: true,
            },
          };
        });
      } catch {
        if (generation !== generationRef.current) return;
        setState((prev) => ({
          ...prev,
          [type]: { ...(prev[type] ?? emptyState()), hasMore: page > 1 ? (prev[type]?.hasMore ?? false) : false, loaded: true },
        }));
      }
    },
    [],
  );

  // (Re)load first page(s) whenever sort or filter scope changes.
  useEffect(() => {
    const generation = ++generationRef.current;
    setInitialLoading(true);
    const types: DiscoverType[] =
      filter === 'all' ? SOURCES.map((s) => s.type) : [filter];
    const limit = filter === 'all' ? ALL_PAGE_SIZE : PAGE_SIZE;
    // Reset only the sources we are about to reload, keeping SSR rows visible
    // until fresh data lands (no flash of empty feed).
    Promise.all(types.map((type) => fetchPage(type, 1, limit, sort, generation))).finally(() => {
      if (generation === generationRef.current) setInitialLoading(false);
    });
  }, [filter, sort, fetchPage]);

  const activeTypes: DiscoverType[] = filter === 'all' ? SOURCES.map((s) => s.type) : [filter];
  const hasMore = activeTypes.some((type) => state[type]?.hasMore);
  const anyLoaded = activeTypes.some((type) => state[type]?.loaded);

  const loadMore = useCallback(async () => {
    if (loadingRef.current || initialLoading) return;
    const types = (filter === 'all' ? SOURCES.map((s) => s.type) : [filter]).filter(
      (type) => stateRef.current[type]?.hasMore && stateRef.current[type]?.loaded,
    );
    if (!types.length) return;
    loadingRef.current = true;
    setLoadingMore(true);
    const generation = generationRef.current;
    const limit = filter === 'all' ? ALL_PAGE_SIZE : PAGE_SIZE;
    try {
      await Promise.all(
        types.map((type) => fetchPage(type, (stateRef.current[type]?.page ?? 1) + 1, limit, sort, generation)),
      );
    } finally {
      loadingRef.current = false;
      setLoadingMore(false);
    }
  }, [filter, sort, initialLoading, fetchPage]);

  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore();
      },
      { rootMargin: '700px 0px' },
    );
    observer.observe(node);
    // Fallback for fast jumps/flings that skip past the sentinel between
    // observer samples: load when it is above the viewport too.
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        if (node.getBoundingClientRect().top < window.innerHeight + 700) void loadMore();
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [loadMore]);

  const items = useMemo(() => {
    const list =
      filter === 'all'
        ? interleave(SOURCES.map((s) => state[s.type]?.items ?? []))
        : (state[filter]?.items ?? []);
    const filtered = showFavorites ? list.filter((item) => isFavoriteAny(item.type, item.title)) : list;
    return filtered.slice(0, RENDER_CAP);
  }, [filter, state, showFavorites, isFavoriteAny]);

  const totalCount =
    filter === 'all'
      ? SOURCES.reduce((sum, s) => sum + (state[s.type]?.total ?? 0), 0)
      : (state[filter]?.total ?? 0);
  const seeAll = filter === 'all' ? '/tools' : (SOURCES.find((s) => s.type === filter)?.seeAllHref ?? '/tools');
  const exhausted = anyLoaded && !hasMore && !initialLoading;

  return (
    <section aria-labelledby="discover-feed-title">
      <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="pixel-label text-[11px] font-black text-amber-700 dark:text-amber-300">Everything, mixed together</p>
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

      <div className="sticky top-14 z-30 -mx-4 mb-3 flex gap-2 overflow-x-auto bg-[#fffaf0]/92 px-4 py-2 backdrop-blur [scrollbar-width:none] dark:bg-[#100e0a]/92 sm:mx-0 sm:flex-wrap sm:px-0">
        {FILTERS.map((item) => {
          const active = filter === item.key;
          const count = item.key === 'all' ? totalCount : (state[item.key]?.total ?? 0);
          const showCount = item.key === 'all' ? totalCount > 0 : Boolean(state[item.key]?.loaded);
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
          <div key={`${item.type}-${item.id}`} className="[content-visibility:auto] [contain-intrinsic-size:auto_76px]">
            <DiscoverCard
              item={item}
              rank={index + 1}
              showType
              style={{ animationDelay: `${Math.min(index, 10) * 35}ms` }}
            />
          </div>
        ))}
        {initialLoading && items.length === 0 && <Skeletons count={8} />}
        {!initialLoading && items.length === 0 && (
          <p className="px-4 py-16 text-center text-sm text-zinc-500 dark:text-zinc-400">Nothing to show right now. Try a search above.</p>
        )}
        {loadingMore && (
          <div className="flex justify-center border-t border-black/5 py-4 dark:border-white/5">
            <CatLoading label="Fetching more" size={56} />
          </div>
        )}
        {exhausted && items.length > 0 && (
          <p className="border-t border-black/5 px-4 py-5 text-center font-mono text-xs text-zinc-500 dark:border-white/5 dark:text-zinc-400">
            {items.length >= RENDER_CAP
              ? `Showing ${RENDER_CAP} rows — browse a collection for the full list.`
              : "That's everything. The cat checked twice."}
          </p>
        )}
      </div>
      <div ref={sentinelRef} aria-hidden="true" className="h-2" />

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
          {filter === 'all'
            ? `${totalCount.toLocaleString()} listings across tools, MCP, prompts, skills, repos, models & datasets`
            : `${totalCount.toLocaleString()} ${filter} listings${filter === 'model' || filter === 'dataset' ? ' · Hugging Face trending via trending-collection' : ''}`}
        </p>
        <Link to={seeAll} className="font-bold text-amber-700 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200">
          Browse all →
        </Link>
      </div>
    </section>
  );
}
