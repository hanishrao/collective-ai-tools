import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { DiscoverCard } from './DiscoverCard';
import { adaptHuggingFace, adaptTool } from './sources';
import type { DiscoverItem } from './types';
import { fetchHuggingFaceTrending } from '@/lib/huggingFaceTrending';
import { fetchLeaderboard } from '@/lib/leaderboard';

interface Category { _id: string; name: string; slug: string }

function SectionShell({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="min-w-0">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 className="text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">{title}</h2>
        <Link to={href} className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-amber-700 hover:text-amber-800 dark:text-amber-300">
          See all <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="overflow-hidden rounded-xl border border-black/10 bg-white dark:border-white/10 dark:bg-[#14120e]">{children}</div>
    </section>
  );
}

function Rows({ items }: { items: DiscoverItem[] }) {
  if (!items.length) return <p className="px-4 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">Loading…</p>;
  return (
    <>
      {items.slice(0, 5).map((item, index) => (
        <DiscoverCard key={`${item.type}-${item.id}`} item={item} rank={index + 1} showType />
      ))}
    </>
  );
}

/** Below-feed discovery sections, lazy-loaded when scrolled near. */
export function DiscoverSections() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [models, setModels] = useState<DiscoverItem[]>([]);
  const [datasets, setDatasets] = useState<DiscoverItem[]>([]);
  const [leaders, setLeaders] = useState<DiscoverItem[]>([]);
  const [free, setFree] = useState<DiscoverItem[]>([]);

  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: '900px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    const controller = new AbortController();
    const { signal } = controller;
    fetch('/api/filters', { signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => setCategories((j.categories ?? []).slice(0, 18)))
      .catch(() => undefined);
    fetchHuggingFaceTrending('models', signal)
      .then((p) => setModels(p.items.slice(0, 5).map((i) => adaptHuggingFace(i, 'models'))))
      .catch(() => undefined);
    fetchHuggingFaceTrending('datasets', signal)
      .then((p) => setDatasets(p.items.slice(0, 5).map((i) => adaptHuggingFace(i, 'datasets'))))
      .catch(() => undefined);
    fetchLeaderboard(signal)
      .then((rows) =>
        setLeaders(
          rows.slice(0, 5).map((tool) =>
            adaptTool({
              _id: tool._id,
              name: tool.name,
              description: tool.description,
              url: tool.url ?? tool.website ?? '',
              website: tool.website,
              tags: [],
              categories: tool.categories?.map((c) => ({ ...c, slug: c.name.toLowerCase() })),
              pricing: tool.pricing?.map((p) => ({ _id: p._id ?? p.name, name: p.name, slug: p.slug ?? p.name.toLowerCase() })),
              logoUrl: tool.logoUrl,
            }),
          ),
        ),
      )
      .catch(() => undefined);
    fetch('/api/ai-tools?limit=5&page=1&sort=popular&pricing=free', { signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => setFree((j.data ?? []).map(adaptTool)))
      .catch(() => undefined);
    return () => controller.abort();
  }, [near]);

  return (
    <div ref={rootRef} className="mt-14 space-y-12">
      <section aria-labelledby="browse-categories">
        <h2 id="browse-categories" className="text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">Browse categories</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {(categories.length ? categories : []).map((category) => (
            <Link
              key={category._id}
              to={`/tools?category=${encodeURIComponent(category.name)}`}
              className="rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-sm font-semibold text-zinc-700 transition-colors hover:border-amber-500 hover:text-zinc-950 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-200 dark:hover:border-amber-400 dark:hover:text-zinc-50"
            >
              {category.name}
            </Link>
          ))}
          {!categories.length && <p className="text-sm text-zinc-500 dark:text-zinc-400">Loading categories…</p>}
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <SectionShell title="Trending models" href="/trending?tab=models"><Rows items={models} /></SectionShell>
        <SectionShell title="Trending datasets" href="/trending?tab=datasets"><Rows items={datasets} /></SectionShell>
        <SectionShell title="Leaderboard top 5" href="/leaderboard"><Rows items={leaders} /></SectionShell>
        <SectionShell title="Free & open source" href="/tools?pricing=free"><Rows items={free} /></SectionShell>
      </div>
    </div>
  );
}
