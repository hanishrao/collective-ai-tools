import React from 'react';
import { ArrowUpRight, Bookmark, Scale } from 'lucide-react';
import { Tool } from '../../types/tools';
import { withUtm } from '@/lib/outbound';
import { toolPath } from '@/lib/toolDetails';
import { ListingLogo } from '@/components/listing/ListingLogo';
import { PricingBadge } from '@/components/listing/PricingBadge';
import { cn } from '@/lib/utils';

interface ToolCardProps {
  tool: Tool;
  rank?: number;
  isFavorite: boolean;
  canSave?: boolean;
  onToggleFavorite: (tool: Tool) => void;
  onTrackClick: (tool: Tool) => void;
  isComparing?: boolean;
  onCompareToggle?: (tool: Tool) => void;
}

const ToolCard: React.FC<ToolCardProps> = ({
  tool,
  rank,
  isFavorite,
  canSave = true,
  onToggleFavorite,
  onTrackClick,
  isComparing = false,
  onCompareToggle,
}) => (
  <article className="group relative grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1.5 border-b border-black/8 bg-white px-4 py-4 transition-colors last:border-b-0 hover:bg-amber-50/70 dark:border-white/8 dark:bg-[#14120e] dark:hover:bg-amber-400/5 sm:flex sm:min-h-[76px] sm:items-center sm:gap-4 sm:px-4 sm:py-3">
    {rank !== undefined && (
      <span aria-label={`Rank ${rank}`} className={cn('hidden w-8 shrink-0 text-center font-mono text-sm font-black tabular-nums sm:block', rank <= 3 ? 'text-amber-600 dark:text-amber-300' : 'text-zinc-400 dark:text-zinc-500')}>
        {String(rank).padStart(2, '0')}
      </span>
    )}
    <ListingLogo title={tool.name} logoUrl={tool.logoUrl} url={tool.url} className="h-11 w-11 text-sm sm:text-[13px]" />
    <div className="contents sm:block sm:min-w-0 sm:flex-1">
      <div className="col-start-2 row-start-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 self-center sm:self-auto">
        <h3 className="min-w-0 text-base font-bold leading-tight sm:text-[15px] text-zinc-950 dark:text-zinc-50">
          <a
            href={tool._id ? toolPath(tool._id) : withUtm(tool.url)}
            target={tool._id ? undefined : '_blank'}
            rel="noopener noreferrer"
            onClick={() => onTrackClick(tool)}
            className="break-words sm:truncate after:absolute after:inset-0 focus:outline-hidden focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-amber-500"
          >
            {tool.name}
          </a>
        </h3>
      </div>
      <p className="col-span-3 row-start-2 line-clamp-3 text-[15px] leading-snug text-zinc-700 dark:text-zinc-300 sm:mt-0.5 sm:line-clamp-1 sm:text-sm sm:text-zinc-600 sm:dark:text-zinc-400">{tool.description}</p>
      <div className="col-span-3 row-start-3 flex min-w-0 flex-nowrap items-center gap-x-2 overflow-hidden font-mono text-xs sm:mt-1 sm:flex-wrap sm:text-[11px] text-zinc-500">
        {tool.category && <span className="truncate">{tool.category}</span>}
        {tool.category && tool.pricing && <span aria-hidden="true">·</span>}
        <PricingBadge pricing={tool.pricing} className="shrink-0 px-1.5 py-px text-[11px] sm:text-[10px]" />
        {tool.tags.filter((tag) => tag.toLowerCase() !== tool.pricing?.toLowerCase()).slice(0, 2).map((tag) => (
          <span key={tag} className="hidden truncate sm:inline">#{tag}</span>
        ))}
      </div>
    </div>
    <div className="relative z-10 col-start-3 row-start-1 flex shrink-0 items-center gap-1 self-start sm:self-auto">
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onCompareToggle?.(tool);
        }}
        className={cn('hidden rounded-md p-2 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 sm:block', isComparing ? 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300' : 'text-zinc-400 hover:bg-black/5 hover:text-zinc-800 dark:hover:bg-white/8 dark:hover:text-zinc-50')}
        title={isComparing ? 'Remove from comparison' : 'Add to comparison'}
        aria-label={`${isComparing ? 'Remove' : 'Add'} ${tool.name} ${isComparing ? 'from' : 'to'} comparison`}
        aria-pressed={isComparing}
      >
        <Scale className="h-4 w-4" />
      </button>
      <button
        type="button"
        disabled={!canSave}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onToggleFavorite(tool);
        }}
        className={cn('rounded-md p-2 -mr-2 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-40 sm:mr-0 sm:p-2', isFavorite ? 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300' : 'text-zinc-400 hover:bg-black/5 hover:text-zinc-800 dark:hover:bg-white/8 dark:hover:text-zinc-50')}
        aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        aria-pressed={isFavorite}
      >
        <Bookmark className={cn('h-4 w-4', isFavorite && 'fill-current')} />
      </button>
      <span aria-hidden="true" className="hidden items-center gap-1 text-sm font-semibold text-zinc-500 transition-colors group-hover:text-amber-700 dark:group-hover:text-amber-300 sm:inline-flex">
        {tool._id ? 'Details' : 'Visit'} <ArrowUpRight className="h-4 w-4" />
      </span>
    </div>
  </article>
);

export default ToolCard;
