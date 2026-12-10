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
