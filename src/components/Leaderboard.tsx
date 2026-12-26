import { useEffect, useRef, useState } from 'react';
import { usePublicData } from '@/context/PublicDataContext';
import { Link } from 'react-router-dom';
import {
  ArrowBigDown,
  ArrowBigUp,
  ArrowLeft,
  ArrowUpRight,
  Trophy,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cleanToolDescription, toolPath } from '@/lib/toolDetails';
import { fetchLeaderboard, LEADERBOARD_ENDPOINT, type RankedTool } from '@/lib/leaderboard';
import SEO from './SEO';
import { Button } from './ui/button';
import { ListingLogo } from './listing/ListingLogo';
import { PricingBadge } from './listing/PricingBadge';
import { listStructuredData } from '../../ssr/structured-data.mjs';
import { SponsorCard } from './SponsorCard';

type VoteValue = -1 | 0 | 1;
type VoteMap = Record<string, VoteValue>;
type Result =
  | { state: 'loading' }
  | { state: 'error' }
  | { state: 'ready'; tools: RankedTool[] };

function VoteButton({
  direction,
  tool,
  active,
  onVote,
}: {
  direction: 1 | -1;
  tool: RankedTool;
  active: boolean;
  onVote: (toolId: string, direction: 1 | -1) => void;
}) {
  const Icon = direction === 1 ? ArrowBigUp : ArrowBigDown;
  return (
    <button
      type='button'
      aria-label={`${direction === 1 ? 'Upvote' : 'Downvote'} ${tool.name}`}
      aria-pressed={active}
      onClick={() => onVote(tool._id, direction)}
      className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
        active
          ? direction === 1
            ? 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300'
            : 'bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950'
          : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
      }`}
    >
      <Icon aria-hidden='true' className='h-6 w-6' />
    </button>
  );
}

function Rankings({ onRetry }: { onRetry: () => void }) {
  const { user } = useAuth();
  const [votes, setVotes] = useState<VoteMap>({});
  const saved = useRef<VoteMap>({});
  const wanted = useRef<VoteMap>({});
  const sending = useRef(new Set<string>());
  const shownVotes = user ? votes : {};
  const [voteNotice, setVoteNotice] = useState<'signin' | 'error' | null>(null);
  const initial = usePublicData<{ data: RankedTool[] }>(LEADERBOARD_ENDPOINT);
  const [result, setResult] = useState<Result>(initial ? { state: 'ready', tools: initial.data } : { state: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const tools = await fetchLeaderboard(controller.signal);
        if (!controller.signal.aborted) setResult({ state: 'ready', tools });
      } catch {
        if (!controller.signal.aborted) setResult({ state: 'error' });
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    saved.current = {};
    wanted.current = {};
    if (!user) return;
    const controller = new AbortController();
    fetch('/api/ai-tools/votes/mine', { signal: controller.signal })
      .then(response => (response.ok ? response.json() : null))
      .then(body => {
        if (!body?.votes || controller.signal.aborted) return;
        saved.current = { ...body.votes, ...saved.current };
        wanted.current = { ...body.votes, ...wanted.current };
        setVotes(wanted.current);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [user]);

  function handleVote(toolId: string, direction: 1 | -1) {
    if (!user) {
      setVoteNotice('signin');
      return;
    }
    const next: VoteValue = (wanted.current[toolId] ?? 0) === direction ? 0 : direction;
    wanted.current = { ...wanted.current, [toolId]: next };
    setVoteNotice(null);
    setVotes(current => ({ ...current, [toolId]: next }));
    if (!sending.current.has(toolId)) void syncVote(toolId);
  }

  // One request per tool at a time; after each response, send again only if the latest click differs.
  async function syncVote(toolId: string) {
    sending.current.add(toolId);
    const rollback = (notice: 'signin' | 'error') => {
      const value = saved.current[toolId] ?? 0;
      wanted.current = { ...wanted.current, [toolId]: value };
      setVotes(current => ({ ...current, [toolId]: value }));
      setVoteNotice(notice);
    };
    try {
      while ((wanted.current[toolId] ?? 0) !== (saved.current[toolId] ?? 0)) {
        const value = wanted.current[toolId] ?? 0;
        const response = await fetch(`/api/ai-tools/${toolId}/vote`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ value }),
        });
        if (response.status === 401) return rollback('signin');
        if (!response.ok) return rollback('error');
        saved.current = { ...saved.current, [toolId]: value };
      }
    } catch {
      rollback('error');
    } finally {
      sending.current.delete(toolId);
    }
  }

  if (result.state === 'loading')
    return (
      <p
        role='status'
        className='py-16 text-center text-gray-600 dark:text-gray-300'
      >
        Loading leaderboard…
      </p>
    );
  if (result.state === 'error')
    return (
      <div role='alert' className='py-10 text-center'>
        <p>Could not load the leaderboard. Please try again.</p>
        <Button variant='outline' className='mt-4' onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  if (!result.tools.length)
    return (
      <div className='rounded-2xl border border-dashed border-gray-300 px-6 py-16 text-center dark:border-gray-700'>
        <Trophy
          aria-hidden='true'
          className='mx-auto mb-4 h-9 w-9 text-amber-600 dark:text-amber-300'
        />
        <h2 className='text-xl font-semibold'>The leaderboard is warming up</h2>
        <p className='mx-auto mt-3 max-w-md text-gray-600 dark:text-gray-300'>
          Tools will appear once people start voting. We don’t fill the
          rankings with estimated or seeded placeholders.
        </p>
        <Button asChild className='mt-6'>
          <Link to='/tools'>Explore tools</Link>
        </Button>
      </div>
    );
  return (
    <>
    {voteNotice && (
      <div
        role='alert'
        className='mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200'
      >
        {voteNotice === 'signin' ? (
          <Link
            to='/login'
            state={{ from: '/leaderboard' }}
            className='font-semibold underline'
          >
            Sign in to vote
          </Link>
        ) : (
          'Could not save your vote. Please try again.'
        )}
      </div>
    )}
    <ol
      aria-label='Top voted tools'
      className='divide-y divide-black/8 overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:divide-white/8 dark:border-white/10 dark:bg-[#14120e]'
    >
      {result.tools.map(tool => (
        <li key={tool._id} className='flex items-stretch'>
          <Link
            to={toolPath(tool._id)}
            className='group grid min-w-0 flex-1 grid-cols-[1.5rem_2.75rem_minmax(0,1fr)] items-start gap-x-3 gap-y-1.5 p-4 transition-colors hover:bg-gray-50 focus-visible:outline-offset-[-4px] focus-visible:outline-amber-500 sm:flex sm:gap-6 sm:p-6 dark:hover:bg-gray-700/40'
          >
            <span
              className={`w-6 shrink-0 text-center font-mono text-xs font-black tabular-nums sm:w-8 sm:text-sm ${tool.rank <= 3 ? 'text-amber-600 dark:text-amber-300' : 'text-zinc-400 dark:text-zinc-500'}`}
              aria-label={`Rank ${tool.rank}`}
            >
              {String(tool.rank).padStart(2, '0')}
            </span>
            <ListingLogo title={tool.name} logoUrl={tool.logoUrl} url={tool.website ?? tool.url} className="h-11 w-11 text-sm sm:text-[13px]" />
            <div className='contents sm:block sm:min-w-0 sm:flex-1'>
              <div className='col-start-3 row-start-1 flex items-center gap-2 self-center sm:self-auto'>
                <h2 className='min-w-0 break-words text-base font-bold group-hover:text-amber-700 dark:group-hover:text-amber-300'>
                  {tool.name}
                </h2>
                <ArrowUpRight
                  aria-hidden='true'
                  className='h-4 w-4 shrink-0 text-gray-400'
                />
              </div>
              <p className='col-span-3 row-start-2 line-clamp-3 break-words text-[15px] leading-snug text-zinc-700 dark:text-zinc-300 sm:mt-0.5 sm:line-clamp-1 sm:text-sm sm:text-zinc-600 sm:dark:text-zinc-400'>
                {cleanToolDescription(tool.description)}
              </p>
              <div className='col-span-3 row-start-3 flex min-w-0 flex-nowrap items-center gap-x-2 overflow-hidden font-mono text-xs sm:mt-1 sm:flex-wrap sm:text-[11px] text-zinc-500'>
                {Boolean(tool.categories?.length) && (
                  <span className='break-words'>
                    {tool.categories?.map(category => category.name).join(' · ')}
                  </span>
                )}
                {Boolean(tool.categories?.length) && tool.pricing?.[0]?.name && (
                  <span aria-hidden='true'>·</span>
                )}
                <PricingBadge
                  pricing={tool.pricing?.[0]?.name}
                  className='shrink-0 px-1.5 py-px text-[11px] sm:text-[10px]'
                />
              </div>
            </div>
          </Link>
          <div className='flex shrink-0 flex-col items-center justify-center gap-1 pr-3 sm:pr-6'>
            <VoteButton direction={1} tool={tool} active={shownVotes[tool._id] === 1} onVote={handleVote} />
            <VoteButton direction={-1} tool={tool} active={shownVotes[tool._id] === -1} onVote={handleVote} />
          </div>
        </li>
      ))}
    </ol>
    </>
  );
}

export default function Leaderboard() {
  const [attempt, setAttempt] = useState(0);
  return (
    <div className='mx-auto max-w-[1440px] px-4 py-10 text-gray-900 sm:px-6 sm:py-14 dark:text-white'>
      <SEO
        title='AI Tools Leaderboard — Community Votes, No Pay-to-Rank | Collective AI Tools'
        description='AI tools ranked by signed-in community votes. No pay-to-rank, no seeded scores, vote totals intentionally hidden.'
        url='https://collectiveai.tools/leaderboard'
        structuredData={listStructuredData('AI Tools Leaderboard', '/leaderboard')}
      />
      <Link
        to='/'
        className='inline-flex items-center gap-2 text-sm font-semibold text-zinc-600 hover:text-amber-700 dark:text-zinc-300 dark:hover:text-amber-300'
      >
        <ArrowLeft aria-hidden='true' className='h-4 w-4' />
        Back to discovery
      </Link>
      <header className='mb-8 mt-8'>
        <p className='mb-3 text-sm font-semibold text-amber-600 dark:text-amber-300'>
          Tool leaderboard
        </p>
        <h1 className='text-3xl font-bold tracking-tight sm:text-5xl'>
          Top voted tools
        </h1>
        <p className='mt-4 max-w-2xl text-gray-600 dark:text-gray-300'>
          See what the Collective AI community is voting up. The top 50 tools,
          ranked by votes. Sign in to cast yours.
        </p>
      </header>
      <div className='mb-4'><SponsorCard /></div>
      <section aria-label='Leaderboard rankings'>
        <Rankings
          key={attempt}
          onRetry={() => setAttempt(value => value + 1)}
        />
      </section>
      <aside className='mt-8 rounded-xl border border-black/10 bg-white p-5 text-sm leading-relaxed text-zinc-600 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-300'>
        <h2 className='mb-2 font-semibold text-gray-900 dark:text-white'>
          How rankings work
        </h2>
        <p>
          Signed-in users can upvote or downvote each tool once. Selecting the
          arrow you already chose removes your vote. Rankings reflect community
          votes only, and we don’t show vote totals.
        </p>
      </aside>
    </div>
  );
}
