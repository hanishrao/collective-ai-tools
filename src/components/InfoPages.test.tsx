import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AboutPage from './AboutPage';
import FaqPage from './FaqPage';
import { FAQ_ITEMS } from '../../ssr/site-content.mjs';

afterEach(() => {
  cleanup();
  document.head
    .querySelectorAll('script[type="application/ld+json"]')
    .forEach(node => node.remove());
});

const types = () =>
  [...document.querySelectorAll('script[type="application/ld+json"]')].map(
    node => JSON.parse(node.textContent ?? '')['@type']
  );

describe('AboutPage', () => {
  it('renders the h1, canonical and AboutPage JSON-LD', () => {
    render(
      <MemoryRouter initialEntries={['/about']}>
        <AboutPage />
      </MemoryRouter>
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'About Collective AI Tools' })
    ).toBeTruthy();
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href')
    ).toBe('https://collectiveai.tools/about');
    expect(types()).toEqual(expect.arrayContaining(['AboutPage', 'Organization']));
  });
});

describe('FaqPage', () => {
  it('renders every question and the FAQPage JSON-LD', () => {
    render(
      <MemoryRouter initialEntries={['/faq']}>
        <FaqPage />
      </MemoryRouter>
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Frequently asked questions' })
    ).toBeTruthy();
    for (const item of FAQ_ITEMS)
      expect(screen.getByRole('heading', { name: item.question })).toBeTruthy();
    expect(types()).toEqual(expect.arrayContaining(['FAQPage', 'Organization']));
  });
});

import { PrivacyPage, SponsorPage, TermsPage } from './InfoPages';

describe('Terms / Privacy / Sponsor pages', () => {
  it.each([
    ['/terms', TermsPage, 'Terms & Conditions'],
    ['/privacy', PrivacyPage, 'Privacy Policy'],
    ['/sponsor', SponsorPage, 'Sponsor Collective AI Tools'],
  ])('%s renders h1 + canonical', (path, Page, heading) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <Page />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeTruthy();
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `https://collectiveai.tools${path}`
    );
  });

  it('sponsor page lists placements and pricing contact', () => {
    render(
      <MemoryRouter initialEntries={['/sponsor']}>
        <SponsorPage />
      </MemoryRouter>
    );
    for (const name of ['Homepage', 'Leaderboard', 'Blog'])
      expect(screen.getByRole('heading', { name })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Email for pricing/ }).getAttribute('href')).toContain(
      'mailto:hello@collectiveai.tools'
    );
  });
});
