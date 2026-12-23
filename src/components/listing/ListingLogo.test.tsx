import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ListingLogo } from './ListingLogo';

describe('ListingLogo', () => {
  it('falls from logoUrl to favicon to pixel monogram', () => {
    const { container } = render(<ListingLogo title="Lang Chain" logoUrl="https://example.com/logo.png" url="https://langchain.com" />);
    const image = container.querySelector('img');
    expect(image).toHaveAttribute('src', 'https://example.com/logo.png');
    fireEvent.error(image!);
    expect(container.querySelector('img')?.getAttribute('src')).toContain('google.com/s2/favicons');
    fireEvent.error(container.querySelector('img')!);
    expect(screen.getByText('LC')).toBeInTheDocument();
  });

  it('uses GitHub owner avatar for MCP repos', () => {
    const { container } = render(<ListingLogo title="GitHub MCP" url="https://github.com/github/github-mcp-server" />);
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://github.com/github.png?size=88');
  });
});
