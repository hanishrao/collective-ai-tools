import React from 'react';
import CommunityPrompts from './CommunityPrompts';
import PageHeader from './PageHeader';
import { MessageSquare } from 'lucide-react';
import SEO from './SEO';

const CommunityPromptsPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#fbf8ef] pb-12 pt-12 text-zinc-950 dark:bg-[#100e0a] dark:text-zinc-50">
      <SEO
        title="Community AI Prompts | Collective AI Tools"
        description="Discover, rate, and share the best AI prompts for coding, writing, and productivity. Curated by the community."
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <PageHeader
          title="Prompts Library"
          description="Discover, rate, and share the best AI prompts for coding, writing, and productivity."
          icon={MessageSquare}
          accent="amber"
        />
      </div>

      <CommunityPrompts showHeader={false} />
    </div>
  );
};

export default CommunityPromptsPage;
