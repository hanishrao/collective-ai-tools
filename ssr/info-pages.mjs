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
      'You can export or delete your account and data any time from your dashboard (Privacy & data tab); see /privacy for your rights. Keep your credentials to yourself. You are responsible for activity under your account. Tell us at hello@collectiveai.tools if you suspect unauthorized use.',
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
    'What data Collective AI Tools collects, lawful bases, retention, processors, and your GDPR rights: access, export, deletion, and complaint.',
  lead: 'We collect the minimum needed to run accounts, reviews, and rankings. We do not sell personal data, and we do not use advertising trackers.',
  sections: [
    ['Who is responsible', [
      'Collective AI Tools (collectiveai.tools) is the data controller for the personal data described here. Privacy contact: hello@collectiveai.tools. We have no data protection officer because our processing is small-scale and does not involve systematic monitoring or special-category data.',
    ]],
    ['What we collect and lawful basis', [
      '- Account data — email, display name, avatar, and for Google/GitHub sign-in the provider account ID and profile details the provider shares. Basis: contract (running your account).',
      '- Your activity — submissions, votes, favorites, reviews, collections, and prompts. Basis: contract, and legitimate interest in an accurate, spam-free index.',
      '- Review emails — submission decisions sent to your account email. Basis: contract / legitimate interest.',
      '- Usage and security data — listing views and outbound clicks recorded as totals, cookieless analytics events, and standard server logs (IP address, browser type, timestamps). Basis: legitimate interest in rankings, security, and debugging.',
      '- Blog comments — only after you click Load comments; then giscus/GitHub process your GitHub account data. Basis: your consent, withdrawable by clearing site data (comments already posted remain on GitHub under your control there).',
    ]],
    ['Cookies and local storage', [
      'Essential only: an httpOnly sign-in cookie, a sign-in hint, theme, language, a submission draft in your tab, and your comments-consent choice. Analytics is cookieless (in-memory, no cookies or local storage, no advertising profiles), so there is no cookie banner — there is nothing non-essential to consent to. Third-party embeds (blog comments) load only after your click.',
    ]],
    ['Providers that process data', [
      '- Hosting/CDN and serverless functions (frontend delivery).',
      '- Cloud hosting for the API and a managed MongoDB database (accounts and listings).',
      '- Email delivery for review notices.',
      '- Cookieless product analytics (PostHog, in-memory persistence, session recording disabled).',
      '- Google and GitHub, only when you choose their sign-in; giscus/GitHub Discussions, only after you load blog comments.',
      'Each provider processes data under its own privacy terms and data-processing agreement. We do not sell personal data or share it for advertising; disclosure otherwise only when required by law.',
    ]],
    ['International transfers', [
      'Our providers may process data outside your country, including in the United States and India. Where GDPR applies, transfers rely on the providers’ standard contractual clauses or an adequacy decision. Ask hello@collectiveai.tools for the current provider list.',
    ]],
    ['Retention', [
      '- Account and activity data: while your account exists. Delete your account any time from your dashboard; erasure is immediate (see Your rights).',
      '- Published listings from your submissions: kept in the index anonymized after account deletion, so the directory does not break; the link to you is removed.',
      '- Server/security logs: short-lived, kept only as long as needed for security and debugging, then rotated out by our hosts.',
      '- Review/audit records: minimal records (for example that an account was deleted, with counts, no email) kept to prove compliance and prevent abuse.',
      '- Backups: provider backups age out on their normal rotation after deletion.',
    ]],
    ['Your rights', [
      'Where GDPR/UK GDPR applies you have the right to: access your data; rectify inaccurate data; erase it; restrict processing; data portability (a machine-readable copy); object to processing based on legitimate interest; withdraw consent (comments) at any time; and complain to your local data-protection authority.',
      'Self-service: your dashboard Privacy & data tab exports all your data as JSON and deletes your account immediately. For anything else email hello@collectiveai.tools from your account email; we respond within 30 days (one month), free of charge, and may ask you to verify identity first.',
    ]],
    ['What is public', [
      'Listings, reviews, prompts, and your display name/avatar on content you publish are public. Your email address and vote choices are not shown publicly; vote totals are not published.',
    ]],
    ['Security', [
      'Passwords are stored hashed (bcrypt), sessions use httpOnly cookies, traffic is encrypted in transit, and access to production data is limited. If a personal-data breach occurs that risks your rights, we will notify the relevant authority within 72 hours where required and tell affected users without undue delay.',
    ]],
    ['Children', [
      'Collective AI Tools is not directed at children under 16 in the EEA/UK (13 elsewhere), and we do not knowingly collect their data. Contact us if you believe a child has provided data and we will delete it.',
    ]],
    ['Changes', [
      'We may update this policy as the service changes. The current version always lives at collectiveai.tools/privacy with its update date; material changes will be announced on the site.',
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
    ['A privacy-respecting audience', [
      'Privacy-respecting: cookieless analytics, no selling user data. Users can export or delete their data anytime. See /privacy for how data is handled.',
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
