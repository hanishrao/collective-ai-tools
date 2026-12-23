import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, Heart, RefreshCw, TrendingUp } from 'lucide-react';
import { cn } from '../lib/utils';
import { sanitizeUrl } from '../lib/sanitizeUrl';
import {
  TRENDING_COLLECTION_URL,
  fetchHuggingFaceTrending,
  formatParameters,
  huggingFaceTask,
  type HuggingFaceKind,
  type HuggingFacePayload,
} from '../lib/huggingFaceTrending';

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500';

function formatUpdated(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
}

export default function TrendingHuggingFace({ kind }: { kind: HuggingFaceKind }) {
  const [payload, setPayload] = useState<HuggingFacePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const label = kind === 'models' ? 'models' : 'datasets';

  const load = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setPayload(await fetchHuggingFaceTrending(kind));
    } catch {
      setError(`Could not load trending Hugging Face ${label}`);
    } finally {
      setLoading(false);
    }
  }, [kind, label]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error && !payload)
    return (
      <div
        role="alert"
        className="rounded-xl border border-amber-500/50 bg-amber-400/10 p-8 text-center text-zinc-800 dark:text-zinc-200"
      >
        {error}
        <button
          type="button"
          onClick={() => void load()}
          className={cn(
            'mx-auto mt-2 block text-sm font-bold text-amber-700 underline underline-offset-4 hover:text-amber-600 dark:text-amber-300',
            focusRing,
          )}
        >
          Retry
        </button>
      </div>
    );

  const items = payload?.items ?? [];
  return (
    <div className="text-zinc-950 dark:text-zinc-50">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {loading && !payload
            ? `Loading trending ${label}…`
            : `${items.length} ${label}, ranked by Hugging Face trending score`}
          {payload?.updated_at && (
            <>
              {' · Updated '}
              <time dateTime={payload.updated_at}>
                {formatUpdated(payload.updated_at)}
              </time>
            </>
          )}
        </p>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className={cn(
            'inline-flex shrink-0 items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-600 transition-colors hover:border-amber-500 hover:text-zinc-950 disabled:opacity-70 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-50',
            focusRing,
          )}
        >
          <RefreshCw
            aria-hidden="true"
            className={cn('h-3.5 w-3.5', loading && 'animate-spin')}
          />
          Refresh
        </button>
      </div>

      {loading && !payload ? (
        <div
          role="status"
          aria-label={`Loading trending ${label}`}
          className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900"
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex animate-pulse items-start gap-5 p-5">
              <div className="h-4 w-8 rounded bg-zinc-200 dark:bg-zinc-800" />
              <div className="min-w-0 flex-1">
                <div className="mb-2 h-5 w-1/3 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-4 w-2/3 rounded bg-zinc-100 dark:bg-zinc-800" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          No trending {label} right now. Check back soon.
        </div>
      ) : (
        <ol
          aria-label={`Trending Hugging Face ${label}`}
          className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900"
        >
          {items.map((item, index) => {
            const rank = item.rank || index + 1;
            const task = huggingFaceTask(item);
            const details = [
              task,
              item.library,
              formatParameters(item.parameters),
              item.licenses?.[0] ? `license ${item.licenses[0]}` : undefined,
            ].filter(Boolean);
            return (
              <li key={item.id}>
                <a
                  href={sanitizeUrl(item.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'group flex items-start gap-3 p-4 transition-colors hover:bg-amber-400/10 sm:gap-5 sm:p-5',
                    'focus-visible:outline-offset-[-2px]',
                    focusRing,
                  )}
                >
                  <span
                    aria-label={`Rank ${rank}`}
                    className={cn(
                      'w-8 shrink-0 pt-0.5 text-center font-mono text-sm font-black tabular-nums',
                      rank <= 3
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-zinc-400 dark:text-zinc-500',
                    )}
                  >
                    {String(rank).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h4 className="line-clamp-1 break-all text-base font-bold leading-tight text-zinc-950 transition-colors group-hover:text-amber-700 dark:text-zinc-50 dark:group-hover:text-amber-300">
                      {item.id}
                    </h4>
                    {details.length > 0 && (
                      <p className="mt-1 line-clamp-1 text-sm text-zinc-600 dark:text-zinc-400">
                        {details.join(' · ')}
                      </p>
                    )}
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs tabular-nums text-zinc-600 dark:text-zinc-300">
                      {typeof item.downloads_30d === 'number' && (
                        <span className="inline-flex items-center gap-1">
                          <Download aria-hidden="true" className="h-3.5 w-3.5" />
                          {item.downloads_30d.toLocaleString()} downloads (30d)
                        </span>
                      )}
                      {typeof item.likes === 'number' && (
                        <span className="inline-flex items-center gap-1">
                          <Heart aria-hidden="true" className="h-3.5 w-3.5" />
                          {item.likes.toLocaleString()} likes
                        </span>
                      )}
                      {typeof item.trending_score === 'number' && (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-300">
                          <TrendingUp aria-hidden="true" className="h-3.5 w-3.5" />
                          trending {item.trending_score.toLocaleString()}
                        </span>
                      )}
                      <span className="font-semibold">Visit</span>
                    </div>
                  </div>
                  <ExternalLink
                    aria-hidden="true"
                    className="mt-1 h-4 w-4 shrink-0 text-zinc-300 transition-colors group-hover:text-amber-600 dark:text-zinc-600 dark:group-hover:text-amber-400"
                  />
                </a>
              </li>
            );
          })}
        </ol>
      )}

      <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
        Source:{' '}
        <a
          className="font-semibold underline underline-offset-2 hover:text-amber-700 dark:hover:text-amber-300"
          href={sanitizeUrl(payload?.source || 'https://huggingface.co')}
          target="_blank"
          rel="noopener noreferrer"
        >
          Hugging Face
        </a>{' '}
        via{' '}
        <a
          className="font-semibold underline underline-offset-2 hover:text-amber-700 dark:hover:text-amber-300"
          href={TRENDING_COLLECTION_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          hanishrao/trending-collection
        </a>
        .
      </p>
    </div>
  );
}
