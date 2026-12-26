import { ArrowUpRight } from 'lucide-react';
import { SPONSOR } from '@/lib/sponsor';
import { cn } from '@/lib/utils';

/**
 * Native sponsored row: same shape as a listing row, clearly labeled,
 * never part of any ranking. House promo until a sponsor buys the slot.
 */
export function SponsorCard({ compact = false }: { compact?: boolean }) {
  const external = SPONSOR.url.startsWith('http');
  return (
    <aside aria-label='Sponsored' className={compact ? 'my-10' : undefined}>
      <a
        href={SPONSOR.url}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer sponsored' } : {})}
        className={cn(
          'group flex min-h-11 items-center gap-3 rounded-xl border border-dashed border-amber-500/60 bg-amber-50/60 px-4 transition-colors hover:bg-amber-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 motion-safe:active:scale-[0.99] dark:border-amber-400/40 dark:bg-amber-400/5 dark:hover:bg-amber-400/10',
          compact ? 'py-3.5' : 'py-4 shadow-[4px_4px_0_rgb(23_19_10/0.06)] dark:shadow-[4px_4px_0_rgb(255_176_32/0.12)]',
        )}
      >
        <span
          aria-hidden='true'
          className='flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-lg dark:bg-amber-400'
        >
          {SPONSOR.logoText}
        </span>
        <span className='min-w-0 flex-1'>
          <span className='flex flex-wrap items-center gap-x-2 gap-y-1'>
            <span className='text-base font-bold leading-tight text-zinc-950 dark:text-zinc-50'>
              {SPONSOR.name}
            </span>
            <span className='rounded-[3px] bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-amber-300 dark:bg-amber-400 dark:text-zinc-950'>
              Sponsored
            </span>
          </span>
          <span className='mt-0.5 block text-[15px] leading-snug text-zinc-700 dark:text-zinc-300 sm:text-sm'>
            {SPONSOR.description}
          </span>
        </span>
        <span className='inline-flex shrink-0 items-center gap-1 text-sm font-bold text-amber-700 group-hover:text-amber-800 dark:text-amber-300'>
          <span className='max-sm:hidden'>{SPONSOR.cta}</span>
          <ArrowUpRight aria-hidden='true' className='h-4 w-4' />
        </span>
      </a>
    </aside>
  );
}
