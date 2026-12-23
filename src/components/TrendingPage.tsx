import React from 'react';
import TrendingRepos from './TrendingRepos';
import SEO from './SEO';
import { GitBranch } from 'lucide-react';
import PageHeader from './PageHeader';

const TrendingPage: React.FC = () => {
  return (
    <>
      <SEO
        title="Trending AI Repos | Collective AI Tools"
        description="Discover the hottest AI projects and libraries on GitHub, updated daily."
      />

      <div className="min-h-screen bg-[#fbf8ef] px-4 pb-20 pt-12 text-zinc-950 dark:bg-[#100e0a] dark:text-zinc-50 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <PageHeader
            title="Trending AI Repositories"
            description="Stay ahead of the curve with daily trending AI libraries and tools."
            icon={GitBranch}
            accent="amber"
          />

          <TrendingRepos />
        </div>
      </div>
    </>
  );
};

export default TrendingPage;
