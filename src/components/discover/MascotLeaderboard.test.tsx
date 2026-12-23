import { afterEach, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MascotLeaderboard } from './MascotLeaderboard';

const ranked = ['One', 'Two', 'Three', 'Four', 'Five', 'Six'].map((name, i) => ({
  _id: `id${i}`,
  name,
  description: '',
  rank: i + 1,
  categories: [{ _id: `c${i}`, name: `Cat${i}` }],
}));
const respond = (body: unknown, ok = true) =>
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok, json: async () => body })));
const setup = () => render(<MemoryRouter><MascotLeaderboard /></MemoryRouter>);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function visibleOnScreen({ animate }: { animate: boolean }) {
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private callback: IntersectionObserverCallback) {}
    observe() {
      this.callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
    disconnect() {}
  });
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('min-width') ? animate : false }));
}

it('shows the top five from the leaderboard as an ordered list of tool links', async () => {
  respond({ metric: 'votes', data: ranked });
  setup();
  expect(await screen.findByRole('link', { name: /One/ })).toHaveAttribute('href', '/tools/id0');
  const list = screen.getByRole('list');
  expect(list.tagName).toBe('OL');
  expect(screen.getAllByRole('listitem')).toHaveLength(5);
  expect(screen.queryByRole('link', { name: /Six/ })).toBeNull();
  expect(screen.getByText('Cat0')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: /cat mascot holding the leaderboard/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /full leaderboard/i })).toHaveAttribute('href', '/leaderboard');
});

it('shows a napping note on the board when the leaderboard cannot load', async () => {
  respond(null, false);
  setup();
  expect(await screen.findByText(/leaderboard is napping/i)).toBeInTheDocument();
  expect(screen.queryByRole('list')).toBeNull();
});

it('switches to the giggle pose when poked', async () => {
  respond({ metric: 'votes', data: ranked });
  setup();
  await screen.findByRole('link', { name: /One/ });
  const poke = screen.getByRole('button', { name: /poke the mascot/i });
  fireEvent.click(poke);
  expect(poke.closest('.ml-figure')).toHaveClass('is-giggle');
});

it('keeps the board closed until the intro has played, then reveals the top five', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  visibleOnScreen({ animate: true });
  respond({ metric: 'votes', data: ranked });
  const { container } = setup();
  expect(container.querySelector('.ml-figure')).toHaveClass('is-intro');
  expect(container.querySelector('[data-part="board"]')).not.toBeNull();
  expect(screen.queryByRole('list')).toBeNull();
  await act(async () => vi.advanceTimersByTime(1700));
  expect(screen.getByRole('link', { name: /One/ })).toBeInTheDocument();
  expect(container.querySelector('.ml-figure')).not.toHaveClass('is-intro');
});

it('skips the intro where animation is off and shows the board straight away', async () => {
  visibleOnScreen({ animate: false });
  respond({ metric: 'votes', data: ranked });
  const { container } = setup();
  expect(await screen.findByRole('link', { name: /One/ })).toBeInTheDocument();
  expect(container.querySelector('.ml-figure')).not.toHaveClass('is-intro');
  expect(container.querySelector('.ml-figure')).toHaveClass('is-still');
});

it('runs one pose at a time: hover tilt is ignored mid-giggle and poses clear when done', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  respond({ metric: 'votes', data: ranked });
  const { container } = setup();
  await screen.findByRole('link', { name: /One/ });
  const figure = container.querySelector('.ml-figure') as Element;
  const cat = screen.getByRole('button', { name: /poke the mascot/i });
  fireEvent.click(cat);
  fireEvent.mouseEnter(cat);
  expect(figure).toHaveClass('is-giggle');
  expect(figure).not.toHaveClass('is-tilt');
  await act(async () => vi.advanceTimersByTime(1400));
  expect(figure).not.toHaveClass('is-giggle');
  fireEvent.mouseEnter(cat);
  expect(figure).toHaveClass('is-tilt');
});
