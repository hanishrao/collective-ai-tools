import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { toolPath } from '@/lib/toolDetails';
import { usePublicData } from '@/context/PublicDataContext';
import { fetchLeaderboard, LEADERBOARD_ENDPOINT, type RankedTool } from '@/lib/leaderboard';

type Result = { state: 'loading' } | { state: 'error' } | { state: 'ready'; tools: RankedTool[] };
type Phase = 'waiting' | 'still' | 'intro' | 'loop';
type Pose = 'giggle' | 'wave' | 'tilt' | 'sleep';

const POSTER = '/mascot/poster.webp';
const INTRO = '/mascot/intro.webp';
const LOOP = '/mascot/loop.webp';
const SPRITE = '/mascot/sprite.webp';
const INTRO_MS = 5976;
const TOP_COUNT = 5;
const POSE_MS: Record<Pose, number> = { giggle: 1400, wave: 1200, tilt: 900, sleep: 0 };
const SLEEP_AFTER_MS = 45000;
const BLINK_EVERY_MS = 5500;
const POKE_LINES = ['Psst! Vote on the full leaderboard', 'Hehe. That tickles.', 'Pricing checked. No pay-to-rank.', 'Poke again. I dare you.', 'Top 5, fresh from the index.'];
const WAVE_EVERY_MS = 12000;

function canAnimate(anyWidth: boolean) {
  const media = (query: string) => typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  return (anyWidth || media('(min-width: 1024px)')) && !media('(prefers-reduced-motion: reduce)') && !saveData;
}

export function MascotLeaderboard({ inSheet = false }: { inSheet?: boolean }) {
  const initial = usePublicData<{ data: RankedTool[] }>(LEADERBOARD_ENDPOINT);
  const [result, setResult] = useState<Result>(initial ? { state: 'ready', tools: initial.data } : { state: 'loading' });
  const [phase, setPhase] = useState<Phase>('waiting');
  const [animationShown, setAnimationShown] = useState(false);
  const [pose, setPose] = useState<Pose | null>(null);
  const [blinking, setBlinking] = useState(false);
  const [line, setLine] = useState(0);
  const lastPoke = useRef(0);
  const section = useRef<HTMLElement>(null);
  const poseTimer = useRef<number | undefined>(undefined);
  const posing = useRef(false);
  const introTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const controller = new AbortController();
    fetchLeaderboard(controller.signal)
      .then(tools => {
        if (!controller.signal.aborted) setResult({ state: 'ready', tools });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ state: 'error' });
      });
    new Image().src = SPRITE;
    return () => {
      controller.abort();
      window.clearTimeout(poseTimer.current);
      window.clearTimeout(introTimer.current);
    };
  }, []);

  useEffect(() => {
    const element = section.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      if (!canAnimate(inSheet)) {
        setPhase('still');
        return;
      }
      new Image().src = LOOP;
      setPhase('intro');
    }, { threshold: 0.2 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [inSheet]);

  const startPose = useCallback((next: Pose, interrupt = false) => {
    if (phase === 'intro' || (posing.current && !interrupt)) return;
    window.clearTimeout(poseTimer.current);
    posing.current = true;
    setPose(next);
    if (next === 'sleep') return;
    poseTimer.current = window.setTimeout(() => {
      posing.current = false;
      setPose(null);
    }, POSE_MS[next]);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'loop' && phase !== 'still') return;
    const id = window.setInterval(() => {
      if (!document.hidden) startPose('wave');
    }, WAVE_EVERY_MS);
    return () => window.clearInterval(id);
  }, [phase, startPose]);

  useEffect(() => {
    if (phase !== 'loop' && phase !== 'still') return;
    lastPoke.current = Date.now();
    const blink = window.setInterval(() => {
      if (document.hidden || posing.current) return;
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), 200);
    }, BLINK_EVERY_MS);
    const sleep = window.setInterval(() => {
      if (!document.hidden && !posing.current && Date.now() - lastPoke.current > SLEEP_AFTER_MS) startPose('sleep');
    }, 5000);
    return () => { window.clearInterval(blink); window.clearInterval(sleep); };
  }, [phase, startPose]);

  const handleAnimationLoad = () => {
    setAnimationShown(true);
    if (phase !== 'intro') return;
    introTimer.current = window.setTimeout(() => {
      setAnimationShown(false);
      setPhase('loop');
    }, INTRO_MS);
  };

  const top = result.state === 'ready' ? result.tools.slice(0, TOP_COUNT) : [];
  const boardOpen = phase !== 'intro';

  const poke = () => {
    if (phase === 'intro') return;
    lastPoke.current = Date.now();
    setLine(current => (current + 1) % POKE_LINES.length);
    startPose('giggle', true);
  };
  const wake = () => {
    lastPoke.current = Date.now();
    if (pose === 'sleep') {
      posing.current = false;
      setPose(null);
      startPose('wave', true);
    }
  };
  const animatedSrc = phase === 'intro' ? INTRO : phase === 'loop' ? LOOP : null;

  return (
    <section ref={section} aria-labelledby={inSheet ? undefined : 'mascot-leaderboard-title'} className={cn('ml w-full', inSheet ? 'mx-auto max-w-[360px]' : 'hidden lg:-mt-12 lg:-mb-8 lg:block')}>
      <h2 id={inSheet ? undefined : 'mascot-leaderboard-title'} className="sr-only">Top voted tools</h2>
      <div className={cn('ml-figure', pose && `is-${pose}`, blinking && 'is-blink', phase === 'still' && 'is-still')}>
        <div aria-hidden="true" className="ml-backdrop" />
        {/* One transformed unit: cat image, pose sprite, board pixels and the
            top-5 data overlay all live inside .ml-unit, so a giggle/wave/tilt
            transform moves board + data together pixel-identically. Desync is
            impossible by construction — nothing board-shaped animates alone. */}
        <div className="ml-unit">
        <div className="ml-stack">
          <img
            src={POSTER}
            alt="Collective AI cat mascot holding the leaderboard"
            width={420}
            height={420}
            className={cn('ml-layer', animationShown && 'invisible')}
          />
          {animatedSrc && (
            <img
              key={animatedSrc}
              src={animatedSrc}
              alt=""
              aria-hidden="true"
              width={420}
              height={420}
              onLoad={handleAnimationLoad}
              onError={() => setPhase('still')}
              className={cn('ml-layer absolute inset-0', !animationShown && 'invisible')}
            />
          )}
          <div aria-hidden="true" className="ml-sprite" />
          <div aria-hidden="true" className="ml-eyes" />
          {pose === 'sleep' && <span aria-hidden="true" className="ml-zzz">Z z z</span>}
          <button
            type="button"
            aria-label="Poke the mascot"
            onClick={poke}
            onMouseEnter={() => { wake(); startPose('tilt'); }}
            className="ml-poke"
          />
          {boardOpen && result.state === 'loading' && <div aria-hidden="true" className="ml-board ml-shimmer" />}
          {boardOpen && result.state !== 'loading' && top.length === 0 && (
            <p className="ml-board ml-empty">Leaderboard is napping, check back soon.</p>
          )}
          {boardOpen && top.length > 0 && (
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
        {boardOpen && (
          <Link to="/leaderboard" className="ml-say">
            {pose === 'sleep' ? '…zzz. Vote anyway' : POKE_LINES[line]} <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
    </section>
  );
}
