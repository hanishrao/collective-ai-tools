import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DiscoverBrowse, interleave } from './DiscoverBrowse';

const renderBrowse = () => render(<DiscoverBrowse />, { wrapper: MemoryRouter });

const item = (type: string, id: string, title: string) => ({ id, type, title, subtitle: '', tags: [], href: '#', external: true });

vi.mock('./sources', () => ({
  adaptTool: (x: any) => x,
  adaptMcp: (x: any) => x,
  adaptPrompt: (x: any) => x,
  adaptSkill: (x: any) => x,
  adaptRepo: (x: any) => x,
  SOURCES: [
    {
      type: 'tool', label: 'Tools', seeAllHref: '/tools',
      searchItems: async () => [],
      browseItems: async (_signal: AbortSignal, sort: string, page = 1) => ({
        items: [item('tool', `t${page}`, page > 1 ? 'Tool Page 2' : sort === 'newest' ? 'Tool New' : 'Tool One')],
        total: 2,
        hasMore: page < 2,
      }),
    },
    {
      type: 'repo', label: 'Repos', seeAllHref: '/trending',
      searchItems: async () => [],
      browseItems: async () => ({ items: [item('repo', 'r1', 'Repo One')], total: 1, hasMore: false }),
    },
  ],
}));

vi.mock('./DiscoverCard', () => ({ DiscoverCard: ({ item }: any) => <div>card:{item.type}:{item.title}</div> }));
vi.mock('@/lib/analytics', () => ({ captureEvent: vi.fn() }));
vi.mock('@/components/pwa/CatLoading', () => ({ default: () => <div>cat-loading</div> }));

let observerCallback: IntersectionObserverCallback | null = null;
beforeEach(() => {
  observerCallback = null;
  vi.stubGlobal('IntersectionObserver', class {
    constructor(cb: IntersectionObserverCallback) { observerCallback = cb; }
    observe() {}
    disconnect() {}
    unobserve() {}
  });
});

describe('interleave', () => {
  it('round-robins collections and dedupes', () => {
    const a = [item('tool', '1', 'A1'), item('tool', '2', 'A2')] as any[];
    const b = [item('mcp', '1', 'B1')] as any[];
    expect(interleave([a, b, a]).map((i) => i.title)).toEqual(['A1', 'B1', 'A2']);
  });
});

describe('DiscoverBrowse', () => {
  it('shows the All mixed feed by default', async () => {
    renderBrowse();
    expect(await screen.findByText('card:tool:Tool New')).toBeInTheDocument();
    expect(screen.getByText('card:repo:Repo One')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^All/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('filters the feed to a single type when a chip is selected', async () => {
    const user = userEvent.setup();
    renderBrowse();
    await screen.findByText('card:tool:Tool New');
    await user.click(screen.getByRole('button', { name: /^Repos/ }));
    expect(await screen.findByText('card:repo:Repo One')).toBeInTheDocument();
    expect(screen.queryByText('card:tool:Tool New')).toBeNull();
  });

  it('re-fetches with the chosen sort when the sort control changes', async () => {
    const user = userEvent.setup();
    renderBrowse();
    await screen.findByText('card:tool:Tool New');
    await user.click(screen.getByRole('tab', { name: 'Popular' }));
    expect(await screen.findByText('card:tool:Tool One')).toBeInTheDocument();
    expect(screen.queryByText('card:tool:Tool New')).toBeNull();
  });

  it('loads the next page when the sentinel intersects', async () => {
    renderBrowse();
    await screen.findByText('card:tool:Tool New');
    await act(async () => {
      observerCallback?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    });
    expect(await screen.findByText('card:tool:Tool Page 2')).toBeInTheDocument();
    // No duplicates of page 1.
    expect(screen.getAllByText('card:tool:Tool New')).toHaveLength(1);
  });
});
