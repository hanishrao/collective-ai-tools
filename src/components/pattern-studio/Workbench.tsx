import {
  ArrowRightCircle,
  BookOpen,
  Check,
  Copy,
  FileText,
  Play,
  RefreshCw,
  Save,
  Upload,
} from 'lucide-react';
import type { DragEvent } from 'react';
import { Button } from '../ui/button';
import type { FabricItem, MobileTab } from './types';

function InputPanel({
  mobileTab,
  isDragging,
  userInput,
  onUserInputChange,
  onDragOver,
  onDragLeave,
  onDrop,
}: {
  mobileTab: MobileTab;
  isDragging: boolean;
  userInput: string;
  onUserInputChange: (value: string) => void;
  onDragOver: (e: DragEvent) => void;
  onDragLeave: (e: DragEvent) => void;
  onDrop: (e: DragEvent) => void;
}) {
  return (
    <div
      role='region'
      aria-label='File drop zone'
      className={`
                    group relative flex-1 flex-col border-r border-zinc-200 bg-white transition-colors dark:border-zinc-800 dark:bg-zinc-900
                    ${isDragging ? 'bg-amber-400/10 dark:bg-amber-400/10' : ''}
                    ${mobileTab === 'input' ? 'flex' : 'hidden md:flex'}
                `}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div className='flex items-center justify-between border-b border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900'>
        <span className='flex items-center gap-2 font-mono text-xs font-medium text-zinc-500 dark:text-zinc-400'>
          <div className='h-1.5 w-1.5 rounded-full bg-amber-500'></div>{' '}
          INPUT_DATA
        </span>

        {isDragging && (
          <span className='flex animate-pulse items-center gap-2 font-mono text-xs font-bold text-amber-700 dark:text-amber-300'>
            <Upload className='w-3 h-3' /> DROP FILES HERE
          </span>
        )}
      </div>

      <div className='flex-1 relative'>
        <textarea
          aria-label='Input data'
          className={`absolute inset-0 z-10 h-full w-full resize-none bg-transparent p-6 font-mono text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-hidden dark:text-zinc-100 dark:placeholder:text-zinc-600 ${isDragging ? 'pointer-events-none' : ''}`}
          placeholder='Paste your content here (article, code, email)... or dragging files directly.'
          value={userInput}
          onChange={e => onUserInputChange(e.target.value)}
          spellCheck={false}
        />

        {!userInput && !isDragging && (
          <div className='absolute inset-0 flex items-center justify-center pointer-events-none opacity-60 group-hover:opacity-100 transition-opacity'>
            <div className='flex flex-col items-center gap-2 text-zinc-300 dark:text-zinc-700'>
              <FileText className='w-12 h-12' />
              <span className='text-xs font-mono'>DROP FILES HERE</span>
            </div>
          </div>
        )}

        {isDragging && (
          <div className='pointer-events-none absolute inset-0 z-0 m-4 flex items-center justify-center rounded-lg border-2 border-dashed border-amber-500 bg-amber-400/10'>
            <div className='flex flex-col items-center gap-4 text-amber-700 dark:text-amber-300'>
              <Upload className='w-12 h-12 animate-bounce' />
              <span className='text-sm font-bold tracking-widest'>
                RELEASE TO UPLOAD
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function OutputToolbar({
  loadingContent,
  activeItem,
  showOutput,
  output,
  isRunning,
  systemPrompt,
  userInput,
  copied,
  onHideOutput,
  onPipeOutput,
  onRun,
  onCopy,
}: {
  loadingContent: boolean;
  activeItem: FabricItem | null;
  showOutput: boolean;
  output: string;
  isRunning: boolean;
  systemPrompt: string;
  userInput: string;
  copied: boolean;
  onHideOutput: () => void;
  onPipeOutput: () => void;
  onRun: () => void;
  onCopy: () => void;
}) {
  const label = loadingContent
    ? 'FETCHING...'
    : activeItem
      ? `PROMPT: ${activeItem.name.toUpperCase()}`
      : 'SELECT_PATTERN';

  return (
    <div className='flex items-center justify-between border-b border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900'>
      <span className='flex items-center gap-2 font-mono text-xs font-medium text-zinc-500 dark:text-zinc-400'>
        <div className='h-1.5 w-1.5 rounded-full bg-amber-500'></div>
        {label}
        {showOutput && (
          <div className='ml-4 flex gap-2'>
            <button
              onClick={onHideOutput}
              className='rounded border border-zinc-200 px-2 py-0.5 text-[10px] font-bold text-zinc-500 transition-colors hover:border-amber-500 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
            >
              Back
            </button>
            <span className='font-bold text-amber-700 dark:text-amber-300'>OUTPUT</span>
          </div>
        )}
      </span>
      <div className='flex gap-2'>
        {showOutput && output && (
          <Button
            onClick={onPipeOutput}
            size='sm'
            className='h-7 gap-1 border border-zinc-200 bg-white text-xs font-bold text-zinc-700 transition-colors hover:border-amber-500 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
            title='Use Output as Next Input'
          >
            <ArrowRightCircle className='w-3 h-3' />{' '}
            <span className='hidden sm:inline'>Pipe to Input</span>
          </Button>
        )}
        <Button
          onClick={onRun}
          size='sm'
          className='h-7 gap-2 border-none bg-amber-400 text-xs font-black text-zinc-950 shadow-xs transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
          disabled={loadingContent || !systemPrompt || !userInput || isRunning}
        >
          {isRunning ? (
            <RefreshCw className='w-3 h-3 animate-spin' />
          ) : (
            <Play className='w-3 h-3 fill-current' />
          )}
          {isRunning ? 'RUNNING...' : 'RUN'}
        </Button>
        <Button
          onClick={onCopy}
          size='sm'
          className='h-7 gap-2 border-none bg-zinc-950 text-xs font-black text-amber-300 shadow-xs transition-colors hover:bg-zinc-800 dark:bg-zinc-800 dark:text-zinc-50 dark:hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
          disabled={loadingContent || !systemPrompt}
        >
          {copied ? (
            <Check className='w-3 h-3' />
          ) : (
            <Copy className='w-3 h-3' />
          )}
          {copied ? 'COPIED' : 'COPY'}
        </Button>
      </div>
    </div>
  );
}

function PromptEditor({
  systemPrompt,
  userInput,
  onSystemPromptChange,
  onSave,
}: {
  systemPrompt: string;
  userInput: string;
  onSystemPromptChange: (value: string) => void;
  onSave: () => void;
}) {
  return (
    <>
      <div className='group/prompt relative selection:bg-amber-400/30'>
        <div className='mb-4 flex items-center justify-between border-b border-zinc-200 pb-2 dark:border-zinc-800'>
          <span className='select-none font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400'>
            System Instructions
          </span>
          <Button
            onClick={onSave}
            variant='ghost'
            size='sm'
            className='h-6 gap-1 text-[10px] font-bold text-zinc-500 hover:bg-amber-400/15 hover:text-amber-700 dark:text-zinc-400 dark:hover:text-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500'
          >
            <Save className='w-3 h-3' /> Save to My Patterns
          </Button>
        </div>

        <textarea
          aria-label='System instructions'
          className='h-[300px] w-full resize-none bg-transparent text-zinc-800 focus:outline-hidden dark:text-zinc-200'
          value={systemPrompt}
          onChange={e => onSystemPromptChange(e.target.value)}
          placeholder='Enter system instructions here...'
        />
      </div>

      <div className='mt-8 border-t border-dashed border-zinc-300 pt-8 dark:border-zinc-700'>
        <span className='mb-4 block select-none font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400'>
          User Context
        </span>
        <div className='whitespace-pre-wrap text-zinc-800 dark:text-zinc-200'>
          {userInput || (
            <span className='italic text-zinc-400 dark:text-zinc-500'>
              {'// Waiting for input...'}
            </span>
          )}
        </div>
      </div>
    </>
  );
}

function OutputBody({
  loadingContent,
  showOutput,
  output,
  systemPrompt,
  userInput,
  onSystemPromptChange,
  onSave,
}: {
  loadingContent: boolean;
  showOutput: boolean;
  output: string;
  systemPrompt: string;
  userInput: string;
  onSystemPromptChange: (value: string) => void;
  onSave: () => void;
}) {
  if (loadingContent) {
    return (
      <div role='status' className='flex h-full items-center justify-center gap-2 text-zinc-500 dark:text-zinc-400'>
        <RefreshCw className='w-4 h-4 animate-spin' /> Fetching raw content...
      </div>
    );
  }

  if (showOutput) {
    return (
      <div className='h-full flex flex-col'>
        <div className='whitespace-pre-wrap leading-6 text-zinc-800 selection:bg-amber-400/30 dark:text-zinc-200'>
          {output || (
            <span className='animate-pulse text-zinc-400 dark:text-zinc-500'>
              Waiting for stream...
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <PromptEditor
      systemPrompt={systemPrompt}
      userInput={userInput}
      onSystemPromptChange={onSystemPromptChange}
      onSave={onSave}
    />
  );
}

export function Workbench({
  mobileTab,
  isDragging,
  userInput,
  onUserInputChange,
  onDragOver,
  onDragLeave,
  onDrop,
  loadingContent,
  activeItem,
  showOutput,
  output,
  isRunning,
  systemPrompt,
  copied,
  onHideOutput,
  onPipeOutput,
  onRun,
  onCopy,
  onSystemPromptChange,
  onSave,
}: {
  mobileTab: MobileTab;
  isDragging: boolean;
  userInput: string;
  onUserInputChange: (value: string) => void;
  onDragOver: (e: DragEvent) => void;
  onDragLeave: (e: DragEvent) => void;
  onDrop: (e: DragEvent) => void;
  loadingContent: boolean;
  activeItem: FabricItem | null;
  showOutput: boolean;
  output: string;
  isRunning: boolean;
  systemPrompt: string;
  copied: boolean;
  onHideOutput: () => void;
  onPipeOutput: () => void;
  onRun: () => void;
  onCopy: () => void;
  onSystemPromptChange: (value: string) => void;
  onSave: () => void;
}) {
  return (
    <div
      className={`flex-1 flex flex-col h-[calc(100vh-50px)] md:h-screen overflow-hidden ${mobileTab === 'sidebar' ? 'hidden md:flex' : 'flex'}`}
    >
      <div className='border-b border-zinc-200 bg-white p-3 text-center font-mono text-[10px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 md:hidden'>
        {activeItem ? activeItem.name : 'No pattern selected'}
      </div>

      <div className='flex-1 flex flex-col md:flex-row overflow-hidden'>
        <InputPanel
          mobileTab={mobileTab}
          isDragging={isDragging}
          userInput={userInput}
          onUserInputChange={onUserInputChange}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
        />

        <div
          className={`relative flex-1 flex-col bg-[#fbf8ef] dark:bg-[#100e0a] ${mobileTab === 'output' ? 'flex' : 'hidden md:flex'}`}
        >
          <OutputToolbar
            loadingContent={loadingContent}
            activeItem={activeItem}
            showOutput={showOutput}
            output={output}
            isRunning={isRunning}
            systemPrompt={systemPrompt}
            userInput={userInput}
            copied={copied}
            onHideOutput={onHideOutput}
            onPipeOutput={onPipeOutput}
            onRun={onRun}
            onCopy={onCopy}
          />

          <div className='flex-1 overflow-y-auto p-6 font-mono text-xs leading-relaxed text-zinc-600 dark:text-zinc-400'>
            <OutputBody
              loadingContent={loadingContent}
              showOutput={showOutput}
              output={output}
              systemPrompt={systemPrompt}
              userInput={userInput}
              onSystemPromptChange={onSystemPromptChange}
              onSave={onSave}
            />
          </div>

          <div className='flex justify-center border-t border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900'>
            <div className='flex items-center font-mono text-[10px] text-zinc-500 dark:text-zinc-400'>
              <BookOpen className='w-3 h-3 mr-2' />
              {activeItem?.name || 'Select a pattern'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
