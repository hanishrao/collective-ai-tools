import { describe, expect, it } from 'vitest';
import { blogPostingJsonLd, buildBlogRssXml, parseBlogPost } from './blog.mjs';
import { loadBlogPosts } from './blog-loader.mjs';
import { isPublicPath, loadPublicPage } from './public-pages.mjs';
import { buildSitemapXml } from './sitemap.mjs';
import { buildLlmsTxt } from './llms.mjs';

const RAW = `---
title: "Hello & <World>"
description: "A test post."
date: 2026-12-26
author: Collective AI Tools
tags: [AI, MCP]
---

Body **text** here.
`;

describe('blog', () => {
  it('parses frontmatter and rejects invalid posts', () => {
    const post = parseBlogPost(RAW, 'hello-world');
    expect(post.title).toBe('Hello & <World>');
    expect(post.tags).toEqual(['AI', 'MCP']);
    expect(post.body).toContain('Body');
    expect(parseBlogPost('no frontmatter', 'x')).toBeNull();
    expect(parseBlogPost(RAW, 'Bad Slug')).toBeNull();
    expect(parseBlogPost(RAW.replace('2026-12-26', 'soon'), 'x')).toBeNull();
  });

  it('loads the real first post from markdown files', () => {
    const posts = loadBlogPosts();
    expect(posts.length).toBeGreaterThanOrEqual(1);
    expect(posts[0].slug).toBe('introducing-collective-ai-tools');
    expect(posts[0].body).toContain('no pay-to-rank');
    expect(posts[0].body.toLowerCase()).not.toContain('hashnode');
  });

  it('builds BlogPosting JSON-LD and escaped RSS', () => {
    const post = parseBlogPost(RAW, 'hello-world');
    const jsonLd = blogPostingJsonLd(post);
    expect(jsonLd['@type']).toBe('BlogPosting');
    expect(jsonLd.url).toBe('https://collectiveai.tools/blog/hello-world');
    const rss = buildBlogRssXml([post]);
    expect(rss).toContain('<title>Hello &amp; &lt;World&gt;</title>');
    expect(rss).toContain('https://collectiveai.tools/blog/rss.xml');
    expect(rss).toContain('<category>MCP</category>');
  });

  it('serves blog index/post as public SSR pages, 404 for unknown slug', async () => {
    expect(isPublicPath('/blog')).toBe(true);
    expect(isPublicPath('/blog/introducing-collective-ai-tools')).toBe(true);
    const getJson = async () => ({});
    const index = await loadPublicPage('/blog', getJson);
    expect(index.title).toContain('Blog');
    expect(index.content).toContain('/blog/introducing-collective-ai-tools');
    const post = await loadPublicPage('/blog/introducing-collective-ai-tools', getJson);
    expect(post.type).toBe('article');
    expect(post.structuredData[0]['@type']).toBe('BlogPosting');
    expect((await loadPublicPage('/blog/nope', getJson)).status).toBe(404);
  });

  it('includes blog in sitemap and llms.txt', () => {
    const xml = buildSitemapXml({ blogPosts: loadBlogPosts() });
    expect(xml).toContain('<loc>https://collectiveai.tools/blog</loc>');
    expect(xml).toContain(
      '<loc>https://collectiveai.tools/blog/introducing-collective-ai-tools</loc>'
    );
    const llms = buildLlmsTxt(null);
    expect(llms).toContain('## Blog');
    expect(llms).toContain('https://collectiveai.tools/blog/introducing-collective-ai-tools');
    expect(llms).toContain('https://collectiveai.tools/blog/rss.xml');
  });
});
