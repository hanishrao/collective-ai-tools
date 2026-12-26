/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { LanguagePicker, useLocale } from '../lib/i18n';
import { SocialLinks } from './SocialLinks';
// @ts-ignore shared plain-JS module
import { translateCategory } from '../../ssr/i18n.mjs';

const CATEGORIES = [
  'Developer Tools', 'Image Generator', 'Image Editing', 'Video', 'Writing', 'Marketing',
  'Productivity', 'Finance', 'Education', 'Design', 'Research', 'Audio & Speech',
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
          <SocialLinks className="mt-5" />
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
            <li><Link className={link} to="/sponsor">Sponsor</Link></li>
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
          <Link className="inline-flex min-h-10 items-center hover:text-amber-300" to="/privacy">
            Your data, your rights — export or delete anytime
          </Link>
          <nav aria-label="Legal" className="flex items-center gap-4">
            <Link className="inline-flex min-h-10 items-center hover:text-amber-300" to="/terms">Terms</Link>
            <Link className="inline-flex min-h-10 items-center hover:text-amber-300" to="/privacy">Privacy</Link>
            <Link className="inline-flex min-h-10 items-center hover:text-amber-300" to="/sponsor">Sponsor</Link>
          </nav>
          <LanguagePicker />
        </div>
      </div>
    </footer>
  );
};

export default Footer;
