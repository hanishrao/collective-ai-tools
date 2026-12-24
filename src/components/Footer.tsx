/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import React from 'react';
import { Link } from 'react-router-dom';

const CATEGORIES = [
  'Developer Tools', 'Image Generator', 'Image Editing', 'Video', 'Writing', 'Marketing',
  'Productivity', 'Finance', 'Education', 'Design', 'Research', 'Audio & Speech',
];

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();
  const heading = 'pixel-label text-[11px] font-black text-amber-300';
  const link = 'text-sm text-zinc-300 transition-colors hover:text-amber-300';

  return (
    <footer className="border-t-4 border-amber-400 bg-zinc-950 text-zinc-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1.4fr] lg:px-8">
        <div>
          <Link to="/" className="flex items-center gap-2.5" aria-label="Collective AI Tools home">
            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-[5px] bg-amber-400 shadow-[2px_2px_0_rgb(255_255_255/0.35)]">
              <img src="/favicon-v2.svg" alt="" width={40} height={40} className="h-full w-full object-cover [image-rendering:pixelated]" />
            </span>
            <span className="text-lg font-black tracking-tight">Collective AI Tools</span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">
            The open index of AI tools and MCP servers. Pricing tags are checked during community review, and rank is never for sale.
          </p>
          <p className="mt-4 font-mono text-xs text-zinc-500">Open source · MIT · Community curated</p>
        </div>

        <nav aria-label="Directory">
          <h2 className={heading}>Directory</h2>
          <ul className="mt-4 space-y-2.5">
            <li><Link className={link} to="/tools">AI Tools</Link></li>
            <li><Link className={link} to="/mcp-catalog">MCP Servers</Link></li>
            <li><Link className={link} to="/leaderboard">Leaderboard</Link></li>
            <li><Link className={link} to="/skills">Agent Skills</Link></li>
            <li><Link className={link} to="/prompts">Prompts Library</Link></li>
            <li><Link className={link} to="/trending">Trending</Link></li>
            <li><Link className={link} to="/prompt-studio">Prompt Studio</Link></li>
          </ul>
        </nav>

        <nav aria-label="Project">
          <h2 className={heading}>Project</h2>
          <ul className="mt-4 space-y-2.5">
            <li><Link className={link} to="/about">About</Link></li>
            <li><Link className={link} to="/faq">FAQ</Link></li>
            <li><Link className={link} to="/submit">Submit a tool</Link></li>
            <li><Link className={link} to="/badge">Get your badge</Link></li>
            <li><a className={link} href="https://github.com/hanishrao/collective-ai-tools" target="_blank" rel="noopener noreferrer">GitHub</a></li>
            <li><a className={link} href="https://t.me/collectiveaitools" target="_blank" rel="noopener noreferrer">Telegram</a></li>
            <li><a className={link} href="https://ck.collectiveai.tools/" target="_blank" rel="noopener noreferrer">ContextKit</a></li>
            <li><Link className={link} to="/agents">For agents (MCP)</Link></li>
            <li><a className={link} href="/llms.txt">llms.txt for agents</a></li>
            <li><a className={link} href="/openapi.json">OpenAPI spec</a></li>
            <li><a className={link} href="https://github.com/hanishrao/collective-ai-tools/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT License</a></li>
          </ul>
        </nav>

        <nav aria-label="Tool categories">
          <h2 className={heading}>Categories</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
            {CATEGORIES.map((category) => (
              <li key={category}>
                <Link className={link} to={`/tools?category=${encodeURIComponent(category)}`}>{category}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-zinc-500 sm:px-6 lg:px-8">
          <p>© {currentYear} Collective AI Tools. Built in the open by the community.</p>
          <p className="font-mono">Pricing verified · No pay-to-rank</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
