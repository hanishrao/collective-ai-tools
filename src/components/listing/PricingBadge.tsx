import { cn } from '@/lib/utils';
import { useLocale } from '@/lib/i18n';
// @ts-ignore shared plain-JS module
import { translatePricing } from '../../../ssr/i18n.mjs';

export function PricingBadge({ pricing, className }: { pricing?: string; className?: string }) {
  const { locale } = useLocale();
  if (!pricing) return null;
  const normalized = pricing.toLowerCase();
  const tone = normalized.includes('free') && !normalized.includes('freemium')
    ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300'
    : normalized.includes('paid') || normalized.includes('enterprise')
      ? 'border-zinc-900/20 bg-zinc-900 text-white dark:border-white/20 dark:bg-white dark:text-zinc-950'
      : 'border-amber-600/40 bg-amber-100 text-amber-950 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200';
  return (
    <span className={cn('inline-flex shrink-0 items-center rounded-[3px] border px-2 py-0.5 font-mono text-[11px] font-black uppercase tracking-wide', tone, className)}>
      {translatePricing(locale, pricing)}
    </span>
  );
}
