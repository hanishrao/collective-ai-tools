import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';

interface Review {
  _id: string;
  user: { _id: string; name: string } | null;
  rating: number;
  comment: string;
  createdAt: string;
}
interface ReviewResponse {
  reviews: Review[];
  count: number;
  average: number | null;
  page: number;
  totalPages: number;
}
interface ReviewProps {
  targetId: string;
  targetType: 'mcp' | 'tool' | 'client';
}

function Reviews({ targetId, targetType }: ReviewProps) {
  const { user } = useAuth();
  const [result, setResult] = useState<ReviewResponse | null>(null);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        const response = await fetch(
          `/api/reviews/${targetId}?type=${targetType}&page=${page}`,
          { signal: controller.signal }
        );
        if (!response.ok)
          throw new Error('Could not load reviews. Please try again.');
        const data = await response.json();
        if (!controller.signal.aborted) setResult(data);
      } catch (error) {
        if (!controller.signal.aborted)
          setLoadError(
            error instanceof Error ? error.message : 'Could not load reviews.'
          );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [targetId, targetType, page, refresh]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!rating || submitting) return;
    setSubmitting(true);
    setSubmitError('');
    setSaved(false);
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetId, targetType, rating, comment }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          data.error || 'Could not save your review. Please try again.'
        );
      }
      setSaved(true);
      setRating(0);
      setComment('');
      setPage(1);
      setRefresh(value => value + 1);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Could not save your review.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className='space-y-5'>
      <h2 className='flex items-center gap-2 text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50'>
        <span aria-hidden='true' className='h-5 w-1 rounded-full bg-amber-400' />
        Reviews & ratings
      </h2>
      {result && !loadError && (
        <p className='flex items-center gap-1.5 font-mono text-sm font-semibold text-zinc-600 dark:text-zinc-300'>
          <Star aria-hidden='true' className='h-4 w-4 fill-amber-400 text-amber-500' />
          {result.count
            ? `${result.average?.toFixed(1)} out of 5 · ${result.count} ${result.count === 1 ? 'review' : 'reviews'}`
            : 'No ratings yet'}
        </p>
      )}
      {user ? (
        <form
          onSubmit={submit}
          className='space-y-4 rounded-lg border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-[#14120e]'
        >
          <fieldset disabled={submitting}>
            <legend className='mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400'>Your rating</legend>
            <div className='flex gap-2'>
              {[1, 2, 3, 4, 5].map(value => (
                <button
                  key={value}
                  type='button'
                  aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
                  aria-pressed={rating === value}
                  onClick={() => setRating(value)}
                  className='rounded-md p-1 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
                >
                  <Star
                    className={`h-6 w-6 ${value <= rating ? 'fill-amber-400 text-amber-500' : 'text-zinc-300 dark:text-zinc-600'}`}
                  />
                </button>
              ))}
            </div>
          </fieldset>
          <label className='block text-sm font-semibold text-zinc-800 dark:text-zinc-200'>
            Your experience
            <textarea
              value={comment}
              onChange={event => setComment(event.target.value)}
              maxLength={3000}
              disabled={submitting}
              rows={3}
              placeholder='What did you use it for? What worked, and what did not?'
              className='mt-2 w-full rounded-md border border-black/15 bg-white p-3 font-normal text-zinc-900 placeholder:text-zinc-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-white/15 dark:bg-[#100e0a] dark:text-zinc-100 dark:placeholder:text-zinc-500'
            />
          </label>
          <p className='text-xs text-zinc-600 dark:text-zinc-400'>
            One review per account. Saving again updates your previous review.
          </p>
          <Button
            type='submit'
            disabled={submitting || !rating}
            className='font-bold shadow-[3px_3px_0_rgb(23_19_10/0.9)] dark:shadow-[3px_3px_0_rgb(255_176_32/0.35)]'
          >
            {submitting ? 'Saving…' : 'Save review'}
          </Button>
          {submitError && (
            <p role='alert' className='text-sm text-red-600'>
              {submitError}
            </p>
          )}
          {saved && (
            <p
              role='status'
              className='text-sm font-semibold text-emerald-700 dark:text-emerald-400'
            >
              Your review has been saved.
            </p>
          )}
        </form>
      ) : (
        <p className='rounded-lg border border-amber-500/40 bg-amber-50 p-4 text-sm text-zinc-700 dark:bg-amber-400/5 dark:text-zinc-300'>
          <Link
            to='/login'
            className='font-semibold text-amber-700 underline decoration-amber-500/60 underline-offset-2 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200'
          >
            Sign in
          </Link>{' '}
          to leave a review.
        </p>
      )}
      {loading ? (
        <p role='status' className='text-zinc-600 dark:text-zinc-400'>Loading reviews…</p>
      ) : loadError ? (
        <div>
          <p role='alert' className='mb-2 text-red-600'>
            {loadError}
          </p>
          <Button
            variant='outline'
            className='border-black/15 bg-white hover:border-amber-500 hover:bg-amber-50 dark:border-white/15 dark:bg-[#14120e] dark:hover:bg-amber-400/10'
            onClick={() => setRefresh(value => value + 1)}
          >
            Retry reviews
          </Button>
        </div>
      ) : !result?.reviews.length ? (
        <p className='text-sm text-zinc-600 dark:text-zinc-400'>
          No reviews yet. Share your experience.
        </p>
      ) : (
        <>
          {result.reviews.map(review => (
            <article
              key={review._id}
              className='space-y-2 rounded-lg border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-[#14120e]'
            >
              <div className='flex flex-wrap justify-between gap-2'>
                <h3 className='font-bold text-zinc-950 dark:text-zinc-50'>
                  {review.user?.name || 'Former member'}
                </h3>
                <span
                  aria-label={`${review.rating} out of 5 stars`}
                  className='inline-flex items-center gap-1 rounded-[3px] border border-amber-600/40 bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-black text-amber-950 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200'
                >
                  ★ {review.rating}/5
                </span>
              </div>
              <time
                dateTime={review.createdAt}
                className='block font-mono text-xs text-zinc-500 dark:text-zinc-400'
              >
                {new Date(review.createdAt).toLocaleDateString()}
              </time>
              <p className='whitespace-pre-wrap break-words text-sm text-zinc-600 dark:text-zinc-300'>
                {review.comment}
              </p>
            </article>
          ))}
          {result.totalPages > 1 && (
            <div className='flex items-center gap-3'>
              <Button
                variant='outline'
                className='border-black/15 bg-white hover:border-amber-500 hover:bg-amber-50 dark:border-white/15 dark:bg-[#14120e] dark:hover:bg-amber-400/10'
                disabled={page === 1}
                onClick={() => setPage(value => value - 1)}
              >
                Previous reviews
              </Button>
              <span className='font-mono text-sm text-zinc-600 dark:text-zinc-400'>
                Page {page} of {result.totalPages}
              </span>
              <Button
                variant='outline'
                className='border-black/15 bg-white hover:border-amber-500 hover:bg-amber-50 dark:border-white/15 dark:bg-[#14120e] dark:hover:bg-amber-400/10'
                disabled={page >= result.totalPages}
                onClick={() => setPage(value => value + 1)}
              >
                Next reviews
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function ReviewSection(props: ReviewProps) {
  const { user } = useAuth();
  return (
    <Reviews
      key={`${props.targetType}:${props.targetId}:${user?.id ?? 'guest'}`}
      {...props}
    />
  );
}
