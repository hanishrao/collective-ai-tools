import { useState } from 'react';
import {
  badgeAlt,
  badgeHtml,
  badgeMarkdown,
  badgeV2Path,
  widgetHtml,
  widgetPath,
  type BadgeKind,
  type BadgeTheme,
} from '@/lib/badge';

const toggle =
  'rounded-md border px-3 py-1.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-amber-500';
const active = 'border-zinc-950 bg-zinc-950 text-amber-300 dark:border-amber-400 dark:bg-amber-400 dark:text-zinc-950';
const idle = 'border-black/15 bg-white text-zinc-700 hover:border-amber-500 dark:border-white/15 dark:bg-[#14120e] dark:text-zinc-200';

export function BadgeEmbed({ kind, id, name }: { kind: BadgeKind; id: string; name?: string }) {
  const [theme, setTheme] = useState<BadgeTheme>('dark');
  const [format, setFormat] = useState<'html' | 'markdown'>('html');
  const [message, setMessage] = useState('');
  const snippet = format === 'html' ? badgeHtml(kind, id, theme) : badgeMarkdown(kind, id, theme);
  return (
    <div className='space-y-3'>
      <div className={`flex justify-center rounded-lg p-4 ${theme === 'dark' ? 'bg-zinc-950' : 'bg-amber-50'}`}>
        <img src={badgeV2Path(kind, id, theme)} alt={badgeAlt(kind)} width={280} height={64} />
      </div>
      <div className='flex flex-wrap gap-2' role='group' aria-label='Badge theme'>
        {(['dark', 'light'] as const).map(t => (
          <button key={t} type='button' aria-pressed={theme === t} onClick={() => setTheme(t)} className={`${toggle} ${theme === t ? active : idle}`}>
            {t === 'dark' ? 'Dark badge' : 'Light badge'}
          </button>
        ))}
        {(['html', 'markdown'] as const).map(f => (
          <button key={f} type='button' aria-pressed={format === f} onClick={() => setFormat(f)} className={`${toggle} ${format === f ? active : idle}`}>
            {f === 'html' ? 'HTML' : 'Markdown'}
          </button>
        ))}
      </div>
      <textarea
        aria-label={`Badge ${format === 'html' ? 'HTML' : 'Markdown'}${name ? ` for ${name}` : ''}`}
        readOnly
        rows={4}
        value={snippet}
        onFocus={e => e.target.select()}
        className='w-full rounded-md border border-black/15 bg-[#fbf8ef] p-2 font-mono text-xs text-zinc-800 focus-visible:outline-2 focus-visible:outline-amber-500 dark:border-white/15 dark:bg-[#100e0a] dark:text-zinc-200'
      />
      <button
        type='button'
        className={`${toggle} ${idle}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(snippet);
            setMessage('Copied badge code.');
          } catch {
            setMessage('Select and copy the code above.');
          }
        }}
      >
        Copy badge code
      </button>
      <p role='status' className='text-sm text-zinc-600 dark:text-zinc-400'>{message}</p>
    </div>
  );
}

export function WidgetEmbed() {
  const [theme, setTheme] = useState<BadgeTheme>('dark');
  const [message, setMessage] = useState('');
  const snippet = widgetHtml(theme);
  return (
    <div className='space-y-3'>
      <iframe src={widgetPath(theme)} title='Top tools widget preview' width={360} height={330} loading='lazy' className='max-w-full rounded-lg border-0' />
      <div className='flex gap-2' role='group' aria-label='Widget theme'>
        {(['dark', 'light'] as const).map(t => (
          <button key={t} type='button' aria-pressed={theme === t} onClick={() => setTheme(t)} className={`${toggle} ${theme === t ? active : idle}`}>
            {t === 'dark' ? 'Dark widget' : 'Light widget'}
          </button>
        ))}
      </div>
      <textarea aria-label='Widget HTML' readOnly rows={3} value={snippet} onFocus={e => e.target.select()} className='w-full rounded-md border border-black/15 bg-[#fbf8ef] p-2 font-mono text-xs dark:border-white/15 dark:bg-[#100e0a]' />
      <button
        type='button'
        className={`${toggle} ${idle}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(snippet);
            setMessage('Copied widget code.');
          } catch {
            setMessage('Select and copy the code above.');
          }
        }}
      >
        Copy widget code
      </button>
      <p role='status' className='text-sm text-zinc-600 dark:text-zinc-400'>{message}</p>
    </div>
  );
}
