// Single source for Terms, Privacy, and Sponsor copy (React + SSR + llms).
export const CONTACT_EMAIL = 'hello@collectiveai.tools';
export const INFO_UPDATED = '27 December 2026';

export const TERMS = {
  path: '/terms',
  title: 'Terms & Conditions | Collective AI Tools',
  heading: 'Terms & Conditions',
  description:
    'Terms for using Collective AI Tools: accounts, submissions, reviews, voting, sponsored placements, and third-party listings.',
  lead: 'Collective AI Tools is an open index of AI tools, MCP servers, prompts, and agent skills. By using the site you agree to these terms.',
  sections: [
    ['Accounts', [
      'You can browse without an account. Submitting, voting, favoriting, reviewing, and collections need an account, created with email and password or Google/GitHub sign-in.',
      'Keep your credentials to yourself. You are responsible for activity under your account. Tell us at hello@collectiveai.tools if you suspect unauthorized use.',
    ]],
    ['Submissions and review', [
      'Submissions are reviewed before they go live. Reviewers check that the product is live, the description matches it, and the pricing tier (free, freemium, paid, open source) matches a plan you can actually buy or use today.',
      'We may edit, reject, or remove a listing that is dead, misleading, duplicated, or unverifiable. Approval is never guaranteed and never for sale.',
    ]],
    ['Your content', [
      'You keep ownership of what you submit (names, descriptions, reviews, prompts). You grant Collective AI Tools a non-exclusive, royalty-free license to display, index, and distribute that content on the site, in its public API/MCP server, badges, and social posts promoting the index.',
      'Only submit content you have the right to share. Do not submit other people’s personal data.',
    ]],
    ['Acceptable use', [
      '- No spam, bulk duplicate listings, or thin wrapper networks submitted to flood the index.',
      '- No fake votes, reviews, or accounts created to manipulate rankings.',
      '- No tools whose purpose is removing watermarks, bypassing paywalls or access controls, or infringing trademarks or copyright.',
      '- No scraping that burdens the service, probing for vulnerabilities, or interfering with other users.',
      'We may remove content and suspend accounts that break these rules.',
    ]],
    ['Votes, favorites, and reviews', [
      'Signed-in users vote tools up or down; rankings reflect community votes and recorded usage signals. Vote totals are not published. Reviews must be honest and based on real use; we may remove reviews that are abusive, fake, or unrelated.',
    ]],
    ['Third-party listings and pricing', [
      'Listings describe third-party products we do not operate. Pricing is checked during review, but providers change plans, prices, and features at any time. Always confirm current pricing and terms with the provider before you buy or rely on a tool.',
      'Links to third-party sites are not endorsements. Your use of those products is governed by their own terms and privacy policies.',
    ]],
    ['Sponsored placements', [
      'Sponsor cards are always labeled “Sponsored”. Sponsors buy visibility only: sponsorship never changes leaderboard rank, votes, pricing tiers, or verified status. See /sponsor for placements and how to book.',
      'Every sponsor is approved before it runs, and the advertised product must pass the same liveness and pricing checks as a listing.',
    ]],
    ['Corrections and removal', [
      'Spotted a wrong price, a dead link, or a listing that should not be here? Email hello@collectiveai.tools and we will review it. Rights holders can request correction or removal of infringing material at the same address.',
    ]],
    ['Service as-is and liability', [
      'The index is provided “as is”, without warranties of accuracy, availability, or fitness for a purpose. To the extent the law allows, Collective AI Tools is not liable for losses arising from using the site or from third-party products listed on it.',
    ]],
    ['Changes', [
      'We may update these terms as the service changes. The current version always lives at collectiveai.tools/terms with its update date. Continuing to use the site after a change means you accept the updated terms.',
    ]],
  ],
};

