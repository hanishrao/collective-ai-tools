import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bookmark } from 'lucide-react';
import SEO from './SEO';
import type { FavoriteEntry } from '@/lib/favoritesStore';

export default function SharedCollection() {
  const { token = '' } = useParams();
  return <SharedCollectionContent key={token} token={token} />;
}
function SharedCollectionContent({ token }: { token: string }) {
  const [collection, setCollection] = useState<{
    name: string;
    entries: FavoriteEntry[];
  }>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(
          `/api/favorites/shared/${encodeURIComponent(token)}`,
          { signal: controller.signal, cache: 'no-store' }
        );
        if (!response.ok)
          throw new Error(
            response.status === 404
              ? 'This collection is unavailable. Its link may have been revoked or the collection deleted.'
              : 'Could not load this collection. Please try again.'
          );
        const data = await response.json();
        if (!controller.signal.aborted) {
          setCollection(data.collection);
          setError('');
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setCollection(undefined);
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load this collection.'
          );
        }
      }
    }
    void load();
    const refresh = () => {
      void load();
    };
    window.addEventListener('focus', refresh);
    return () => {
      controller.abort();
      window.removeEventListener('focus', refresh);
    };
  }, [token, attempt]);
  return (
    <section className='mx-auto max-w-5xl space-y-6 px-4 py-12 text-zinc-950 sm:px-6 dark:text-zinc-50'>
      <SEO
        title={
          collection
            ? `${collection.name} — Shared collection`
            : 'Shared collection'
        }
        description='A read-only collection of AI tools and resources.'
        noindex
        aiFriendly={false}
      />
      <Link
        to='/'
        className='inline-flex items-center gap-2 text-sm font-semibold text-zinc-600 transition-colors hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-zinc-400 dark:hover:text-amber-300'
      >
        <ArrowLeft aria-hidden='true' className='h-4 w-4' />
        Explore the directory
      </Link>
      {error ? (
        <div
          role='alert'
          className='space-y-3 rounded-lg border border-black/10 bg-white p-6 text-zinc-700 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-300'
        >
          <h1 className='text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50'>Collection unavailable</h1>
          <p>{error}</p>
          <button
            className='rounded-md bg-amber-400 px-4 py-2 text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
            onClick={() => {
              setError('');
              setAttempt(value => value + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : !collection ? (
        <p role='status' className='text-zinc-600 dark:text-zinc-400'>Loading collection…</p>
      ) : (
        <>
          <header>
            <p className='flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300'>
              <Bookmark aria-hidden='true' className='h-3.5 w-3.5 fill-amber-400 text-amber-500' />
              Shared collection · Read only
            </p>
            <h1 className='mt-2 break-words text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50'>
              {collection.name}
            </h1>
            <p className='mt-2 font-mono text-sm text-zinc-500 dark:text-zinc-400'>
              {collection.entries.length} saved items
            </p>
          </header>
          {!collection.entries.length ? (
            <p className='rounded-lg border border-dashed border-black/15 bg-white/60 p-6 text-zinc-600 dark:border-white/15 dark:bg-[#14120e] dark:text-zinc-400'>
              This collection is empty.
            </p>
          ) : (
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
              {collection.entries.map(item => (
                <Link
                  key={JSON.stringify([item.type, item.key])}
                  to={`/?q=${encodeURIComponent(item.key)}`}
                  className='group min-w-0 rounded-lg border border-black/10 bg-white p-5 transition-colors hover:border-amber-500 hover:bg-amber-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-white/10 dark:bg-[#14120e] dark:hover:border-amber-400/60 dark:hover:bg-amber-400/5'
                >
                  <span className='font-mono text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300'>
                    {item.type}
                  </span>
                  <h2 className='mt-1 break-words font-bold text-zinc-950 dark:text-zinc-50'>
                    {item.key}
                  </h2>
                  <p className='mt-3 inline-flex items-center gap-1 text-sm font-semibold text-zinc-500 transition-colors group-hover:text-amber-700 dark:text-zinc-400 dark:group-hover:text-amber-300'>
                    Find in directory
                    <ArrowRight aria-hidden='true' className='h-3.5 w-3.5' />
                  </p>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
