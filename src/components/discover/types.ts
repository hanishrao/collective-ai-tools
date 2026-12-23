export type DiscoverType = 'tool' | 'mcp' | 'prompt' | 'skill' | 'repo' | 'model' | 'dataset';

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
}

export type GroupStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error';

export interface DiscoverGroup {
  type: DiscoverType;
  label: string;
  seeAllHref: string;
  items: DiscoverItem[];
  status: GroupStatus;
}
