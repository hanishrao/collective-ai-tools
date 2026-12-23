export function DiscoverHero() {
  return (
    <header className="relative">
      <p className="pixel-label inline-flex items-center gap-2 rounded-[3px] bg-zinc-950 px-2.5 py-1 text-[11px] font-black text-amber-300 dark:bg-amber-400 dark:text-zinc-950">
        <span aria-hidden="true" className="h-1.5 w-1.5 bg-amber-400 dark:bg-zinc-950" />
        Open index · Pricing checked · No pay-to-rank
      </p>
      <h1 className="mt-5 text-4xl font-black leading-[1.02] tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-6xl lg:text-[3.4rem] xl:text-6xl">
        Find AI tools
        <span className="block">actually worth <span className="bg-amber-400 px-1.5 text-zinc-950 shadow-[3px_3px_0_#17130a] dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]">using.</span></span>
      </h1>
      <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-lg">
        Collective AI Tools is the open index of AI tools and MCP servers. Search by job, compare pricing tiers, and let your agent use the same public data.
      </p>
    </header>
  );
}
