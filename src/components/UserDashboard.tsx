import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import SavedFavorites from './SavedFavorites';
import SEO from './SEO';

type Status = 'pending' | 'approved' | 'rejected';
type DashboardData = {
  summary: Record<Status | 'total', number>;
  pagination: { page: number; pages: number; total: number; limit: number };
  submissions: {
    id: string;
    name: string;
    type: 'tool' | 'mcp' | 'client';
    status: Status;
    submittedAt: string;
    linkState: 'linked' | 'unlinked' | 'unavailable';
    listing: null | {
      id: string;
      name: string;
      path: string;
      views: number;
      websiteClicks: number;
      reviewCount: number;
      averageRating: number | null;
    };
  }[];
};
const control =
  'rounded-md border border-black/15 bg-white px-4 py-2 text-sm font-bold text-zinc-700 transition-colors hover:border-amber-500 hover:bg-amber-50 hover:text-zinc-950 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:bg-[#14120e] dark:text-zinc-200 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50';
const statusBadge: Record<Status, string> = {
  pending:
    'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-200',
  approved:
    'border-zinc-950 bg-zinc-950 text-amber-300 dark:border-amber-400 dark:bg-amber-400 dark:text-zinc-950',
  rejected:
    'border-black/15 bg-white text-zinc-600 dark:border-white/15 dark:bg-transparent dark:text-zinc-300',
};
const names = {
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Rejected',
};
const types = { tool: 'AI tool', mcp: 'MCP server', client: 'MCP client' };

export default function UserDashboard() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading)
    return (
      <p role='status' className='p-8 font-medium text-zinc-600 dark:text-zinc-300'>
        Loading your account…
      </p>
    );
  if (!user)
    return <Navigate to='/login' replace state={{ from: location.pathname }} />;
  return (
    <DashboardSession key={user.id} accountId={user.id} name={user.name} />
  );
}

function DashboardSession({
  accountId,
  name,
}: {
  accountId: string;
  name: string;
}) {
  const [tab, setTab] = useState<'submissions' | 'apps' | 'collections' | 'privacy'>(
    'submissions'
  );
  const [status, setStatus] = useState<Status | ''>('');
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const filter = tab === 'apps' ? 'approved' : status;
  return (
    <section className='mx-auto max-w-6xl space-y-7 px-4 py-10 sm:px-6 sm:py-12'>
      <SEO
        title='My dashboard | Collective AI Tools'
        description='Manage your submissions, listing engagement, and saved collections.'
        noindex
        aiFriendly={false}
      />
      <header className='flex flex-wrap items-start justify-between gap-4'>
        <div>
          <p className='pixel-label mb-3 inline-flex items-center gap-2 rounded-[3px] bg-zinc-950 px-2.5 py-1 text-[11px] font-black text-amber-300 dark:bg-amber-400 dark:text-zinc-950'>
            <span aria-hidden='true' className='h-1.5 w-1.5 bg-amber-400 dark:bg-zinc-950' />
            Welcome, {name}
          </p>
          <h1 className='text-4xl font-black tracking-tight text-zinc-950 dark:text-zinc-50'>
            My dashboard
          </h1>
          <p className='mt-2 leading-relaxed text-zinc-600 dark:text-zinc-400'>
            Your submissions, published listings, and saved collections.
          </p>
        </div>
        <Link
          to='/submit'
          className='rounded-md px-4 py-2.5 text-sm font-bold transition-transform hover:-translate-y-px focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 bg-zinc-950 text-amber-300 shadow-[3px_3px_0_#ffb020] dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]'
        >
          Submit a tool
        </Link>
      </header>
      <nav aria-label='Dashboard sections' className='flex flex-wrap gap-2'>
        {(['submissions', 'apps', 'collections', 'privacy'] as const).map(value => (
          <button
            key={value}
            aria-pressed={tab === value}
            className={`${control} aria-pressed:border-zinc-950 aria-pressed:bg-zinc-950 aria-pressed:text-amber-300 dark:aria-pressed:border-amber-400 dark:aria-pressed:bg-amber-400 dark:aria-pressed:text-zinc-950`}
            onClick={() => {
              setTab(value);
              setPage(1);
            }}
          >
            {value === 'privacy' ? 'Privacy & data' : `My ${value}`}
          </button>
        ))}
      </nav>
      {tab === 'privacy' ? (
        <PrivacySection />
      ) : tab === 'collections' ? (
        <SavedFavorites />
      ) : (
        <>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            {tab === 'submissions' ? (
              <label className='flex flex-wrap items-center gap-2 text-sm font-bold text-zinc-700 dark:text-zinc-200'>
                Submission status
                <select
                  value={status}
                  className={control}
                  onChange={event => {
                    setStatus(event.target.value as Status | '');
                    setPage(1);
                  }}
                >
                  <option value=''>All statuses</option>
                  <option value='pending'>Pending review</option>
                  <option value='approved'>Approved</option>
                  <option value='rejected'>Rejected</option>
                </select>
              </label>
            ) : (
              <p className='text-sm text-zinc-600 dark:text-zinc-400'>
                Listings published from your approved submissions.
              </p>
            )}
            <button
              className={control}
              onClick={() => setAttempt(value => value + 1)}
            >
              Refresh dashboard
            </button>
          </div>
          <DashboardResults
            key={`${accountId}:${tab}:${filter}:${page}:${attempt}`}
            accountId={accountId}
            page={page}
            filter={filter}
            onPage={setPage}
            onRetry={() => setAttempt(value => value + 1)}
            apps={tab === 'apps'}
          />
        </>
      )}
    </section>
  );
}

