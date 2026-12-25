import { useLocale } from '@/lib/i18n';

export function DiscoverHero() {
  const { t } = useLocale();
  return (
    <header className="relative">
      <p className="mb-3 inline-flex rounded-full bg-amber-400 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-950 shadow-[2px_2px_0_rgb(23_19_10/0.25)] max-sm:mb-2 max-sm:text-[10px] dark:shadow-[2px_2px_0_rgb(255_255_255/0.25)]">
        {t('heroPill')}
      </p>
      <h1 className="text-[2rem] font-black leading-[1.05] max-sm:text-[1.65rem] max-sm:leading-[1.02] tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-5xl lg:text-[2.9rem] xl:text-[3.2rem]">
        {t('heroTitleA')}
        <span className="block">{t('heroTitleB')} <span className="bg-amber-400 px-1.5 text-zinc-950 shadow-[3px_3px_0_#17130a] dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]">{t('heroTitleC')}</span></span>
      </h1>
      <p className="mt-6 max-w-xl text-[15px] leading-relaxed max-sm:mt-4 max-sm:text-sm text-zinc-600 dark:text-zinc-400 sm:text-base">
        {t('heroLead')}
      </p>
    </header>
  );
}
