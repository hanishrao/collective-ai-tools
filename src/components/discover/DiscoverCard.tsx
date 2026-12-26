import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BadgeCheck, Bookmark, Star } from 'lucide-react';
import { withUtm } from '@/lib/outbound';
import { captureEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { useFavorites } from '@/hooks/useFavorites';
import type { FavoriteType } from '@/lib/favoritesStore';
import { ListingLogo } from '@/components/listing/ListingLogo';
import { PricingBadge } from '@/components/listing/PricingBadge';
import { useLocale } from '@/lib/i18n';
// @ts-ignore shared plain-JS module
import { translateCategory } from '../../../ssr/i18n.mjs';
import type { DiscoverItem } from './types';

export function DiscoverCard({
  item,
  style,
  showType = true,
  rank,
}: {
  item: DiscoverItem;
  style?: CSSProperties;
  showType?: boolean;
  rank?: number;
}) {
  const { locale, t } = useLocale();
  const saveable = item.type !== 'model' && item.type !== 'dataset';
  const { isFavorite, toggleFavorite, canSave } = useFavorites(saveable ? (item.type as FavoriteType) : 'repo');
  const favorited = isFavorite(item.title);
  const onClick = () => captureEvent('discover_click', { type: item.type, id: item.id, title: item.title });
  const tags = item.tags.filter(
    (tag) => tag.toLowerCase() !== item.meta?.toLowerCase() && tag.toLowerCase() !== item.pricing?.toLowerCase(),
  );
  const linkClass =
    'truncate focus:outline-hidden after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-amber-500';
  const link = item.external ? (
    <a href={withUtm(item.href)} target="_blank" rel="noopener noreferrer" onClick={onClick} className={linkClass}>
      {item.title}
    </a>
  ) : (
    <Link to={item.href} onClick={onClick} className={linkClass}>
      {item.title}
    </Link>
  );

  return (
    <article
      style={style}
      className="discover-in group relative flex min-h-[92px] items-center gap-3.5 border-b border-black/8 bg-white px-4 py-4 sm:min-h-[76px] sm:py-3 transition-colors last:border-b-0 hover:bg-amber-50/70 dark:border-white/8 dark:bg-[#14120e] dark:hover:bg-amber-400/5 sm:gap-4 sm:px-4"
    >
      {rank !== undefined && (
        <span aria-label={`${t('rank')} ${rank}`} className={cn('hidden w-8 shrink-0 text-center font-mono text-sm font-black tabular-nums sm:block', rank <= 3 ? 'text-amber-600 dark:text-amber-300' : 'text-zinc-400 dark:text-zinc-500')}>
          {String(rank).padStart(2, '0')}
        </span>
      )}
      <ListingLogo title={item.title} logoUrl={item.logoUrl} url={item.externalUrl ?? (item.external ? item.href : undefined)} className="h-12 w-12 text-sm sm:h-11 sm:w-11 sm:text-[13px]" />
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="flex min-w-0 items-center gap-1.5 text-base font-bold leading-tight sm:text-[15px] text-zinc-950 dark:text-zinc-50">
            {link}
            {item.verified && (
              <span className="inline-flex shrink-0 items-center text-amber-600 dark:text-amber-300" title={t('verified')}>
                <BadgeCheck aria-hidden="true" className="h-4 w-4" />
                <span className="sr-only">{t('verified')}</span>
              </span>
            )}
          </h3>
        </div>
        <p className="mt-1 line-clamp-2 text-sm leading-snug sm:mt-0.5 sm:line-clamp-1 text-zinc-600 dark:text-zinc-400">{item.subtitle}</p>
        <div className="mt-1.5 flex min-w-0 flex-nowrap items-center gap-x-2 overflow-hidden font-mono text-xs sm:mt-1 sm:flex-wrap sm:text-[11px] text-zinc-500 dark:text-zinc-500">
          {item.meta && <span className="truncate">{translateCategory(locale, item.meta)}</span>}
          {item.meta && item.pricing && <span aria-hidden="true">·</span>}
          <PricingBadge pricing={item.pricing} className="shrink-0 px-1.5 py-px text-[11px] sm:text-[10px]" />
          {showType && (
            <span className="hidden rounded-[3px] bg-zinc-950 px-1.5 sm:inline-block py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-amber-300 dark:bg-amber-400 dark:text-zinc-950">
              {t(`type${item.type[0].toUpperCase()}${item.type.slice(1)}`)}
            </span>
          )}
          {item.stars ? (
            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
              <Star aria-hidden="true" className="h-3 w-3 fill-current" />
              {item.stars.toLocaleString()}
            </span>
          ) : null}
          {tags.slice(0, 2).map((tag) => (
            <span key={tag} className="hidden truncate sm:inline">#{tag}</span>
          ))}
        </div>
      </div>
      <div className="relative z-10 flex shrink-0 items-center gap-1">
        {saveable && (
        <button
          type="button"
          disabled={!canSave}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            toggleFavorite(item.title);
          }}
          className={cn(
            'rounded-md p-2.5 -mr-1.5 transition-colors sm:mr-0 sm:p-2 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-40',
            favorited ? 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300' : 'text-zinc-400 hover:bg-black/5 hover:text-zinc-800 dark:hover:bg-white/8 dark:hover:text-zinc-100',
          )}
          aria-label={favorited ? t('removeFav') : t('addFav')}
          aria-pressed={favorited}
        >
          <Bookmark className={cn('h-4 w-4', favorited && 'fill-current')} />
        </button>
        )}
        <span aria-hidden="true" className="hidden items-center gap-1 text-sm font-semibold text-zinc-500 transition-colors group-hover:text-amber-700 dark:group-hover:text-amber-300 sm:inline-flex">
          {t('visit')} <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
    </article>
  );
}
