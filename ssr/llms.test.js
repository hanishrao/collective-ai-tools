import { describe, expect, it } from 'vitest';
import { buildLlmsFullTxt, buildLlmsTxt } from './llms.mjs';

const tools = [
  {
    _id: 'a1',
    name: 'Alpha',
    description: 'Writes text.\n  Fast `#free`',
    categories: [{ name: 'Writing' }, { name: 'Productivity' }],
  },
  { _id: 'b2', name: 'Beta', description: '', categories: [] },
];

describe('llms.txt', () => {
  const text = buildLlmsTxt();

  it('follows the llmstxt.org shape: H1, blockquote, then H2 link sections', () => {
    const lines = text.split('\n');
    expect(lines[0]).toBe('# Collective AI Tools');
    expect(lines[2].startsWith('> ')).toBe(true);
    expect(text).toMatch(/^## .+$/m);
    const links = text.match(/^- \[[^\]]+\]\(https:\/\/[^)]+\)(: .+)?$/gm);
    expect(links.length).toBeGreaterThan(8);
  });

  it('links the key pages and public endpoints', () => {
    for (const url of [
      'https://collectiveai.tools/tools',
      'https://collectiveai.tools/mcp-catalog',
      'https://collectiveai.tools/prompts',
      'https://collectiveai.tools/skills',
      'https://collectiveai.tools/trending',
      'https://collectiveai.tools/leaderboard',
      'https://collectiveai.tools/about',
      'https://collectiveai.tools/faq',
      'https://collectiveai.tools/submit',
      'https://collectiveai.tools/api/ai-tools',
      'https://collectiveai.tools/llms-full.txt',
      'https://github.com/hanishrao/collective-ai-tools',
    ])
      expect(text).toContain(`](${url})`);
  });

  it('contains no emoji and ends with a newline', () => {
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(text.endsWith('\n')).toBe(true);
  });
});

describe('llms-full.txt', () => {
  const text = buildLlmsFullTxt(tools, 2);

  it('keeps the llms.txt header and adds features and FAQ', () => {
    expect(text.startsWith('# Collective AI Tools\n')).toBe(true);
    expect(text).toContain('## Features');
    expect(text).toContain('## Frequently asked questions');
    expect(text).toContain('What is Collective AI Tools?');
  });

  it('lists every tool with url, one-line description and categories', () => {
    expect(text).toContain(
      '- [Alpha](https://collectiveai.tools/tools/a1): Writes text. Fast (Writing, Productivity)'
    );
    expect(text).toContain('- [Beta](https://collectiveai.tools/tools/b2)');
    expect(text).toContain('2 tools');
  });

  it('does not leak pricing hashtags or backticks into descriptions', () => {
    expect(text).not.toContain('`');
    expect(text).not.toContain('#free');
  });

  it('collapses newlines and strips brackets so a name cannot inject markdown', () => {
    const hostile = buildLlmsFullTxt(
      [
        {
          _id: 'x1',
          name: 'Evil]\n# Injected heading\n- [fake](https://evil.test)',
          description: 'ok\n## Another',
          categories: [{ name: 'Cat\n# H (x)' }],
        },
      ],
      1
    );
    const line = hostile.split('\n').find(l => l.includes('tools/x1'));
    expect(
      line.startsWith('- [Evil # Injected heading - fake(https://evil.test)](')
    ).toBe(true);
    expect(hostile.split('\n').some(l => l.startsWith('# Injected'))).toBe(
      false
    );
    expect(hostile.split('\n').some(l => l.startsWith('## Another'))).toBe(
      false
    );
    expect(line).toContain('(Cat # H x)');
  });

  it('percent-encodes parentheses and spaces in tool urls', () => {
    const text = buildLlmsFullTxt(
      [{ _id: 'a b(c)', name: 'N', description: '', categories: [] }],
      1
    );
    expect(text).toContain('](https://collectiveai.tools/tools/a%20b%28c%29)');
  });

  it('falls back to a placeholder when a name is empty after cleaning', () => {
    const text = buildLlmsFullTxt(
      [{ _id: 'z', name: ' [] ', description: '', categories: [] }],
      1
    );
    expect(text).toContain(
      '- [Untitled tool](https://collectiveai.tools/tools/z)'
    );
  });

  it('reports the emitted count and the directory total when they differ', () => {
    const partial = buildLlmsFullTxt(tools, 50);
    expect(partial).toContain('2 of 50 tools');
  });
});
