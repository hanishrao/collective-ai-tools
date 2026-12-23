import React, { useState, useEffect, useCallback } from 'react';
import { usePublicData } from '@/context/PublicDataContext';
import { Link } from 'react-router-dom';
import { withUtm } from '@/lib/outbound';
import { sanitizeUrl } from '@/lib/sanitizeUrl';
import {
  Search,
  Star,
  Check,
  GitFork,
  Code,
  Shield,
  Palette,
  Cog,
  Briefcase,
  Cloud,
  Zap,
  Terminal,
  Puzzle,
  Filter,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { API_BASE_URL } from '../lib/api';
import PageHeader from './PageHeader';
import SEO from './SEO';

interface Skill {
  id: string;
  name: string;
  description: string;
  author: string;
  repo: string;
  stars: number;
  sourceLang: string;
  installCommand: string;
  compatibleAgents: string[];
  category: string;
  isOfficial: boolean;
  tags: string[];
}

interface SkillCategory {
  id: string;
  name: string;
  description: string;
}

interface SkillsResponse {
  data: Skill[];
  total: number;
  categories: SkillCategory[];
  agentPlatforms: string[];
}

const categoryIcons: Record<string, React.FC<{ className?: string }>> = {
  coding: Code,
  security: Shield,
  design: Palette,
  automation: Cog,
  productivity: Briefcase,
  infrastructure: Cloud,
  performance: Zap,
};

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500';

function formatStars(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return n.toString();
}

const SkillsMarketplace: React.FC = () => {
  const initial = usePublicData<SkillsResponse>('/api/skills');
  const [skills, setSkills] = useState<Skill[]>(initial?.data ?? []);
  const [categories, setCategories] = useState<SkillCategory[]>(initial?.categories ?? []);
  const [loading, setLoading] = useState(!initial);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (activeCategory) params.set('category', activeCategory);
    if (search) params.set('q', search);

    const qs = params.toString();
    const url = qs ? `${API_BASE_URL}/skills?${qs}` : `${API_BASE_URL}/skills`;

    let cancelled = false;

    queueMicrotask(() => {
      if (!cancelled) setLoading(!initial);
    });

    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch skills');
        return res.json();
      })
      .then((json: SkillsResponse) => {
        if (!cancelled) {
          setSkills(json.data);
          setCategories(json.categories);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSkills([]);
          setCategories([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [search, activeCategory, initial]);

  const handleCopy = useCallback((id: string, command: string) => {
    navigator.clipboard.writeText(command);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  const clearFilters = () => {
    setSearch('');
    setActiveCategory(null);
  };

  const hasFilters = search || activeCategory;

  return (
    <div className="min-h-screen bg-[#fbf8ef] px-4 pb-20 pt-12 text-zinc-950 dark:bg-[#100e0a] dark:text-zinc-50 sm:px-6 lg:px-8">
      <SEO title="Agent Skills Marketplace | Collective AI Tools" description="Discover agent skills for AI coding tools and development workflows." url="https://collectiveai.tools/skills" />
      <div className="mx-auto max-w-5xl">
        <PageHeader
          title="Skills Marketplace"
          description="Discover and install agent skills to supercharge your AI coding workflow."
          icon={Puzzle}
          accent="amber"
        />

        {/* Search + Filters */}
        <div className="mb-8">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                aria-label="Search skills"
                placeholder="Search skills, authors, tags..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-10 pr-4 text-sm text-zinc-950 placeholder-zinc-400 focus:border-amber-500 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50"
              />
            </div>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50 ${focusRing}`}
              >
                <X aria-hidden="true" className="h-4 w-4" />
                Clear
              </button>
            )}
          </div>

          {/* Category Chips */}
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter skills by category">
            <button
              type="button"
              aria-pressed={!activeCategory}
              onClick={() => setActiveCategory(null)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${focusRing} ${
                !activeCategory
                  ? 'bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950'
                  : 'border border-zinc-200 bg-white text-zinc-600 hover:border-amber-500 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50'
              }`}
            >
              All Skills
            </button>
            {categories.map((cat) => {
              const Icon = categoryIcons[cat.id] || Filter;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={activeCategory === cat.id}
                  onClick={() =>
                    setActiveCategory(activeCategory === cat.id ? null : cat.id)
                  }
                  title={cat.description}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${focusRing} ${
                    activeCategory === cat.id
                      ? 'bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950'
                      : 'border border-zinc-200 bg-white text-zinc-600 hover:border-amber-500 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Results */}
        <div>
          {loading ? (
            <div role="status" aria-label="Loading skills" className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex animate-pulse items-start gap-5 p-5">
                  <div className="h-4 w-8 rounded bg-zinc-200 dark:bg-zinc-800" />
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 h-5 w-1/3 rounded bg-zinc-200 dark:bg-zinc-800" />
                    <div className="mb-3 h-4 w-2/3 rounded bg-zinc-100 dark:bg-zinc-800" />
                    <div className="h-9 w-56 max-w-full rounded-md bg-zinc-100 dark:bg-zinc-800" />
                  </div>
                </div>
              ))}
            </div>
          ) : skills.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <Puzzle aria-hidden="true" className="mx-auto mb-4 h-12 w-12 text-zinc-300 dark:text-zinc-700" />
              <h3 className="mb-2 text-lg font-bold text-zinc-950 dark:text-zinc-50">
                No skills found
              </h3>
              <p className="text-zinc-500 dark:text-zinc-400">
                {hasFilters
                  ? 'Try adjusting your search or filters.'
                  : 'Check back soon for new skills.'}
              </p>
            </div>
          ) : (
            <>
              <p className="mb-4 text-sm text-zinc-500 dark:text-zinc-400">
                {skills.length} skill{skills.length !== 1 ? 's' : ''} found
              </p>
              <ol
                aria-label="Agent skills"
                className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900"
              >
                {skills.map((skill, index) => {
                  const CategoryIcon = categoryIcons[skill.category] || Code;
                  return (
                    <li
                      key={skill.id}
                      className="group flex items-start gap-3 p-4 transition-colors hover:bg-amber-400/10 sm:gap-5 sm:p-5"
                    >
                      <span
                        aria-label={`Rank ${index + 1}`}
                        className={`w-8 shrink-0 pt-1 text-center font-mono text-sm font-black tabular-nums ${
                          index < 3 ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="shrink-0 rounded-md bg-zinc-950 p-2 text-amber-400 dark:bg-amber-400 dark:text-zinc-950">
                              <CategoryIcon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <h3 className="truncate text-base font-bold text-zinc-950 dark:text-zinc-50">
                                {skill.name}
                              </h3>
                              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                by {skill.author}
                                {skill.isOfficial && (
                                  <span className="ml-1.5 inline-flex items-center rounded-[3px] bg-amber-400 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-950">
                                    Official
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                          <span className="flex shrink-0 items-center gap-1.5 text-xs font-bold tabular-nums text-zinc-700 dark:text-zinc-200">
                            <Star aria-hidden="true" className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                            {formatStars(skill.stars)}
                            <span className="sr-only">stars</span>
                          </span>
                        </div>

                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                          {skill.description}
                        </p>

                        {/* Category, language, tags & compatible agents */}
                        <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          <span className="font-bold text-amber-700 dark:text-amber-300">
                            {categories.find((c) => c.id === skill.category)?.name || skill.category}
                          </span>
                          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">·</span>
                          <span>{skill.sourceLang}</span>
                          {skill.tags.slice(0, 3).map((tag) => (
                            <span key={tag}>#{tag}</span>
                          ))}
                          {skill.compatibleAgents.slice(0, 4).map((agent) => (
                            <span
                              key={agent}
                              className="inline-flex items-center rounded-full border border-zinc-200 bg-[#fbf8ef] px-2 py-0.5 font-sans text-[10px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                            >
                              {agent}
                            </span>
                          ))}
                          {skill.compatibleAgents.length > 4 && (
                            <span>+{skill.compatibleAgents.length - 4}</span>
                          )}
                        </p>

                        {/* Actions: copy install command is primary */}
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            aria-label={`Copy install command for ${skill.name}`}
                            title={skill.installCommand}
                            onClick={() =>
                              handleCopy(skill.id, skill.installCommand)
                            }
                            className={`inline-flex h-9 max-w-full items-center justify-center gap-1.5 rounded-md bg-amber-400 px-3.5 font-mono text-xs font-bold text-zinc-950 transition-colors hover:bg-amber-500 ${focusRing}`}
                          >
                            {copiedId === skill.id ? (
                              <>
                                <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Terminal aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">
                                  {skill.installCommand.length > 45
                                    ? `${skill.installCommand.slice(0, 42)}...`
                                    : skill.installCommand}
                                </span>
                              </>
                            )}
                          </button>
                          <a
                            href={withUtm(sanitizeUrl(skill.repo))}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${skill.name} repository`}
                            className={`inline-flex h-9 items-center justify-center gap-1 rounded-md border border-zinc-200 px-3 text-xs font-bold text-zinc-600 transition-colors hover:border-amber-500 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-300 dark:hover:text-zinc-50 ${focusRing}`}
                          >
                            <GitFork aria-hidden="true" className="h-3.5 w-3.5" />
                            Repo
                          </a>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </div>

        {/* Bottom CTA */}
        <div className="mt-16">
          <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-[4px_4px_0_rgb(255_176_32/0.35)] dark:border-zinc-800 dark:bg-zinc-900">
            <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-zinc-950 text-amber-400 dark:bg-amber-400 dark:text-zinc-950">
              <Terminal aria-hidden="true" className="h-6 w-6" />
            </span>
            <h2 className="mb-3 text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
              Have a skill to share?
            </h2>
            <p className="mx-auto mb-6 max-w-lg text-zinc-500 dark:text-zinc-400">
              Submit your agent skills to the marketplace. The community can
              discover, install, and build on your work.
            </p>
            <Link
              to="/submit"
              className={`inline-flex items-center gap-2 rounded-md bg-amber-400 px-6 py-3 text-base font-black text-zinc-950 transition-colors hover:bg-amber-500 ${focusRing}`}
            >
              Submit a Skill
              <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SkillsMarketplace;
