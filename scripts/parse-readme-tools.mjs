#!/usr/bin/env node
/**
 * Parse tool entries out of the collectiveai.tools README.
 *
 * Expected line format (under a `## Category` heading):
 *
 *   - [Name](https://example.com) - Description text. `#paid` `#mcp`
 *
 * Pricing hashtags (`#free`, `#freemium`, `#paid`) are extracted into
 * `pricingTag`; every other trailing hashtag becomes a normalized flag
 * (lowercase, `#open-source`/`#open_source` -> `opensource`, `#mcp` -> `mcp`).
 *
 * Table-of-contents anchor links (`- [3D](#3d)`), the `## Pricing`
 * legend, badge lines and other non-tool links are skipped silently.
 * Tool-like lines that are malformed (broken link, missing description,
 * missing/duplicate pricing tag, outside any category) produce warnings
 * instead of crashing, so one bad entry never blocks a sync.
 *
 * Library use:
 *   import { parseReadmeTools } from './parse-readme-tools.mjs'
 *   const { items, warnings } = parseReadmeTools(markdown)
 *   // items: [{ name, url, description, category, pricingTag, flags }]
 *   // warnings: [{ line, message }]  (line is 1-based)
 *
 * CLI use:
 *   node scripts/parse-readme-tools.mjs [--readme path] [--diff <baseRef>] [--json]
 *
 * With --diff, only tool lines added between <baseRef> and HEAD are
 * returned (category context still comes from scanning the full file).
 * A baseRef of all zeros (GitHub's "before" on a first push) or an
 * empty value means "parse everything".
 */

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PRICING_TAGS = new Set(['free', 'freemium', 'paid']);

// `## ` headings that are not tool categories.
const NON_CATEGORY_HEADINGS = new Set([
  'pricing',
  'table of contents',
  'contributors',
]);

const FLAG_ALIASES = new Map([
  ['open-source', 'opensource'],
  ['open_source', 'opensource'],
  ['opensource', 'opensource'],
  ['mcp', 'mcp'],
]);

// - [Name](https://example.com "optional title") rest of line
const TOOL_LINE_RE =
  /^\s*[-*+]\s+\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)\s*(.*)$/;
