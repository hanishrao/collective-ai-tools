// Single source of copy for the about/faq pages, llms.txt and JSON-LD so the
// server HTML, the React tree and the text files cannot drift apart.
export const SITE = 'https://collectiveai.tools';
export const SITE_NAME = 'Collective AI Tools';
export const GITHUB_URL = 'https://github.com/hanishrao/collective-ai-tools';
export const CONTRIBUTING_URL = `${GITHUB_URL}/blob/main/CONTRIBUTING.md`;
export const TELEGRAM_URL = 'https://t.me/collectiveaitools';
export const SOCIAL_URLS = [
  'https://x.com/collectiveaitls',
  'https://instagram.com/collectiveaitls',
  'https://threads.net/@collectiveaitls',
  'https://facebook.com/collectiveaitools',
  TELEGRAM_URL,
  GITHUB_URL,
  'https://linkedin.com/company/collective-ai-tools',
];
export const LOGO_URL = `${SITE}/mascot/head.webp`;
export const OG_IMAGE_URL = `${SITE}/og-image.png?v=2`;

export const HOME_DESCRIPTION =
  'The open index of AI tools and MCP servers. Community curated, pricing checked, no pay-to-rank. Search tools, prompts, agent skills, and trending repositories.';

export const SITE_SUMMARY =
  'Collective AI Tools is the open index of AI tools and MCP servers: an open-source, community-curated directory with pricing tags checked during review and no pay-to-rank. It also lists prompts, agent skills, and trending GitHub repositories.';

export const PAGES = [
  {
    path: '/tools',
    name: 'AI Tools Directory',
    description:
      'Browse AI tools by category and pricing tier. Community curated, pricing checked, no pay-to-rank.',
  },
  {
    path: '/mcp-catalog',
    name: 'MCP Catalog',
    description:
      'Model Context Protocol servers and clients for Claude, Cursor, Codex, and other AI agents, with authors, categories, and GitHub stars.',
  },
  {
    path: '/prompts',
    name: 'Prompts Library',
    description:
      'Community prompts for coding, writing, and productivity that can be rated and shared.',
  },
  {
    path: '/skills',
    name: 'Skills Marketplace',
    description: 'Agent skills for AI coding tools and development workflows.',
  },
  {
    path: '/trending',
    name: 'Trending Repos, Models & Datasets',
    description: 'Daily trending AI repositories on GitHub plus Hugging Face models and datasets ranked by trending score, downloads, and likes.',
  },
  {
    path: '/leaderboard',
    name: 'Leaderboard',
    description:
      'AI tools ranked by signed-in community votes. No pay-to-rank and vote totals are intentionally hidden.',
  },
  {
    path: '/blog',
    name: 'Blog',
    description:
      'Notes from running the open index: new tools worth knowing, useful MCP servers, and how pricing review works.',
  },
  {
    path: '/agents',
    name: 'For Agents (MCP Server & API)',
    description:
      'Connect Claude, Cursor, or Codex to the index over MCP at collectiveai.tools/mcp: search tools with checked pricing, compare tools, find MCP servers, prompts, and skills. Read-only, no auth, cite the listing.',
  },
];

export const ABOUT = {
  title: 'About Collective AI Tools',
  lead: 'Collective AI Tools is the open index of AI tools and MCP servers: an open-source, community-curated directory for developers, researchers, and enthusiasts. Pricing tags are checked during review, rank is never for sale, and anyone can contribute listings under the MIT-licensed codebase.',
  featuresHeading: 'What you can do here',
  openSourceHeading: 'Open source and community',
  openSource: [
    'The source code is public on GitHub and released under the MIT license.',
    'New tools can be submitted on the site or proposed as pull requests to the README list in the repository. The contribution guidelines explain the format.',
    'Project updates and newly submitted tools are shared in the Telegram channel.',
  ],
};

export const FAQ_TITLE = 'Frequently asked questions';

export const FAQ_ITEMS = [
  {
    question: 'What is Collective AI Tools?',
    answer:
      'Collective AI Tools is the open index of AI tools and MCP servers. It is an open-source, community-curated directory that brings tools, MCP servers, prompts, agent skills, and trending GitHub repositories into one searchable place for people and AI agents.',
  },
  {
    question: 'What can I find on Collective AI Tools?',
    answer:
      'You can browse the AI tools directory by category, explore the MCP catalog, read and share prompts in the prompts library, discover agent skills for AI coding tools, follow trending AI repositories on GitHub, and vote tools up or down on the leaderboard.',
  },
  {
    question: 'What is an MCP server and what is the MCP catalog?',
    answer:
      'The Model Context Protocol (MCP) is an open protocol that lets AI applications connect to external tools and data sources. An MCP server exposes such capabilities to an AI client. The MCP catalog on this site lists MCP servers you can browse and search.',
  },
  {
    question: 'What does pricing checked mean?',
    answer:
      'Every listing declares a pricing tier such as Free, Freemium, Paid, or Open Source. Reviewers check that tag against the live product before a listing is merged, so a tool with a paid plan is not labelled free. Pricing can still change after review, so confirm current plans with the provider.',
  },
  {
    question: 'Can a tool pay for a higher rank?',
    answer:
      'No. Collective AI Tools does not sell rank, votes, or verified status. Leaderboard order comes from signed-in community votes, and any future sponsorship would be labelled and kept separate from ranking.',
  },
  {
    question: 'How are tools curated?',
    answer:
      'Listings are contributed by the community. A contribution needs a direct link to the tool, a concise one-sentence description, and a pricing tag such as free, freemium, paid, or open source. Always check the provider for current plans and details.',
  },
  {
    question: 'How do I submit a tool?',
    answer:
      'Use the submit page at https://collectiveai.tools/submit, which requires an account. You can also open a pull request that adds the tool to the README list on GitHub; the contribution guidelines describe the format.',
  },
  {
    question: 'Is Collective AI Tools open source?',
    answer:
      'Yes. The source code is public on GitHub at https://github.com/hanishrao/collective-ai-tools and is released under the MIT license. Browsing the public pages does not require an account.',
  },
  {
    question: 'How does the leaderboard work?',
    answer:
      'Signed-in users vote each tool up or down, one vote per account, and can change or remove it at any time. Tools are ranked by net votes, with recorded tool-page views breaking ties. Scores are not shown, so the ranking reflects the community rather than a number to chase.',
  },
  {
    question: 'What is on the Trending page?',
    answer:
      'The Trending page lists trending AI repositories on GitHub, each linking to its repository.',
  },
  {
    question: 'Is there an API or a machine-readable version of the site?',
    answer:
      'Agents can use the same public data as the website: read-only JSON at /api/ai-tools, /api/mcp, /api/prompts, /api/skills, /api/trending-repos, /api/ai-tools/leaderboard, /api/filters, and /api/stats. These endpoints are not a versioned API, so keep request rates modest and cite the listing page. A plain-text summary is at /llms.txt, a fuller listing at /llms-full.txt, and machine-readable facts at /ai-data.json.',
  },
];
