import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { animate, createTimeline } from 'animejs';
import { cn } from '@/lib/utils';
import { toolPath } from '@/lib/toolDetails';
import { usePublicData } from '@/context/PublicDataContext';
import { fetchLeaderboard, LEADERBOARD_ENDPOINT, type RankedTool } from '@/lib/leaderboard';
import { CodeCatMascot } from './CodeCatMascot';

type Result = { state: 'loading' } | { state: 'error' } | { state: 'ready'; tools: RankedTool[] };
type Phase = 'waiting' | 'still' | 'intro' | 'loop';
type Pose = 'giggle' | 'wave' | 'tilt' | 'sleep';

const INTRO_MS = 1600;
const TOP_COUNT = 5;
const POSE_MS: Record<Pose, number> = { giggle: 1400, wave: 1200, tilt: 900, sleep: 0 };
const SLEEP_AFTER_MS = 45000;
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
  const [pose, setPose] = useState<Pose | null>(null);
  const [line, setLine] = useState(0);
  const lastPoke = useRef(0);
  const section = useRef<HTMLElement>(null);
  const poseTimer = useRef<number | undefined>(undefined);
  const posing = useRef(false);
  const introTimer = useRef<number | undefined>(undefined);
  const animated = phase === 'intro' || phase === 'loop';

  useEffect(() => {
    const controller = new AbortController();
    fetchLeaderboard(controller.signal)
      .then(tools => {
        if (!controller.signal.aborted) setResult({ state: 'ready', tools });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ state: 'error' });
      });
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
      setPhase('intro');
      introTimer.current = window.setTimeout(() => setPhase('loop'), INTRO_MS);
    }, { threshold: 0.2 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [inSheet]);

  const part = useCallback((name: string) => section.current?.querySelector(`[data-part="${name}"]`), []);

  // Intro: cat picks the board up (whole unit rises, rows stagger in), once.
  useEffect(() => {
    if (phase !== 'intro') return;
    const unit = section.current?.querySelector('.ml-unit');
    if (!unit) return;
    const tl = createTimeline({ defaults: { ease: 'outCubic' } });
    tl.add(unit, { translateY: [46, 0], rotate: [2.5, 0], duration: 900, ease: 'outBack(1.4)' }, 0)
      .add(part('headGroup') as Element, { rotate: [5, 0], duration: 700 }, 150)
      .add(part('pawR') as Element, { rotate: [-14, 0], duration: 600 }, 300);
    return () => { tl.cancel(); };
  }, [phase, part]);

  // Idle life: breathing, ear twitches, tail sway, blinking. Board+data sit
  // in the same wrapper and are never transformed on their own.
  useEffect(() => {
    if (phase !== 'loop') return;
    const anims = [
      animate(part('headGroup') as Element, { translateY: [0, -3], duration: 1600, alternate: true, loop: true, ease: 'inOutSine' }),
      animate(part('tail') as Element, { rotate: [-3, 4], duration: 1400, alternate: true, loop: true, ease: 'inOutSine' }),
      animate(part('earL') as Element, { rotate: [0, -6, 0], duration: 420, delay: 2600, loop: true, loopDelay: 3400, ease: 'inOutQuad' }),
      animate(part('earR') as Element, { rotate: [0, 6, 0], duration: 420, delay: 4300, loop: true, loopDelay: 3900, ease: 'inOutQuad' }),
      animate(part('eyes') as Element, { scaleY: [1, 0.08, 1], duration: 240, delay: 3000, loop: true, loopDelay: 5200, ease: 'inOutQuad' }),
    ];
    return () => anims.forEach(a => a.cancel());
  }, [phase, part]);

  const runPose = useCallback((next: Pose) => {
    const unit = section.current?.querySelector('.ml-unit');
    if (!unit) return;
    if (next === 'giggle') {
      // Whole unit (cat + board + data) giggles together: zero desync.
      const tl = createTimeline();
      tl.add(unit, { rotate: [0, -1.6, 1.4, -0.7, 0], translateY: [0, -5, 0, -2, 0], duration: 700, ease: 'inOutQuad' }, 0)
        .add(part('headGroup') as Element, { rotate: [0, -4, 3, 0], duration: 700, ease: 'inOutQuad' }, 0)
        .add(part('eyes') as Element, { scaleY: [1, 0.15, 1], duration: 700, ease: 'inOutQuad' }, 0);
    } else if (next === 'wave') {
      animate(part('pawR') as Element, { rotate: [0, -24, -8, -24, 0], duration: 1100, ease: 'inOutQuad' });
      animate(part('headGroup') as Element, { rotate: [0, 2.5, 0], duration: 1100, ease: 'inOutQuad' });
    } else if (next === 'tilt') {
      // Hover: head tilt + shades drop over the eyes, then back up.
      const tl = createTimeline();
      tl.add(part('headGroup') as Element, { rotate: [0, 3, 0], duration: 900, ease: 'inOutQuad' }, 0)
        .add(part('shades') as Element, { translateY: [0, 34, 34, 0], duration: 900, ease: 'inOutQuad' }, 0);
    }
  }, [part]);

  const startPose = useCallback((next: Pose, interrupt = false) => {
    if (phase === 'intro' || (posing.current && !interrupt)) return;
    window.clearTimeout(poseTimer.current);
    posing.current = true;
    setPose(next);
    if (animated) runPose(next);
    if (next === 'sleep') return;
    poseTimer.current = window.setTimeout(() => {
      posing.current = false;
      setPose(null);
    }, POSE_MS[next]);
  }, [phase, animated, runPose]);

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
    const sleep = window.setInterval(() => {
      if (!document.hidden && !posing.current && Date.now() - lastPoke.current > SLEEP_AFTER_MS) startPose('sleep');
    }, 5000);
    return () => window.clearInterval(sleep);
  }, [phase, startPose]);

  // Sleep: eyes shut, slow breathing. Wake restores.
  useEffect(() => {
    if (pose !== 'sleep' || !animated) return;
    const eyes = animate(part('eyes') as Element, { scaleY: 0.08, duration: 400, ease: 'outQuad' });
    const breathe = animate(part('headGroup') as Element, { scaleY: [1, 1.015], duration: 1600, alternate: true, loop: true, ease: 'inOutSine' });
    return () => {
      eyes.cancel();
      breathe.cancel();
      animate(part('eyes') as Element, { scaleY: 1, duration: 200 });
      animate(part('headGroup') as Element, { scaleY: 1, duration: 200 });
    };
  }, [pose, animated, part]);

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

  return (
    <section ref={section} aria-labelledby={inSheet ? undefined : 'mascot-leaderboard-title'} className={cn('ml w-full', inSheet ? 'mx-auto max-w-[360px]' : 'hidden lg:-mt-12 lg:-mb-8 lg:block')}>
      <h2 id={inSheet ? undefined : 'mascot-leaderboard-title'} className="sr-only">Top voted tools</h2>
      <div className={cn('ml-figure', pose && `is-${pose}`, phase === 'still' && 'is-still', phase === 'intro' && 'is-intro')}>
        <div aria-hidden="true" className="ml-backdrop" />
        <div className="ml-unit">
          <div className="ml-stack">
            <CodeCatMascot />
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
