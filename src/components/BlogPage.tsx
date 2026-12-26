/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import { Link, useParams } from 'react-router-dom';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import SEO from './SEO';
import GiscusComments from './GiscusComments';
import { SponsorCard } from './SponsorCard';
import { blogPosts, formatBlogDate, getBlogPost, type BlogPost } from '../lib/blog';
// @ts-ignore shared plain-JS modules also used by SSR
import { BLOG_DESCRIPTION, blogIndexJsonLd, blogPostingJsonLd } from '../../ssr/blog.mjs';
// @ts-ignore shared plain-JS module also used by SSR
import { SITE } from '../../ssr/site-content.mjs';
// @ts-ignore shared plain-JS module also used by SSR
import { breadcrumbJsonLd } from '../../ssr/structured-data.mjs';

const linkClass =
  'font-bold text-amber-700 underline underline-offset-4 hover:text-amber-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300 dark:hover:text-amber-200';

function CatMark({ size = 56 }: { size?: number }) {
  return (
    <span
      aria-hidden='true'
      className='flex shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-zinc-950 shadow-[3px_3px_0_#ffb020] dark:bg-amber-400 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]'
      style={{ width: size, height: size }}
    >
      <img
        src='/mascot/cat.svg'
        alt=''
        width={size}
        height={size}
        className='h-full w-full object-contain p-1 [image-rendering:pixelated]'
      />
    </span>
  );
}

function PostMeta({ post }: { post: BlogPost }) {
  return (
    <p className='text-[13px] font-medium text-zinc-500 dark:text-zinc-400'>
      <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
      {' · '}
      {post.readingMinutes} min read
      {post.tags.length > 0 && <> · {post.tags.join(' · ')}</>}
    </p>
  );
}

