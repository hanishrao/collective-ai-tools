import { useEffect, useState } from 'react';
import { usePublicData } from '@/context/PublicDataContext';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  ChevronRight,
  ExternalLink,
  Eye,
} from 'lucide-react';
import type { AITool } from '@/lib/api';
import { captureEvent } from '@/lib/analytics';
import { recordResourceClick } from '@/lib/engagement';
import {
  BADGE_ALT,
  badgePath,
  badgeSnippet,
  cleanToolDescription,
  recordToolView,
  toolPath,
  toolWebsite,
} from '@/lib/toolDetails';
import { useFavorites } from '@/hooks/useFavorites';
import SEO from './SEO';
import { toolStructuredData } from '../../ssr/structured-data.mjs';
import ReviewSection from './ReviewSection';
import { ListingLogo } from './listing/ListingLogo';
import { PricingBadge } from './listing/PricingBadge';
import { Button } from './ui/button';

const surface =
  'rounded-lg border border-black/10 bg-white dark:border-white/10 dark:bg-[#14120e]';
const outlineButton =
  'border-black/15 bg-white hover:border-amber-500 hover:bg-amber-50 dark:border-white/15 dark:bg-[#14120e] dark:hover:bg-amber-400/10';
const amberLink =
  'font-semibold text-amber-700 underline decoration-amber-500/60 underline-offset-2 hover:text-amber-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-amber-300 dark:hover:text-amber-200';

