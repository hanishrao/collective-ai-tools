import SEO from './SEO';
import { FAQ_ITEMS, FAQ_TITLE, SITE } from '../../ssr/site-content.mjs';
import { breadcrumbJsonLd, faqPageJsonLd } from '../../ssr/structured-data.mjs';
import { useLocale } from '../lib/i18n';
// @ts-ignore shared plain-JS module
import { FAQ_I18N, pageMeta } from '../../ssr/i18n.mjs';

const DESCRIPTION =
  'Answers about Collective AI Tools: what it lists, MCP servers, how to submit a tool, the leaderboard, and open-source licensing.';

export default function FaqPage() {
  const { locale, t } = useLocale();
  const localized = (FAQ_I18N as Record<string, typeof FAQ_I18N.es | undefined>)[locale];
  const meta = pageMeta(locale, '/faq');
  const items = localized ? localized.items.map(([question, answer]: string[]) => ({ question, answer })) : FAQ_ITEMS;
  return (
    <>
      <SEO
        title={meta?.[0] ?? 'FAQ | Collective AI Tools'}
        description={meta?.[1] ?? DESCRIPTION}
        url={`${SITE}/faq`}
        structuredData={[
          faqPageJsonLd(),
          breadcrumbJsonLd([{ name: 'FAQ', path: '/faq' }]),
        ]}
      />
      <div className='mx-auto max-w-3xl px-4 py-10 text-zinc-950 sm:px-6 sm:py-12 dark:text-zinc-50'>
        <p className='pixel-label mb-3 inline-flex items-center gap-2 rounded-[3px] bg-zinc-950 px-2.5 py-1 text-[11px] font-black text-amber-300 dark:bg-amber-400 dark:text-zinc-950'>
          <span aria-hidden='true' className='h-1.5 w-1.5 bg-amber-400 dark:bg-zinc-950' />
          {t('collectiveIndex')}
        </p>
        <h1 className='text-4xl font-black tracking-tight sm:text-5xl'>{localized?.title ?? FAQ_TITLE}</h1>
        <div className='mt-10 overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]'>
          {items.map((item: { question: string; answer: string }, index: number) => (
            <section
              key={item.question}
              className='flex gap-4 border-b border-black/8 px-4 py-5 last:border-b-0 sm:px-6 dark:border-white/8'
            >
              <span
                aria-hidden='true'
                className='shrink-0 pt-0.5 font-mono text-sm font-black tabular-nums text-amber-600 dark:text-amber-300'
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className='min-w-0'>
                <h2 className='text-lg font-black tracking-tight sm:text-xl'>
                  {item.question}
                </h2>
                <p className='mt-2 leading-relaxed text-zinc-600 dark:text-zinc-300'>
                  {item.answer}
                </p>
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
