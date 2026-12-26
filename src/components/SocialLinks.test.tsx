import { expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SocialLinks } from './SocialLinks';

it('renders all seven brand social links with labels', () => {
  render(<SocialLinks variant="hero" />);
  const links = screen.getAllByRole('link');
  expect(links).toHaveLength(7);
  expect(screen.getByRole('link', { name: 'Collective AI Tools on X' })).toHaveAttribute('href', 'https://x.com/collectiveaitls');
  expect(screen.getByRole('link', { name: 'Collective AI Tools on Facebook' })).toHaveAttribute('href', 'https://facebook.com/collectiveaitools');
  expect(screen.getByRole('link', { name: 'Collective AI Tools on LinkedIn' })).toHaveAttribute('href', 'https://linkedin.com/company/collective-ai-tools');
});
