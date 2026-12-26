export type DiscoverType = 'tool' | 'mcp' | 'prompt' | 'skill' | 'repo' | 'model' | 'dataset';

/** Full prompt payload carried via router state so /prompts opens instantly. */
export interface PromptPayload {
  _id: string;
  title: string;
  description?: string;
  content: string;
  tags: string[];
  source: string;
  rating: number;
  createdAt?: string;
  userId?: { _id: string; name: string };
}

export interface DiscoverItem {
  id: string;
  type: DiscoverType;
  title: string;
  subtitle: string;
  tags: string[];
  href: string;
  external: boolean;
  meta?: string;
  verified?: boolean;
  pricing?: string;
  category?: string;
  logoUrl?: string;
  externalUrl?: string;
  stars?: number;
  createdAt?: string;
  prompt?: PromptPayload;
}

export type GroupStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error';

export interface DiscoverGroup {
  type: DiscoverType;
  label: string;
  seeAllHref: string;
  items: DiscoverItem[];
  status: GroupStatus;
}
