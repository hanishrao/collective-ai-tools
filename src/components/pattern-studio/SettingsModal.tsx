import { Globe, Settings, X } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { LLM_PROVIDERS, type LLMProvider } from './types';

function ProviderGrid({
  value,
  onChange,
}: {
  value: LLMProvider;
  onChange: (provider: LLMProvider) => void;
}) {
  return (
    <div className='grid grid-cols-3 gap-2'>
      {LLM_PROVIDERS.map(p => (
        <button
          key={p}
          onClick={() => onChange(p)}
          aria-pressed={value === p}
          className={`rounded-md border py-2 text-xs capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
            value === p
              ? 'border-amber-500 bg-amber-400/15 font-black text-zinc-950 dark:text-amber-300'
              : 'border-zinc-200 bg-white text-zinc-500 hover:border-amber-500 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50'
          }`}
        >
          {p}
        </button>
      ))}
    </div>
  );
}

function CredentialFields({
  provider,
  apiKey,
  baseUrl,
  modelName,
  onApiKeyChange,
  onBaseUrlChange,
  onModelChange,
}: {
  provider: LLMProvider;
  apiKey: string;
  baseUrl: string;
  modelName: string;
  onApiKeyChange: (value: string) => void;
  onBaseUrlChange: (value: string) => void;
  onModelChange: (value: string) => void;
}) {
  const showBaseUrl = provider === 'deepseek' || provider === 'custom';

  return (
    <div className='space-y-4'>
      <div>
        <label className='mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400'>
          {provider === 'ollama' ? 'Server URL' : 'API Key'}
        </label>
        {provider === 'ollama' ? (
          <Input
            value={baseUrl}
            onChange={e => onBaseUrlChange(e.target.value)}
            className='border-zinc-200 bg-[#fbf8ef] font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus-visible:ring-amber-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50'
            placeholder='http://localhost:11434/v1'
          />
        ) : (
          <Input
            value={apiKey}
            onChange={e => onApiKeyChange(e.target.value)}
            type='password'
            className='border-zinc-200 bg-[#fbf8ef] font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus-visible:ring-amber-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50'
            placeholder='sk-...'
          />
        )}
      </div>

      {showBaseUrl && (
        <div>
          <label className='mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400'>
            Base URL
          </label>
          <Input
            value={baseUrl}
            onChange={e => onBaseUrlChange(e.target.value)}
            className='border-zinc-200 bg-[#fbf8ef] font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus-visible:ring-amber-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50'
            placeholder='https://api.deepseek.com'
          />
        </div>
      )}

      <div>
        <label className='mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400'>
          Model Name
        </label>
        <Input
          value={modelName}
          onChange={e => onModelChange(e.target.value)}
          className='border-zinc-200 bg-[#fbf8ef] font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus-visible:ring-amber-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50'
          placeholder='gpt-4o'
        />
      </div>
    </div>
  );
}

export function SettingsModal({
  open,
  provider,
  apiKey,
  baseUrl,
  modelName,
  onProviderChange,
  onApiKeyChange,
  onBaseUrlChange,
  onModelChange,
  onSave,
  onClose,
}: {
  open: boolean;
  provider: LLMProvider;
  apiKey: string;
  baseUrl: string;
  modelName: string;
  onProviderChange: (provider: LLMProvider) => void;
  onApiKeyChange: (value: string) => void;
  onBaseUrlChange: (value: string) => void;
  onModelChange: (value: string) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-xs'>
      <div role='dialog' aria-modal='true' aria-label='API Settings' className='max-w-md w-full rounded-xl border border-zinc-200 bg-white p-6 text-zinc-950 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50'>
        <div className='flex items-center justify-between mb-6'>
          <h2 className='flex items-center gap-2 text-lg font-black tracking-tight'>
            <Settings aria-hidden='true' className='h-4 w-4 text-amber-500' /> API Settings
          </h2>
          <button
            type='button'
            onClick={onClose}
            aria-label='Close settings'
            className='rounded-md p-1 text-zinc-500 transition-colors hover:bg-amber-400/15 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
          >
            <X aria-hidden='true' className='h-5 w-5' />
          </button>
        </div>

        <div className='space-y-6'>
          <div className='rounded-lg border border-amber-500/40 bg-amber-400/10 p-3 text-[10px] leading-relaxed text-zinc-700 dark:text-zinc-300'>
            Keys are stored in your browser&rsquo;s LocalStorage and are never
            sent to our servers.
          </div>

          <div>
            <label className='mb-2 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400'>
              Provider
            </label>
            <ProviderGrid value={provider} onChange={onProviderChange} />
          </div>

          {provider === 'ollama' && (
            <div className='flex gap-2 rounded-lg border border-amber-500/40 bg-amber-400/10 p-3 text-[10px] leading-relaxed text-zinc-700 dark:text-zinc-300'>
              <Globe aria-hidden='true' className='h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400' />
              <div>
                Ensure your Ollama server is running with{' '}
                <code>OLLAMA_ORIGINS=&quot;*&quot;</code> to allow browser
                access.
              </div>
            </div>
          )}

          <CredentialFields
            provider={provider}
            apiKey={apiKey}
            baseUrl={baseUrl}
            modelName={modelName}
            onApiKeyChange={onApiKeyChange}
            onBaseUrlChange={onBaseUrlChange}
            onModelChange={onModelChange}
          />

          <div className='flex items-center justify-end gap-3 mt-6'>
            <Button variant='ghost' onClick={onClose} className='text-zinc-600 hover:bg-amber-400/15 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'>
              Cancel
            </Button>
            <Button
              onClick={onSave}
              className='bg-amber-400 font-black text-zinc-950 hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
            >
              Save & Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