// A bullet that starts like a tool line but failed the full match above.
const TOOL_LIKE_RE = /^\s*[-*+]\s+\[/;
const HEADING_RE = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
// One trailing hashtag in backticks, e.g. ` `#mcp` ` at end of line.
const TRAILING_TAG_RE = /\s*`#([A-Za-z0-9][A-Za-z0-9_-]*)`\s*$/;
// Stray empty backtick pair some entries end with, e.g. "description. ``"
const TRAILING_EMPTY_TICKS_RE = /\s*``\s*$/;
const SEPARATOR_RE = /^\s*[-–—:]\s*/;

function normalizeFlag(raw) {
  const lower = raw.toLowerCase();
  return FLAG_ALIASES.get(lower) ?? lower;
}

/**
 * Parse README markdown into tool items and warnings.
 * Items also carry their 1-based `line` here; `parseReadmeTools`
 * strips it to keep the public shape exactly as documented.
 */
export function parseReadmeToolsDetailed(markdown) {
  const items = [];
  const warnings = [];
  let category = null;

  const lines = String(markdown).split(/\r?\n/);
  lines.forEach((rawLine, index) => {
    const line = index + 1;

    const heading = rawLine.match(HEADING_RE);
    if (heading) {
      const level = heading[1].length;
      const title = heading[2].trim();
      if (level === 2 && !NON_CATEGORY_HEADINGS.has(title.toLowerCase())) {
        category = title;
      } else if (level <= 2) {
        // H1 sections (Table of Contents, Contributors) and the
        // Pricing legend are not categories.
        category = null;
      }
      // H3+ sub-headings keep the current category.
      return;
    }

    const match = rawLine.match(TOOL_LINE_RE);
    if (!match) {
      if (category && TOOL_LIKE_RE.test(rawLine)) {
        warnings.push({
          line,
          message: `Malformed tool line skipped: ${rawLine.trim()}`,
        });
      }
      return;
    }

    const [, rawName, url, rawRest] = match;

    // Skip TOC anchors and non-tool (relative/anchor) links.
    if (url.startsWith('#') || !/^https?:\/\//i.test(url)) return;

    const name = rawName.trim();
    let rest = rawRest.trim();

    // Peel the trailing hashtag cluster off the description. Hashtags
    // or backticked code inside the description are left untouched.
    const tags = [];
    for (;;) {
      const tagMatch = rest.match(TRAILING_TAG_RE);
      if (tagMatch) {
        tags.unshift(tagMatch[1]);
        rest = rest.slice(0, tagMatch.index).trimEnd();
        continue;
      }
      if (TRAILING_EMPTY_TICKS_RE.test(rest)) {
        rest = rest.replace(TRAILING_EMPTY_TICKS_RE, '').trimEnd();
        continue;
      }
      break;
    }

    let pricingTag = null;
    const flags = [];
    for (const rawTag of tags) {
      const tag = normalizeFlag(rawTag);
      if (PRICING_TAGS.has(tag)) {
        if (pricingTag === null) {
          pricingTag = tag;
        } else if (pricingTag !== tag) {
          warnings.push({
            line,
            message: `Multiple pricing tags for "${name}" (#${pricingTag}, #${tag}); keeping #${pricingTag}`,
          });
        }
      } else if (!flags.includes(tag)) {
        flags.push(tag);
      }
    }

    const description = rest.replace(SEPARATOR_RE, '').trim();

    if (!category) {
      warnings.push({
        line,
        message: `Tool "${name}" is outside any category heading`,
      });
    }
    if (!description) {
      warnings.push({ line, message: `Tool "${name}" has no description` });
    }
    if (pricingTag === null) {
      warnings.push({
        line,
        message: `Tool "${name}" has no pricing tag (#free, #freemium or #paid)`,
      });
    }

    items.push({ name, url, description, category, pricingTag, flags, line });
  });

  return { items, warnings };
}

/**
 * Public parser: items are exactly
 * { name, url, description, category, pricingTag, flags }.
 */
export function parseReadmeTools(markdown) {
  const { items, warnings } = parseReadmeToolsDetailed(markdown);
  return {
    items: items.map(({ line, ...item }) => item),
    warnings,
  };
}

/**
 * Extract the set of added line numbers (new-file side) from
 * `git diff --unified=0` output.
 */
export function parseDiffAddedLines(diffText) {
  const added = new Set();
  for (const line of String(diffText).split(/\r?\n/)) {
    const hunk = line.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/);
    if (!hunk) continue;
    const start = Number(hunk[1]);
    const count = hunk[2] === undefined ? 1 : Number(hunk[2]);
    for (let i = 0; i < count; i += 1) added.add(start + i);
  }
  return added;
}

const ZERO_REF_RE = /^0+$/;

/**
 * Read a README file and parse it, optionally keeping only the tool
 * lines added between `diffBase` and HEAD.
 */
export function parseReadmeFile({
  readmePath = 'README.md',
  diffBase = null,
} = {}) {
  const absoluteReadme = path.resolve(readmePath);
  const markdown = readFileSync(absoluteReadme, 'utf8');
  const { items, warnings } = parseReadmeToolsDetailed(markdown);

  if (!diffBase || ZERO_REF_RE.test(diffBase)) {
    return {
      items: items.map(({ line, ...item }) => item),
      warnings,
      diffBase: null,
    };
  }

  const diffText = execFileSync(
    'git',
    [
      'diff',
      '--unified=0',
      `${diffBase}...HEAD`,
      '--',
      path.basename(absoluteReadme),
    ],
    { cwd: path.dirname(absoluteReadme), encoding: 'utf8' }
  );
  const addedLines = parseDiffAddedLines(diffText);

  return {
    items: items
      .filter(item => addedLines.has(item.line))
      .map(({ line, ...item }) => item),
    warnings: warnings.filter(warning => addedLines.has(warning.line)),
    diffBase,
  };
}

function parseArgs(argv) {
  const args = { readme: 'README.md', diff: null, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--json') {
      args.json = true;
    } else if (arg === '--readme') {
      args.readme = argv[++i];
      if (!args.readme) throw new Error('--readme requires a path');
    } else if (arg === '--diff') {
      args.diff = argv[++i];
      if (!args.diff) throw new Error('--diff requires a base ref');
    } else if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return args;
}

function main(argv) {
  const args = parseArgs(argv);
  if (args.help) {
    console.log(
      'Usage: node scripts/parse-readme-tools.mjs [--readme path] [--diff <baseRef>] [--json]'
    );
    return;
  }

  const { items, warnings, diffBase } = parseReadmeFile({
    readmePath: args.readme,
    diffBase: args.diff,
  });

  if (args.json) {
    console.log(JSON.stringify({ items, warnings }, null, 2));
    return;
  }

  const scope = diffBase ? ` added since ${diffBase}` : '';
  console.log(
    `Parsed ${items.length} tools${scope} from ${args.readme}, ${warnings.length} warnings`
  );
  for (const warning of warnings) {
    console.log(`  warning line ${warning.line}: ${warning.message}`);
  }
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`parse-readme-tools: ${error.message}`);
    process.exitCode = 1;
  }
}
