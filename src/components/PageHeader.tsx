import React from 'react';
import { LucideIcon } from 'lucide-react';

// Legacy per-page accents are intentionally ignored: every page uses the
// Phase 1 black/amber accent so the index reads as one system.
type Accent = 'blue' | 'emerald' | 'rose' | 'violet' | 'amber';

interface PageHeaderProps {
  title: string;
  description: string;
  icon: LucideIcon;
  accent?: Accent;
  titleRef?: React.RefObject<HTMLHeadingElement>;
}

const PageHeader: React.FC<PageHeaderProps> = ({ title, description, icon: Icon, titleRef }) => (
  <div className="mb-10 sm:mb-12">
    <p className="pixel-label mb-3 inline-flex items-center gap-2 rounded-[3px] bg-zinc-950 px-2.5 py-1 text-[11px] font-black text-amber-300 dark:bg-amber-400 dark:text-zinc-950">
      <Icon aria-hidden="true" className="h-3.5 w-3.5" />
      Collective index
    </p>
    <h1 ref={titleRef} className="break-words text-4xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-5xl">
      {title}
    </h1>
    <p className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-lg">{description}</p>
  </div>
);

export default PageHeader;
