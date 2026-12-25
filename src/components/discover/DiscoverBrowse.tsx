import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DiscoverCard } from './DiscoverCard';
import { SOURCES, adaptTool, adaptMcp, adaptPrompt, adaptSkill, adaptRepo, type SortKey } from './sources';
import { usePublicData } from '@/context/PublicDataContext';
import type { DiscoverItem, DiscoverType } from './types';
import { useAllFavorites } from '@/hooks/useFavorites';
import CatLoading from '@/components/pwa/CatLoading';
import { useLocale } from '@/lib/i18n';

const CHIP_KEYS: Record<DiscoverType, string> = {
  tool: 'typeTool', mcp: 'typeMcp', prompt: 'typePrompt', skill: 'typeSkill',
  repo: 'typeRepo', model: 'typeModel', dataset: 'typeDataset',
};
const NOUN_KEYS: Record<DiscoverType, string> = {
  tool: 'nounTool', mcp: 'nounMcp', prompt: 'nounPrompt', skill: 'nounSkill',
  repo: 'nounRepo', model: 'nounModel', dataset: 'nounDataset',
};
const TABS: { key: SortKey; labelKey: string }[] = [
  { key: 'newest', labelKey: 'latest' },
  { key: 'popular', labelKey: 'popular' },
];

const SECTION_SIZE = 12;

interface SourceState {
  items: DiscoverItem[];
  total: number;
  page: number;
  hasMore: boolean;
  loaded: boolean;
}

const emptyState = (): SourceState => ({ items: [], total: 0, page: 0, hasMore: true, loaded: false });

function Skeletons({ count }: { count: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="h-[76px] border-b border-black/5 bg-black/[0.03] dark:border-white/5 dark:bg-white/[0.04]" />
      ))}
    </div>
  );
}

/**
 * Homepage browse: one stacked section per type (Latest Tools, MCP,
 * Prompts, Skills, Repos, Models, Datasets), 12 rows each with a
 * See-all link and optional in-section "Show more". No mixed feed.
 * Chips jump to their section.
 */
