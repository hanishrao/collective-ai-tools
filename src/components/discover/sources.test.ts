import { describe, it, expect } from 'vitest';
import { adaptTool, adaptMcp, adaptPrompt, adaptSkill, adaptRepo, adaptHuggingFace } from './sources';

describe('discover adapters', () => {
  it('adaptTool links an existing AITool to its detail page', () => {
    const item = adaptTool({
      _id: 't1', name: 'LangChain', description: 'LLM framework',
      url: 'https://langchain.com', tags: ['llm', 'agents'],
      categories: [{ _id: 'c1', name: 'Developer', slug: 'developer' }],
    } as any);
    expect(item).toMatchObject({
      id: 't1', type: 'tool', title: 'LangChain', subtitle: 'LLM framework',
      tags: ['llm', 'agents'], href: '/tools/t1', external: false, meta: 'Developer',
      category: 'Developer', externalUrl: 'https://langchain.com',
    });
  });

  it('adaptMcp uses the slug id for an internal href and numeric stars', () => {
    const item = adaptMcp({ _id: 'x', id: 'github-mcp', name: 'GitHub MCP', description: 'Repo access', tags: ['git'], stars: 1200 } as any);
    expect(item.href).toBe('/mcp-catalog/github-mcp');
    expect(item.external).toBe(false);
    expect(item.stars).toBe(1200);
    expect(item.type).toBe('mcp');
  });

  it('adaptPrompt falls back to truncated content when description is missing', () => {
    const item = adaptPrompt({ _id: 'p1', title: 'Summarize', content: 'x'.repeat(200), tags: [], source: 'fabric' } as any);
    expect(item.subtitle.length).toBe(120);
    expect(item.href).toBe('/prompts?prompt=p1');
    expect(item.external).toBe(false);
    // Full content carried for instant modal via router state.
    expect(item.prompt?.content).toHaveLength(200);
    expect(item.prompt?._id).toBe('p1');
  });

  it('adaptSkill links to the external repo', () => {
    const item = adaptSkill({ id: 's1', name: 'sec-kit', description: 'pentest', repo: 'https://github.com/x/sec', tags: ['security'], category: 'security' } as any);
    expect(item).toMatchObject({ id: 's1', type: 'skill', href: 'https://github.com/x/sec', external: true, meta: 'security' });
  });

  it('adaptPrompt returns an empty subtitle when both description and content are missing', () => {
    const item = adaptPrompt({ _id: 'p2', title: 'T', tags: [] } as any);
    expect(item.subtitle).toBe('');
  });

  it('adaptRepo dedups on link, uses language tag, hides zero stars', () => {
    const item = adaptRepo({ title: 'auto-gpt', link: 'https://github.com/x/a', description: 'agent', isoDate: '', language: 'Python', stars: '0' } as any);
    expect(item).toMatchObject({ id: 'https://github.com/x/a', type: 'repo', href: 'https://github.com/x/a', external: true, tags: ['Python'] });
    expect(item.meta).toBe('Python');
    expect(item.stars).toBeUndefined();
  });

  it('adaptTool exposes pricing separately and keeps category as meta', () => {
    const item = adaptTool({ _id: 't2', name: 'X', description: 'd', url: 'https://x', tags: [], pricing: [{ _id: 'pr', name: 'Free', slug: 'free' }], categories: [{ _id: 'c', name: 'Design', slug: 'design' }] } as any);
    expect(item.pricing).toBe('Free');
    expect(item.meta).toBe('Design');
  });

  it('cleans backtick artifacts from descriptions', () => {
    const item = adaptTool({ _id: 't3', name: 'X', description: 'Fast image templates. ``', url: 'https://x', tags: [] } as any);
    expect(item.subtitle).toBe('Fast image templates.');
  });

  it('marks official MCP servers and skills as verified', () => {
    expect(adaptMcp({ _id: 'm', id: 'm', name: 'N', description: 'd', tags: [], isOfficial: true } as any).verified).toBe(true);
    expect(adaptSkill({ id: 's', name: 'N', description: 'd', repo: 'https://github.com/x/y', tags: [], isOfficial: true } as any).verified).toBe(true);
  });

  it('marks curated-source prompts verified, leaves user prompts unverified', () => {
    expect(adaptPrompt({ _id: 'p', title: 'T', content: 'c', tags: [], source: 'anthropic' } as any).verified).toBe(true);
    expect(adaptPrompt({ _id: 'p', title: 'T', content: 'c', tags: [], source: 'user' } as any).verified).toBeUndefined();
  });

  it('adaptHuggingFace exposes task, license, downloads, likes, and trending score', () => {
    const item = adaptHuggingFace({
      rank: 1, id: 'mistralai/example', url: 'https://huggingface.co/mistralai/example',
      downloads_30d: 29753, likes: 2439, trending_score: 2117,
      licenses: ['other'], task: 'image-text-to-text', tags: ['en', 'license:other'],
    }, 'models');
    expect(item).toMatchObject({
      type: 'model', title: 'mistralai/example', href: 'https://huggingface.co/mistralai/example',
      external: true, meta: 'image-text-to-text',
    });
    expect(item.subtitle).toContain('license other');
    expect(item.subtitle).toContain('29,753 downloads (30d)');
    expect(item.subtitle).toContain('2,439 likes');
    expect(item.subtitle).toContain('trending 2,117');
  });
});
