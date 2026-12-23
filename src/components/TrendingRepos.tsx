import React, { useEffect, useState } from 'react';
import { usePublicData } from '@/context/PublicDataContext';
import { Star, GitBranch, ExternalLink, RefreshCw } from 'lucide-react';
import { cn } from '../lib/utils';
import { sanitizeUrl } from '../lib/sanitizeUrl';

interface Repo {
  title: string;
  link: string;
  description: string;
  language: string;
  pubDate: string;
}

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500';

const TrendingRepos: React.FC = () => {
  const initial = usePublicData<{ data: Repo[] }>('/api/trending-repos');
  const [repos, setRepos] = useState<Repo[]>(initial?.data ?? []);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState('');

  const fetchRepos = async () => {
    setLoading(!initial);
    try {
      const res = await fetch('/api/trending-repos');
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setRepos(data.data || []);
    } catch {
      setError('Could not load trending repos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRepos();
  }, []);

  const parseRepoData = (repo: Repo) => {
      // Attempt to extract metadata from description if API dumps it there
      let cleanDesc = repo.description || '';
      let stars = '';
      let forks = '';

      // Regex to find "Stars: 1234" and "Forks: 123"
      const starsMatch = cleanDesc.match(/Stars:\s*(\d+)/i);
      const forksMatch = cleanDesc.match(/Forks:\s*(\d+)/i);

      if (starsMatch) stars = starsMatch[1];
      if (forksMatch) forks = forksMatch[1];

      // Clean the description of these artifacts
      cleanDesc = cleanDesc.replace(/Language:.*$/, '').replace(/Stars:.*$/, '').trim();

      return {
          ...repo,
          cleanDesc,
          stars,
          forks
      };
  };

  if (error) return (
       <div role="alert" className="rounded-xl border border-amber-500/50 bg-amber-400/10 p-8 text-center text-zinc-800 dark:text-zinc-200">
           {error}
           <button type="button" onClick={fetchRepos} className={cn('mx-auto mt-2 block text-sm font-bold text-amber-700 underline underline-offset-4 hover:text-amber-600 dark:text-amber-300', focusRing)}>Retry</button>
       </div>
  );

  return (
    <div className="text-zinc-950 dark:text-zinc-50">
      <div className="mb-4 flex items-center justify-between gap-3">
           <p className="text-sm text-zinc-500 dark:text-zinc-400">
             {loading ? 'Loading trending repos…' : `${repos.length} repo${repos.length !== 1 ? 's' : ''}, ranked by today's trend`}
           </p>
           <button
                type="button"
                onClick={fetchRepos}
                disabled={loading}
                className={cn(
                    'inline-flex shrink-0 items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-600 transition-colors hover:border-amber-500 hover:text-zinc-950 disabled:opacity-70 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-50',
                    focusRing
                )}
            >
                <RefreshCw aria-hidden="true" className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
                Refresh
            </button>
      </div>

      {loading ? (
        <div role="status" aria-label="Loading trending repos" className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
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
      ) : repos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          No trending repos right now. Check back soon.
        </div>
      ) : (
        <ol
          aria-label="Trending AI repositories"
          className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900"
        >
            {repos.map((rawRepo, idx) => {
                const repo = parseRepoData(rawRepo);
                return (
                    <li key={idx}>
                    <a
                        href={sanitizeUrl(repo.link)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn('group flex items-start gap-3 p-4 transition-colors hover:bg-amber-400/10 sm:gap-5 sm:p-5', 'focus-visible:outline-offset-[-2px]', focusRing)}
                    >
                        <span
                          aria-label={`Rank ${idx + 1}`}
                          className={cn(
                            'w-8 shrink-0 pt-0.5 text-center font-mono text-sm font-black tabular-nums',
                            idx < 3 ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400 dark:text-zinc-500'
                          )}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>

                        <div className="min-w-0 flex-1">
                            <h4 className="line-clamp-1 break-words text-base font-bold leading-tight text-zinc-950 transition-colors group-hover:text-amber-700 dark:text-zinc-50 dark:group-hover:text-amber-300">
                                 {repo.title.replace(/\s+/g, '')}
                            </h4>

                            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                                {repo.cleanDesc}
                            </p>

                            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                                    <span aria-hidden="true" className={cn('h-1.5 w-1.5 rounded-full bg-amber-500', !repo.language && 'opacity-0')} />
                                    {repo.language || 'Unknown'}
                                </span>

                                {repo.stars && (
                                    <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-zinc-700 dark:text-zinc-200">
                                        <Star aria-hidden="true" className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                                        {parseInt(repo.stars).toLocaleString('en-US')}
                                        <span className="sr-only">stars</span>
                                    </span>
                                )}
                                {repo.forks && (
                                    <span className="inline-flex items-center gap-1 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                                        <GitBranch aria-hidden="true" className="h-3.5 w-3.5" />
                                        {parseInt(repo.forks).toLocaleString('en-US')}
                                        <span className="sr-only">forks</span>
                                    </span>
                                )}
                            </div>
                        </div>

                        <ExternalLink aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-zinc-300 transition-colors group-hover:text-amber-600 dark:text-zinc-600 dark:group-hover:text-amber-400" />
                    </a>
                    </li>
                );
            })}
        </ol>
      )}

    </div>
  );
};

export default TrendingRepos;
