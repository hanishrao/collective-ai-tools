/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import { Facebook, Github, Instagram, Linkedin, Send } from 'lucide-react';

const XIcon = () => (
  <svg viewBox="0 0 24 24" width={17} height={17} fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-6.4L6.4 22H3.3l7.3-8.3L2.8 2h6.4l4.4 5.9L18.9 2Zm-1.1 18h1.7L7.1 3.9H5.3L17.8 20Z"/></svg>
);
const ThreadsIcon = () => (
  <svg viewBox="0 0 24 24" width={17} height={17} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.9 7.9"/></svg>
);

export const SOCIALS = [
  { label: 'Collective AI Tools on X', href: 'https://x.com/collectiveaitls', Icon: XIcon },
  { label: 'Collective AI Tools on Instagram', href: 'https://instagram.com/collectiveaitls', Icon: () => <Instagram size={17} aria-hidden="true" /> },
  { label: 'Collective AI Tools on Threads', href: 'https://threads.net/@collectiveaitls', Icon: ThreadsIcon },
  { label: 'Collective AI Tools on Facebook', href: 'https://facebook.com/collectiveaitools', Icon: () => <Facebook size={17} aria-hidden="true" /> },
  { label: 'Collective AI Tools on Telegram', href: 'https://t.me/collectiveaitools', Icon: () => <Send size={17} aria-hidden="true" /> },
  { label: 'Collective AI Tools on GitHub', href: 'https://github.com/hanishrao/collective-ai-tools', Icon: () => <Github size={17} aria-hidden="true" /> },
  { label: 'Collective AI Tools on LinkedIn', href: 'https://linkedin.com/company/collective-ai-tools', Icon: () => <Linkedin size={17} aria-hidden="true" /> },
];

const VARIANTS = {
  footer: 'flex h-11 w-11 items-center justify-center rounded-[5px] border border-white/15 text-zinc-300 transition-colors hover:border-amber-400 hover:text-amber-300 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400 motion-safe:active:scale-[0.97]',
  hero: 'flex h-[38px] w-[38px] items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-amber-400/15 hover:text-amber-600 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-zinc-400 dark:hover:text-amber-300 motion-safe:active:scale-[0.95]',
} as const;

export function SocialLinks({ variant = 'footer', className = '' }: { variant?: keyof typeof VARIANTS; className?: string }) {
  return (
    <ul className={`flex flex-wrap ${variant === 'hero' ? 'gap-0.5' : 'gap-2'} ${className}`} aria-label="Social links">
      {SOCIALS.map(({ label, href, Icon }) => (
        <li key={href}>
          <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className={VARIANTS[variant]}>
            <Icon />
          </a>
        </li>
      ))}
    </ul>
  );
}
