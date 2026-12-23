import React, { useState, useEffect, useCallback, useRef } from 'react';
import { usePublicData } from '@/context/PublicDataContext';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowBigUp,
  Copy,
  Check,
  Plus,
  Search,
  Users,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';
import { fabricFirst } from '../lib/promptsOrder';

interface Prompt {
  _id: string;
  title: string;
  description?: string;
  content: string;
  tags: string[];
  userId?: {
    _id: string;
    name: string;
  };
  source: 'user' | 'fabric' | 'anthropic';
  rating: number;
  votes: { userId: string, value: number }[];
  createdAt: string;
}

interface CommunityPromptsProps {
  showHeader?: boolean;
}

const PROMPT_FETCH_LIMIT = 500;
const PAGE_SIZE = 50;

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500';

const CommunityPrompts: React.FC<CommunityPromptsProps> = ({ showHeader = true }) => {
  const { user } = useAuth();
  const initial = usePublicData<{ prompts: Prompt[]; total?: number }>(`/api/prompts?limit=${PROMPT_FETCH_LIMIT}&sort=rating`);
  const [prompts, setPrompts] = useState<Prompt[]>(initial?.prompts ?? []);
  const [total, setTotal] = useState(initial?.total ?? initial?.prompts.length ?? 0);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(!initial);
  const [search, setSearch] = useState('');
  const [copyId, setCopyId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'user' | 'fabric' | 'anthropic'>('all');

  const fetchPrompts = useCallback(async () => {
    try {
      setLoading(!initial);
      const query = new URLSearchParams({
        limit: String(PROMPT_FETCH_LIMIT),
        sort: 'rating'
      });
      if (search) query.append('search', search);

      const res = await fetch(`/api/prompts?${query.toString()}`);
      const data = await res.json();
      if (data.prompts) {
        setPrompts(data.prompts);
        setTotal(typeof data.total === 'number' ? data.total : data.prompts.length);
      }
    } catch (err) {

      console.error('Failed to fetch prompts:', err);
    } finally {
      setLoading(false);
    }
  }, [search, initial]);

  useEffect(() => {
    fetchPrompts();
  }, [fetchPrompts]);

  const handleVote = async (id: string, value: 1 | -1) => {
    if (!user) {
        // Simple shake animation cue or toast could go here
        return;
    }

    // Optimistic update
    setPrompts(prev => prev.map(p => {
        if (p._id === id) {
            return { ...p, rating: p.rating + value };
        }
        return p;
    }));

    try {
      const res = await fetch(`/api/prompts/${id}/rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value })
      });

      const updatedPrompt = await res.json();
      setPrompts(prev => prev.map(p => p._id === id ? updatedPrompt : p));
    } catch (err) {

      console.error('Vote failed:', err);
      fetchPrompts(); // Revert
    }
  };

  const copyPrompt = (content: string, id: string) => {
    navigator.clipboard.writeText(content);
    setCopyId(id);
    setTimeout(() => setCopyId(null), 2000);
  };

  const [searchParams, setSearchParams] = useSearchParams();
  const deepLinkId = searchParams.get('prompt');
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(
    () => initial?.prompts.find((prompt) => prompt._id === deepLinkId) ?? null,
  );
  const handledDeepLink = useRef<string | null>(null);
  const navigate = useNavigate();

  const openPrompt = useCallback((prompt: Prompt) => {
    setSelectedPrompt(prompt);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('prompt', prompt._id);
      return next;
    });
  }, [setSearchParams]);

  const closePrompt = useCallback(() => {
    setSelectedPrompt(null);
    handledDeepLink.current = null;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('prompt');
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  // Deep link /prompts?prompt=<id>: open that prompt once loaded (SSR snapshot
  // covers first Fabric page; client fetch covers the rest), expanding the
  // visible list so its row is highlighted/scrolled into view.
  useEffect(() => {
    if (!deepLinkId || handledDeepLink.current === deepLinkId) return;
    const ordered = fabricFirst(prompts);
    const index = ordered.findIndex((prompt) => prompt._id === deepLinkId);
    if (index === -1) {
      if (total > 0 && prompts.length >= total) closePrompt();
      return;
    }
    handledDeepLink.current = deepLinkId;
    setSelectedPrompt(ordered[index]);
    setVisibleCount((count) => Math.max(count, index + 1));
    const timer = window.setTimeout(() => {
      document.getElementById(`prompt-${deepLinkId}`)?.scrollIntoView({ block: 'center' });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [deepLinkId, prompts, total, closePrompt]);

  const handleOpenInStudio = (prompt: Prompt) => {
      navigate('/prompt-studio', { state: { importPattern: prompt } });
  };

  // Default view: Fabric prompts pinned on top (stable, rating order kept
  // within groups). Search/filter views keep the API order untouched.
  const isDefaultView = activeFilter === 'all' && search.trim() === '';
  const filteredPrompts = activeFilter === 'all'
    ? (isDefaultView ? fabricFirst(prompts) : prompts)
    : prompts.filter(p => p.source === activeFilter);
  const fabricCount = filteredPrompts.filter(p => p.source === 'fabric').length;
  const visiblePrompts = filteredPrompts.slice(0, visibleCount);
  const displayCount = isDefaultView ? Math.max(total, filteredPrompts.length) : filteredPrompts.length;

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search, activeFilter]);

  return (
    <section className="relative text-zinc-950 dark:text-zinc-50">
      <div className={cn('relative', showHeader ? 'py-16 lg:py-24' : 'pb-8 pt-0')}>
        {showHeader && (
        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <p className="pixel-label mb-6 inline-flex items-center gap-2 rounded-[3px] bg-zinc-950 px-2.5 py-1 text-[11px] font-black text-amber-300 dark:bg-amber-400 dark:text-zinc-950">
             <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
             Explore Community Wisdom
          </p>
          <h1 className="mb-6 text-4xl font-black tracking-tight text-zinc-950 dark:text-zinc-50 md:text-5xl lg:text-6xl">
            Discover the Best AI Prompts
          </h1>
          <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-zinc-600 dark:text-zinc-400 md:text-xl">
            A curated collection of high-quality prompts from the community, Fabric, and Anthropic.
            Vote for your favorites and supercharge your workflow.
          </p>
        </div>
        )}

          {/* Search, filter & create */}
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3 shadow-[4px_4px_0_rgb(255_176_32/0.35)] dark:border-zinc-800 dark:bg-zinc-900 sm:flex-row sm:items-center">
              <div className="relative min-w-0 flex-1">
                <Search aria-hidden="true" className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" />
                <Input
                    aria-label="Search prompts"
                    className="h-11 border-zinc-200 bg-[#fbf8ef] pl-10 text-base text-zinc-950 placeholder:text-zinc-400 focus-visible:ring-amber-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50"
                    placeholder="Search for 'coding', 'copywriting', 'analysis'..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Link
                to="/prompt-studio"
                className={cn('inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-amber-400 px-4 text-sm font-black text-zinc-950 transition-colors hover:bg-amber-500', focusRing)}
              >
                <Plus aria-hidden="true" className="h-4 w-4" />
                Create in Prompt Studio
              </Link>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Filter prompts by source">
                 {(['all', 'user', 'fabric', 'anthropic'] as const).map((filter) => (
                     <button
                        key={filter}
                        type="button"
                        aria-pressed={activeFilter === filter}
                        onClick={() => setActiveFilter(filter)}
                        className={cn(
                            'rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition-colors',
                            focusRing,
                            activeFilter === filter
                                ? 'bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950'
                                : 'border border-zinc-200 bg-white text-zinc-600 hover:border-amber-500 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50'
                        )}
                     >
                        {filter}
                     </button>
                 ))}
            </div>
          </div>
      </div>

      {/* Ranked list */}
      <div className="mx-auto max-w-5xl px-4 pb-24 sm:px-6 lg:px-8">
        {loading ? (
             <div role="status" className="animate-pulse py-20 text-center text-zinc-500 dark:text-zinc-400">Loading prompts...</div>
        ) : filteredPrompts.length === 0 ? (
             <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                No prompts found. Try a different search or filter.
             </div>
        ) : (
            <>
            <p className="mb-4 text-sm text-zinc-500 dark:text-zinc-400">
              {displayCount.toLocaleString()} prompt{displayCount !== 1 ? 's' : ''}
              {isDefaultView && fabricCount > 0
                ? ` — Fabric first, then ranked by community votes`
                : `, ranked by community votes`}
            </p>
            <ol
              aria-label="Community prompts ranked by votes"
              className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900"
            >
                {visiblePrompts.map((prompt, index) => (
                    <li
                        key={prompt._id}
                        id={`prompt-${prompt._id}`}
                        className={cn(
                          'group flex cursor-pointer items-start gap-3 p-4 transition-colors hover:bg-amber-400/10 sm:gap-5 sm:p-5',
                          deepLinkId === prompt._id && 'bg-amber-400/15 shadow-[inset_0_0_0_2px_rgb(245_158_11)]',
                        )}
                        onClick={() => openPrompt(prompt)}
                    >
                        <span
                          aria-label={`Rank ${index + 1}`}
                          className={cn(
                            'w-8 shrink-0 pt-1 text-center font-mono text-sm font-black tabular-nums',
                            index < 3 ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400 dark:text-zinc-500'
                          )}
                        >
                          {String(index + 1).padStart(2, '0')}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="inline-flex items-center rounded-[3px] bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300 dark:bg-amber-400 dark:text-zinc-950">
                                {prompt.source}
                            </span>
                            <span className="flex min-w-0 items-center truncate text-xs text-zinc-500 dark:text-zinc-400">
                               <Users aria-hidden="true" className="mr-1 h-3 w-3 shrink-0" />
                               {prompt.userId ? prompt.userId.name : 'System'}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-base font-bold leading-tight text-zinc-950 dark:text-zinc-50" title={prompt.title}>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); openPrompt(prompt); }}
                                className={cn('text-left transition-colors group-hover:text-amber-700 dark:group-hover:text-amber-300', focusRing)}
                              >
                                {prompt.title}
                              </button>
                          </h3>
                          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                             {prompt.description || prompt.content}
                          </p>
                          {prompt.tags.length > 0 && (
                            <p className="mt-2 flex flex-wrap gap-x-2 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                                {prompt.tags.slice(0, 3).map(tag => (
                                    <span key={tag}>#{tag}</span>
                                ))}
                            </p>
                          )}

                          {/* Actions: copy is the primary action on every row */}
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                aria-label={`Copy prompt: ${prompt.title}`}
                                onClick={(e) => { e.stopPropagation(); copyPrompt(prompt.content, prompt._id); }}
                                className={cn('inline-flex h-9 items-center gap-1.5 rounded-md bg-amber-400 px-3.5 text-xs font-black text-zinc-950 transition-colors hover:bg-amber-500', focusRing)}
                            >
                                {copyId === prompt._id ? (
                                  <>
                                    <Check aria-hidden="true" className="h-3.5 w-3.5" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                                    Copy prompt
                                  </>
                                )}
                            </button>
                            <button
                                type="button"
                                aria-label={`Upvote ${prompt.title}`}
                                title={user ? 'Upvote' : 'Sign in to vote'}
                                onClick={(e) => { e.stopPropagation(); handleVote(prompt._id, 1); }}
                                className={cn(
                                    'inline-flex h-9 items-center gap-1 rounded-md border px-2.5 text-xs font-bold tabular-nums transition-colors',
                                    focusRing,
                                    prompt.rating > 0
                                      ? 'border-amber-500/60 bg-amber-400/15 text-amber-700 dark:text-amber-300'
                                      : 'border-zinc-200 text-zinc-500 hover:border-amber-500 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-50'
                                )}
                            >
                                <ArrowBigUp aria-hidden="true" className={cn('h-4 w-4', prompt.rating > 0 && 'fill-current')} />
                                {prompt.rating}
                            </button>
                          </div>
                        </div>
                    </li>
                ))}
            </ol>
            {visibleCount < filteredPrompts.length && (
              <div className="mt-6 text-center">
                <p className="mb-3 text-sm text-zinc-500 dark:text-zinc-400">
                  Showing {visiblePrompts.length.toLocaleString()} of {filteredPrompts.length.toLocaleString()}
                </p>
                <button
                  type="button"
                  onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                  className={cn('inline-flex h-11 items-center rounded-md border border-zinc-300 bg-white px-5 text-sm font-black text-zinc-950 transition-colors hover:border-amber-500 hover:bg-amber-400/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50', focusRing)}
                >
                  Show more prompts
                </button>
              </div>
            )}
            </>
        )}
      </div>

       {/* Detail Modal */}
       {selectedPrompt && (
           <div
             className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
             role="dialog"
             aria-modal="true"
             aria-label="Prompt detail dialog"
             onClick={(e) => { if (e.target === e.currentTarget) closePrompt(); }}
             onKeyDown={(e) => { if (e.key === 'Escape') { closePrompt(); } }}
           >
               <div className="absolute inset-0 bg-zinc-950/70 backdrop-blur-xs transition-opacity" />
               <div
                 className="relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-200 dark:border-zinc-800 dark:bg-zinc-900"
               >
                  {/* Modal Header */}
                  <div className="flex items-start justify-between border-b border-zinc-200 bg-[#fbf8ef] p-6 dark:border-zinc-800 dark:bg-zinc-950">
                      <div className="min-w-0">
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                             <span className="inline-flex items-center rounded-[3px] bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300 dark:bg-amber-400 dark:text-zinc-950">{selectedPrompt.source}</span>
                             <span className="flex items-center text-xs text-zinc-500 dark:text-zinc-400">
                                by {selectedPrompt.userId?.name || 'System'}
                             </span>
                          </div>
                          <h2 className="text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">{selectedPrompt.title}</h2>
                      </div>
                      <Button variant="ghost" size="icon" aria-label="Close" className={cn('shrink-0 text-zinc-500 hover:bg-amber-400/15 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50', focusRing)} onClick={closePrompt}>
                           <span className="sr-only">Close</span>
                           <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><line x1="18" x2="6" y1="6" y2="18"/><line x1="6" x2="18" y1="6" y2="18"/></svg>
                      </Button>
                  </div>

                  {/* Modal Content */}
                  <div className="custom-scrollbar overflow-y-auto p-6">
                      {selectedPrompt.description && (
                          <div className="mb-6">
                              <h4 className="mb-2 text-sm font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-50">Description</h4>
                              <p className="text-zinc-600 dark:text-zinc-300">{selectedPrompt.description}</p>
                          </div>
                      )}

                      <div className="mb-6">
                           <h4 className="mb-2 text-sm font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-50">Prompt Content</h4>
                           <div className="whitespace-pre-wrap rounded-lg border border-zinc-200 bg-[#fbf8ef] p-4 font-mono text-sm text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
                               {selectedPrompt.content}
                           </div>
                      </div>

                      <div className="flex flex-wrap gap-x-2 gap-y-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          {selectedPrompt.tags.map(tag => (
                              <span key={tag}>#{tag}</span>
                          ))}
                      </div>
                  </div>

                  {/* Modal Footer */}
                  <div className="flex flex-col justify-end gap-3 border-t border-zinc-200 bg-[#fbf8ef] p-6 dark:border-zinc-800 dark:bg-zinc-950 sm:flex-row">
                      <Button variant="outline" className={cn('border-zinc-300 bg-white text-zinc-950 hover:border-amber-500 hover:bg-amber-400/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50', focusRing)} onClick={() => copyPrompt(selectedPrompt.content, selectedPrompt._id)}>
                          {copyId === selectedPrompt._id ? (
                                <>
                                    <Check aria-hidden="true" className="mr-2 h-4 w-4 text-amber-600 dark:text-amber-400" />
                                    Copied
                                </>
                            ) : (
                                <>
                                    <Copy aria-hidden="true" className="mr-2 h-4 w-4" />
                                    Copy to Clipboard
                                </>
                            )}
                      </Button>
                      <Button onClick={() => handleOpenInStudio(selectedPrompt)} className={cn('bg-amber-400 font-black text-zinc-950 hover:bg-amber-500', focusRing)}>
                          <Terminal aria-hidden="true" className="mr-2 h-4 w-4" />
                          Open in Prompt Studio
                      </Button>
                  </div>
              </div>
          </div>
       )}

    </section>
  );
};

export default CommunityPrompts;
