import { FileText, Layers, Menu, SquareTerminal } from 'lucide-react';
import type { MobileTab } from './types';

const TABS: { id: MobileTab; icon: typeof Menu; title: string }[] = [
  { id: 'sidebar', icon: Menu, title: 'Patterns' },
  { id: 'input', icon: FileText, title: 'Input' },
  { id: 'output', icon: SquareTerminal, title: 'Output/Run' },
];

export function MobileNav({
  mobileTab,
  onChange,
}: {
  mobileTab: MobileTab;
  onChange: (tab: MobileTab) => void;
}) {
  return (
    <div className='flex items-center justify-between border-b border-zinc-200 bg-white p-2 text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50 md:hidden'>
      <div className='flex items-center gap-2 px-2 font-black tracking-tight'>
        <Layers aria-hidden='true' className='h-4 w-4 text-amber-500' /> Prompt Studio
      </div>
      <div className='flex rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800' role='group' aria-label='Studio panels'>
        {TABS.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              aria-pressed={mobileTab === tab.id}
              aria-label={tab.title}
              className={`rounded-md p-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${mobileTab === tab.id ? 'bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950' : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'}`}
              title={tab.title}
            >
              <Icon className='w-4 h-4' />
            </button>
          );
        })}
      </div>
    </div>
  );
}
