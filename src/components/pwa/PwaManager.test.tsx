import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PwaManager from './PwaManager';
import CatLoading from './CatLoading';
import { dismissInstall, installDismissed } from '../../lib/pwa';

beforeEach(() => {
  const store = new Map<string, string>();
  vi.mocked(localStorage.getItem).mockImplementation((k) => store.get(k) ?? null);
  vi.mocked(localStorage.setItem).mockImplementation((k, v) => void store.set(k, v));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('PWA', () => {
  it('cat loading is calm status with cat-only art', () => {
    const { container } = render(<CatLoading label="Loading page" />);
    expect(screen.getByRole('status', { name: 'Loading page' })).toBeTruthy();
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/mascot/cat.svg');
    expect(container.querySelector('.cat-loading-tail')).toBeTruthy();
    expect(container.querySelector('.cat-loading-look')).toBeNull();
  });

  it('install prompt appears on beforeinstallprompt and dismisses', async () => {
    vi.useFakeTimers();
    render(<PwaManager />);
    const event = new Event('beforeinstallprompt') as Event & {
      prompt: () => Promise<void>;
      userChoice: Promise<{ outcome: string }>;
    };
    event.prompt = vi.fn(async () => {});
    event.userChoice = Promise.resolve({ outcome: 'accepted' });
    act(() => window.dispatchEvent(event));
    act(() => vi.advanceTimersByTime(2600));
    expect(screen.getByRole('dialog', { name: /install collective/i })).toBeTruthy();
    act(() => screen.getByRole('button', { name: 'Dismiss' }).click());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(installDismissed()).toBe(true);
  });

  it('dismissal expires after 14 days', () => {
    const now = Date.now();
    dismissInstall(now);
    expect(installDismissed(now + 13 * 24 * 3600 * 1000)).toBe(true);
    expect(installDismissed(now + 15 * 24 * 3600 * 1000)).toBe(false);
  });
});
