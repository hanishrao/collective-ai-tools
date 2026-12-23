import React from 'react';
import { useSearchParams } from 'react-router-dom';
import TrendingRepos from './TrendingRepos';
import TrendingHuggingFace from './TrendingHuggingFace';
import SEO from './SEO';
import { GitBranch } from 'lucide-react';
import PageHeader from './PageHeader';
import { cn } from '../lib/utils';

const TABS = [
  { key: 'repos', label: 'Repos' },
  { key: 'models', label: 'Models' },
  { key: 'datasets', label: 'Datasets' },
] as const;
type Tab = (typeof TABS)[number]['key'];

const TrendingPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('tab');
  const tab: Tab =
    requested === 'models' || requested === 'datasets' ? requested : 'repos';

  return (
    <>
      <SEO
        title="Trending AI Repos, Models & Datasets | Collective AI Tools"
        description="Daily trending AI repositories on GitHub plus Hugging Face models and datasets ranked by trending score, downloads, and likes."
      />

      <div className="min-h-screen bg-[#fbf8ef] px-4 pb-20 pt-12 text-zinc-950 dark:bg-[#100e0a] dark:text-zinc-50 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <PageHeader
            title="Trending AI Repos, Models & Datasets"
            description="Daily GitHub repositories and Hugging Face models and datasets AI enthusiasts are actually using."
            icon={GitBranch}
            accent="amber"
          />

          <div
            role="tablist"
            aria-label="Trending collection"
            className="mb-6 inline-flex max-w-full overflow-x-auto rounded-lg border border-black/10 bg-white p-1 dark:border-white/10 dark:bg-[#14120e]"
          >
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={tab === item.key}
                onClick={() =>
                  setSearchParams(item.key === 'repos' ? {} : { tab: item.key })
                }
                className={cn(
                  'shrink-0 rounded-md px-4 py-1.5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-amber-500',
                  tab === item.key
                    ? 'bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'repos' ? (
            <TrendingRepos />
          ) : (
            <TrendingHuggingFace key={tab} kind={tab} />
          )}
        </div>
      </div>
    </>
  );
};

export default TrendingPage;
