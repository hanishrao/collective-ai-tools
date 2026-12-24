/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import { useEffect, useRef, useState } from 'react';
import SEO from './SEO';
import { SITE } from '../../ssr/site-content.mjs';
import { breadcrumbJsonLd } from '../../ssr/structured-data.mjs';

export const MCP_ENDPOINT = `${SITE}/mcp`;
export const MCP_REGISTRY_NAME = 'io.github.hanishrao/collective-ai-tools';
export const GLAMA_CONNECTOR_URL = `https://glama.ai/mcp/connectors/${MCP_REGISTRY_NAME}`;
export const GLAMA_BADGE_URL = `${GLAMA_CONNECTOR_URL}/badges/score.svg`;

const SNIPPETS = [
  {
    id: 'claude-code',
    title: 'Claude Code',
    note: 'One command, user scope so it works in every project.',
    code: `claude mcp add --transport http collective-ai-tools ${MCP_ENDPOINT}`,
  },
  {
    id: 'cursor',
    title: 'Cursor / Claude Desktop',
    note: 'Add to .cursor/mcp.json (Cursor) or claude_desktop_config.json (Claude Desktop).',
    code: JSON.stringify(
      {
        mcpServers: {
          'collective-ai-tools': { type: 'http', url: MCP_ENDPOINT },
        },
      },
      null,
      2
    ),
  },
  {
    id: 'codex',
    title: 'Codex',
    note: 'Add to ~/.codex/config.toml.',
    code: `[mcp_servers.collective-ai-tools]\nurl = "${MCP_ENDPOINT}"`,
  },
  {
    id: 'curl',
    title: 'Any agent / curl',
    note: 'Stateless Streamable HTTP, JSON-RPC 2.0. No auth, read-only.',
    code: `curl -s ${MCP_ENDPOINT} \\
  -H 'content-type: application/json' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_tools","arguments":{"query":"video editor","pricing":"free","limit":5}}}'`,
  },
];

export const MCP_TOOLS = [
  ['search_tools', 'Search AI tools by query, category, and pricing tier (free / freemium / paid / open source).'],
  ['get_tool', 'Full listing for one tool by id or exact name, with pricing tier and checked date when recorded.'],
  ['compare_tools', 'Side-by-side comparison of 2–5 tools: pricing, categories, tags, use cases, limitations.'],
  ['get_leaderboard', 'Community-voted top tools. Vote totals are intentionally not published — never invent scores.'],
  ['find_mcp_server', 'Find MCP servers by query, category, or language, with GitHub stars and listing links.'],
  ['search_prompts', 'Search the prompts library (Fabric + Anthropic + community), with deep links to each prompt.'],
  ['search_skills', 'Search agent skills with install commands and compatible agents.'],
];

function CopyBlock({ title, note, code }: { title: string; note: string; code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <section className='overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]'>
      <div className='flex items-center justify-between gap-3 border-b border-black/8 px-4 py-3 sm:px-5 dark:border-white/8'>
        <div>
          <h3 className='font-black tracking-tight'>{title}</h3>
          <p className='text-sm text-zinc-500 dark:text-zinc-400'>{note}</p>
        </div>
        <button
          type='button'
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              setCopied(false);
            }
          }}
          className='shrink-0 rounded-md bg-zinc-950 px-3 py-2 text-sm font-bold text-amber-300 transition-colors hover:bg-zinc-800 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-amber-400 dark:text-zinc-950 dark:hover:bg-amber-300'
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className='overflow-x-auto bg-zinc-950 px-4 py-4 font-mono text-[13px] leading-relaxed text-amber-100 sm:px-5'>
        <code>{code}</code>
      </pre>
    </section>
  );
}

