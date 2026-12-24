import { Link } from 'react-router-dom';
import SEO from './SEO';
import { ABOUT, GITHUB_URL, PAGES, SITE } from '../../ssr/site-content.mjs';
import {
  aboutPageJsonLd,
  breadcrumbJsonLd,
} from '../../ssr/structured-data.mjs';
import { useLocale } from '../lib/i18n';
// @ts-ignore shared plain-JS module
import { ABOUT_I18N, pageMeta } from '../../ssr/i18n.mjs';

const DESCRIPTION =
  'Collective AI Tools is an open-source, community-curated directory of AI tools, MCP servers, prompts, and agent skills.';

export default function AboutPage() {
  const { locale, t } = useLocale();
  const localized = (ABOUT_I18N as Record<string, typeof ABOUT_I18N.es | undefined>)[locale];
  const meta = pageMeta(locale, '/about');
  return (
    <>
      <SEO
        title={meta?.[0] ?? 'About Collective AI Tools | Open-Source AI Tools Directory'}
        description={meta?.[1] ?? DESCRIPTION}
        url={`${SITE}/about`}
        structuredData={[
          aboutPageJsonLd(),
          breadcrumbJsonLd([{ name: 'About', path: '/about' }]),
        ]}
      />
      <div className='mx-auto max-w-3xl px-4 py-10 text-zinc-950 sm:px-6 sm:py-12 dark:text-zinc-50'>
        <div className='flex items-start gap-4'>
          <span
            aria-hidden='true'
            className='flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-zinc-950 shadow-[3px_3px_0_#ffb020] dark:bg-amber-400 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]'
          >
            <img
              src='/mascot/cat.svg'
              alt=''
              width={56}
              height={56}
              className='h-full w-full object-contain p-1 [image-rendering:pixelated]'
            />
          </span>
          <div className='min-w-0'>
            <p className='pixel-label mb-3 inline-flex items-center gap-2 rounded-[3px] bg-zinc-950 px-2.5 py-1 text-[11px] font-black text-amber-300 dark:bg-amber-400 dark:text-zinc-950'>
              <span aria-hidden='true' className='h-1.5 w-1.5 bg-amber-400 dark:bg-zinc-950' />
              {t('collectiveIndex')}
            </p>
            <h1 className='text-4xl font-black tracking-tight sm:text-5xl'>{localized?.title ?? ABOUT.title}</h1>
          </div>
        </div>
        <p className='mt-5 text-lg leading-relaxed text-zinc-600 dark:text-zinc-300'>
          {localized?.lead ?? ABOUT.lead}
        </p>

        <h2 className='mt-12 text-2xl font-black tracking-tight'>
          {localized?.featuresHeading ?? ABOUT.featuresHeading}
        </h2>
        <ul className='mt-4 overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]'>
          {PAGES.map(item => (
            <li
              key={item.path}
              className='border-b border-black/8 px-4 py-3.5 leading-relaxed text-zinc-600 last:border-b-0 hover:bg-amber-50/70 sm:px-5 dark:border-white/8 dark:text-zinc-300 dark:hover:bg-amber-400/5'
            >
              <Link to={item.path} className='font-bold text-amber-700 underline underline-offset-4 hover:text-amber-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300 dark:hover:text-amber-200'>
                {(localized?.pages as Record<string, string[] | undefined> | undefined)?.[item.path]?.[0] ?? item.name}
              </Link>
              : {(localized?.pages as Record<string, string[] | undefined> | undefined)?.[item.path]?.[1] ?? item.description}
            </li>
          ))}
        </ul>

        <h2 className='mt-12 text-2xl font-black tracking-tight'>
          {localized?.openSourceHeading ?? ABOUT.openSourceHeading}
        </h2>
        <ul className='mt-4 list-disc space-y-2 pl-6 leading-relaxed text-zinc-600 marker:text-amber-500 dark:text-zinc-300'>
          {(localized?.openSource ?? ABOUT.openSource).map((line: string) => (
            <li key={line}>{line}</li>
          ))}
        </ul>

        <p className='mt-10 leading-relaxed text-zinc-600 dark:text-zinc-300'>
          <Link to='/faq' className='font-bold text-amber-700 underline underline-offset-4 hover:text-amber-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300 dark:hover:text-amber-200'>
            {t('readFaq')}
          </Link>{' '}
          {t('or')}{' '}
          <a href={GITHUB_URL} rel='noopener noreferrer' className='font-bold text-amber-700 underline underline-offset-4 hover:text-amber-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300 dark:hover:text-amber-200'>
            {t('viewSource')}
          </a>
          .
        </p>
      </div>
    </>
  );
}