export const PRIVACY = {
  path: '/privacy',
  title: 'Privacy Policy | Collective AI Tools',
  heading: 'Privacy Policy',
  description:
    'What data Collective AI Tools collects, why, which providers process it, and how to request deletion or correction.',
  lead: 'We collect the minimum needed to run accounts, reviews, and rankings. We do not sell personal data.',
  sections: [
    ['What we collect', [
      '- Account data: email, display name, avatar, and — for Google/GitHub sign-in — the provider account ID and profile details the provider shares.',
      '- Your activity: submissions, votes, favorites, reviews, and collections you create.',
      '- Usage data: page views and listing views recorded for rankings and basic analytics, plus standard server logs (IP address, browser type, timestamps) kept for security and debugging.',
    ]],
    ['Cookies and local storage', [
      'We use cookies/local storage for sign-in sessions, theme preference, and language. Analytics is cookieless and privacy-first; it does not build advertising profiles.',
    ]],
    ['Why we use it', [
      '- To run your account and show your submissions, votes, favorites, and collections.',
      '- To review submissions and email you the decision, including rejection reasons.',
      '- To rank tools, prevent vote manipulation and spam, and keep the service secure.',
    ]],
    ['Providers that process data', [
      'We use hosting, database, and email delivery providers to run the site and send review notices. Google and GitHub process sign-in when you choose those options. Blog comments use giscus, which stores comments as GitHub Discussions under your GitHub account. Each provider handles data under its own privacy policy.',
    ]],
    ['What is public', [
      'Listings, reviews, and your display name/avatar on content you publish are public. Your email address and vote choices are not shown publicly; vote totals are not published.',
    ]],
    ['No selling, limited sharing', [
      'We do not sell personal data and do not share it for advertising. We disclose data only to the providers above, or when required by law.',
    ]],
    ['Your choices', [
      'Email hello@collectiveai.tools to request a copy, correction, or deletion of your personal data, or to delete your account. We will verify the request comes from the account email and act on it promptly. Content already published in the open index (for example a listing description) may remain in anonymized form where removing it would break the index.',
    ]],
    ['Security and retention', [
      'Passwords are stored hashed, access is limited, and traffic is encrypted in transit. We keep account data while your account exists and logs only as long as needed for security and debugging.',
    ]],
    ['Children', [
      'Collective AI Tools is not directed at children under 13, and we do not knowingly collect their data. Contact us if you believe a child has provided data and we will delete it.',
    ]],
    ['Changes', [
      'We may update this policy as the service changes. The current version always lives at collectiveai.tools/privacy with its update date.',
    ]],
  ],
};

export const SPONSOR_PAGE = {
  path: '/sponsor',
  title: 'Sponsor Collective AI Tools | Reach AI Users & Agents',
  heading: 'Sponsor Collective AI Tools',
  description:
    'Sponsored placements on Collective AI Tools: homepage, leaderboard, and blog cards reaching AI creators, learners, and agents searching over MCP. Pricing on request.',
  lead: 'Reach people choosing AI tools — and the agents searching for them. One labeled card, shown where decisions happen.',
  placements: [
    {
      name: 'Homepage',
      where: 'Between Latest Tools and Latest MCP Servers',
      benefit: 'First-scroll discovery traffic: creators and learners browsing what is new, before they pick a category.',
    },
    {
      name: 'Leaderboard',
      where: 'Above the #1 ranked tool',
      benefit: 'Highest intent on the site: users comparing the community’s top-voted tools. Your card sits beside the ranking — never inside it.',
    },
    {
      name: 'Blog',
      where: 'Mid-article on every post',
      benefit: 'Readers deep in a guide, in learning mode, with time to click through and try a tool.',
    },
  ],
  sections: [
    ['Who you reach', [
      '- AI creators listing and comparing tools, looking for distribution.',
      '- Learners and builders choosing tools by job, with pricing checked during review.',
      '- AI agents: the index is searchable over MCP, so your listing is discoverable by Claude, Cursor, and Codex users too.',
    ]],
    ['What a sponsor gets', [
      '- A labeled “Sponsored” card in the native listing style — name, one-line pitch, logo mark, and a call to action.',
      '- A direct link to your site with rel="sponsored", live for the agreed period.',
      '- The same liveness and pricing check as every listing, so the slot keeps its trust.',
    ]],
    ['What is never for sale', [
      'Leaderboard rank, votes, pricing tiers, and verified status cannot be bought. Sponsorship buys visibility only, and every card is labeled. That is exactly why the slot works: readers trust what surrounds it.',
    ]],
    ['Pricing', [
      'Pricing depends on placement and duration, and slots are limited to one sponsor per placement. Email hello@collectiveai.tools with your tool and preferred placement and we will reply with current pricing and availability.',
    ]],
  ],
  faqs: [
    ['How long does a sponsorship run?', 'Weekly or monthly, agreed by email before anything goes live. Shorter trial runs are fine if a slot is free.'],
    ['What creative do you need?', 'Your tool name, a one-line pitch (about 60 characters), a logo or short logo text, and the destination URL. We format the card to match the site.'],
    ['Who approves the sponsor?', 'We do. The product must be live, accurately described, and pass the same pricing check as a listing. Watermark-removal, trademark, and spam tools are declined.'],
    ['Does sponsoring change my ranking?', 'No. Rank comes from community votes and recorded usage only. The card is labeled and sits outside the ranking.'],
  ],
};

export const INFO_PAGES = [TERMS, PRIVACY, SPONSOR_PAGE];