function DetailList({ title, items }: { title: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <section className='space-y-3'>
      <h2 className='flex items-center gap-2 text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50'>
        <span aria-hidden='true' className='h-5 w-1 rounded-full bg-amber-400' />
        {title}
      </h2>
      <ul className='list-disc space-y-2 pl-5 text-zinc-600 marker:text-amber-500 dark:text-zinc-300'>
        {items.map((item, index) => (
          <li key={index} className='whitespace-pre-wrap break-words'>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

function BadgeSection({ id }: { id: string }) {
  const [message, setMessage] = useState('');
  const snippet = badgeSnippet(id);
  return (
    <section className={`${surface} space-y-3 p-5`}>
      <h2 className='text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50'>Add a badge to your site</h2>
      <img src={badgePath(id)} alt={BADGE_ALT} width={220} height={56} />
      <textarea
        aria-label='Badge HTML'
        readOnly
        rows={4}
        value={snippet}
        onFocus={event => event.target.select()}
        className='w-full rounded-md border border-black/15 bg-[#fbf8ef] p-2 font-mono text-xs text-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-white/15 dark:bg-[#100e0a] dark:text-zinc-200'
      />
      <Button
        variant='outline'
        size='sm'
        className={outlineButton}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(snippet);
            setMessage('Copied.');
          } catch {
            setMessage('Select and copy the code above.');
          }
        }}
      >
        Copy badge code
      </Button>
      <p role='status' className='text-sm text-zinc-600 dark:text-zinc-400'>
        {message}
      </p>
    </section>
  );
}

function LoadedTool({ tool, related }: { tool: AITool; related: AITool[] }) {
  const { isFavorite, toggleFavorite, canSave } = useFavorites('tool');
  const [views, setViews] = useState(tool.views ?? 0);
  useEffect(() => {
    let active = true;
    recordToolView(tool._id).then(count => {
      if (active && count !== undefined) setViews(count);
    });
    return () => {
      active = false;
    };
  }, [tool._id]);
  const website = toolWebsite(tool.website || tool.url);
  const description = cleanToolDescription(tool.description);
  const pricingUrl = toolWebsite(tool.pricingUrl);
  const hasDetails = Boolean(
    tool.useCases?.length ||
    tool.limitations?.length ||
    tool.examples?.length ||
    tool.alternatives?.length ||
    tool.pricingDetails
  );
  const pageUrl = `https://collectiveai.tools${toolPath(tool._id)}`;

  return (
    <>
      <SEO
        title={`${tool.name}: Details & Reviews | Collective AI Tools`}
        description={description.slice(0, 160)}
        url={pageUrl}
        structuredData={toolStructuredData(tool, toolPath(tool._id))}
      />
      <header className='space-y-5 border-b border-black/10 pb-8 dark:border-white/10'>
        <nav aria-label='Breadcrumb'>
          <ol className='flex flex-wrap items-center gap-1 font-mono text-xs text-zinc-500 dark:text-zinc-400'>
            <li>
              <Link
                to='/'
                className='rounded-sm font-semibold hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:hover:text-amber-300'
              >
                Discovery
              </Link>
            </li>
            {tool.categories?.[0] && (
              <>
                <li aria-hidden='true'>
                  <ChevronRight className='h-3.5 w-3.5' />
                </li>
                <li>
                  <Link
                    to={`/?q=${encodeURIComponent(tool.categories[0].name)}`}
                    className='rounded-sm font-semibold hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:hover:text-amber-300'
                  >
                    {tool.categories[0].name}
                  </Link>
                </li>
              </>
            )}
            <li aria-hidden='true'>
              <ChevronRight className='h-3.5 w-3.5' />
            </li>
            <li
              aria-current='page'
              className='max-w-full truncate font-bold text-zinc-800 dark:text-zinc-200'
            >
              {tool.name}
            </li>
          </ol>
        </nav>
        <div className='flex items-start gap-4 sm:gap-5'>
          <ListingLogo
            title={tool.name}
            logoUrl={tool.logoUrl}
            url={website || tool.url}
            className='h-16 w-16 text-xl sm:h-20 sm:w-20 sm:text-2xl'
          />
          <div className='min-w-0 flex-1 space-y-3'>
            <h1 className='break-words text-3xl font-black tracking-tight text-zinc-950 sm:text-5xl dark:text-zinc-50'>
              {tool.name}
            </h1>
            <div className='flex flex-wrap items-center gap-2'>
              {tool.pricing?.map(p => (
                <PricingBadge key={p._id} pricing={p.name} />
              ))}
              {tool.categories?.map(c => (
                <span
                  key={c._id}
                  className='inline-flex items-center rounded-[3px] border border-black/10 bg-white px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wide text-zinc-600 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-300'
                >
                  {c.name}
                </span>
              ))}
            </div>
          </div>
        </div>
        <p className='max-w-3xl whitespace-pre-wrap break-words text-lg leading-relaxed text-zinc-600 dark:text-zinc-300'>
          {description}
        </p>
        <div className='flex flex-wrap items-center gap-3'>
          {website && (
            <Button
              asChild
              size='lg'
              className='w-full font-bold shadow-[3px_3px_0_rgb(23_19_10/0.9)] sm:w-auto dark:shadow-[3px_3px_0_rgb(255_176_32/0.35)]'
            >
              <a
                href={website}
                target='_blank'
                rel='noopener noreferrer'
                onClick={() => {
                  void recordResourceClick(tool._id, 'tool');
                  void captureEvent('tool_click', {
                    id: tool._id,
                    name: tool.name,
                    url: tool.url,
                    source: 'tool_detail',
                  });
                }}
              >
                Visit website <ExternalLink className='ml-2 h-4 w-4' />
              </a>
            </Button>
          )}
          <Button
            variant='outline'
            size='lg'
            disabled={!canSave}
            onClick={() => toggleFavorite(tool.name)}
            aria-pressed={isFavorite(tool.name)}
            className={
              isFavorite(tool.name)
                ? 'w-full border-amber-500/60 bg-amber-100 font-bold text-amber-900 hover:bg-amber-200 sm:w-auto dark:border-amber-400/50 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25'
                : `w-full font-bold sm:w-auto ${outlineButton}`
            }
          >
            <Bookmark
              aria-hidden='true'
              className={`mr-2 h-4 w-4 ${isFavorite(tool.name) ? 'fill-current' : ''}`}
            />
            {isFavorite(tool.name) ? 'Saved' : 'Save tool'}
          </Button>
          <a href='#tool-reviews' className={`text-sm ${amberLink}`}>
            Read reviews
          </a>
          <span
            className='inline-flex items-center gap-1.5 font-mono text-sm text-zinc-500 dark:text-zinc-400'
            title='Recorded visits, with repeat visits limited. This is not a unique-user count.'
          >
            <Eye aria-hidden='true' className='h-4 w-4 text-amber-600 dark:text-amber-400' />
            {views.toLocaleString('en-US')} {views === 1 ? 'view' : 'views'}
          </span>
        </div>
        {!!tool.tags?.length && (
          <div className='flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-xs text-zinc-500 dark:text-zinc-400'>
            {tool.tags.map(tag => (
              <span key={tag}>#{tag}</span>
            ))}
          </div>
        )}
      </header>
      <div className='grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_280px]'>
        <div className='min-w-0 space-y-8'>
          {hasDetails && (
            <p className='rounded-lg border border-amber-500/40 bg-amber-50 p-4 text-sm text-zinc-700 dark:bg-amber-400/5 dark:text-zinc-300'>
              Listing details are supplied by contributors and reviewed for
              publication. They are not an independent product test.
            </p>
          )}
          <DetailList title='Ideal use cases' items={tool.useCases} />
          <DetailList title='Limitations' items={tool.limitations} />
          <DetailList title='Examples' items={tool.examples} />
          {!!tool.alternatives?.length && (
            <section className='space-y-3'>
              <h2 className='flex items-center gap-2 text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50'>
                <span aria-hidden='true' className='h-5 w-1 rounded-full bg-amber-400' />
                Suggested alternatives
              </h2>
              <p className='text-sm text-zinc-600 dark:text-zinc-400'>
                Contributor suggestions. Explore the directory to compare
                suitability.
              </p>
              <ul className='space-y-2'>
                {tool.alternatives.map((name, index) => (
                  <li key={index}>
                    <Link
                      to={`/?q=${encodeURIComponent(name)}`}
                      className={amberLink}
                    >
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section id='tool-reviews' className='scroll-mt-24'>
            <ReviewSection targetId={tool._id} targetType='tool' />
          </section>
        </div>
        <aside className='space-y-6'>
          <section className={`${surface} space-y-4 p-5`}>
            <h2 className='text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50'>Pricing</h2>
            <div className='flex flex-wrap gap-2'>
              {tool.pricing?.length ? (
                tool.pricing.map(p => (
                  <PricingBadge key={p._id} pricing={p.name} />
                ))
              ) : (
                <p className='text-sm text-zinc-600 dark:text-zinc-400'>
                  Pricing not provided.
                </p>
              )}
            </div>
            {tool.pricingDetails && (
              <p className='whitespace-pre-wrap break-words text-sm text-zinc-700 dark:text-zinc-300'>
                {tool.pricingDetails}
              </p>
            )}
            <p className='text-sm leading-relaxed text-zinc-600 dark:text-zinc-400'>
              {tool.pricingCheckedAt && pricingUrl
                ? `Pricing checked by contributor on ${tool.pricingCheckedAt}.`
                : 'No pricing verification date provided.'}{' '}
              Check the provider for current plans.
            </p>
            {(pricingUrl || website) && (
              <a
                href={pricingUrl || website}
                target='_blank'
                rel='noopener noreferrer'
                className={`inline-flex items-center gap-1 text-sm ${amberLink}`}
              >
                {pricingUrl ? 'Pricing source' : 'Check provider website'}{' '}
                <ExternalLink className='h-3 w-3' />
              </a>
            )}
          </section>
          <BadgeSection id={tool._id} />
        </aside>
      </div>
      {!!related.length && (
        <section
          aria-labelledby='related-tools-heading'
          className='space-y-4 border-t border-black/10 pt-8 dark:border-white/10'
        >
          <div>
            <h2 id='related-tools-heading' className='flex items-center gap-2 text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50'>
              <span aria-hidden='true' className='h-5 w-1 rounded-full bg-amber-400' />
              Related tools
            </h2>
            <p className='mt-1 text-sm text-zinc-600 dark:text-zinc-400'>
              Tools in the same categories.
            </p>
          </div>
          <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            {related.map(item => (
              <Link
                key={item._id}
                to={toolPath(item._id)}
                className='group block rounded-lg border border-black/10 bg-white p-5 transition-colors hover:border-amber-500 hover:bg-amber-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-white/10 dark:bg-[#14120e] dark:hover:border-amber-400/60 dark:hover:bg-amber-400/5'
              >
                <div className='flex items-center gap-3'>
                  <ListingLogo
                    title={item.name}
                    logoUrl={item.logoUrl}
                    url={item.website || item.url}
                  />
                  <h3 className='min-w-0 break-words font-bold text-zinc-950 group-hover:text-amber-800 dark:text-zinc-50 dark:group-hover:text-amber-200'>
                    {item.name}
                  </h3>
                </div>
                {item.pricing?.[0] && (
                  <div className='mt-3'>
                    <PricingBadge pricing={item.pricing[0].name} />
                  </div>
                )}
                <p className='mt-2 line-clamp-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400'>
                  {cleanToolDescription(item.description)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function ToolDetailContent({ id }: { id: string }) {
  const initial = usePublicData<{ data: AITool; related: AITool[] }>(`/api/ai-tools/${id}`);
  const [result, setResult] = useState<{
    data: AITool;
    related: AITool[];
  } | null>(initial ?? null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setError('');
      try {
        const response = await fetch(
          `/api/ai-tools/${encodeURIComponent(id)}`,
          { signal: controller.signal }
        );
        if (!response.ok)
          throw new Error(
            response.status === 404
              ? 'Tool not found'
              : 'Could not load this tool. Please try again.'
          );
        const data = await response.json();
        if (!controller.signal.aborted) setResult(data);
      } catch (err) {
        if (!controller.signal.aborted)
          setError(
            err instanceof Error ? err.message : 'Could not load this tool.'
          );
      }
    }
    void load();
    return () => controller.abort();
  }, [id, attempt]);
  if (error)
    return (
      <div className='space-y-4 py-12'>
        <SEO
          title={`${error === 'Tool not found' ? 'Tool not found' : 'Tool unavailable'} | Collective AI Tools`}
          url={`https://collectiveai.tools${toolPath(id)}`}
          noindex
        />
        <h1 className='text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50' role='alert'>
          {error}
        </h1>
        <Button
          className='font-bold shadow-[3px_3px_0_rgb(23_19_10/0.9)] dark:shadow-[3px_3px_0_rgb(255_176_32/0.35)]'
          onClick={() => setAttempt(value => value + 1)}
        >
          Try again
        </Button>
      </div>
    );
  if (!result)
    return (
      <p role='status' className='py-12 text-zinc-600 dark:text-zinc-400'>
        Loading tool…
      </p>
    );
  return <LoadedTool tool={result.data} related={result.related} />;
}

export default function ToolDetail() {
  const { toolId = '' } = useParams();
  return (
    <div className='mx-auto max-w-6xl px-4 py-10 text-zinc-950 sm:px-6 dark:text-zinc-50'>
      <Link
        to='/'
        className='mb-8 inline-flex items-center gap-2 text-sm font-semibold text-zinc-600 transition-colors hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-zinc-400 dark:hover:text-amber-300'
      >
        <ArrowLeft aria-hidden='true' className='h-4 w-4' />
        Back to discovery
      </Link>
      <ToolDetailContent key={toolId} id={toolId} />
    </div>
  );
}
