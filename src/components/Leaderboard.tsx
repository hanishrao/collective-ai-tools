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
import SEO from './SEO';
import { Button } from './ui/button';

interface RankedTool {
  _id: string;
  name: string;
  description: string;
  rank: number;
  categories?: { _id: string; name: string }[];
}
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
      className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
        active
          ? direction === 1
            ? 'bg-orange-100 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400'
            : 'bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400'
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
  const initial = usePublicData<{ data: RankedTool[] }>('/api/ai-tools/leaderboard');
  const [result, setResult] = useState<Result>(initial ? { state: 'ready', tools: initial.data } : { state: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/ai-tools/leaderboard', {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Leaderboard unavailable');
        const body = await response.json();
        if (body.metric !== 'votes' || !Array.isArray(body.data))
          throw new Error('Invalid leaderboard');
        if (!controller.signal.aborted)
          setResult({ state: 'ready', tools: body.data });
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
          className='mx-auto mb-4 h-9 w-9 text-blue-600 dark:text-blue-400'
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
      className='divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-800'
    >
      {result.tools.map(tool => (
        <li key={tool._id} className='flex items-stretch'>
          <Link
            to={toolPath(tool._id)}
            className='group flex min-w-0 flex-1 items-start gap-3 p-4 transition-colors hover:bg-gray-50 focus-visible:outline-offset-[-4px] focus-visible:outline-blue-500 sm:gap-6 sm:p-6 dark:hover:bg-gray-700/40'
          >
            <span
              className='w-8 shrink-0 pt-1 text-lg font-semibold tabular-nums text-gray-500 dark:text-gray-400'
              aria-label={`Rank ${tool.rank}`}
            >
              {tool.rank}
            </span>
            <div className='min-w-0 flex-1'>
              <div className='flex items-center gap-2'>
                <h2 className='min-w-0 break-words text-lg font-semibold group-hover:text-blue-600 dark:group-hover:text-blue-400'>
                  {tool.name}
                </h2>
                <ArrowUpRight
                  aria-hidden='true'
                  className='h-4 w-4 shrink-0 text-gray-400'
                />
              </div>
              <p className='mt-1 line-clamp-2 break-words text-sm leading-relaxed text-gray-600 dark:text-gray-300'>
                {cleanToolDescription(tool.description)}
              </p>
              {Boolean(tool.categories?.length) && (
                <p className='mt-2 break-words text-xs text-gray-500 dark:text-gray-400'>
                  {tool.categories?.map(category => category.name).join(' · ')}
                </p>
              )}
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
    <div className='mx-auto max-w-5xl px-4 py-10 text-gray-900 sm:px-6 sm:py-14 dark:text-white'>
      <SEO
        title='Top Voted AI Tools | Collective AI Tools'
        description='Discover the AI tools the Collective AI community votes up, ranked by community votes.'
        url='https://collectiveai.tools/leaderboard'
      />
      <Link
        to='/'
        className='inline-flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600 dark:text-gray-300'
      >
        <ArrowLeft aria-hidden='true' className='h-4 w-4' />
        Back to discovery
      </Link>
      <header className='mb-8 mt-8'>
        <p className='mb-3 text-sm font-semibold text-blue-600 dark:text-blue-400'>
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
      <section aria-label='Leaderboard rankings'>
        <Rankings
          key={attempt}
          onRetry={() => setAttempt(value => value + 1)}
        />
      </section>
      <aside className='mt-8 rounded-xl bg-gray-100 p-5 text-sm leading-relaxed text-gray-600 dark:bg-gray-800 dark:text-gray-300'>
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
