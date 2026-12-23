import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MascotPeek } from './MascotPeek';

vi.mock('./MascotLeaderboard', () => ({ MascotLeaderboard: () => <p>top 5 content</p> }));

beforeEach(() => {
  vi.mocked(localStorage.getItem).mockReset();
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
});
afterEach(() => vi.mocked(localStorage.getItem).mockReset());

const setup = () => render(<MemoryRouter><MascotPeek /></MemoryRouter>);

it('peeks with a hint on the first visit and opens the leaderboard sheet when tapped', () => {
  setup();
  expect(screen.getByText(/hi! top 5/i)).toBeInTheDocument();
  expect(screen.queryByText('top 5 content')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /open the top 5 leaderboard/i }));
  expect(screen.getByRole('dialog')).toHaveAttribute('open');
  expect(screen.getByText('top 5 content')).toBeInTheDocument();
  expect(screen.queryByText(/hi! top 5/i)).toBeNull();
});

it('does not show the hint again once the sheet has been opened before', () => {
  vi.mocked(localStorage.getItem).mockImplementation(key => (key === 'mascot-peek-seen' ? '1' : null));
  setup();
  expect(screen.queryByText(/hi! top 5/i)).toBeNull();
});

it('closes the sheet from its close button and unmounts the sheet content', () => {
  setup();
  fireEvent.click(screen.getByRole('button', { name: /open the top 5 leaderboard/i }));
  fireEvent.click(screen.getByRole('button', { name: /close/i }));
  expect(screen.queryByText('top 5 content')).toBeNull();
});
