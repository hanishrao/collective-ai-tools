import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DiscoverCard } from './DiscoverCard';

vi.mock('@/lib/analytics', () => ({ captureEvent: vi.fn() }));

const base = { id: '1', title: 'LangChain', subtitle: 'LLM framework', tags: ['llm'], meta: 'Developer' };

function renderCard(item: any, props: { showType?: boolean } = {}) {
  return render(<MemoryRouter><DiscoverCard item={item} {...props} /></MemoryRouter>);
}

describe('DiscoverCard', () => {
  it('renders an external anchor with safe rel for external items', () => {
    renderCard({ ...base, type: 'tool', href: 'https://langchain.com', external: true });
    const link = screen.getByRole('link', { name: /LangChain/i });
    expect(link).toHaveAttribute('href', expect.stringContaining('https://langchain.com'));
    expect(link).toHaveAttribute('href', expect.stringContaining('utm_source=collectiveai.tools'));
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('renders an internal router link for internal items', () => {
    renderCard({ ...base, type: 'mcp', href: '/mcp-catalog/x', external: false });
    expect(screen.getByRole('link', { name: /LangChain/i })).toHaveAttribute('href', '/mcp-catalog/x');
  });

  it.each([
    ['ECC — Agent Harness', 'EA'],
    ['Caveman — Token saver', 'CT'],
    ['madbonez/caldav-mcp', 'MC'],
    ['Photoroom', 'PH'],
    ['5118 SEO Wizard', '5S'],
    ['—', '?'],
  ])('derives the monogram for %s from its first two words', (title, expected) => {
    renderCard({ ...base, title, type: 'skill', href: '/x', external: false });
    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it('keeps the favorite button outside the link so the markup stays valid', () => {
    renderCard({ ...base, type: 'tool', href: '/tools/x', external: false });
    const button = screen.getByRole('button', { name: /favorites/i });
    expect(button.closest('a')).toBeNull();
    expect(screen.getByRole('link', { name: /LangChain/i })).toHaveAttribute('href', '/tools/x');
  });

  it('does not repeat the meta label as a tag', () => {
    renderCard({ ...base, type: 'tool', href: '/x', external: false, meta: 'Free', tags: ['free', 'image'] });
    expect(screen.getAllByText(/^free$/i)).toHaveLength(1);
    expect(screen.getByText('#image')).toBeInTheDocument();
  });

  it('hides the type badge when the section already names the type', () => {
    renderCard({ ...base, type: 'tool', href: '/x', external: false }, { showType: false });
    expect(screen.queryByText('Tools')).toBeNull();
  });

  it('renders the verified mark in one neutral colour for every type', () => {
    renderCard({ ...base, type: 'prompt', href: '/x', external: false, verified: true });
    expect(screen.getByTitle('Verified').className).not.toMatch(/rose/);
  });

  it('shows the type badge and meta', () => {
    renderCard({ ...base, type: 'tool', href: 'https://x', external: true });
    expect(screen.getByText('Tools')).toBeInTheDocument();
    expect(screen.getByText('Developer')).toBeInTheDocument();
  });
});
