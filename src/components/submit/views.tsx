import { ArrowUpRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  parseTags,
  type ActiveTab,
  type CategoryOption,
  type McpSubtype,
  type SubmitFormData,
} from './form';

const PRIMARY_BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-md bg-zinc-950 px-6 py-2.5 text-sm font-bold text-amber-300 shadow-[3px_3px_0_#ffb020] transition-transform hover:-translate-y-px focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]';

export function CatMark({ className = 'h-11 w-11' }: { className?: string }) {
  return (
    <span
      aria-hidden='true'
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-zinc-950 shadow-[2px_2px_0_#ffb020] dark:bg-amber-400 ${className}`}
    >
      <img
        src='/favicon-v2.svg'
        alt=''
        width={44}
        height={44}
        className='h-full w-full object-cover [image-rendering:pixelated]'
      />
    </span>
  );
}

export function SignInPrompt({ onSignIn }: { onSignIn: () => void }) {
  return (
    <div className='mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center p-4 text-center'>
      <CatMark className='mb-5 h-14 w-14' />
      <h2 className='mb-3 text-3xl font-black tracking-tight text-zinc-950 dark:text-zinc-50'>
        Sign in to Submit
      </h2>
      <p className='mb-6 leading-relaxed text-zinc-600 dark:text-zinc-400'>
        You need an account to submit new resources, so the submission can be
        linked to your dashboard.
      </p>
      <button onClick={onSignIn} className={PRIMARY_BUTTON}>
        Sign In
      </button>
    </div>
  );
}

export function SubmissionSuccess({
  onSubmitAnother,
}: {
  onSubmitAnother: () => void;
}) {
  return (
    <div className='mx-auto max-w-2xl px-4 py-16 text-center'>
      <div className='mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-[5px] bg-zinc-950 shadow-[3px_3px_0_#ffb020] dark:bg-amber-400 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]'>
        <Check className='h-8 w-8 text-amber-300 dark:text-zinc-950' aria-hidden='true' />
      </div>
      <h2 className='mb-4 text-3xl font-black tracking-tight text-zinc-950 dark:text-zinc-50'>
        Submission Received!
      </h2>
      <p className='mb-8 text-lg leading-relaxed text-zinc-600 dark:text-zinc-300'>
        Thank you for contributing. Your submission is under review and will be
        listed once approved.
      </p>
      <button onClick={onSubmitAnother} className={PRIMARY_BUTTON}>
        Submit Another
      </button>
      <Link to='/badge' className='mt-5 block font-semibold text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-300'>
        Once approved, claim your Featured badge →
      </Link>
      <Link
        to='/dashboard'
        className='mt-5 block font-semibold text-amber-700 underline underline-offset-4 hover:text-amber-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300 dark:hover:text-amber-200'
      >
        Track your submission in My dashboard
      </Link>
    </div>
  );
}

const TYPE_LABEL: Record<ActiveTab, string> = {
  tool: 'AI tool',
  mcp: 'MCP',
  skill: 'Skill',
};

/**
 * Live preview styled like a Phase 1 index row (DiscoverCard): logo tile,
 * name, pricing + type badges, one-line description, mono meta line.
 * Purely presentational — it never links out or submits anything.
 */
export function ListingPreview({
  activeTab,
  mcpSubtype,
  data,
  availableCategories,
}: {
  activeTab: ActiveTab;
  mcpSubtype: McpSubtype;
  data: SubmitFormData;
  availableCategories: CategoryOption[];
}) {
  const name = data.name.trim();
  const description = data.description.trim();
  const categories = availableCategories
    .filter(cat => data.categories.includes(cat._id))
    .map(cat => cat.name);
  const tags = parseTags(data.tags).slice(0, 2);
  const typeLabel =
    activeTab === 'mcp'
      ? mcpSubtype === 'server'
        ? 'MCP server'
        : 'MCP client'
      : TYPE_LABEL[activeTab];
  const meta =
    activeTab === 'skill'
      ? [data.author.trim(), data.skillCategory].filter(Boolean).join(' · ')
      : categories.join(' · ');

  return (
    <section
      aria-label='Listing preview'
      className='overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]'
    >
      <div className='flex items-center justify-between gap-3 border-b border-black/8 px-4 py-2.5 dark:border-white/8'>
        <p className='pixel-label text-[11px] font-black text-zinc-950 dark:text-amber-300'>
          Live preview
        </p>
        <CatMark className='h-7 w-7' />
      </div>
      <article className='flex min-h-[76px] items-center gap-3 px-3 py-3 sm:gap-4 sm:px-4'>
        <span
          aria-hidden='true'
          className='flex h-11 w-11 shrink-0 items-center justify-center rounded-[5px] bg-zinc-950 font-mono text-base font-black text-amber-300 dark:bg-amber-400 dark:text-zinc-950'
        >
          {(name || '?').charAt(0).toUpperCase()}
        </span>
        <div className='min-w-0 flex-1'>
          <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
            <h2
              className={`min-w-0 truncate text-[15px] font-bold leading-tight ${
                name
                  ? 'text-zinc-950 dark:text-zinc-50'
                  : 'text-zinc-400 dark:text-zinc-500'
              }`}
            >
              {name || 'Your listing name'}
            </h2>
            {activeTab === 'tool' && data.pricing && (
              <span className='rounded-[3px] bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-amber-800 dark:bg-amber-400/15 dark:text-amber-200'>
                {data.pricing}
              </span>
            )}
            <span className='rounded-[3px] bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-amber-300 dark:bg-amber-400 dark:text-zinc-950'>
              {typeLabel}
            </span>
          </div>
          <p
            className={`mt-0.5 line-clamp-2 text-sm ${
              description
                ? 'text-zinc-600 dark:text-zinc-400'
                : 'text-zinc-400 dark:text-zinc-500'
            }`}
          >
            {description || 'A one-line description of what it does.'}
          </p>
          {(meta || tags.length > 0) && (
            <div className='mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-zinc-500'>
              {meta && <span className='truncate'>{meta}</span>}
              {tags.map(tag => (
                <span key={tag} className='truncate'>
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
        <span
          aria-hidden='true'
          className='hidden shrink-0 items-center gap-1 text-sm font-semibold text-zinc-400 sm:inline-flex'
        >
          Visit <ArrowUpRight className='h-4 w-4' />
        </span>
      </article>
      <p className='border-t border-black/8 px-4 py-2.5 text-xs leading-relaxed text-zinc-500 dark:border-white/8 dark:text-zinc-400'>
        This is how your row will look in the index. It updates as you type —
        nothing is submitted yet.
      </p>
    </section>
  );
}
