import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';

export function monogram(title: string): string {
  const [first = '', second] = title.match(/[\p{L}\p{N}]+/gu) ?? [];
  if (second) return (first.charAt(0) + second.charAt(0)).toUpperCase();
  return first.slice(0, 2).toUpperCase() || '?';
}

function faviconUrl(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'github.com') {
      const owner = parsed.pathname.split('/').filter(Boolean)[0];
      return owner ? `https://github.com/${encodeURIComponent(owner)}.png?size=88` : undefined;
    }
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=128`;
  } catch {
    return undefined;
  }
}

export function ListingLogo({
  title,
  logoUrl,
  url,
  className,
}: {
  title: string;
  logoUrl?: string;
  url?: string;
  className?: string;
}) {
  const candidates = useMemo(
    () => [...new Set([logoUrl, faviconUrl(url)].filter(Boolean) as string[])],
    [logoUrl, url],
  );
  const [index, setIndex] = useState(0);
  const [prevCandidates, setPrevCandidates] = useState(candidates);
  if (candidates !== prevCandidates) {
    setPrevCandidates(candidates);
    setIndex(0);
  }
  const src = candidates[index];

  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[4px] border border-black/10 bg-[#fff7e0] font-mono text-[13px] font-black tracking-tight text-[#17130a] shadow-[2px_2px_0_rgb(255_176_32/0.55)] dark:border-white/10 dark:bg-[#1c1a14] dark:text-[#ffb020]',
        className,
      )}
    >
      {src ? (
        <img
          src={src}
          alt=""
          width={44}
          height={44}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain p-1"
          onError={() => setIndex((value) => value + 1)}
        />
      ) : (
        monogram(title)
      )}
    </span>
  );
}