export default function AgentsPage() {
  const [glamaBadgeVisible, setGlamaBadgeVisible] = useState(true);
  const glamaBadgeRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const badge = glamaBadgeRef.current;
    // The badge can 404 before hydration attaches onError; catch that case too.
    if (badge?.complete && badge.naturalWidth === 0) setGlamaBadgeVisible(false);
  }, []);
  return (
    <>
      <SEO
        title='For Agents — Collective MCP Server & API | Collective AI Tools'
        description='Connect Claude, Cursor, or Codex to the Collective AI Tools index over MCP: search tools with checked pricing, compare tools, find MCP servers, prompts, and skills. Read-only, no auth, cite the listing.'
        url={`${SITE}/agents`}
        structuredData={[breadcrumbJsonLd([{ name: 'For Agents', path: '/agents' }])]}
      />
      <div className='mx-auto max-w-3xl px-4 py-10 text-zinc-950 sm:px-6 sm:py-12 dark:text-zinc-50'>
        <div className='flex items-start gap-4'>
          <span
            aria-hidden='true'
            className='flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-zinc-950 shadow-[3px_3px_0_#ffb020] dark:bg-amber-400 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]'
          >
            <img src='/mascot/cat.svg' alt='' width={56} height={56} className='h-full w-full object-contain p-1 [image-rendering:pixelated]' />
          </span>
          <div className='min-w-0'>
            <p className='pixel-label mb-3 inline-flex items-center gap-2 rounded-[3px] bg-zinc-950 px-2.5 py-1 text-[11px] font-black text-amber-300 dark:bg-amber-400 dark:text-zinc-950'>
              <span aria-hidden='true' className='h-1.5 w-1.5 bg-amber-400 dark:bg-zinc-950' />
              Agent layer
            </p>
            <h1 className='text-4xl font-black tracking-tight sm:text-5xl'>For agents</h1>
          </div>
        </div>
        <p className='mt-5 text-lg leading-relaxed text-zinc-600 dark:text-zinc-300'>
          The index is built for agents too. Connect over MCP and your agent can search
          tools with pricing checked during community review, compare them, and find MCP
          servers, prompts, and skills — every result cites its listing page. Read-only,
          no auth, no pay-to-rank. It runs as a stateless function over cached public APIs, so agent traffic does not load the directory backend.
        </p>
        <p className='mt-4 font-mono text-sm'>
          MCP endpoint:{' '}
          <code className='rounded bg-amber-100 px-2 py-1 font-bold text-amber-900 dark:bg-amber-400/15 dark:text-amber-200'>
            {MCP_ENDPOINT}
          </code>
        </p>
        <div className='mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-black/10 bg-white px-4 py-3.5 shadow-[4px_4px_0_rgb(23_19_10/0.08)] sm:px-5 dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]'>
          <p className='text-sm leading-relaxed text-zinc-600 dark:text-zinc-300'>
            Listed in the official MCP Registry as{' '}
            <code className='font-mono font-bold text-amber-700 dark:text-amber-300'>{MCP_REGISTRY_NAME}</code>
          </p>
          <a
            className='inline-flex items-center gap-3 font-bold text-amber-700 underline underline-offset-4 dark:text-amber-300'
            href={GLAMA_CONNECTOR_URL}
            target='_blank'
            rel='noopener noreferrer'
          >
            {glamaBadgeVisible && (
              <img
                ref={glamaBadgeRef}
                src={GLAMA_BADGE_URL}
                alt=''
                onError={() => setGlamaBadgeVisible(false)}
                className='h-6 w-auto'
              />
            )}
            <span>View on Glama</span>
          </a>
        </div>

        <h2 className='mt-12 text-2xl font-black tracking-tight'>Connect</h2>
        <div className='mt-4 space-y-4'>
          {SNIPPETS.map(snippet => (
            <CopyBlock key={snippet.id} {...snippet} />
          ))}
        </div>

        <h2 className='mt-12 text-2xl font-black tracking-tight'>Tools your agent gets</h2>
        <ul className='mt-4 overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]'>
          {MCP_TOOLS.map(([name, description]) => (
            <li key={name} className='border-b border-black/8 px-4 py-3.5 leading-relaxed text-zinc-600 last:border-b-0 sm:px-5 dark:border-white/8 dark:text-zinc-300'>
              <code className='font-mono font-bold text-amber-700 dark:text-amber-300'>{name}</code>
              {' — '}
              {description}
            </li>
          ))}
        </ul>

        <h2 className='mt-12 text-2xl font-black tracking-tight'>Citation rules</h2>
        <ul className='mt-4 list-disc space-y-2 pl-6 leading-relaxed text-zinc-600 marker:text-amber-500 dark:text-zinc-300'>
          <li>Cite the listing page returned in each result (<code className='font-mono text-sm'>listing_url</code>), not just the product site.</li>
          <li>Pricing tiers are checked during review and can change — tell users to confirm current plans.</li>
          <li>Leaderboard vote totals are intentionally unpublished. Never invent scores, votes, or ratings.</li>
          <li>Keep request rates modest and cache results; the same data is in the public JSON API below.</li>
        </ul>

        <h2 className='mt-12 text-2xl font-black tracking-tight'>API &amp; machine-readable data</h2>
        <ul className='mt-4 list-disc space-y-2 pl-6 leading-relaxed text-zinc-600 marker:text-amber-500 dark:text-zinc-300'>
          <li><a className='font-bold text-amber-700 underline underline-offset-4 dark:text-amber-300' href='/openapi.json'>OpenAPI spec</a> for the public read-only JSON endpoints.</li>
          <li><a className='font-bold text-amber-700 underline underline-offset-4 dark:text-amber-300' href='/llms.txt'>llms.txt</a> and <a className='font-bold text-amber-700 underline underline-offset-4 dark:text-amber-300' href='/llms-full.txt'>llms-full.txt</a> for LLM-readable summaries and the full listing.</li>
          <li><a className='font-bold text-amber-700 underline underline-offset-4 dark:text-amber-300' href='/ai-data.json'>ai-data.json</a> — counts, endpoints, and positioning in JSON.</li>
          <li>Public endpoints: <code className='font-mono text-sm'>/api/ai-tools</code>, <code className='font-mono text-sm'>/api/mcp</code>, <code className='font-mono text-sm'>/api/prompts</code>, <code className='font-mono text-sm'>/api/skills</code>, <code className='font-mono text-sm'>/api/ai-tools/leaderboard</code>, <code className='font-mono text-sm'>/api/stats</code>.</li>
        </ul>
      </div>
    </>
  );
}
