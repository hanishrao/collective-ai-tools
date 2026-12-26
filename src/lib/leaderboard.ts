import { aiToolsEndpoint } from './api';

export const LEADERBOARD_ENDPOINT = '/api/ai-tools/leaderboard';

export interface RankedTool {
  _id: string;
  name: string;
  description: string;
  rank: number;
  categories?: { _id: string; name: string }[];
  url?: string;
  website?: string;
  logoUrl?: string;
  pricing?: { _id?: string; name: string; slug?: string }[];
}

export async function fetchLeaderboard(signal: AbortSignal): Promise<RankedTool[]> {
  const response = await fetch(aiToolsEndpoint(LEADERBOARD_ENDPOINT), { signal });
  if (!response.ok) throw new Error('Leaderboard unavailable');
  const body = await response.json();
  if (body.metric !== 'votes' || !Array.isArray(body.data)) throw new Error('Invalid leaderboard');
  return body.data;
}
