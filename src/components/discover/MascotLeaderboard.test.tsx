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

it('shows the top five from the leaderboard as an ordered list of tool links', async () => {
  respond({ metric: 'votes', data: ranked });
  setup();
  expect(await screen.findByRole('link', { name: /One/ })).toHaveAttribute('href', '/tools/id0');
  const list = screen.getByRole('list');
  expect(list.tagName).toBe('OL');
  expect(screen.getAllByRole('listitem')).toHaveLength(5);
  expect(screen.queryByRole('link', { name: /Six/ })).toBeNull();
  expect(screen.getByText('Cat0')).toBeInTheDocument();
  expect(screen.getByAltText(/cat mascot holding the leaderboard/i)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /hi/i })).toHaveAttribute('href', '/leaderboard');
});

it('keeps cat, board and data in one still unit so they cannot desync', async () => {
  respond({ metric: 'votes', data: ranked });
  const { container } = setup();
  await screen.findByRole('link', { name: /One/ });
  const unit = container.querySelector('.ml-unit');
  expect(unit).not.toBeNull();
  // Board data and cat image share the perfectly still unit; only the
  // eye band and tail tip overlays move.
  expect(unit?.contains(screen.getByRole('list'))).toBe(true);
  expect(unit?.contains(screen.getByAltText(/cat mascot holding the leaderboard/i))).toBe(true);
  expect(unit?.querySelector('.ml-eyes-look')).not.toBeNull();
  expect(unit?.querySelector('.ml-tail')).not.toBeNull();
});

it('shows a napping note on the board when the leaderboard cannot load', async () => {
  respond(null, false);
  setup();
  expect(await screen.findByText(/leaderboard is napping/i)).toBeInTheDocument();
  expect(screen.queryByRole('list')).toBeNull();
});

it('never giggles or shakes: poke and hover only say hi', async () => {
  respond({ metric: 'votes', data: ranked });
  const { container } = setup();
  await screen.findByRole('link', { name: /One/ });
  const cat = screen.getByRole('button', { name: /say hi to the mascot/i });
  fireEvent.click(cat);
  fireEvent.mouseEnter(cat);
  const figure = container.querySelector('.ml-figure');
  expect(figure).not.toHaveClass('is-giggle');
  expect(figure).not.toHaveClass('is-wave');
  expect(figure).not.toHaveClass('is-tilt');
  expect(figure).not.toHaveClass('is-sleep');
  expect(screen.getByRole('link', { name: /hi/i })).toBeInTheDocument();
  expect(container.querySelector('img[src="/mascot/intro.webp"]')).toBeNull();
  expect(container.querySelector('img[src="/mascot/loop.webp"]')).toBeNull();
});

it('moves only the eyes: look direction cycles left and right', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  respond({ metric: 'votes', data: ranked });
  const { container } = setup();
  await screen.findByRole('link', { name: /One/ });
  const figure = container.querySelector('.ml-figure') as Element;
  expect(figure).toHaveClass('is-look-center');
  await act(async () => vi.advanceTimersByTime(3400));
  expect(figure).toHaveClass('is-look-left');
  await act(async () => vi.advanceTimersByTime(6800));
  expect(figure).toHaveClass('is-look-right');
});
