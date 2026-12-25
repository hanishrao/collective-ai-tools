import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DiscoverBrowse } from './DiscoverBrowse';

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

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class {
    observe() {}
    disconnect() {}
    unobserve() {}
  });
  Element.prototype.scrollIntoView = vi.fn();
});

describe('DiscoverBrowse stacked sections', () => {
  it('shows one section per type, no All mixed feed', async () => {
    renderBrowse();
    expect(await screen.findByText('card:tool:Tool New')).toBeInTheDocument();
    expect(screen.getByText('card:repo:Repo One')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^All/ })).toBeNull();
    const toolsSection = screen.getByRole('region', { name: /latest tools/i });
    const reposSection = screen.getByRole('region', { name: /latest repos/i });
    // Rows stay in their own section, never interleaved.
    expect(within(toolsSection).getByText('card:tool:Tool New')).toBeInTheDocument();
    expect(within(toolsSection).queryByText('card:repo:Repo One')).toBeNull();
    expect(within(reposSection).getByText('card:repo:Repo One')).toBeInTheDocument();
    expect(within(toolsSection).getByRole('link', { name: /see all tools/i })).toHaveAttribute('href', '/tools');
    expect(within(reposSection).getByRole('link', { name: /see all repos/i })).toHaveAttribute('href', '/trending');
  });

  it('chips jump to their section instead of filtering', async () => {
    const user = userEvent.setup();
    renderBrowse();
    await screen.findByText('card:tool:Tool New');
    await user.click(screen.getByRole('button', { name: /^Repos/ }));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    // Both sections remain visible after the jump.
    expect(screen.getByText('card:tool:Tool New')).toBeInTheDocument();
    expect(screen.getByText('card:repo:Repo One')).toBeInTheDocument();
    // Chips are plain jump links: no selected/pressed state.
    expect(screen.getByRole('button', { name: /^Repos/ })).not.toHaveAttribute('aria-pressed');
  });

  it('re-fetches sections with the chosen sort', async () => {
    const user = userEvent.setup();
    renderBrowse();
    await screen.findByText('card:tool:Tool New');
    await user.click(screen.getByRole('tab', { name: 'Popular' }));
    expect(await screen.findByText('card:tool:Tool One')).toBeInTheDocument();
    expect(screen.queryByText('card:tool:Tool New')).toBeNull();
    expect(screen.getByRole('region', { name: /popular tools/i })).toBeInTheDocument();
  });

  it('expands a section in place with Show more, without duplicates', async () => {
    const user = userEvent.setup();
    renderBrowse();
    await screen.findByText('card:tool:Tool New');
    const toolsSection = screen.getByRole('region', { name: /latest tools/i });
    await user.click(within(toolsSection).getByRole('button', { name: /show more tools/i }));
    expect(await within(toolsSection).findByText('card:tool:Tool Page 2')).toBeInTheDocument();
    expect(screen.getAllByText('card:tool:Tool New')).toHaveLength(1);
    // Exhausted: the expand button goes away.
    expect(within(toolsSection).queryByRole('button', { name: /show more tools/i })).toBeNull();
  });
});
