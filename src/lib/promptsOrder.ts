/**
 * Default Prompts Library ordering: Fabric prompts first, everything else
 * after, stable within each group (existing API sort — rating — is kept).
 * Applied only in the default view; search/filter results keep API order.
 */
export function fabricFirst<T extends { source?: string }>(prompts: T[]): T[] {
  const fabric = prompts.filter((p) => p.source === 'fabric');
  if (fabric.length === 0) return prompts;
  return [...fabric, ...prompts.filter((p) => p.source !== 'fabric')];
}
