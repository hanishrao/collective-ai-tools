// Node-only loader for SSR functions: reads the same markdown files the
// React bundle embeds via import.meta.glob. Vercel includeFiles in
// vercel.json ships src/content/blog/*.md with the functions that need it.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBlogPost, sortBlogPosts } from './blog.mjs';

let cache;

export function loadBlogPosts() {
  if (cache) return cache;
  const candidates = [
    join(process.cwd(), 'src/content/blog'),
    join(dirname(fileURLToPath(import.meta.url)), '../src/content/blog'),
  ];
  for (const dir of candidates) {
    try {
      const posts = readdirSync(dir)
        .filter(name => name.endsWith('.md'))
        .map(name =>
          parseBlogPost(readFileSync(join(dir, name), 'utf8'), name.slice(0, -3))
        )
        .filter(Boolean);
      cache = sortBlogPosts(posts);
      return cache;
    } catch {
      // try next candidate
    }
  }
  cache = [];
  return cache;
}
