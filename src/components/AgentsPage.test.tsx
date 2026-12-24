import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AgentsPage, { MCP_ENDPOINT, MCP_TOOLS } from './AgentsPage';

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
});
