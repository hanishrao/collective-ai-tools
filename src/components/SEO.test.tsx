import { it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SEO from './SEO';

it('uses the current page rather than the homepage when no URL prop is supplied', () => {
  render(
    <MemoryRouter initialEntries={['/prompts?search=test']}>
      <SEO title='Prompts' />
    </MemoryRouter>
  );
  expect(
    document.querySelector('link[rel="canonical"]')?.getAttribute('href')
  ).toBe('https://collectiveai.tools/prompts');
});

it('always includes Organization JSON-LD and replaces every previous script', () => {
  document.head.insertAdjacentHTML(
    'beforeend',
    '<script type="application/ld+json">{"@type":"Stale"}</script><script type="application/ld+json">{"@type":"Stale2"}</script>'
  );
  render(
    <MemoryRouter initialEntries={['/x']}>
      <SEO
        title='X'
        structuredData={[{ '@type': 'WebSite' }, { '@type': 'BreadcrumbList' }]}
      />
    </MemoryRouter>
  );
  const found = [
    ...document.querySelectorAll('script[type="application/ld+json"]'),
  ].map(node => JSON.parse(node.textContent ?? '')['@type']);
  expect(found).toEqual(['WebSite', 'BreadcrumbList', 'Organization']);
});
