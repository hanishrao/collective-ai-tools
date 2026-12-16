// Single source of copy for the about/faq pages, llms.txt and JSON-LD so the
// server HTML, the React tree and the text files cannot drift apart.
export const SITE = 'https://collectiveai.tools';
export const SITE_NAME = 'Collective AI Tools';
export const GITHUB_URL = 'https://github.com/hanishrao/collective-ai-tools';
export const CONTRIBUTING_URL = `${GITHUB_URL}/blob/main/CONTRIBUTING.md`;
export const TELEGRAM_URL = 'https://t.me/collectiveaitools';
export const LOGO_URL = `${SITE}/logo.webp`;

export const HOME_DESCRIPTION =
  'Search a community-curated, open-source directory of AI tools, MCP servers, prompts, agent skills, and trending GitHub repositories.';

export const SITE_SUMMARY =
  'An open-source, community-curated directory of AI tools and resources for developers, researchers, and enthusiasts: AI tools, an MCP server catalog, prompts, agent skills, and trending GitHub repositories.';

export const PAGES = [
  {
    path: '/tools',
    name: 'AI Tools Directory',
    description:
      'Browse and search community-curated AI tools by category and pricing.',
  },
  {
    path: '/mcp-catalog',
    name: 'MCP Catalog',
    description: 'Model Context Protocol servers you can browse and search.',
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
    name: 'Trending Repositories',
    description: 'Trending AI repositories on GitHub.',
  },
  {
    path: '/leaderboard',
    name: 'Leaderboard',
    description:
      'AI tools ranked by community up and down votes from signed-in users.',
  },
  {
    path: '/prompt-studio',
    name: 'Prompt Studio',
    description: 'Interactive editor for exploring prompt patterns.',
  },
];

export const ABOUT = {
  title: 'About Collective AI Tools',
  lead: 'Collective AI Tools is an open-source, community-curated directory of AI tools and resources for developers, researchers, and enthusiasts. Anyone can contribute listings, and the code is published under the MIT license.',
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
      'Collective AI Tools is an open-source, community-curated directory of AI tools and resources for developers, researchers, and enthusiasts. It brings tools, MCP servers, prompts, agent skills, and trending GitHub repositories into one searchable place.',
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
      'The site is built on read-only JSON endpoints that crawlers may fetch, such as /api/ai-tools, /api/mcp, /api/prompts, /api/skills, and /api/trending-repos. These endpoints are not a documented or versioned API, so keep request rates modest. A plain-text summary is available at /llms.txt and a fuller listing of tools at /llms-full.txt.',
  },
];
