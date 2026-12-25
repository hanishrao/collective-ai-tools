import type { DiscoverType } from './types';

export interface TypeAccent {
  text: string;
  dot: string;
  ring: string;
  glow: string;
  chip: string;
  bar: string;
}

const AMBER: TypeAccent = {
  text: 'text-amber-700 dark:text-amber-300',
  dot: 'bg-amber-500',
  ring: 'hover:border-amber-500/50',
  glow: 'hover:shadow-amber-500/10',
  chip: 'bg-amber-500/10 text-amber-800 dark:text-amber-200 ring-amber-500/30',
  bar: 'from-zinc-950 to-zinc-800 dark:from-amber-400 dark:to-amber-500',
};

export const TYPE_ACCENT: Record<DiscoverType, TypeAccent> = {
  tool: AMBER,
  mcp: AMBER,
  prompt: AMBER,
  skill: AMBER,
  repo: AMBER,
  model: AMBER,
  dataset: AMBER,
};
