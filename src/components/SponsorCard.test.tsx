import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SponsorCard } from './SponsorCard';

describe('SponsorCard', () => {
  it('is labeled Sponsored with house promo CTA', () => {
    render(<SponsorCard />);
    expect(screen.getByText('Sponsored')).toBeInTheDocument();
    expect(screen.getByText('Your tool here')).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      'mailto:hello@collectiveai.tools?subject=Sponsor%20Collective%20AI%20Tools',
    );
  });
});
