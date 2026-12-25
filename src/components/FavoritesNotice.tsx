import { Bookmark, Loader2 } from 'lucide-react';
import { useFavoritesStatus } from '@/hooks/useFavorites';

export default function FavoritesNotice() {
  const { error, isSyncing, retry } = useFavoritesStatus();
  if (!error && !isSyncing) return null;
  return (
    <div className='fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-xl rounded-lg border border-black/10 bg-white p-4 text-sm text-zinc-900 shadow-[4px_4px_0_rgb(255_176_32/0.45)] dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-100'>
      {error ? (
        <div role='alert' className='flex items-center justify-between gap-4'>
          <p className='flex min-w-0 items-start gap-2'>
            <Bookmark
              aria-hidden='true'
              className='mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400'
            />
            <span className='min-w-0 break-words'>{error}</span>
          </p>
          <button
            type='button'
            onClick={retry}
            className='shrink-0 rounded-md bg-amber-400 px-3 py-2 font-bold text-zinc-950 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
          >
            Retry
          </button>
        </div>
      ) : (
        <p
          role='status'
          className='flex items-center gap-2 text-zinc-600 dark:text-zinc-300'
        >
          <Loader2
            aria-hidden='true'
            className='h-4 w-4 shrink-0 animate-spin text-amber-600 dark:text-amber-400'
          />
          Syncing favorites…
        </p>
      )}
    </div>
  );
}
