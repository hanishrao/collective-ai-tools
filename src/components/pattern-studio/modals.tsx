import { X } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import type { AlertType } from './types';

export function AlertModal({
  open,
  title,
  message,
  type,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  type: AlertType;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className='fixed inset-0 z-60 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-xs'>
      <div role='alertdialog' aria-modal='true' aria-label={title} className='max-w-sm animate-in fade-in slide-in-from-bottom-2 duration-300 w-full rounded-xl border border-zinc-200 bg-white p-6 text-zinc-950 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50'>
        <h3
          className={`mb-2 text-lg font-black tracking-tight ${type === 'error' ? 'text-amber-700 dark:text-amber-400' : 'text-zinc-950 dark:text-zinc-50'}`}
        >
          {title}
        </h3>
        <p className='mb-6 text-zinc-600 dark:text-zinc-400'>{message}</p>
        <div className='flex justify-end'>
          <Button onClick={onClose} className='bg-amber-400 font-black text-zinc-950 hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'>Okay</Button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div className='fixed inset-0 z-60 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-xs'>
      <div role='alertdialog' aria-modal='true' aria-label={title} className='max-w-sm animate-in fade-in slide-in-from-bottom-2 duration-300 w-full rounded-xl border border-zinc-200 bg-white p-6 text-zinc-950 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50'>
        <h3 className='mb-2 text-lg font-black tracking-tight'>{title}</h3>
        <p className='mb-6 text-zinc-600 dark:text-zinc-400'>{message}</p>
        <div className='flex justify-end gap-3'>
          <Button variant='ghost' onClick={onCancel} className='text-zinc-600 hover:bg-amber-400/15 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'>
            Cancel
          </Button>
          <Button variant='destructive' onClick={onConfirm} className='focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'>
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}

export function SaveModal({
  open,
  name,
  isPublic,
  onNameChange,
  onPublicChange,
  onSave,
  onClose,
}: {
  open: boolean;
  name: string;
  isPublic: boolean;
  onNameChange: (name: string) => void;
  onPublicChange: (isPublic: boolean) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-xs'>
      <div role='dialog' aria-modal='true' aria-label='Save Pattern' className='max-w-md w-full rounded-xl border border-zinc-200 bg-white p-6 text-zinc-950 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50'>
        <div className='flex items-center justify-between mb-6'>
          <h2 className='text-lg font-black tracking-tight'>Save Pattern</h2>
          <button
            type='button'
            onClick={onClose}
            aria-label='Close save dialog'
            className='rounded-md p-1 text-zinc-500 transition-colors hover:bg-amber-400/15 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
          >
            <X aria-hidden='true' className='h-5 w-5' />
          </button>
        </div>
        <div className='space-y-4'>
          <div>
            <label className='mb-2 block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400'>
              Pattern Name
            </label>
            <Input
              value={name}
              onChange={e => onNameChange(e.target.value)}
              className='border-zinc-200 bg-[#fbf8ef] text-zinc-950 placeholder:text-zinc-400 focus-visible:ring-amber-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50'
              placeholder='e.g. My Coding Helper'
              autoFocus
            />
          </div>
          <div className='flex items-start space-x-2 pt-2'>
            <input
              type='checkbox'
              id='isPublic'
              checked={isPublic}
              onChange={e => onPublicChange(e.target.checked)}
              className='mt-1 h-4 w-4 rounded border-zinc-300 accent-amber-500 focus:ring-amber-500 dark:border-zinc-700'
            />
            <div className='grid gap-1.5 leading-none'>
              <label
                htmlFor='isPublic'
                className='text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70'
              >
                Make Public (Share with Community)
              </label>
              <p className='text-xs text-zinc-500 dark:text-zinc-400'>
                {isPublic ? (
                  <span className='font-medium text-amber-700 dark:text-amber-300'>
                    Note: Public prompts require admin approval before appearing
                    in the feed.
                  </span>
                ) : (
                  'Allows other users to view and rate your prompt.'
                )}
              </p>
            </div>
          </div>
          <div className='flex items-center justify-end gap-3 mt-6'>
            <Button variant='ghost' onClick={onClose} className='text-zinc-600 hover:bg-amber-400/15 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'>
              Cancel
            </Button>
            <Button
              onClick={onSave}
              className='bg-amber-400 font-black text-zinc-950 hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
            >
              Save Pattern
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
