import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import { Category, Tag } from '../../types/tools';
import { Select } from '../ui/select';

interface ToolFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  allCategories: Category[];
  showFavorites: boolean;
  onToggleFavorites: () => void;
  activeTags: Set<string>;
  onToggleTag: (tag: string) => void;
  allTags: Tag[];
  onClearFilters: () => void;
}

const ToolFilters: React.FC<ToolFiltersProps> = ({
  searchTerm,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  allCategories,
  showFavorites,
  onToggleFavorites,
  activeTags,
  onToggleTag,
  allTags,
  onClearFilters
}) => {
  const [showAllTags, setShowAllTags] = useState(false);

  // Split tags into "Quick" (top 15) and "All" (rest)
  const quickTags = allTags.slice(0, 15);
  const remainingTags = allTags.slice(15);
  const hasRemainingTags = remainingTags.length > 0;

  return (
    <div className="mb-12 space-y-8">
      {/* Search and Main Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search Input */}
        <div className="flex-1 relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-amber-700 dark:text-amber-300">
            <Search className="h-5 w-5" />
          </div>
          <input
            type="search"
            placeholder="Search for a tool..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search for a tool"
            className="block w-full rounded-xl border border-black/10 bg-white py-3 pl-10 pr-3 text-zinc-950 shadow-[3px_3px_0_rgb(23_19_10/0.06)] transition-colors duration-200 placeholder:text-zinc-400 hover:border-amber-500/60 focus:border-amber-500 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-50 dark:shadow-[3px_3px_0_rgb(255_176_32/0.14)] dark:placeholder:text-zinc-500 dark:hover:border-amber-400/60 dark:focus:border-amber-400"
          />
        </div>

        {/* Filters Group */}
        <div className="flex gap-2">
          {/* Category Select */}
          <div className="relative flex-1 sm:flex-none sm:min-w-[200px]">
            <Select
              value={selectedCategory}
              onChange={onCategoryChange}
              options={[
                { value: '', label: 'All Categories' },
                ...allCategories.map(c => ({
                  value: c.id,
                  label: `${c.name} (${c.tools.length})`
                }))
              ]}
              buttonClassName="py-3"
            />
          </div>

          {/* Favorites Toggle */}
          <button
            type="button"
            aria-pressed={showFavorites}
            onClick={onToggleFavorites}
            className={`
              inline-flex items-center justify-center whitespace-nowrap rounded-xl border px-4 py-3 font-semibold transition-colors duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500
              ${showFavorites
                ? 'border-zinc-950 bg-zinc-950 text-amber-300 shadow-[2px_2px_0_#ffb020] hover:bg-zinc-900 dark:border-amber-400 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)] dark:hover:bg-amber-300'
                : 'border-black/10 bg-white text-zinc-700 hover:border-amber-500/60 hover:bg-amber-50 hover:text-zinc-950 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-200 dark:hover:border-amber-400/60 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50'
              }
            `}
            title={showFavorites ? 'Show all tools' : 'Show only favorites'}
          >
            <svg 
              className="w-5 h-5 sm:mr-2" 
              fill={showFavorites ? 'currentColor' : 'none'} 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"/>
            </svg>
            <span className="hidden sm:inline">{showFavorites ? 'All' : 'Favorites'}</span>
          </button>

          {/* Clear Button */}
          {(searchTerm || selectedCategory || showFavorites || activeTags.size > 0) && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center justify-center whitespace-nowrap rounded-xl border border-black/10 bg-white px-4 py-3 font-semibold text-zinc-700 transition-colors duration-200 hover:border-amber-500/60 hover:bg-amber-50 hover:text-zinc-950 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-200 dark:hover:border-amber-400/60 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500"
              title="Clear all filters"
            >
              <X className="w-5 h-5 sm:mr-2" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Tags Section */}
      <div className="space-y-3">
        <h3 className="pixel-label ml-1 text-[11px] font-black text-zinc-500 dark:text-zinc-400">
          Quick Filters
        </h3>
        <div className="flex flex-wrap gap-2 items-center">
          {quickTags.map((tag) => (
            <button
              type="button"
              aria-pressed={activeTags.has(tag.name)}
              key={tag.name}
              onClick={() => onToggleTag(tag.name)}
              className={`
                rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500
                ${activeTags.has(tag.name)
                  ? 'border-zinc-950 bg-zinc-950 text-amber-300 shadow-[2px_2px_0_#ffb020] dark:border-amber-400 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)]'
                  : 'border-black/10 bg-white text-zinc-700 hover:border-amber-500 hover:bg-amber-50 hover:text-zinc-950 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-200 dark:hover:border-amber-400 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50'
                }
              `}
            >
              {tag.name}
              {/* <span className="ml-1.5 opacity-60 text-xs">({tag.count})</span> */}
            </button>
          ))}

          {hasRemainingTags && (
            <button
              type="button"
              aria-expanded={showAllTags}
              onClick={() => setShowAllTags(!showAllTags)}
              className={`
                rounded-full border border-dashed px-3.5 py-1.5 text-[13px] font-semibold transition-colors duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500
                ${showAllTags
                  ? 'border-amber-600 bg-amber-100 text-amber-900 dark:border-amber-400 dark:bg-amber-400/15 dark:text-amber-200'
                  : 'border-black/20 bg-transparent text-zinc-600 hover:border-amber-500 hover:bg-amber-50 hover:text-amber-800 dark:border-white/20 dark:text-zinc-300 dark:hover:border-amber-400 dark:hover:bg-amber-400/10 dark:hover:text-amber-200'
                }
              `}
            >
              {showAllTags ? 'Show Less' : `+${remainingTags.length} More`}
            </button>
          )}
        </div>

        {/* Expanded Tags */}
        {showAllTags && hasRemainingTags && (
          <div className="mt-4 rounded-2xl border border-black/10 bg-[#fbf8ef] p-6 shadow-[3px_3px_0_rgb(23_19_10/0.06)] animate-in fade-in slide-in-from-top-2 duration-300 dark:border-white/10 dark:bg-[#100e0a] dark:shadow-[3px_3px_0_rgb(255_176_32/0.14)]">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
              {remainingTags.map((tag) => (
                <button
                  type="button"
                  aria-pressed={activeTags.has(tag.name)}
                  key={tag.name}
                  onClick={() => onToggleTag(tag.name)}
                  className={`
                    flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold transition-colors duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500
                    ${activeTags.has(tag.name)
                      ? 'border-amber-600 bg-amber-100 text-amber-900 dark:border-amber-400 dark:bg-amber-400/15 dark:text-amber-200'
                      : 'border-black/10 bg-white text-zinc-700 hover:border-amber-500 hover:bg-amber-50 hover:text-amber-800 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-300 dark:hover:border-amber-400 dark:hover:bg-amber-400/10 dark:hover:text-amber-200'
                    }
                  `}
                >
                  <span className="truncate mr-2">{tag.name}</span>
                  <span className="font-mono text-[10px] tabular-nums opacity-60">{tag.count}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ToolFilters;
