import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toolPath } from '@/lib/toolDetails';
import { usePublicData } from '@/context/PublicDataContext';
import { fetchLeaderboard, LEADERBOARD_ENDPOINT, type RankedTool } from '@/lib/leaderboard';
import { useLocale } from '@/lib/i18n';
// @ts-ignore shared plain-JS module
import { translateCategory } from '../../../ssr/i18n.mjs';

type Result = { state: 'loading' } | { state: 'error' } | { state: 'ready'; tools: RankedTool[] };
type Look = 'center' | 'left' | 'right';

const CAT = '/mascot/cat.svg';
const TOP_COUNT = 5;
const BLINK_EVERY_MS = 4200;
const LOOK_EVERY_MS = 3400;
const HI_MS = 2600;
const LOOKS: Look[] = ['center', 'left', 'center', 'right'];

function reducedMotion() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Calm mascot, no board: the cat sits on its own (eyes blink/look,
 * tail tip wags, "Hi!" on load/hover/poke — no giggling, no shaking)
 * and the live top 5 lives in a clean, separate leaderboard card
 * below it. Nothing is held, nothing overlays the cat.
 */
export function MascotLeaderboard({ inSheet = false }: { inSheet?: boolean }) {
  const { locale, t } = useLocale();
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
    <section aria-labelledby={inSheet ? undefined : 'mascot-leaderboard-title'} className={cn('ml w-full', inSheet ? 'mx-auto max-w-[360px]' : 'hidden lg:block')}>
      <div className={cn('ml-figure', blinking && 'is-blink', `is-look-${look}`)}>
        <div aria-hidden="true" className="ml-backdrop" />
        <div className="ml-stack">
          <img
            src={CAT}
            alt="Collective AI cat mascot"
            width={477}
            height={480}
            className="ml-layer"
          />
          <div aria-hidden="true" className="ml-tail" />
          <div aria-hidden="true" className="ml-eyes-look" />
          <div aria-hidden="true" className="ml-eyelid ml-eyelid-left" />
          <div aria-hidden="true" className="ml-eyelid ml-eyelid-right" />
          <button
            type="button"
            aria-label="Say hi to the mascot"
            onClick={sayHi}
            onMouseEnter={sayHi}
            className="ml-poke"
          />
        </div>
        {hi && (
          <Link to="/leaderboard" className="ml-say ml-hi">
            Hi! <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>

      <div className="ml-card">
        <div className="ml-card-head">
          <h2 id={inSheet ? undefined : 'mascot-leaderboard-title'} className="ml-card-title">
            <Trophy aria-hidden="true" className="h-4 w-4 text-amber-500" />
            {t('topVoted')}
          </h2>
        </div>
        {result.state === 'loading' && (
          <div className="ml-shimmer" role="status" aria-label={t('loadingTopTools')}>
            <p className="ml-empty">{t('loadingTopTools')}</p>
          </div>
        )}
        {result.state !== 'loading' && top.length === 0 && (
          <p className="ml-empty">{t('leaderboardNapping')}</p>
        )}
        {top.length > 0 && (
          <>
          <ol className="ml-list">
            {top.map((tool, index) => (
              <li key={tool._id} className="ml-row" style={{ '--i': index } as CSSProperties}>
                <Link to={toolPath(tool._id)} className={cn('ml-link', index === 0 && 'is-first')}>
                  <span aria-hidden="true" className="ml-rank">{index + 1}</span>
                  <span className="ml-name">{tool.name}</span>
                  {tool.categories?.[0]?.name && <span className="ml-tag">{translateCategory(locale, tool.categories[0].name)}</span>}
                </Link>
              </li>
            ))}
          </ol>
          <Link to="/leaderboard" className="ml-card-more">
            {t('seeFullLeaderboard')} <span aria-hidden="true">→</span>
          </Link>
          </>
        )}
      </div>
    </section>
  );
}
