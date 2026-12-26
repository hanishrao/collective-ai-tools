import { afterEach, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  document.body.removeAttribute('data-theme');
});

it('renders nothing until the giscus category ID env is set', async () => {
  vi.stubEnv('VITE_GISCUS_CATEGORY_ID', '');
  const { default: GiscusComments } = await import('./GiscusComments');
  const { container } = render(<GiscusComments />);
  expect(container).toBeEmptyDOMElement();
});

it('loads giscus lazily with pathname mapping and site theme when configured', async () => {
  vi.stubEnv('VITE_GISCUS_CATEGORY_ID', 'DIC_test');
  document.body.dataset.theme = 'dark';
  const { default: GiscusComments } = await import('./GiscusComments');
  const { container } = render(<GiscusComments />);
  expect(screen.getByRole('heading', { name: 'Comments' })).toBeInTheDocument();
  expect(screen.getByText(/Sign in with GitHub/)).toBeInTheDocument();
  const script = container.querySelector<HTMLScriptElement>(
    'script[src="https://giscus.app/client.js"]',
  );
  expect(script).not.toBeNull();
  expect(script?.dataset).toMatchObject({
    repo: 'hanishrao/collective-ai-tools',
    category: 'Blog',
    categoryId: 'DIC_test',
    mapping: 'pathname',
    theme: 'dark',
    lang: 'en',
    loading: 'lazy',
  });
});
