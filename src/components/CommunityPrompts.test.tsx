import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import CommunityPrompts from './CommunityPrompts';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: null }) }));

function makePrompts() {
  const fabric = Array.from({ length: 267 }, (_, i) => ({
    _id: `f${i}`,
    title: `Fabric Prompt ${i + 1}`,
    description: 'Fabric pattern',
    content: 'content',
    tags: ['fabric'],
    source: 'fabric',
    rating: 0,
    votes: [],
    createdAt: '2026-12-24T00:00:00.000Z',
  }));
  const anthropic = Array.from({ length: 64 }, (_, i) => ({
    _id: `a${i}`,
    title: `Anthropic Prompt ${i + 1}`,
    description: 'Anthropic prompt',
    content: 'content',
    tags: ['anthropic'],
    source: 'anthropic',
    rating: 100 - i,
    votes: [],
    createdAt: '2026-12-24T00:00:00.000Z',
  }));
  const user = [
    {
      _id: 'u1',
      title: 'User Prompt',
      description: 'User prompt',
      content: 'content',
      tags: [],
      source: 'user',
      rating: 999,
      votes: [],
      createdAt: '2026-12-24T00:00:00.000Z',
    },
  ];
  // API rating order: user/anthropic first, Fabric buried — page must re-pin.
  return [...user, ...anthropic, ...fabric];
}

describe('CommunityPrompts Fabric ordering', () => {
  it('fetches limit=500, pins all Fabric first, counts 332, and paginates rendering', async () => {
    const prompts = makePrompts();
    const fetcher = vi.fn(async (url: string) => ({
      ok: true,
      json: async () => ({ prompts, total: 332 }),
      url,
    }));
    vi.stubGlobal('fetch', fetcher);

    render(<CommunityPrompts showHeader={false} />, { wrapper: MemoryRouter });

    expect(await screen.findByText(/332 prompts — Fabric first/)).toBeInTheDocument();
    expect(fetcher).toHaveBeenCalledWith('/api/prompts?limit=500&sort=rating');

    const headings = screen.getAllByRole('heading', { level: 3 });
    expect(headings).toHaveLength(50);
    expect(headings[0]).toHaveTextContent('Fabric Prompt 1');
    expect(headings[49]).toHaveTextContent('Fabric Prompt 50');
    expect(screen.queryByText('Anthropic Prompt 1')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Show more prompts' }));
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(100);
    expect(screen.getByText(/Showing 100 of 332/)).toBeInTheDocument();
  });

  it('deep link opens the prompt modal, expands list, and closing clears the param', async () => {
    const prompts = makePrompts();
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({ prompts, total: 332 }),
    })));
    const LocationProbe = () => {
      const location = useLocation();
      return <div data-testid="location">{location.pathname + location.search}</div>;
    };
    render(
      <MemoryRouter initialEntries={['/prompts?prompt=a0']}>
        <LocationProbe />
        <CommunityPrompts showHeader={false} />
      </MemoryRouter>,
    );

    // a0 is Anthropic #1, beyond the first 50 Fabric rows in default order.
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Anthropic Prompt 1' })).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/prompts?prompt=a0');
    expect(document.getElementById('prompt-a0')).not.toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/prompts$/);
  });

  it('opens instantly from router state while the full list is still loading', () => {
    // Homepage click: prompt content already loaded there, passed via state.
    // List fetch never resolves — modal must not wait for limit=500.
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    const prompt = {
      _id: 'p1', title: 'Instant Prompt', description: 'desc', content: 'full content here',
      tags: ['x'], source: 'fabric', rating: 3, votes: [], createdAt: '2026-12-24T00:00:00.000Z',
    };
    render(
      <MemoryRouter initialEntries={[{ pathname: '/prompts', search: '?prompt=p1', state: { prompt } }]}>
        <CommunityPrompts showHeader={false} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Instant Prompt' })).toBeInTheDocument();
    expect(screen.getByText('full content here')).toBeInTheDocument();
  });
});
