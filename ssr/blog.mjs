// Blog posts live as markdown files in src/content/blog/*.md — one file per
// post, filename is the slug. This module is pure (no Node imports) so the
// React bundle and the SSR functions share the exact same parser.
import { OG_IMAGE_URL, SITE, SITE_NAME } from './site-content.mjs';

export const BLOG_TITLE = 'Blog';
export const BLOG_DESCRIPTION =
  'Notes from running the open index of AI tools and MCP servers: new tools worth knowing, MCP servers we find useful, and how pricing review works. No pay-to-rank.';

const unquote = value => {
  const text = String(value ?? '').trim();
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'"))
  )
    return text.slice(1, -1);
  return text;
};

const parseTags = value => {
  const text = unquote(value);
  const inner = text.startsWith('[') && text.endsWith(']') ? text.slice(1, -1) : text;
  return inner
    .split(',')
    .map(tag => unquote(tag))
    .filter(Boolean);
};

// Minimal frontmatter: flat `key: value` lines between --- fences.
// Keys: title, description, date (YYYY-MM-DD), author, tags [a, b], image.
export function parseBlogPost(raw, slug) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(String(raw ?? ''));
  if (!match || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) return null;
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const pair = /^([a-zA-Z]+):\s*(.*)$/.exec(line.trim());
    if (pair) meta[pair[1]] = pair[2];
  }
  const title = unquote(meta.title);
  const description = unquote(meta.description);
  const date = unquote(meta.date);
  if (!title || !description || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const body = match[2].trim();
  const words = body.split(/\s+/).filter(Boolean).length;
  return {
    slug,
    title,
    description,
    date,
    author: unquote(meta.author) || SITE_NAME,
    tags: parseTags(meta.tags ?? ''),
    image: unquote(meta.image) || OG_IMAGE_URL,
    body,
    readingMinutes: Math.max(1, Math.round(words / 200)),
  };
}

export const sortBlogPosts = posts =>
  [...posts].sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));

export const blogPostPath = post => `/blog/${post.slug}`;

export function blogPostingJsonLd(post) {
  const url = SITE + blogPostPath(post);
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.date,
    author: { '@type': 'Organization', name: post.author, url: SITE },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE },
    image: post.image,
    url,
    mainEntityOfPage: url,
    keywords: post.tags.join(', '),
    inLanguage: 'en-US',
  };
}

export function blogIndexJsonLd(posts) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: `${SITE_NAME} Blog`,
    description: BLOG_DESCRIPTION,
    url: `${SITE}/blog`,
    inLanguage: 'en-US',
    blogPost: posts.map(post => ({
      '@type': 'BlogPosting',
      headline: post.title,
      url: SITE + blogPostPath(post),
      datePublished: post.date,
    })),
  };
}

const escapeXml = value =>
  String(value ?? '').replace(/[<>&'"]/g, char =>
    ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char]
  );

export function buildBlogRssXml(posts) {
  const items = sortBlogPosts(posts)
    .map(post => {
      const url = SITE + blogPostPath(post);
      const categories = post.tags
        .map(tag => `      <category>${escapeXml(tag)}</category>`)
        .join('\n');
      return [
        '    <item>',
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${escapeXml(url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
        `      <description>${escapeXml(post.description)}</description>`,
        `      <pubDate>${new Date(`${post.date}T00:00:00Z`).toUTCString()}</pubDate>`,
        categories,
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(SITE_NAME)} Blog</title>`,
    `    <link>${SITE}/blog</link>`,
    `    <description>${escapeXml(BLOG_DESCRIPTION)}</description>`,
    '    <language>en-us</language>',
    `    <atom:link href="${SITE}/blog/rss.xml" rel="self" type="application/rss+xml"/>`,
    items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}
