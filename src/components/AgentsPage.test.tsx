import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AgentsPage, {
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  MCP_ENDPOINT,
  MCP_REGISTRY_NAME,
  MCP_TOOLS,
} from './AgentsPage';

afterEach(() => cleanup());

describe('AgentsPage', () => {
  it('shows the MCP endpoint, install snippets, and every tool', () => {
    render(
      <MemoryRouter initialEntries={['/agents']}>
        <AgentsPage />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { level: 1, name: 'For agents' })).toBeTruthy();
    expect(MCP_ENDPOINT).toBe('https://collectiveai.tools/mcp');
    expect(document.body.textContent).toContain(
      'claude mcp add --transport http collective-ai-tools https://collectiveai.tools/mcp'
    );
    expect(document.body.textContent).toContain('[mcp_servers.collective-ai-tools]');
    for (const [name] of MCP_TOOLS)
      expect(document.body.textContent).toContain(name);
    expect(document.body.textContent).toContain('Never invent scores');
  });

  it('shows the official registry name and Glama link with badge fallback', () => {
    render(
      <MemoryRouter initialEntries={['/agents']}>
        <AgentsPage />
      </MemoryRouter>
    );
    expect(MCP_REGISTRY_NAME).toBe('io.github.hanishrao/collective-ai-tools');
    expect(document.body.textContent).toContain(MCP_REGISTRY_NAME);

    const glamaLink = screen.getByRole('link', { name: /View on Glama/ });
    expect(glamaLink.getAttribute('href')).toBe(GLAMA_CONNECTOR_URL);

    const badge = glamaLink.querySelector('img');
    // In a DOM where the 404 badge already completed, the mount check hides it
    // immediately; otherwise it renders with the badge URL and onError hides it.
    if (badge) {
      expect(badge.getAttribute('src')).toBe(GLAMA_BADGE_URL);
      fireEvent.error(badge);
    }
    expect(glamaLink.querySelector('img')).toBeNull();
    expect(screen.getByRole('link', { name: 'View on Glama' })).toBeTruthy();
  });
});
