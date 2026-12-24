import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search, Trophy } from 'lucide-react';
import SEO from '@/components/SEO';
import ErrorBoundary from '@/components/ErrorBoundary';
import { homeStructuredData } from '../../../ssr/structured-data.mjs';
import { Input } from '@/components/ui/input';
import { DiscoverHero } from './DiscoverHero';
import { SearchResults } from './SearchResults';
import { DiscoverBrowse } from './DiscoverBrowse';
import { DiscoverSections } from './DiscoverSections';
import { MascotLeaderboard } from './MascotLeaderboard';
import { MascotPeek } from './MascotPeek';
import { HOME_DESCRIPTION } from '../../../ssr/site-content.mjs';
import SavedFavorites from '../SavedFavorites';

const INTENTS = [
  { label: 'Free tools', query: 'free' },
  { label: 'MCP for Claude', query: 'claude mcp' },
  { label: 'Build agents', query: 'agents' },
  { label: 'Code review', query: 'code review' },
  { label: 'Open source', query: 'open source' },
];


export default function DiscoverPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const [showFavorites, setShowFavorites] = useState(params.get('saved') === '1');

  const [prevSaved, setPrevSaved] = useState(params.get('saved'));
  if (params.get('saved') !== prevSaved) {
    setPrevSaved(params.get('saved'));
    if (params.get('saved') === '1') setShowFavorites(true);
  }

  const setQuery = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set('q', value);
    else next.delete('q');
    next.delete('saved');
    setShowFavorites(false);
    setParams(next, { replace: true });
  };

  return (
    <ErrorBoundary>
      <SEO
        title="Collective AI Tools — Open Index of AI Tools & MCP Servers"
        description={HOME_DESCRIPTION}
        url="https://collectiveai.tools/"
        type="website"
        structuredData={homeStructuredData()}
      />
      <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-6 max-sm:pt-3 sm:px-6 lg:px-8 lg:pt-8">
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
          <div className="min-w-0">
            <DiscoverHero />

            <div className="mt-6 max-w-3xl max-sm:mt-4">
              <div className="relative flex w-full items-center">
                <MascotPeek />
                <Search aria-hidden="true" className="pointer-events-none absolute left-4 z-10 h-5 w-5 text-zinc-500" />
                <Input
                  data-global-search
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search tools, MCP servers, prompts, skills, repos…"
                  aria-label="Search Collective AI Tools"
                  className="relative z-[1] h-12 rounded-lg max-sm:h-11 border-2 border-zinc-950 bg-white pl-12 pr-20 text-base text-zinc-950 shadow-[4px_4px_0_#ffb020] placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-amber-400 dark:bg-[#14120e] dark:text-zinc-50"
                />
                <kbd aria-hidden="true" className="absolute right-3 z-10 hidden rounded border border-black/10 bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-zinc-500 dark:border-white/10 dark:bg-white/8 dark:text-zinc-400 sm:block">
                  Ctrl K
                </kbd>
              </div>

              <div className="-mx-4 mt-3 flex items-center gap-2 max-sm:mt-2 max-sm:gap-1.5 overflow-x-auto whitespace-nowrap px-4 text-sm [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&>*]:shrink-0">
                {INTENTS.map((intent) => (
                  <button
                    key={intent.label}
                    type="button"
                    onClick={() => setQuery(intent.query)}
                    className="rounded-full border border-black/10 bg-white px-3 py-1.5 max-sm:px-2.5 max-sm:py-1 max-sm:text-[13px] font-semibold text-zinc-700 transition-colors hover:border-amber-500 hover:text-zinc-950 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-200 dark:hover:border-amber-400 dark:hover:text-zinc-50"
                  >
                    {intent.label}
                  </button>
                ))}
                <Link to="/leaderboard" className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-3 py-1.5 max-sm:px-2.5 max-sm:py-1 max-sm:text-[13px] font-bold text-amber-300 dark:bg-amber-400 dark:text-zinc-950">
                  <Trophy aria-hidden="true" className="h-3.5 w-3.5" /> Leaderboard
                </Link>
              </div>

            </div>
          </div>
          <MascotLeaderboard />
        </div>


        <div className="mt-8 max-sm:mt-5">
          {query.trim() ? <SearchResults query={query} showFavorites={showFavorites} /> : showFavorites ? <SavedFavorites /> : <DiscoverBrowse showFavorites={false} />}
        </div>

        <aside aria-label="Collective AI Tools house promotion" className="mt-10 flex flex-col gap-3 rounded-xl border border-zinc-950 bg-zinc-950 px-5 py-4 text-zinc-100 shadow-[4px_4px_0_#ffb020] dark:border-amber-400/40 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-relaxed">
            <span className="pixel-label mr-2 text-[10px] font-black text-amber-300">House</span>
            Built an AI tool or MCP server? Get listed in the open index and earn a Featured badge.
          </p>
          <Link to="/submit" className="inline-flex shrink-0 items-center gap-1.5 font-bold text-amber-300 hover:text-amber-200">
            Submit your tool <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </aside>

        {!query.trim() && !showFavorites && <DiscoverSections />}

        <section aria-labelledby="what-is-collective" className="mt-16 grid gap-6 border-t border-black/10 pt-10 dark:border-white/10 md:grid-cols-3">
          <div>
            <h2 id="what-is-collective" className="text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">What is Collective AI Tools?</h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              An open-source, community-curated directory for people and agents: AI tools, MCP servers, prompts, skills, and trending repositories in one searchable index.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">What does pricing checked mean?</h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Contributors must declare Free, Freemium, Paid, or Open Source. Reviewers check the tag against the live product before merge; always confirm current plans with the provider.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">Built for agents too</h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Public JSON endpoints and <a href="/llms.txt" className="font-bold text-amber-700 underline decoration-amber-400 decoration-2 underline-offset-2 dark:text-amber-300">llms.txt</a> expose the same listings machines can cite.
            </p>
          </div>
        </section>
      </div>
    </ErrorBoundary>
  );
}