function DashboardResults({
  accountId,
  page,
  filter,
  onPage,
  onRetry,
  apps,
}: {
  accountId: string;
  page: number;
  filter: string;
  onPage: (page: number) => void;
  onRetry: () => void;
  apps: boolean;
}) {
  const [data, setData] = useState<DashboardData>();
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ page: String(page), limit: '10' });
    if (filter) query.set('status', filter);
    async function load() {
      try {
        const response = await fetch(`/api/submissions?${query}`, {
          signal: controller.signal,
          cache: 'no-store',
          headers: { 'X-Dashboard-Account': accountId },
        });
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            typeof result.error === 'string'
              ? result.error
              : 'Could not load your dashboard. Please try again.'
          );
        if (!controller.signal.aborted) setData(result);
      } catch (err) {
        if (!controller.signal.aborted)
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load your dashboard.'
          );
      }
    }
    void load();
    return () => controller.abort();
  }, [accountId, page, filter]);
  if (error)
    return (
      <div
        role='alert'
        className='space-y-3 rounded-xl border border-red-300 bg-red-50 p-5 font-medium text-red-700 dark:border-red-400/40 dark:bg-red-400/10 dark:text-red-300'
      >
        <p>{error}</p>
        <button className={control} onClick={onRetry}>
          Retry
        </button>
      </div>
    );
  if (!data)
    return (
      <p role='status' className='font-medium text-zinc-600 dark:text-zinc-300'>
        Loading your submissions…
      </p>
    );
  return (
    <div className='space-y-6'>
      <dl
        aria-label='Submission overview'
        className='grid grid-cols-2 gap-3 sm:grid-cols-4'
      >
        {(['total', 'pending', 'approved', 'rejected'] as const).map(key => (
          <div
            key={key}
            className={`p-4 rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)] ${
              key === 'total'
                ? 'border-zinc-950 bg-zinc-950 dark:border-amber-400 dark:bg-amber-400'
                : ''
            }`}
          >
            <dt
              className={`text-sm font-medium ${
                key === 'total'
                  ? 'text-amber-200 dark:text-zinc-800'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {key === 'total' ? 'Total submissions' : names[key]}
            </dt>
            <dd
              className={`mt-2 text-3xl font-black tabular-nums tracking-tight ${
                key === 'total'
                  ? 'text-amber-300 dark:text-zinc-950'
                  : 'text-zinc-950 dark:text-zinc-50'
              }`}
            >
              {data.summary[key]}
            </dd>
          </div>
        ))}
      </dl>
      <div className='rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-zinc-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-zinc-200'>
        Performance measures engagement on this directory, not app usage,
        signups, or revenue. Views are recorded totals, not unique visitors.
        Outbound clicks cover tracked website/source links from this update
        onward; older clicks are not backfilled. Rapid repeat clicks are
        suppressed.
      </div>
      {!data.submissions.length ? (
        <div className='rounded-xl border border-dashed border-black/20 p-6 text-zinc-600 dark:border-white/20 dark:text-zinc-400'>
          <p>
            {apps
              ? 'No approved apps yet.'
              : filter
                ? 'No submissions with this status.'
                : 'You haven’t submitted any tools yet.'}
          </p>
          <Link
            to='/submit'
            className='mt-3 inline-block font-bold text-amber-700 underline underline-offset-4 hover:text-amber-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300 dark:hover:text-amber-200'
          >
            Submit your first tool
          </Link>
        </div>
      ) : (
        <div className='space-y-4'>
          {data.submissions.map(submission => (
            <article
              key={submission.id}
              className='space-y-4 p-5 rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]'
            >
              <header className='flex flex-wrap items-start justify-between gap-3'>
                <div className='min-w-0'>
                  <p className='font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400'>
                    {types[submission.type]} · Submitted{' '}
                    {new Date(submission.submittedAt).toLocaleDateString()}
                  </p>
                  <h2 className='mt-1 break-words text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50'>
                    {submission.listing?.name || submission.name}
                  </h2>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold ${statusBadge[submission.status]}`}
                >
                  {names[submission.status]}
                </span>
              </header>
              {submission.listing ? (
                <>
                  <dl className='grid grid-cols-2 gap-4 sm:grid-cols-4'>
                    <div>
                      <dt className='text-sm font-medium text-zinc-600 dark:text-zinc-400'>
                        Listing views
                      </dt>
                      <dd className='mt-1 text-xl font-black tabular-nums tracking-tight text-zinc-950 dark:text-zinc-50'>
                        {submission.type === 'client' ? 'Not tracked' : submission.listing.views.toLocaleString()}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-sm font-medium text-zinc-600 dark:text-zinc-400'>
                        Outbound clicks
                      </dt>
                      <dd className='mt-1 text-xl font-black tabular-nums tracking-tight text-zinc-950 dark:text-zinc-50'>
                        {submission.listing.websiteClicks.toLocaleString()}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-sm font-medium text-zinc-600 dark:text-zinc-400'>
                        Reviews
                      </dt>
                      <dd className='mt-1 text-xl font-black tabular-nums tracking-tight text-zinc-950 dark:text-zinc-50'>
                        {submission.listing.reviewCount.toLocaleString()}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-sm font-medium text-zinc-600 dark:text-zinc-400'>
                        Average rating
                      </dt>
                      <dd className='mt-1 text-xl font-black tabular-nums tracking-tight text-zinc-950 dark:text-zinc-50'>
                        {submission.listing.averageRating === null
                          ? 'Not rated'
                          : `${submission.listing.averageRating.toFixed(1)} / 5`}
                      </dd>
                    </div>
                  </dl>
                  <Link
                    to={submission.listing.path}
                    className='inline-block text-sm font-bold text-amber-700 underline underline-offset-4 hover:text-amber-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300 dark:hover:text-amber-200'
                  >
                    View listing
                  </Link>
                </>
              ) : (
                <p className='text-sm leading-relaxed text-zinc-600 dark:text-zinc-400'>
                  {submission.status === 'pending'
                    ? 'Your submission is awaiting moderator review.'
                    : submission.status === 'rejected'
                      ? 'This submission was not approved. You can submit an updated listing for review.'
                      : submission.linkState === 'unavailable'
                        ? 'The linked listing is no longer available. Metrics cannot be shown.'
                        : 'This approval has no verified listing link, as with older approvals. Its performance data is unavailable.'}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
      <nav
        aria-label='Submission pages'
        className='flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-600 dark:text-zinc-300'
      >
        <p>
          {data.pagination.total} matching submissions · Page {page} of{' '}
          {Math.max(1, data.pagination.pages)}
        </p>
        <div className='flex gap-2'>
          <button
            className={control}
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
          >
            Previous page
          </button>
          <button
            className={control}
            disabled={page >= data.pagination.pages}
            onClick={() => onPage(page + 1)}
          >
            Next page
          </button>
        </div>
      </nav>
    </div>
  );
}


function PrivacySection() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState('');
  const [typed, setTyped] = useState('');

  async function exportData() {
    setBusy('export'); setError('');
    try {
      const res = await fetch('/api/auth/me/export', { cache: 'no-store' });
      if (!res.ok) throw new Error('Export failed. Sign in again and retry.');
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url; a.download = 'collective-ai-tools-my-data.json'; a.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : 'Export failed.'); }
    finally { setBusy(''); }
  }

  async function deleteAccount() {
    setBusy('delete'); setError('');
    try {
      const res = await fetch('/api/auth/me', {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, confirm: typed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Delete failed.');
      localStorage.removeItem('ct-auth-hint');
      await logout().catch(() => {});
      navigate('/', { replace: true });
    } catch (e) { setError(e instanceof Error ? e.message : 'Delete failed.'); setBusy(''); }
  }

  return (
    <section aria-label='Privacy and data' className='space-y-4 rounded-xl border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-[#14120e]'>
      <h2 className='text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50'>Privacy &amp; your data</h2>
      <p className='text-sm leading-relaxed text-zinc-600 dark:text-zinc-400'>
        Download everything we hold about your account — profile, submissions, votes,
        favorites, reviews, collections, and prompts — as JSON. Or delete your account:
        votes, favorites, reviews, collections, and prompts are erased; published listings
        stay in the index anonymized. See our <Link className='font-bold underline' to='/privacy'>Privacy Policy</Link>.
      </p>
      {error && <p role='alert' className='rounded-md border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-700 dark:border-red-400/40 dark:bg-red-400/10 dark:text-red-300'>{error}</p>}
      <div className='flex flex-wrap gap-3'>
        <button className={control} disabled={busy !== ''} onClick={exportData}>
          {busy === 'export' ? 'Preparing…' : 'Export my data'}
        </button>
        <button className='rounded-md border border-red-300 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-400/40 dark:text-red-300 dark:hover:bg-red-400/10'
          disabled={busy !== ''} onClick={() => setConfirming(true)}>
          Delete account
        </button>
      </div>
      {confirming && (
        <div role='dialog' aria-modal='true' aria-label='Confirm account deletion'
          className='space-y-3 rounded-xl border border-red-300 bg-red-50 p-4 dark:border-red-400/40 dark:bg-red-400/10'>
          <p className='font-bold text-red-800 dark:text-red-200'>This cannot be undone.</p>
          <label className='block text-sm font-bold text-zinc-700 dark:text-zinc-200'>
            Password (password accounts)
            <input type='password' autoComplete='current-password' value={password}
              onChange={e => setPassword(e.target.value)}
              className='mt-1 block w-full rounded-md border border-black/15 bg-white px-3 py-2.5 dark:border-white/15 dark:bg-[#14120e]' />
          </label>
          <label className='block text-sm font-bold text-zinc-700 dark:text-zinc-200'>
            Or type DELETE (Google/GitHub accounts)
            <input value={typed} onChange={e => setTyped(e.target.value)} placeholder='DELETE'
              className='mt-1 block w-full rounded-md border border-black/15 bg-white px-3 py-2.5 dark:border-white/15 dark:bg-[#14120e]' />
          </label>
          <div className='flex flex-wrap gap-3'>
            <button disabled={busy !== '' || (!password && typed !== 'DELETE')} onClick={deleteAccount}
              className='rounded-md bg-red-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50'>
              {busy === 'delete' ? 'Deleting…' : 'Permanently delete'}
            </button>
            <button className={control} disabled={busy !== ''} onClick={() => setConfirming(false)}>Cancel</button>
          </div>
        </div>
      )}
    </section>
  );
}
