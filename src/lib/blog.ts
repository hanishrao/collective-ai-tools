/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

// Posts are markdown files in src/content/blog/*.md — add one file, it
// appears on /blog, in the sitemap, llms.txt and RSS. Filename = slug.
// @ts-ignore shared plain-JS module also used by SSR
import { parseBlogPost, sortBlogPosts } from '../../ssr/blog.mjs';

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  date: string;
  author: string;
  tags: string[];
  image: string;
  body: string;
  readingMinutes: number;
}

const modules = import.meta.glob('../content/blog/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export const blogPosts: BlogPost[] = sortBlogPosts(
  Object.entries(modules)
    .map(([path, raw]) =>
      parseBlogPost(raw, path.split('/').pop()?.replace(/\.md$/, '') ?? '')
    )
    .filter(Boolean)
);

export const getBlogPost = (slug: string | undefined): BlogPost | undefined =>
  blogPosts.find(post => post.slug === slug);

export const formatBlogDate = (date: string): string =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
