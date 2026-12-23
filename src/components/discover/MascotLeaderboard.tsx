import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { toolPath } from '@/lib/toolDetails';
import { usePublicData } from '@/context/PublicDataContext';
import { fetchLeaderboard, LEADERBOARD_ENDPOINT, type RankedTool } from '@/lib/leaderboard';

type Result = { state: 'loading' } | { state: 'error' } | { state: 'ready'; tools: RankedTool[] };
type Look = 'center' | 'left' | 'right';

const POSTER = '/mascot/poster.webp';
const TOP_COUNT = 5;
const BLINK_EVERY_MS = 4200;
const LOOK_EVERY_MS = 3400;
const HI_MS = 2600;
const LOOKS: Look[] = ['center', 'left', 'center', 'right'];

function reducedMotion() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Calm mascot: no giggling, no shaking — ever. The cat, black board and
 * listing data are perfectly still. Only the eyes move (blink + look
 * left/right), the tail tip wags, and the cat says "Hi!" on load,
 * hover and poke.
 */
export function MascotLeaderboard({ inSheet = false }: { inSheet?: boolean }) {
  const initial = usePublicData<{ data: RankedTool[] }>(LEADERBOARD_ENDPOINT);
  const [result, setResult] = useState<Result>(initial ? { state: 'ready', tools: initial.data } : { state: 'loading' });
  const [blinking, setBlinking] = useState(false);
  const [look, setLook] = useState<Look>('center');
  const [hi, setHi] = useState(true);
  const hiTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const controller = new AbortController();
    fetchLeaderboard(controller.signal)
      .then(tools => {
        if (!controller.signal.aborted) setResult({ state: 'ready', tools });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ state: 'error' });
      });
    return () => controller.abort();
  }, []);

  const sayHi = () => {
    setHi(true);
    window.clearTimeout(hiTimer.current);
    hiTimer.current = window.setTimeout(() => setHi(false), HI_MS);
  };

  useEffect(() => {
    sayHi();
    if (reducedMotion()) return () => window.clearTimeout(hiTimer.current);
    let step = 0;
    const blink = window.setInterval(() => {
      if (document.hidden) return;
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), 200);
    }, BLINK_EVERY_MS);
    const lookTimer = window.setInterval(() => {
      if (document.hidden) return;
      step = (step + 1) % LOOKS.length;
      setLook(LOOKS[step]);
    }, LOOK_EVERY_MS);
    return () => {
      window.clearInterval(blink);
      window.clearInterval(lookTimer);
      window.clearTimeout(hiTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const top = result.state === 'ready' ? result.tools.slice(0, TOP_COUNT) : [];

  return (
    <section aria-labelledby={inSheet ? undefined : 'mascot-leaderboard-title'} className={cn('ml w-full', inSheet ? 'mx-auto max-w-[360px]' : 'hidden lg:-mt-12 lg:-mb-8 lg:block')}>
      <h2 id={inSheet ? undefined : 'mascot-leaderboard-title'} className="sr-only">Top voted tools</h2>
      <div className={cn('ml-figure', blinking && 'is-blink', `is-look-${look}`)}>
        <div aria-hidden="true" className="ml-backdrop" />
        {/* Perfectly still unit: cat, black board and top-5 data never
            transform. Only the eye band and tail tip overlays move. */}
        <div className="ml-unit">
          <div className="ml-stack">
            <img
              src={POSTER}
              alt="Collective AI cat mascot holding the leaderboard"
              width={420}
              height={420}
              className="ml-layer"
            />
            <div aria-hidden="true" className="ml-tail" />
            <div aria-hidden="true" className="ml-eyes-look" />
            <div aria-hidden="true" className="ml-eyes" />
            <button
              type="button"
              aria-label="Say hi to the mascot"
              onClick={sayHi}
              onMouseEnter={sayHi}
              className="ml-poke"
            />
            {result.state === 'loading' && (
              <div className="ml-board ml-shimmer" role="status" aria-label="Loading top tools">
                <p className="ml-empty">Loading top tools…</p>
              </div>
            )}
            {result.state !== 'loading' && top.length === 0 && (
              <p className="ml-board ml-empty">Leaderboard is napping, check back soon.</p>
            )}
            {top.length > 0 && (
              <ol className="ml-board">
                {top.map((tool, index) => (
                  <li key={tool._id} className="ml-row" style={{ '--i': index } as CSSProperties}>
                    <Link to={toolPath(tool._id)} className={cn('ml-link', index === 0 && 'is-first')}>
                      <span aria-hidden="true" className="ml-rank">{index + 1}</span>
                      <span className="ml-name">{tool.name}</span>
                      {tool.categories?.[0]?.name && <span className="ml-tag">{tool.categories[0].name}</span>}
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
        {hi && (
          <Link to="/leaderboard" className="ml-say ml-hi">
            Hi! <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
    </section>
  );
}
