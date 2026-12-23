import { memo } from 'react';
import { MASCOT_PALETTE, MASCOT_RUNS, type MascotPart } from './mascotTrace';

/**
 * The approved black pixel tech cat, pixel-traced into SVG rects (see
 * mascotTrace.ts) — same art, now code. Parts are named groups so Anime.js
 * can move ears/eyes/shades/paws/tail independently. The leaderboard board
 * is a vector rect in the same SVG; live top-5 data overlays it inside the
 * same transformed wrapper in MascotLeaderboard, so board and data can
 * never desync.
 */
const BLOCK = 3;

function Part({ name }: { name: MascotPart }) {
  return (
    <g data-part={name} className={`ml-part ml-part-${name}`}>
      {MASCOT_RUNS[name].map(([x, y, w, c], i) => (
        <rect key={i} x={x} y={y} width={w} height={BLOCK} fill={MASCOT_PALETTE[c]} />
      ))}
    </g>
  );
}

export const CodeCatMascot = memo(function CodeCatMascot() {
  return (
    <svg
      viewBox="0 0 420 420"
      role="img"
      aria-label="Collective AI cat mascot holding the leaderboard"
      className="ml-cat"
      shapeRendering="crispEdges"
    >
      <Part name="tail" />
      <Part name="body" />
      <g data-part="headGroup" className="ml-part ml-part-headGroup">
        <Part name="earL" />
        <Part name="earR" />
        <Part name="head" />
        <Part name="eyes" />
        <Part name="shades" />
        <Part name="collar" />
      </g>
      {/* Vector board: interior matches the traced board border the cat holds. */}
      <g data-part="board" className="ml-part ml-part-board">
        <rect x="98" y="262" width="200" height="120" rx="14" className="ml-board-bg" />
        <rect x="98" y="262" width="200" height="120" rx="14" fill="none" className="ml-board-edge" />
      </g>
      <Part name="pawL" />
      <Part name="pawR" />
    </svg>
  );
});