export function BlogIndexPage() {
  return (
    <>
      <SEO
        title='Blog | Collective AI Tools'
        description={BLOG_DESCRIPTION}
        url={`${SITE}/blog`}
        structuredData={[
          blogIndexJsonLd(blogPosts),
          breadcrumbJsonLd([{ name: 'Blog', path: '/blog' }]),
        ]}
      />
      <div className='mx-auto w-full max-w-3xl px-4 py-10 text-zinc-950 sm:px-6 sm:py-14 dark:text-zinc-50'>
        <div className='flex items-center gap-4'>
          <CatMark />
          <div className='min-w-0'>
            <h1 className='text-4xl font-black tracking-[-0.02em] sm:text-5xl'>Blog</h1>
            <p className='mt-1.5 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300'>
              Notes from running the open index. No pay-to-rank, here either.
            </p>
          </div>
        </div>

        <ul className='mt-10 space-y-4'>
          {blogPosts.map(post => (
            <li key={post.slug}>
              <Link
                to={`/blog/${post.slug}`}
                className='group block rounded-xl border border-black/10 bg-white p-5 shadow-[3px_3px_0_rgb(23_19_10/0.06)] transition-[transform,border-color] duration-100 hover:border-amber-500/70 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 motion-safe:active:scale-[0.99] sm:p-6 dark:border-white/10 dark:bg-[#14120e] dark:shadow-[3px_3px_0_rgb(255_176_32/0.14)] dark:hover:border-amber-400/60'
              >
                <PostMeta post={post} />
                <h2 className='mt-2 text-[22px] font-black leading-snug tracking-[-0.01em] group-hover:text-amber-800 sm:text-2xl dark:group-hover:text-amber-200'>
                  {post.title}
                </h2>
                <p className='mt-2 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300'>
                  {post.description}
                </p>
                <span className='mt-3 inline-flex min-h-11 items-center text-sm font-bold text-amber-700 dark:text-amber-300'>
                  Read post →
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <p className='mt-10 text-sm text-zinc-500 dark:text-zinc-400'>
          Follow via <a href='/blog/rss.xml' className={linkClass}>RSS</a> or{' '}
          <a href='https://t.me/collectiveaitools' rel='noopener noreferrer' className={linkClass}>
            Telegram
          </a>
          .
        </p>
      </div>
    </>
  );
}

// Explicit type scale instead of a typography plugin: 17px/1.75 body on
// phone, tight headings, generous section spacing. react-markdown without
// rehype-raw renders raw HTML inert, so post files cannot inject markup.
const markdownComponents: Components = {
  h2: ({ children }) => (
    <h2 className='mt-12 text-[26px] font-black leading-tight tracking-[-0.01em] text-zinc-950 sm:text-3xl dark:text-zinc-50'>
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className='mt-9 text-xl font-black leading-snug text-zinc-950 dark:text-zinc-50'>
      {children}
    </h3>
  ),
  p: ({ children }) => <p className='mt-5'>{children}</p>,
  ul: ({ children }) => (
    <ul className='mt-5 list-disc space-y-2.5 pl-6 marker:text-amber-500'>{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className='mt-5 list-decimal space-y-2.5 pl-6 marker:font-bold marker:text-amber-600 dark:marker:text-amber-400'>
      {children}
    </ol>
  ),
  a: ({ href, children }) => {
    const external = href?.startsWith('http');
    return (
      <a
        href={href}
        {...(external ? { rel: 'noopener noreferrer' } : {})}
        className={linkClass}
      >
        {children}
      </a>
    );
  },
  strong: ({ children }) => (
    <strong className='font-bold text-zinc-950 dark:text-zinc-50'>{children}</strong>
  ),
  code: ({ children }) => (
    <code className='rounded bg-black/6 px-1.5 py-0.5 font-mono text-[0.88em] text-zinc-900 dark:bg-white/10 dark:text-zinc-50'>
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className='mt-5 overflow-x-auto rounded-lg bg-zinc-950 p-4 font-mono text-sm leading-relaxed text-amber-100'>
      {children}
    </pre>
  ),
  blockquote: ({ children }) => (
    <blockquote className='mt-6 border-l-4 border-amber-400 pl-4 text-zinc-600 dark:text-zinc-300'>
      {children}
    </blockquote>
  ),
  hr: () => <hr className='my-10 border-black/10 dark:border-white/10' />,
  img: ({ src, alt }) => (
    <img src={src} alt={alt ?? ''} loading='lazy' className='mt-6 w-full rounded-xl' />
  ),
};

// Split after the first h2 section so the sponsor card sits mid-article;
// short posts without two h2s render whole, card after the body.
function splitBlogBody(body: string): [string, string] {
  const headings = [...body.matchAll(/^## /gm)];
  if (headings.length < 2) return [body, ''];
  const at = headings[1].index;
  return [body.slice(0, at), body.slice(at)];
}

export function BlogPostPage() {
  const { slug } = useParams();
  const post = getBlogPost(slug);

  if (!post) {
    return (
      <div className='mx-auto w-full max-w-3xl px-4 py-16 text-center text-zinc-950 sm:px-6 dark:text-zinc-50'>
        <div className='flex justify-center'>
          <CatMark size={72} />
        </div>
        <h1 className='mt-6 text-3xl font-black tracking-tight'>Post not found</h1>
        <p className='mt-3 text-zinc-600 dark:text-zinc-300'>
          This post does not exist — the cat checked twice.
        </p>
        <Link
          to='/blog'
          className='mt-6 inline-flex min-h-11 items-center rounded-md bg-zinc-950 px-4 py-2.5 text-sm font-bold text-amber-300 shadow-[3px_3px_0_#ffb020] focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-amber-400 dark:text-zinc-950'
        >
          Back to blog
        </Link>
      </div>
    );
  }

  const more = blogPosts.filter(other => other.slug !== post.slug).slice(0, 3);

  return (
    <>
      <SEO
        title={`${post.title} | Collective AI Tools`}
        description={post.description}
        url={`${SITE}/blog/${post.slug}`}
        image={post.image}
        type='article'
        author={post.author}
        publishedTime={post.date}
        modifiedTime={post.date}
        tags={post.tags}
        structuredData={[
          blogPostingJsonLd(post),
          breadcrumbJsonLd([
            { name: 'Blog', path: '/blog' },
            { name: post.title, path: `/blog/${post.slug}` },
          ]),
        ]}
      />
      <article className='mx-auto w-full max-w-[720px] px-4 py-10 text-zinc-950 sm:px-6 sm:py-14 dark:text-zinc-50'>
        <Link
          to='/blog'
          className='inline-flex min-h-11 items-center text-sm font-bold text-amber-700 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300'
        >
          ← Blog
        </Link>
        <h1 className='mt-2 text-[34px] font-black leading-[1.12] tracking-[-0.02em] sm:text-[44px]'>
          {post.title}
        </h1>
        <p className='mt-4 text-lg leading-relaxed text-zinc-600 dark:text-zinc-300'>
          {post.description}
        </p>
        <div className='mt-5 flex items-center gap-3 border-b border-black/10 pb-6 dark:border-white/10'>
          <CatMark size={40} />
          <div>
            <p className='text-sm font-bold'>{post.author}</p>
            <PostMeta post={post} />
          </div>
        </div>

        <div className='text-[17px] leading-[1.75] text-zinc-700 dark:text-zinc-200'>
          {(() => {
            const [first, rest] = splitBlogBody(post.body);
            return (
              <>
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                  {first}
                </ReactMarkdown>
                <SponsorCard compact />
                {rest && (
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                    {rest}
                  </ReactMarkdown>
                )}
              </>
            );
          })()}
        </div>

        <GiscusComments />

        {more.length > 0 && (
          <nav aria-label='More posts' className='mt-14 border-t border-black/10 pt-8 dark:border-white/10'>
            <h2 className='text-xl font-black tracking-tight'>More from the blog</h2>
            <ul className='mt-4 space-y-3'>
              {more.map(other => (
                <li key={other.slug}>
                  <Link
                    to={`/blog/${other.slug}`}
                    className='flex min-h-11 items-center rounded-lg border border-black/10 bg-white px-4 py-3 font-bold leading-snug hover:border-amber-500/70 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-white/10 dark:bg-[#14120e] dark:hover:border-amber-400/60'
                  >
                    {other.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </article>
    </>
  );
}