export function DiscoverBrowse({ showFavorites }: { showFavorites?: boolean }) {
  const { locale, t } = useLocale();
  const chip = (type: DiscoverType) => t(CHIP_KEYS[type]);
  const sectionTitle = (type: DiscoverType, sortKey: SortKey) =>
    t(type === 'model' || type === 'dataset' ? 'sectionTrending' : sortKey === 'newest' ? 'sectionLatest' : 'sectionPopular', { noun: t(NOUN_KEYS[type]) });
  const tools = usePublicData<{ data: Parameters<typeof adaptTool>[0][]; pagination?: { total: number } }>('/api/ai-tools?limit=12&sort=popular');
  const mcp = usePublicData<{ data: Parameters<typeof adaptMcp>[0][]; pagination?: { total: number } }>('/api/mcp?limit=12&sort=popular');
  const prompts = usePublicData<{ prompts: Parameters<typeof adaptPrompt>[0][]; total?: number }>('/api/prompts?limit=12&sort=rating');
  const skills = usePublicData<{ data: Parameters<typeof adaptSkill>[0][] }>('/api/skills');
  const repos = usePublicData<{ data: Parameters<typeof adaptRepo>[0][] }>('/api/trending-repos');

  // SSR snapshot seeds the first sections; client fetch replaces them with
  // the chosen sort and adds Models/Datasets.
  const [state, setState] = useState<Partial<Record<DiscoverType, SourceState>>>(() =>
    tools
      ? {
          tool: { items: tools.data.map(adaptTool), total: tools.pagination?.total ?? tools.data.length, page: 1, hasMore: true, loaded: true },
          mcp: { items: (mcp?.data ?? []).map(adaptMcp), total: mcp?.pagination?.total ?? mcp?.data.length ?? 0, page: 1, hasMore: true, loaded: true },
          prompt: { items: (prompts?.prompts ?? []).map(adaptPrompt), total: prompts?.total ?? prompts?.prompts.length ?? 0, page: 1, hasMore: true, loaded: true },
          skill: { items: (skills?.data ?? []).slice(0, SECTION_SIZE).map(adaptSkill), total: skills?.data.length ?? 0, page: 1, hasMore: (skills?.data.length ?? 0) > SECTION_SIZE, loaded: true },
          repo: { items: (repos?.data ?? []).slice(0, SECTION_SIZE).map(adaptRepo), total: repos?.data.length ?? 0, page: 1, hasMore: (repos?.data.length ?? 0) > SECTION_SIZE, loaded: true },
        }
      : {},
  );
  const [sort, setSort] = useState<SortKey>('newest');
  const [activeChip, setActiveChip] = useState<DiscoverType>('tool');
  const [expanding, setExpanding] = useState<Partial<Record<DiscoverType, boolean>>>({});
  const { isFavoriteAny } = useAllFavorites();
  const stateRef = useRef(state);
  stateRef.current = state;
  const generationRef = useRef(0);

  const fetchPage = useCallback(
    async (type: DiscoverType, page: number, sortKey: SortKey, generation: number) => {
      const source = SOURCES.find((s) => s.type === type);
      if (!source) return;
      try {
        const { items, total, hasMore } = await source.browseItems(new AbortController().signal, sortKey, page, SECTION_SIZE);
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

  // (Re)load every section's first 12 whenever the sort changes.
  useEffect(() => {
    const generation = ++generationRef.current;
    void Promise.all(SOURCES.map((s) => fetchPage(s.type, 1, sort, generation)));
  }, [sort, fetchPage]);

  const showMore = useCallback(
    async (type: DiscoverType) => {
      const current = stateRef.current[type];
      if (!current?.loaded || !current.hasMore || expanding[type]) return;
      setExpanding((prev) => ({ ...prev, [type]: true }));
      try {
        await fetchPage(type, current.page + 1, sort, generationRef.current);
      } finally {
        setExpanding((prev) => ({ ...prev, [type]: false }));
      }
    },
    [expanding, fetchPage, sort],
  );

  const jumpTo = useCallback((type: DiscoverType) => {
    setActiveChip(type);
    const node = document.getElementById(`browse-${type}`);
    if (!node) return;
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }, []);

  // Scrollspy: highlight the chip of the section currently in view.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const type = entry.target.id.replace('browse-', '') as DiscoverType;
            setActiveChip(type);
          }
        }
      },
      { rootMargin: '-30% 0px -60% 0px' },
    );
    for (const source of SOURCES) {
      const node = document.getElementById(`browse-${source.type}`);
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <section aria-labelledby="discover-feed-title">
      <div className="mb-3 flex flex-col gap-3 max-sm:mb-2 max-sm:flex-row max-sm:items-center max-sm:justify-between max-sm:gap-2 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="discover-feed-title" className="text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 max-sm:text-lg">
            {sort === 'newest' ? t('latestAdditions') : t('popularNow')}
          </h2>
        </div>
        <div role="tablist" aria-label={t('latestAdditions')} className="inline-flex w-fit shrink-0 rounded-lg border border-black/10 bg-white p-1 max-sm:p-0.5 dark:border-white/10 dark:bg-[#14120e]">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={sort === tab.key}
              onClick={() => setSort(tab.key)}
              className={cn(
                'rounded-md px-4 py-1.5 text-sm font-bold transition-colors max-sm:px-2.5 max-sm:py-1 max-sm:text-xs',
                sort === tab.key ? 'bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950' : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50',
              )}
            >
              {t(tab.labelKey)}
            </button>
          ))}
        </div>
      </div>

      <div className="sticky top-14 z-30 -mx-4 mb-6 flex gap-2 overflow-x-auto max-sm:mb-4 max-sm:gap-1.5 bg-[#fffaf0]/92 px-4 py-2 backdrop-blur max-sm:py-1.5 [scrollbar-width:none] dark:bg-[#100e0a]/92 sm:mx-0 sm:flex-wrap sm:px-0">
        {SOURCES.map((source) => {
          const active = activeChip === source.type;
          const section = state[source.type];
          return (
            <button
              key={source.type}
              type="button"
              aria-pressed={active}
              onClick={() => jumpTo(source.type)}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors max-sm:gap-1.5 max-sm:px-2.5 max-sm:py-1 max-sm:text-[13px]',
                active
                  ? 'border-zinc-950 bg-zinc-950 text-white dark:border-amber-400 dark:bg-amber-400 dark:text-zinc-950'
                  : 'border-black/10 bg-white text-zinc-600 hover:border-amber-500/50 hover:text-zinc-950 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-300 dark:hover:text-zinc-50',
              )}
            >
              {chip(source.type)}
              {section?.loaded && section.total > 0 && (
                <span className="font-mono text-[11px] tabular-nums opacity-65 max-sm:text-[10px]">{section.total.toLocaleString(locale === 'zh' ? 'zh-CN' : locale)}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="grid gap-12 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-12">
        {SOURCES.map((source) => {
          const section = state[source.type];
          const allItems = section?.items ?? [];
          const items = showFavorites ? allItems.filter((item) => isFavoriteAny(item.type, item.title)) : allItems;
          const title = sectionTitle(source.type, sort);
          return (
            <section key={source.type} id={`browse-${source.type}`} aria-labelledby={`browse-${source.type}-title`} className={cn('min-w-0 scroll-mt-32', source.type === 'dataset' && 'lg:col-span-2')}>
              <div className="mb-3 flex items-end justify-between gap-3">
                <h3 id={`browse-${source.type}-title`} className="text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                  {title}
                  {section?.loaded && section.total > 0 && (
                    <span className="ml-2 align-middle font-mono text-xs font-semibold tabular-nums text-zinc-500 dark:text-zinc-400">
                      {section.total.toLocaleString(locale === 'zh' ? 'zh-CN' : locale)}
                    </span>
                  )}
                </h3>
                <Link
                  to={source.seeAllHref}
                  className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-amber-700 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200"
                >
                  {t('seeAll')} {chip(source.type)} <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className={cn('overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]', source.type === 'dataset' && 'lg:grid lg:grid-cols-2')}>
                {items.map((item, index) => (
                  <div key={`${item.type}-${item.id}`} className="min-w-0 [content-visibility:auto] [contain-intrinsic-size:auto_76px]">
                    <DiscoverCard
                      item={item}
                      rank={index + 1}
                      showType={false}
                      style={{ animationDelay: `${Math.min(index, 10) * 35}ms` }}
                    />
                  </div>
                ))}
                {!section?.loaded && items.length === 0 && <Skeletons count={4} />}
                {section?.loaded && items.length === 0 && (
                  <p className="px-4 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
                    {t('nothingHere')} <Link to={source.seeAllHref} className="font-bold text-amber-700 dark:text-amber-300">{t('seeAll')} {chip(source.type)} →</Link>
                  </p>
                )}
                {expanding[source.type] && (
                  <div className="flex justify-center border-t border-black/5 py-4 dark:border-white/5">
                    <CatLoading label={`${t('loading')} ${chip(source.type)}`} size={56} />
                  </div>
                )}
                {section?.loaded && section.hasMore && items.length > 0 && !expanding[source.type] && (
                  <button
                    type="button"
                    onClick={() => void showMore(source.type)}
                    className="w-full border-t border-black/5 px-4 py-3.5 text-sm font-bold text-amber-700 transition-colors hover:bg-amber-50 dark:border-white/5 dark:text-amber-300 dark:hover:bg-white/5 lg:col-span-2"
                  >
                    {t('showMore')} {chip(source.type)} ↓
                  </button>
                )}
              </div>
              {(source.type === 'model' || source.type === 'dataset') && (
                <p className="mt-2 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  Hugging Face trending via trending-collection
                </p>
              )}
            </section>
          );
        })}
      </div>
    </section>
  );
}
