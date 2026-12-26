import { useLocale } from '@/lib/i18n';

export function DiscoverHero() {
  const { t } = useLocale();
  return (
    <header className="relative">
      <h1 className="text-[2rem] font-black leading-[1.05] max-sm:text-[1.65rem] max-sm:leading-[1.02] tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-5xl lg:text-[2.9rem] xl:text-[3.2rem]">
        {t('heroTitleA')}
        <span className="block">{t('heroTitleB')} <span className="bg-amber-400 px-1.5 text-zinc-950 shadow-[3px_3px_0_#17130a] dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]">{t('heroTitleC')}</span></span>
      </h1>
      <p className="mt-6 max-w-xl text-[15px] leading-relaxed max-sm:mt-3 max-sm:text-[15px] max-sm:leading-snug text-zinc-600 dark:text-zinc-400 sm:text-base">
        <span className="sm:hidden">{t('heroLeadShort')}</span>
        <span className="hidden sm:inline">{t('heroLead')}</span>
      </p>
    </header>
  );
}
