import { afterEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Leaderboard from './Leaderboard';

const auth = vi.hoisted(() => ({ user: null as { id: string } | null }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth }));

afterEach(() => {
  vi.unstubAllGlobals();
  auth.user = null;
});
const setup = () =>
  render(
    <MemoryRouter>
      <Leaderboard />
    </MemoryRouter>
  );
const response = (data: unknown[]) => ({
  ok: true,
  json: async () => ({ data, metric: 'votes', limit: 50 }),
});

it('shows loading then ranked tools linking to their details, not seeded view totals', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(
        response([
          {
            _id: 'abc',
            name: 'Example tool',
            description: 'Description ``',
            rank: 1,
            views: 5000,
            recordedViews: 12,
            score: 9,
            categories: [{ _id: 'cat', name: 'Writing' }],
          },
        ])
      )
  );
  setup();
  expect(screen.getByRole('status')).toHaveTextContent('Loading');
  expect(
    await screen.findByRole('link', { name: /Example tool/ })
  ).toHaveAttribute('href', '/tools/abc');
  expect(screen.queryByText('12')).not.toBeInTheDocument();
  expect(screen.queryByText('9')).not.toBeInTheDocument();
  expect(screen.queryByText('5,000')).not.toBeInTheDocument();
  expect(screen.queryByText(/views/i)).not.toBeInTheDocument();
  expect(screen.getByLabelText('Rank 1')).toHaveTextContent('1');
  expect(screen.getByText('Description')).toBeInTheDocument();
});

it('shows an honest empty state with a browse link', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([])));
  setup();
  expect(
    await screen.findByText('The leaderboard is warming up')
  ).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Explore tools' })).toHaveAttribute(
    'href',
    '/tools'
  );
});

it('offers retry after an API error and recovers', async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce({ ok: false })
    .mockResolvedValueOnce(response([]));
  vi.stubGlobal('fetch', fetcher);
  setup();
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load');
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await screen.findByText('The leaderboard is warming up');
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it('treats malformed responses as errors, not empty rankings', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: null }) })
  );
  setup();
  await screen.findByRole('alert');
});

it('aborts its request when leaving the page', () => {
  const fetcher = vi.fn().mockImplementation(() => new Promise(() => {}));
  vi.stubGlobal('fetch', fetcher);
  const { unmount } = setup();
  const signal = fetcher.mock.calls[0][1].signal;
  unmount();
  expect(signal.aborted).toBe(true);
});

const tools = [
  { _id: 'a', name: 'Alpha', description: 'd', rank: 1, categories: [] },
  { _id: 'b', name: 'Beta', description: 'd', rank: 2, categories: [] },
];
const voteFetch = (
  mine: Record<string, number> = {},
  vote: (init: RequestInit) => unknown = () => ({ ok: true, status: 200, json: async () => ({}) })
) =>
  vi.fn(async (url: string, init?: RequestInit) => {
    if (url === '/api/ai-tools/leaderboard') return response(tools);
    if (url === '/api/ai-tools/votes/mine')
      return { ok: true, json: async () => ({ votes: mine }) };
    return vote(init as RequestInit);
  });
const voteCalls = (fetcher: ReturnType<typeof voteFetch>) =>
  fetcher.mock.calls
    .filter(([url]) => String(url).endsWith('/vote'))
    .map(([url, init]) => [url, JSON.parse(String(init?.body))]);

it('renders accessible vote buttons for every row', async () => {
  vi.stubGlobal('fetch', voteFetch());
  setup();
  const up = await screen.findByRole('button', { name: 'Upvote Alpha' });
  expect(up).toHaveAttribute('aria-pressed', 'false');
  expect(screen.getByRole('button', { name: 'Downvote Beta' })).toBeInTheDocument();
  expect(up.closest('a')).toBeNull();
});

it('does not request votes or POST for guests and offers sign in', async () => {
  const fetcher = voteFetch();
  vi.stubGlobal('fetch', fetcher);
  setup();
  fireEvent.click(await screen.findByRole('button', { name: 'Upvote Alpha' }));
  expect(await screen.findByText('Sign in to vote')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Sign in to vote' })).toHaveAttribute(
    'href',
    '/login'
  );
  expect(voteCalls(fetcher)).toEqual([]);
  expect(fetcher.mock.calls.some(([u]) => u === '/api/ai-tools/votes/mine')).toBe(false);
  expect(screen.getByRole('button', { name: 'Upvote Alpha' })).toHaveAttribute(
    'aria-pressed',
    'false'
  );
});

