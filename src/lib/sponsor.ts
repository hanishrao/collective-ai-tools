/**
 * Sponsor slot config — single source of truth.
 * Swap these fields to run a real sponsor; leave as-is for the house promo.
 * Sponsors buy visibility only: never rank, votes, or verified status.
 */
export interface Sponsor {
  name: string;
  url: string;
  description: string;
  logoText: string;
  cta: string;
  /** true while no paying sponsor occupies the slot */
  house: boolean;
}

export const SPONSOR: Sponsor = {
  name: 'Your tool here',
  url: 'mailto:hello@collectiveai.tools?subject=Sponsor%20Collective%20AI%20Tools',
  description: 'Reach AI users + agents searching over MCP.',
  logoText: '🐱',
  cta: 'Sponsor this slot',
  house: true,
};
