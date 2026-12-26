import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail } from 'lucide-react';
import SEO from './SEO';
import { SponsorCard } from './SponsorCard';
import { breadcrumbJsonLd } from '../../ssr/structured-data.mjs';
import { SITE } from '../../ssr/site-content.mjs';
// @ts-ignore shared plain-JS module
import { CONTACT_EMAIL, INFO_UPDATED, PRIVACY, SPONSOR_PAGE, TERMS } from '../../ssr/info-pages.mjs';

type Section = [string, string[]];
interface InfoPage {
  path: string;
  title: string;
  heading: string;
  description: string;
  lead: string;
  sections: Section[];
}

const linkify = (text: string) =>
  text.split(/(hello@collectiveai\.tools|\/sponsor|\/privacy)/g).map((part, i) =>
    part === CONTACT_EMAIL ? (
      <a key={i} className='font-semibold text-amber-700 underline underline-offset-2 dark:text-amber-300' href={`mailto:${CONTACT_EMAIL}`}>
        {part}
      </a>
    ) : part === '/privacy' ? (
      <Link key={i} className='font-semibold text-amber-700 underline underline-offset-2 dark:text-amber-300' to='/privacy'>
        Privacy Policy
      </Link>
    ) : part === '/sponsor' ? (
      <Link key={i} className='font-semibold text-amber-700 underline underline-offset-2 dark:text-amber-300' to='/sponsor'>
        sponsor page
      </Link>
    ) : (
      part
    ),
  );

function Sections({ sections }: { sections: Section[] }) {
  return (
    <div className='mt-10 space-y-9'>
      {sections.map(([title, lines]) => (
        <section key={title}>
          <h2 className='text-xl font-black tracking-tight sm:text-2xl'>{title}</h2>
          {lines.map((line, i) =>
            line.startsWith('- ') ? (
              <p key={i} className='mt-2 flex gap-2.5 text-[17px] leading-[1.65] text-zinc-700 dark:text-zinc-300'>
                <span aria-hidden='true' className='mt-[11px] h-1.5 w-1.5 shrink-0 bg-amber-500' />
                <span>{linkify(line.slice(2))}</span>
              </p>
            ) : (
              <p key={i} className='mt-2.5 text-[17px] leading-[1.65] text-zinc-700 dark:text-zinc-300'>
                {linkify(line)}
              </p>
            ),
          )}
        </section>
      ))}
    </div>
  );
}

function Shell({ page, children, jsonLdType = 'WebPage' }: { page: InfoPage; children?: React.ReactNode; jsonLdType?: string }) {
  return (
    <>
      <SEO
        title={page.title}
        description={page.description}
        url={`${SITE}${page.path}`}
        structuredData={[
          {
            '@context': 'https://schema.org',
            '@type': jsonLdType,
            name: page.heading,
            url: `${SITE}${page.path}`,
            description: page.description,
          },
          breadcrumbJsonLd([{ name: page.heading, path: page.path }]),
        ]}
      />
      <div className='mx-auto max-w-[720px] px-4 py-10 text-zinc-950 sm:px-6 sm:py-14 dark:text-zinc-50'>
        <p className='pixel-label mb-3 inline-flex items-center gap-2 rounded-[3px] bg-zinc-950 px-2.5 py-1 text-[11px] font-black text-amber-300 dark:bg-amber-400 dark:text-zinc-950'>
          <span aria-hidden='true' className='h-1.5 w-1.5 bg-amber-400 dark:bg-zinc-950' />
          Collective AI Tools
        </p>
        <h1 className='text-4xl font-black tracking-tight sm:text-5xl'>{page.heading}</h1>
        <p className='mt-4 text-lg leading-relaxed text-zinc-600 dark:text-zinc-300'>{page.lead}</p>
        <p className='mt-3 font-mono text-xs text-zinc-500 dark:text-zinc-400'>Last updated {INFO_UPDATED}</p>
        {children}
        <Sections sections={page.sections} />
      </div>
    </>
  );
}

export function TermsPage() {
  return <Shell page={TERMS as unknown as InfoPage} />;
}

export function PrivacyPage() {
  return <Shell page={PRIVACY as unknown as InfoPage} />;
}

export function SponsorPage() {
  return (
    <Shell page={SPONSOR_PAGE as unknown as InfoPage}>
      <div className='mt-10 space-y-4'>
        {SPONSOR_PAGE.placements.map((placement: { name: string; where: string; benefit: string }) => (
          <section
            key={placement.name}
            className='rounded-xl border border-black/10 bg-white p-5 shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]'
          >
            <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
              <h2 className='text-xl font-black tracking-tight'>{placement.name}</h2>
              <span className='rounded-[3px] bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-amber-300 dark:bg-amber-400 dark:text-zinc-950'>
                Sponsored
              </span>
            </div>
            <p className='mt-1 font-mono text-xs text-amber-700 dark:text-amber-300'>{placement.where}</p>
            <p className='mt-2.5 text-[17px] leading-[1.65] text-zinc-700 dark:text-zinc-300'>{placement.benefit}</p>
          </section>
        ))}
      </div>

      <div className='mt-8'>
        <p className='mb-3 text-sm font-bold text-zinc-500 dark:text-zinc-400'>This is the card your tool runs in:</p>
        <SponsorCard />
      </div>

      <a
        href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Sponsor pricing')}`}
        className='mt-10 flex min-h-12 items-center justify-center gap-2 rounded-md bg-zinc-950 px-5 py-3 text-base font-bold text-amber-300 shadow-[3px_3px_0_#ffb020] transition-colors hover:bg-zinc-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 motion-safe:active:scale-[0.99] dark:bg-amber-400 dark:text-zinc-950 dark:hover:bg-amber-300'
      >
        <Mail aria-hidden='true' className='h-5 w-5' />
        Email for pricing
        <ArrowUpRight aria-hidden='true' className='h-4 w-4' />
      </a>

      <div className='mt-12 space-y-7'>
        <h2 className='text-2xl font-black tracking-tight'>Sponsor FAQ</h2>
        {(SPONSOR_PAGE.faqs as [string, string][]).map(([question, answer]) => (
          <section key={question}>
            <h3 className='text-lg font-black tracking-tight'>{question}</h3>
            <p className='mt-1.5 text-[17px] leading-[1.65] text-zinc-700 dark:text-zinc-300'>{answer}</p>
          </section>
        ))}
      </div>
    </Shell>
  );
}
