/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Github, Instagram, Linkedin, Send } from 'lucide-react';
import { LanguagePicker, useLocale } from '../lib/i18n';
// @ts-ignore shared plain-JS module
import { translateCategory } from '../../ssr/i18n.mjs';

const CATEGORIES = [
  'Developer Tools', 'Image Generator', 'Image Editing', 'Video', 'Writing', 'Marketing',
  'Productivity', 'Finance', 'Education', 'Design', 'Research', 'Audio & Speech',
];

const XIcon = () => (
  <svg viewBox="0 0 24 24" width={18} height={18} fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-6.4L6.4 22H3.3l7.3-8.3L2.8 2h6.4l4.4 5.9L18.9 2Zm-1.1 18h1.7L7.1 3.9H5.3L17.8 20Z"/></svg>
);
const ThreadsIcon = () => (
  <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.9 7.9"/></svg>
);
const SOCIALS = [
  { label: 'Collective AI Tools on X', href: 'https://x.com/collectiveaitls', Icon: XIcon },
  { label: 'Collective AI Tools on Instagram', href: 'https://instagram.com/collectiveaitls', Icon: () => <Instagram size={18} aria-hidden="true" /> },
  { label: 'Collective AI Tools on Threads', href: 'https://threads.net/@collectiveaitls', Icon: ThreadsIcon },
  { label: 'Collective AI Tools on Facebook', href: 'https://facebook.com/collectiveaitools', Icon: () => <Facebook size={18} aria-hidden="true" /> },
  { label: 'Collective AI Tools on Telegram', href: 'https://t.me/collectiveaitools', Icon: () => <Send size={18} aria-hidden="true" /> },
  { label: 'Collective AI Tools on GitHub', href: 'https://github.com/hanishrao/collective-ai-tools', Icon: () => <Github size={18} aria-hidden="true" /> },
  { label: 'Collective AI Tools on LinkedIn', href: 'https://linkedin.com/company/collective-ai-tools', Icon: () => <Linkedin size={18} aria-hidden="true" /> },
];

const Footer: React.FC = () => {
  const { locale, t } = useLocale();
  const currentYear = new Date().getFullYear();
  const heading = 'pixel-label text-[11px] font-black text-amber-300';
  const link = 'inline-flex min-h-10 items-center text-sm text-zinc-300 transition-colors hover:text-amber-300';

  return (
    <footer className="border-t-4 border-amber-400 bg-[#100e0a] pb-[env(safe-area-inset-bottom)] text-zinc-100 shadow-[0_100vh_0_0_#100e0a]">
      <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1.4fr] lg:gap-10 lg:px-8">
        <div className="col-span-2 lg:col-span-1">
          <Link to="/" className="flex items-center gap-2.5" aria-label="Collective AI Tools home">
            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-[5px] bg-amber-400 shadow-[2px_2px_0_rgb(255_255_255/0.35)]">
              <img src="/favicon-v2.svg" alt="" width={40} height={40} className="h-full w-full object-cover [image-rendering:pixelated]" />
            </span>
            <span className="text-lg font-black tracking-tight">Collective AI Tools</span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">
            {t('footerTagline')}
          </p>
          <p className="mt-4 font-mono text-xs text-zinc-500">{t('footerMeta')}</p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Social links">
            {SOCIALS.map(({ label, href, Icon }) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}
                  className="flex h-11 w-11 items-center justify-center rounded-[5px] border border-white/15 text-zinc-300 transition-colors hover:border-amber-400 hover:text-amber-300 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 motion-safe:active:scale-[0.97]">
                  <Icon />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label={t('directory')}>
          <h2 className={heading}>{t('directory')}</h2>
          <ul className="mt-2 space-y-0.5">
            <li><Link className={link} to="/tools">{t('aiTools')}</Link></li>
            <li><Link className={link} to="/mcp-catalog">{t('mcpServers')}</Link></li>
            <li><Link className={link} to="/leaderboard">{t('leaderboard')}</Link></li>
            <li><Link className={link} to="/skills">{t('agentSkills')}</Link></li>
            <li><Link className={link} to="/prompts">{t('promptsLibrary')}</Link></li>
            <li><Link className={link} to="/trending">{t('trending')}</Link></li>
          </ul>
        </nav>

        <nav aria-label={t('project')}>
          <h2 className={heading}>{t('project')}</h2>
          <ul className="mt-2 space-y-0.5">
            <li><Link className={link} to="/about">{t('about')}</Link></li>
            <li><Link className={link} to="/faq">{t('faq')}</Link></li>
            <li><Link className={link} to="/blog">{t('blog')}</Link></li>
            <li><Link className={link} to="/submit">{t('submitATool')}</Link></li>
            <li><Link className={link} to="/badge">{t('getBadge')}</Link></li>
            <li><Link className={link} to="/agents">{t('forAgents')}</Link></li>
          </ul>
        </nav>

        <nav aria-label={t('categories')} className="col-span-2 lg:col-span-1">
          <h2 className={heading}>{t('categories')}</h2>
          <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5">
            {CATEGORIES.map((category) => (
              <li key={category}>
                <Link className={link} to={`/tools?category=${encodeURIComponent(category)}`}>{translateCategory(locale, category)}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start gap-2 px-4 py-4 text-xs text-zinc-500 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:px-6 lg:px-8">
          <p>© {currentYear} Collective AI Tools. {t('builtOpen')}</p>
          <LanguagePicker />
        </div>
      </div>
    </footer>
  );
};

export default Footer;
