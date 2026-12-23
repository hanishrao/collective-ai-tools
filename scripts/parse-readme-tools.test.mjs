import { describe, expect, it } from 'vitest';
import {
  parseDiffAddedLines,
  parseReadmeTools,
} from './parse-readme-tools.mjs';

const wrap = (body, category = 'Developer Tools') =>
  `# collectiveai.tools\n\n## ${category}\n\n${body}\n`;

describe('parseReadmeTools', () => {
  it('parses a normal tool line', () => {
    const { items, warnings } = parseReadmeTools(
      wrap(
        '- [Meshy](https://www.meshy.ai) - Create stunning 3D game assets with AI. `#free`'
      )
    );
    expect(warnings).toEqual([]);
    expect(items).toEqual([
      {
        name: 'Meshy',
        url: 'https://www.meshy.ai',
        description: 'Create stunning 3D game assets with AI.',
        category: 'Developer Tools',
        pricingTag: 'free',
        flags: [],
      },
    ]);
  });

  it('extracts pricing and normalizes mcp/opensource flags', () => {
    const { items, warnings } = parseReadmeTools(
      wrap(
        '- [BlenderAPI](https://blenderapi.com/mcp) - Hosted remote MCP server. `#paid` `#mcp`\n' +
          '- [Keploy](https://www.keploy.io/) - Backend testing tool. `#freemium` `#Open-Source` `#API`'
      )
    );
    expect(warnings).toEqual([]);
    expect(items[0].pricingTag).toBe('paid');
    expect(items[0].flags).toEqual(['mcp']);
    expect(items[1].pricingTag).toBe('freemium');
    expect(items[1].flags).toEqual(['opensource', 'api']);
  });

  it('warns and keeps the item when the pricing tag is missing', () => {
    const { items, warnings } = parseReadmeTools(
      wrap(
        '- [MSG91](https://msg91.com/) - Cloud communication platform. `#mcp`'
      )
    );
    expect(items).toHaveLength(1);
    expect(items[0].pricingTag).toBeNull();
    expect(items[0].flags).toEqual(['mcp']);
    expect(warnings).toHaveLength(1);
    expect(warnings[0].message).toMatch(/no pricing tag/);
  });

  it('warns on malformed tool-like lines instead of crashing', () => {
    const { items, warnings } = parseReadmeTools(
      wrap(
        '- [Broken](https://broken.example - Missing closing paren. `#free`\n' +
          '- [NoUrl] - No link at all. `#paid`\n' +
          '- [Good](https://good.example) - Fine. `#free`'
      )
    );
    expect(items.map(item => item.name)).toEqual(['Good']);
    expect(warnings).toHaveLength(2);
    expect(warnings[0].message).toMatch(/Malformed tool line/);
  });

  it('skips TOC anchors, the Pricing legend and non-tool links', () => {
    const markdown = [
      '# collectiveai.tools',
      '',
      '## Pricing',
      '',
      '- `#free`',
      '- `#paid`',
      '',
      '# Table of Contents',
      '- [3D](#3d)',
      '- [Developer Tools](#developer-tools)',
      '',
      '## 3D',
      '',
      '- [Meshy](https://www.meshy.ai) - 3D assets. `#free`',
      '- [Local file](./docs/guide.md) - Relative link, not a tool.',
      '',
      '**[⬆️ Back to Top](#table-of-contents)**',
      '',
      '# Contributors',
      '',
      '- [Someone](https://github.com/someone) - Not a tool listing.',
    ].join('\n');
    const { items, warnings } = parseReadmeTools(markdown);
    // TOC anchors, the Pricing legend and relative links are skipped.
    // The Contributors link looks like a tool but sits outside any
    // category: it is kept with category null and warned about.
    expect(items.map(item => item.name)).toEqual(['Meshy', 'Someone']);
    expect(items[1].category).toBeNull();
    expect(warnings.some(w => /outside any category/.test(w.message))).toBe(
      true
    );
    expect(warnings.some(w => /pricing/.test(w.message))).toBe(true);
  });

  it('tracks category across headings', () => {
    const markdown = [
      '## 3D',
      '- [Meshy](https://www.meshy.ai) - 3D assets. `#free`',
      '',
      '## Chatbots',
      '- [Bot](https://bot.example) - Chats. `#paid`',
      '- [Bot Two](https://bot2.example) - Chats more. `#freemium`',
    ].join('\n');
    const { items } = parseReadmeTools(markdown);
    expect(items.map(item => item.category)).toEqual([
      '3D',
      'Chatbots',
      'Chatbots',
    ]);
  });

  it('keeps backticks and links inside the description', () => {
    const { items, warnings } = parseReadmeTools(
      wrap(
        '- [Kling AI Plugin](https://kling.ai/mcp/plugin) - Official MCP plugin; ' +
          'use the [China endpoint](https://klingai.com/mcp/plugin) or run `npx kling`. ' +
          '[Setup guide](https://kling.ai/app/mcp/guide). `#paid` `#mcp` `#video`'
      )
    );
    expect(warnings).toEqual([]);
    expect(items[0].description).toBe(
      'Official MCP plugin; use the [China endpoint](https://klingai.com/mcp/plugin) ' +
        'or run `npx kling`. [Setup guide](https://kling.ai/app/mcp/guide).'
    );
    expect(items[0].pricingTag).toBe('paid');
    expect(items[0].flags).toEqual(['mcp', 'video']);
  });

  it('handles stray empty backticks and duplicate pricing tags', () => {
    const { items, warnings } = parseReadmeTools(
      wrap(
        '- [Reliable AI](https://kao.baidu.com/) - College entrance exam platform. ``\n' +
          '- [Two Prices](https://two.example) - Confused. `#free` `#paid`'
      )
    );
    expect(items[0].description).toBe('College entrance exam platform.');
    expect(items[0].pricingTag).toBeNull();
    expect(items[1].pricingTag).toBe('free');
    expect(warnings.some(w => /Multiple pricing tags/.test(w.message))).toBe(
      true
    );
  });
});

describe('parseDiffAddedLines', () => {
  it('extracts added line numbers from unified=0 hunks', () => {
    const diff = [
      'diff --git a/README.md b/README.md',
      '--- a/README.md',
      '+++ b/README.md',
      '@@ -100,0 +101,2 @@',
      '+- [New](https://new.example) - New tool. `#free`',
      '+- [Newer](https://newer.example) - Another. `#paid`',
      '@@ -200 +202 @@',
      '+- [Edited](https://edited.example) - Edited line. `#freemium`',
      '@@ -300,2 +302,0 @@',
      '-- [Removed](https://removed.example) - Gone. `#free`',
    ].join('\n');
    expect([...parseDiffAddedLines(diff)].sort((a, b) => a - b)).toEqual([
      101, 102, 202,
    ]);
  });
});
