import {
  BrainCircuit,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import type { MouseEvent } from 'react';
import { Button } from '../ui/button';
import { customPatternItem, isAnthropicPath } from './helpers';
import { FILTER_SOURCES, type FabricItem, type FabricPattern } from './types';

function SidebarHeader({
  filterSource,
  searchTerm,
  onFilterChange,
  onSearchChange,
  onOpenSettings,
  onCreateNew,
}: {
  filterSource: string;
  searchTerm: string;
  onFilterChange: (source: (typeof FILTER_SOURCES)[number]) => void;
  onSearchChange: (value: string) => void;
  onOpenSettings: () => void;
  onCreateNew: () => void;
}) {
  return (
    <div className='border-b border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900'>
      <h1 className='flex items-center justify-between text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50'>
        <span className='hidden md:block'>Prompt Studio</span>
        <span className='md:hidden'>Studio</span>
        <div className='flex gap-1'>
          <Button
            onClick={onOpenSettings}
            size='icon'
            variant='ghost'
            className='h-8 w-8 text-zinc-500 hover:bg-amber-400/15 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
            title='Settings'
            aria-label='Settings'
          >
            <Settings className='w-3.5 h-3.5' />
          </Button>
          <Button
            onClick={onCreateNew}
            size='sm'
            className='h-8 gap-1 bg-amber-400 px-2.5 text-xs font-black text-zinc-950 hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
            title='New Pattern'
          >
            <Plus aria-hidden='true' className='h-4 w-4' />
            New
          </Button>
        </div>
      </h1>

      <div className='mt-4 flex gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800' role='group' aria-label='Filter patterns by source'>
        {FILTER_SOURCES.map(f => (
          <button
            key={f}
            onClick={() => onFilterChange(f)}
            aria-pressed={filterSource === f}
            className={`flex-1 rounded-md py-1.5 text-[10px] font-bold uppercase tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${filterSource === f ? 'bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950' : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'}`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className='relative mt-4'>
        <Search aria-hidden='true' className='absolute left-3 top-2.5 h-4 w-4 text-zinc-400' />
        <input
          aria-label='Search patterns'
          className='w-full rounded-md border border-zinc-200 bg-[#fbf8ef] py-2 pl-9 pr-3 text-xs text-zinc-950 placeholder:text-zinc-400 transition-colors focus:border-amber-500 focus:outline-hidden focus:ring-1 focus:ring-amber-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50'
          placeholder='Search patterns...'
          value={searchTerm}
          onChange={e => onSearchChange(e.target.value)}
        />
      </div>
    </div>
  );
}

function CustomPatternList({
  allCount,
  items,
  activeName,
  onSelect,
  onDelete,
}: {
  allCount: number;
  items: FabricPattern[];
  activeName?: string;
  onSelect: (item: FabricItem) => void;
  onDelete: (e: MouseEvent, id: string) => void;
}) {
  if (allCount === 0) return null;

  return (
    <div className='mb-4'>
      <div className='flex items-center gap-2 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400'>
        <Layers className='w-3 h-3' /> My Patterns ({allCount})
      </div>
      {items.map(item => (
        <button
          key={item.id}
          onClick={() => onSelect(customPatternItem(item.id))}
          className={`
            mb-0.5 flex w-full items-center justify-between rounded-md px-3 py-2 text-left transition-colors group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500
            ${activeName === item.id ? 'bg-amber-400/15 font-bold text-zinc-950 dark:text-amber-300' : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50'}
          `}
        >
          <span className='font-mono text-xs truncate w-full'>
            {item.title}
          </span>
          <div className='flex items-center gap-2'>
            {activeName === item.id && (
              <div className='h-1.5 w-1.5 rounded-full bg-amber-500' />
            )}
            <Trash2
              onClick={e => onDelete(e, item.id)}
              className='h-6 w-6 shrink-0 cursor-pointer p-1.5 text-zinc-400 opacity-60 transition-opacity hover:text-amber-700 group-hover:opacity-100 dark:hover:text-amber-300'
            />
          </div>
        </button>
      ))}
    </div>
  );
}

function PatternList({
  items,
  activePath,
  onSelect,
}: {
  items: FabricItem[];
  activePath?: string;
  onSelect: (item: FabricItem) => void;
}) {
  if (items.length === 0) return null;

  return (
    <div className='mb-4'>
      <div className='flex items-center gap-2 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400'>
        <Layers className='w-3 h-3' /> Patterns ({items.length})
      </div>
      {items.map(item => (
        <button
          key={item.path}
          onClick={() => onSelect(item)}
          className={`
            mb-0.5 flex w-full items-center justify-between rounded-md px-3 py-2 text-left transition-colors group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500
            ${activePath === item.path ? 'bg-amber-400/15 font-bold text-zinc-950 dark:text-amber-300' : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50'}
          `}
        >
          <span className='font-mono text-xs truncate w-full flex items-center gap-2'>
            {isAnthropicPath(item.path) ? (
              <span className='rounded-[3px] bg-zinc-950 px-1 font-mono text-[9px] font-bold text-amber-300 dark:bg-amber-400 dark:text-zinc-950'>
                CLA.
              </span>
            ) : (
              <span className='rounded-[3px] border border-zinc-300 px-1 font-mono text-[9px] font-bold text-zinc-500 dark:border-zinc-700 dark:text-zinc-400'>
                FAB.
              </span>
            )}
            {item.name}
          </span>
          {activePath === item.path && (
            <div className='h-1.5 w-1.5 rounded-full bg-amber-500' />
          )}
        </button>
      ))}
    </div>
  );
}

function StrategyList({
  items,
  activePath,
  onSelect,
}: {
  items: FabricItem[];
  activePath?: string;
  onSelect: (item: FabricItem) => void;
}) {
  if (items.length === 0) return null;

  return (
    <div className='mb-4'>
      <div className='flex items-center gap-2 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400'>
        <BrainCircuit className='w-3 h-3' /> Strategies ({items.length})
      </div>
      {items.map(item => (
        <button
          key={item.path}
          onClick={() => onSelect(item)}
          className={`
             mb-0.5 flex w-full items-center justify-between rounded-md px-3 py-2 text-left transition-colors group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500
             ${activePath === item.path ? 'bg-amber-400/15 font-bold text-zinc-950 dark:text-amber-300' : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50'}
          `}
        >
          <span className='font-mono text-xs truncate w-full'>
            {item.name.replace('.json', '')}
          </span>
          {activePath === item.path && (
            <div className='h-1.5 w-1.5 rounded-full bg-amber-500' />
          )}
        </button>
      ))}
    </div>
  );
}

function LibraryBody({
  isLoading,
  customCount,
  visibleCustomPatterns,
  filteredPatterns,
  filteredStrategies,
  activeItem,
  onSelect,
  onDelete,
}: {
  isLoading: boolean;
  customCount: number;
  visibleCustomPatterns: FabricPattern[];
  filteredPatterns: FabricItem[];
  filteredStrategies: FabricItem[];
  activeItem: FabricItem | null;
  onSelect: (item: FabricItem) => void;
  onDelete: (e: MouseEvent, id: string) => void;
}) {
  if (isLoading) {
    return (
      <div role='status' className='flex flex-col items-center gap-2 p-8 text-center text-xs text-zinc-500 dark:text-zinc-400'>
        <RefreshCw className='w-4 h-4 animate-spin' />
        Loading library...
      </div>
    );
  }

  return (
    <>
      <CustomPatternList
        allCount={customCount}
        items={visibleCustomPatterns}
        activeName={activeItem?.name}
        onSelect={onSelect}
        onDelete={onDelete}
      />
      <PatternList
        items={filteredPatterns}
        activePath={activeItem?.path}
        onSelect={onSelect}
      />
      <StrategyList
        items={filteredStrategies}
        activePath={activeItem?.path}
        onSelect={onSelect}
      />
      {filteredPatterns.length === 0 && filteredStrategies.length === 0 && (
        <div className='p-4 text-center text-xs text-zinc-500 dark:text-zinc-400'>
          No matches found.
        </div>
      )}
    </>
  );
}

export function PatternSidebar({
  mobileTab,
  filterSource,
  searchTerm,
  isLoading,
  isError,
  customPatterns,
  visibleCustomPatterns,
  filteredPatterns,
  filteredStrategies,
  activeItem,
  onFilterChange,
  onSearchChange,
  onOpenSettings,
  onCreateNew,
  onSelect,
  onDelete,
}: {
  mobileTab: string;
  filterSource: (typeof FILTER_SOURCES)[number];
  searchTerm: string;
  isLoading: boolean;
  isError: boolean;
  customPatterns: FabricPattern[];
  visibleCustomPatterns: FabricPattern[];
  filteredPatterns: FabricItem[];
  filteredStrategies: FabricItem[];
  activeItem: FabricItem | null;
  onFilterChange: (source: (typeof FILTER_SOURCES)[number]) => void;
  onSearchChange: (value: string) => void;
  onOpenSettings: () => void;
  onCreateNew: () => void;
  onSelect: (item: FabricItem) => void;
  onDelete: (e: MouseEvent, id: string) => void;
}) {
  return (
    <div
      className={`
          sticky top-0 h-[calc(100vh-50px)] w-full flex-col border-r border-zinc-200 bg-white text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50 md:h-screen md:w-80
          ${mobileTab === 'sidebar' ? 'flex' : 'hidden md:flex'}
      `}
    >
      <SidebarHeader
        filterSource={filterSource}
        searchTerm={searchTerm}
        onFilterChange={onFilterChange}
        onSearchChange={onSearchChange}
        onOpenSettings={onOpenSettings}
        onCreateNew={onCreateNew}
      />

      <div className='scrollbar-thin scrollbar-thumb-zinc-300 flex-1 overflow-y-auto bg-white p-2 dark:bg-zinc-900 dark:scrollbar-thumb-zinc-700'>
        <LibraryBody
          isLoading={isLoading}
          customCount={customPatterns.length}
          visibleCustomPatterns={visibleCustomPatterns}
          filteredPatterns={filteredPatterns}
          filteredStrategies={filteredStrategies}
          activeItem={activeItem}
          onSelect={onSelect}
          onDelete={onDelete}
        />
      </div>

      {isError && (
        <div role='alert' className='border-t border-amber-500/40 bg-amber-400/10 px-4 py-2 text-center text-[10px] text-zinc-800 dark:text-zinc-200'>
          GitHub Rate Limit Reached.
          <br />
          Using offline backup.
        </div>
      )}

      <div className='border-t border-zinc-200 bg-white p-3 text-center font-mono text-[10px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400'>
        POWERED BY GITHUB/DANIELMIESSLER
      </div>
    </div>
  );
}
