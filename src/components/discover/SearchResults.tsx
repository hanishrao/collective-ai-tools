import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DiscoverCard } from './DiscoverCard';
import { useDiscoverSearch } from './useDiscoverSearch';
import { TYPE_ACCENT } from './theme';
import type { DiscoverGroup } from './types';
import { useAllFavorites } from '@/hooks/useFavorites';
import { useLocale } from '@/lib/i18n';

function GroupBody({ group }: { group: DiscoverGroup }) {
  if (group.status === 'loading') {
    return (
      <div className="overflow-hidden rounded-xl border border-black/10 dark:border-white/10">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-[76px] animate-pulse border-b border-black/5 bg-black/[0.03] dark:border-white/5 dark:bg-white/[0.04]" />
        ))}
      </div>
    );
  }
  if (group.status === 'error') {
    return (
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Couldn&apos;t load {group.label.toLowerCase()}. Try again.
      </p>
    );
  }
  if (group.status === 'empty') {
    return (
      <p className="text-sm text-gray-500 dark:text-gray-400">
        No {group.label.toLowerCase()} match your search.
      </p>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e]">
      {group.items.map((item, index) => (
        <DiscoverCard key={`${item.type}-${item.id}`} item={item} rank={index + 1} showType={false} />
      ))}
    </div>
  );
}

export function SearchResults({ query, showFavorites }: { query: string; showFavorites?: boolean }) {
  const { t } = useLocale();
  const { groups } = useDiscoverSearch(query);
  const { isFavoriteAny } = useAllFavorites();
  const visible = groups.filter((g) => g.status !== 'idle');

  return (
    <div className="flex flex-col gap-12">
      {visible.map((group) => {
        let items = group.items;
        if (showFavorites && group.status === 'success') {
          items = items.filter(item => isFavoriteAny(item.type, item.title));
        }
        
        // Hide if filtered out all results but it was successful
        if (showFavorites && group.status === 'success' && items.length === 0) return null;

        const filteredGroup = { ...group, items };
        const accent = TYPE_ACCENT[group.type];
        return (
          <section key={group.type} aria-labelledby={`discover-${group.type}`}>
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className={cn('h-2 w-2 rounded-full', accent.dot)} />
                <h2 id={`discover-${group.type}`} className="text-lg font-black text-zinc-950 dark:text-zinc-50">
                  {t(`type${group.type[0].toUpperCase()}${group.type.slice(1)}`)}
                  {filteredGroup.status === 'success' && (
                    <span className={cn('ml-2 text-sm font-semibold', accent.text)}>{filteredGroup.items.length}</span>
                  )}
                </h2>
              </div>
              <Link
                to={group.seeAllHref}
                className={cn('group inline-flex items-center gap-1 text-sm font-medium', accent.text)}
              >
                {t('seeAll')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
            <GroupBody group={filteredGroup} />
          </section>
        );
      })}
    </div>
  );
}