it('highlights the signed-in user existing votes', async () => {
  auth.user = { id: 'u1' };
  vi.stubGlobal('fetch', voteFetch({ a: 1, b: -1 }));
  setup();
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Upvote Alpha' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
  );
  expect(screen.getByRole('button', { name: 'Downvote Beta' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  expect(screen.getByRole('button', { name: 'Downvote Alpha' })).toHaveAttribute(
    'aria-pressed',
    'false'
  );
});

it('casts, switches and removes a vote', async () => {
  auth.user = { id: 'u1' };
  const fetcher = voteFetch();
  vi.stubGlobal('fetch', fetcher);
  setup();
  const up = await screen.findByRole('button', { name: 'Upvote Alpha' });
  const down = screen.getByRole('button', { name: 'Downvote Alpha' });
  fireEvent.click(up);
  expect(up).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(down);
  expect(up).toHaveAttribute('aria-pressed', 'false');
  expect(down).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(down);
  expect(down).toHaveAttribute('aria-pressed', 'false');
  await waitFor(() => expect(voteCalls(fetcher).at(-1)).toEqual(['/api/ai-tools/a/vote', { value: 0 }]));
  expect(voteCalls(fetcher)[0]).toEqual(['/api/ai-tools/a/vote', { value: 1 }]);
  const init = fetcher.mock.calls.find(([u]) => String(u).endsWith('/vote'))![1]!;
  expect(init.method).toBe('POST');
});

it('rolls back and shows an error when the vote fails', async () => {
  auth.user = { id: 'u1' };
  vi.stubGlobal(
    'fetch',
    voteFetch({}, () => ({ ok: false, status: 500, json: async () => ({}) }))
  );
  setup();
  const up = await screen.findByRole('button', { name: 'Upvote Alpha' });
  fireEvent.click(up);
  expect(up).toHaveAttribute('aria-pressed', 'true');
  expect(await screen.findByRole('alert')).toHaveTextContent(/could not save your vote/i);
  expect(up).toHaveAttribute('aria-pressed', 'false');
});

it('rolls back on network failure', async () => {
  auth.user = { id: 'u1' };
  vi.stubGlobal(
    'fetch',
    voteFetch({ a: 1 }, () => {
      throw new Error('offline');
    })
  );
  setup();
  const up = await screen.findByRole('button', { name: 'Upvote Alpha' });
  await waitFor(() => expect(up).toHaveAttribute('aria-pressed', 'true'));
  fireEvent.click(up);
  expect(up).toHaveAttribute('aria-pressed', 'false');
  await screen.findByRole('alert');
  expect(up).toHaveAttribute('aria-pressed', 'true');
});

it('treats a 401 as signed out and offers sign in', async () => {
  auth.user = { id: 'u1' };
  vi.stubGlobal(
    'fetch',
    voteFetch({}, () => ({ ok: false, status: 401, json: async () => ({}) }))
  );
  setup();
  const up = await screen.findByRole('button', { name: 'Upvote Alpha' });
  fireEvent.click(up);
  expect(await screen.findByRole('link', { name: 'Sign in to vote' })).toBeInTheDocument();
  expect(up).toHaveAttribute('aria-pressed', 'false');
});

it('sends one vote at a time per tool and finishes on the latest choice', async () => {
  auth.user = { id: 'u1' };
  const pending: Array<() => void> = [];
  const fetcher = voteFetch({}, () => new Promise(resolve => pending.push(() => resolve({ ok: true, status: 200, json: async () => ({}) }))));
  vi.stubGlobal('fetch', fetcher);
  setup();
  const up = await screen.findByRole('button', { name: 'Upvote Alpha' });
  const down = screen.getByRole('button', { name: 'Downvote Alpha' });
  fireEvent.click(up);
  fireEvent.click(down);
  expect(voteCalls(fetcher)).toEqual([['/api/ai-tools/a/vote', { value: 1 }]]);
  pending.shift()!();
  await waitFor(() => expect(voteCalls(fetcher)).toHaveLength(2));
  expect(voteCalls(fetcher)[1]).toEqual(['/api/ai-tools/a/vote', { value: -1 }]);
  pending.shift()!();
  await waitFor(() => expect(down).toHaveAttribute('aria-pressed', 'true'));
  expect(up).toHaveAttribute('aria-pressed', 'false');
});

it('keeps a vote clicked before the saved votes finish loading', async () => {
  auth.user = { id: 'u1' };
  let releaseMine: () => void = () => {};
  const fetcher = vi.fn(async (url: string) => {
    if (url === '/api/ai-tools/leaderboard') return response(tools);
    if (url === '/api/ai-tools/votes/mine')
      return new Promise(resolve => { releaseMine = () => resolve({ ok: true, json: async () => ({ votes: { a: -1 } }) }); });
    return { ok: true, status: 200, json: async () => ({}) };
  });
  vi.stubGlobal('fetch', fetcher);
  setup();
  const up = await screen.findByRole('button', { name: 'Upvote Alpha' });
  fireEvent.click(up);
  releaseMine();
  await waitFor(() => expect(fetcher.mock.calls.some(([u]) => u === '/api/ai-tools/votes/mine')).toBe(true));
  await new Promise(r => setTimeout(r, 0));
  expect(up).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Downvote Alpha' })).toHaveAttribute('aria-pressed', 'false');
});
