import type { ReactNode } from 'react';
import { Code, Loader2, Puzzle, Terminal, Wrench } from 'lucide-react';
import { Select } from '../ui/select';
import { CategoryPicker } from './CategoryPicker';
import {
  AGENTS,
  FIELD_INPUT_CLASS,
  INSTALL_INPUT_CLASS,
  LABEL_CLASS,
  LOCATION_OPTIONS,
  pricingOptions,
  type PricingTier,
  SELECT_BUTTON_CLASS,
  SKILL_CATEGORIES,
  mcpHelpText,
  namePlaceholder,
  urlLabel,
  type ActiveTab,
  type CategoryOption,
  type McpSubtype,
  type ResourceFlags,
  type SubmitFormData,
} from './form';

const TABS: {
  id: ActiveTab;
  label: string;
  icon: typeof Wrench;
}[] = [
  { id: 'tool', label: 'AI Tool', icon: Wrench },
  { id: 'mcp', label: 'MCP Resource', icon: Code },
  { id: 'skill', label: 'Agent Skill', icon: Puzzle },
];

function tabClass(isActive: boolean): string {
  const base =
    'flex-1 px-2 py-3.5 text-center text-sm font-bold flex items-center justify-center gap-1.5 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500 sm:gap-2 sm:text-base';
  if (isActive) {
    return `${base} bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950`;
  }
  return `${base} text-zinc-500 hover:bg-amber-50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50`;
}

function subtypeClass(isActive: boolean): string {
  const base =
    'flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-bold transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500';
  if (isActive) {
    return `${base} bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950`;
  }
  return `${base} text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50`;
}

function agentClass(isSelected: boolean): string {
  const base =
    'px-3 py-1.5 rounded-full border text-xs font-bold transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500';
  if (isSelected) {
    return `${base} border-zinc-950 bg-zinc-950 text-amber-300 dark:border-amber-400 dark:bg-amber-400 dark:text-zinc-950`;
  }
  return `${base} border-black/15 bg-white text-zinc-600 hover:border-amber-500 hover:text-zinc-950 dark:border-white/15 dark:bg-transparent dark:text-zinc-400 dark:hover:text-zinc-50`;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className={LABEL_CLASS}>{label}</label>
      {children}
    </div>
  );
}

export function ResourceTypeTabs({
  activeTab,
  onChange,
}: {
  activeTab: ActiveTab;
  onChange: (tab: ActiveTab) => void;
}) {
  return (
    <div className='flex border-b border-black/10 dark:border-white/10'>
      {TABS.map(tab => {
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type='button'
            aria-pressed={activeTab === tab.id}
            onClick={() => onChange(tab.id)}
            className={tabClass(activeTab === tab.id)}
          >
            <Icon className='hidden h-5 w-5 shrink-0 min-[420px]:block' aria-hidden='true' />
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  if (!message) return null;

  return (
    <div
      role='alert'
      className='rounded-lg border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-700 dark:border-red-400/40 dark:bg-red-400/10 dark:text-red-300'
    >
      {message}
    </div>
  );
}

export function McpSubtypeSection({
  isMcp,
  value,
  onChange,
}: {
  isMcp: boolean;
  value: McpSubtype;
  onChange: (subtype: McpSubtype) => void;
}) {
  if (!isMcp) return null;

  return (
    <div>
      <label className={LABEL_CLASS}>Resource Type</label>
      <div className='relative inline-flex w-full rounded-lg border border-black/10 bg-amber-50/60 p-1 dark:border-white/10 dark:bg-zinc-950/50'>
        <button
          type='button'
          onClick={() => onChange('server')}
          className={subtypeClass(value === 'server')}
        >
          <Code className='h-4 w-4' />
          MCP Server
        </button>
        <button
          type='button'
          onClick={() => onChange('client')}
          className={subtypeClass(value === 'client')}
        >
          <Terminal className='h-4 w-4' />
          MCP Client
        </button>
      </div>
      <p className='mt-1.5 text-xs text-zinc-500 dark:text-zinc-400'>
        {mcpHelpText(value)}
      </p>
    </div>
  );
}

type FieldChange = <K extends keyof SubmitFormData>(
  key: K,
  value: SubmitFormData[K]
) => void;

function AuthorField({
  isSkill,
  value,
  onChange,
}: {
  isSkill: boolean;
  value: string;
  onChange: FieldChange;
}) {
  if (!isSkill) return null;

  return (
    <Field label='Author'>
      <input
        type='text'
        required
        value={value}
        onChange={e => onChange('author', e.target.value)}
        className={FIELD_INPUT_CLASS}
        placeholder='Your name or org'
      />
    </Field>
  );
}

function InstallCommandField({
  isSkill,
  value,
  onChange,
}: {
  isSkill: boolean;
  value: string;
  onChange: FieldChange;
}) {
  if (!isSkill) return null;

  return (
    <Field label='Install Command'>
      <input
        type='text'
        required
        value={value}
        onChange={e => onChange('installCommand', e.target.value)}
        placeholder='e.g. git clone https://github.com/user/repo.git ~/.claude/skills/'
        className={INSTALL_INPUT_CLASS}
      />
    </Field>
  );
}

export function CoreFields({
  data,
  flags,
  onChange,
}: {
  data: SubmitFormData;
  flags: ResourceFlags;
  onChange: FieldChange;
}) {
  return (
    <>
      <Field label='Name'>
        <input
          type='text'
          required
          value={data.name}
          onChange={e => onChange('name', e.target.value)}
          className={FIELD_INPUT_CLASS}
          placeholder={`e.g. ${namePlaceholder(flags)}`}
        />
      </Field>

      <Field label='Description'>
        <textarea
          required
          value={data.description}
          onChange={e => onChange('description', e.target.value)}
          rows={4}
          className={FIELD_INPUT_CLASS}
          placeholder='Briefly describe what it does...'
        />
      </Field>

      <AuthorField
        isSkill={flags.isSkill}
        value={data.author}
        onChange={onChange}
      />

      <Field label={urlLabel(flags)}>
        <input
          type='url'
          required
          value={data.url}
          onChange={e => onChange('url', e.target.value)}
          className={FIELD_INPUT_CLASS}
          placeholder='https://...'
        />
      </Field>

      <InstallCommandField
        isSkill={flags.isSkill}
        value={data.installCommand}
        onChange={onChange}
      />
    </>
  );
}

function SkillCategoryField({
  isSkill,
  value,
  onChange,
}: {
  isSkill: boolean;
  value: string;
  onChange: FieldChange;
}) {
  if (!isSkill) return null;

  return (
    <Field label='Category'>
      <Select
        value={value}
        onChange={val => onChange('skillCategory', val)}
        options={SKILL_CATEGORIES.map(c => ({
          value: c.value,
          label: c.label,
        }))}
        buttonClassName={SELECT_BUTTON_CLASS}
      />
    </Field>
  );
}

function LocationField({
  isMcp,
  value,
  onChange,
}: {
  isMcp: boolean;
  value: string;
  onChange: FieldChange;
}) {
  if (!isMcp) return null;

  return (
    <Field label='Location'>
      <Select
        value={value}
        onChange={val => onChange('location', val)}
        options={LOCATION_OPTIONS}
        buttonClassName={SELECT_BUTTON_CLASS}
      />
    </Field>
  );
}

function PricingField({
  isTool,
  value,
  tiers,
  onChange,
}: {
  isTool: boolean;
  value: string;
  tiers: PricingTier[];
  onChange: FieldChange;
}) {
  if (!isTool) return null;

  return (
    <Field label='Pricing (required)'>
      <Select
        value={value}
        onChange={val => onChange('pricing', val)}
        options={pricingOptions(tiers)}
        placeholder='Select pricing'
        buttonClassName={SELECT_BUTTON_CLASS}
      />
    </Field>
  );
}

function CategoriesField({
  isSkill,
  selectedIds,
  available,
  onChange,
}: {
  isSkill: boolean;
  selectedIds: string[];
  available: CategoryOption[];
  onChange: FieldChange;
}) {
  if (isSkill) return null;

  return (
    <CategoryPicker
      required
      selectedIds={selectedIds}
      available={available}
      onChange={categories => onChange('categories', categories)}
    />
  );
}

export function DetailsGrid({
  data,
  flags,
  availableCategories,
  pricingTiers,
  onChange,
}: {
  data: SubmitFormData;
  flags: ResourceFlags;
  availableCategories: CategoryOption[];
  pricingTiers: PricingTier[];
  onChange: FieldChange;
}) {
  return (
    <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
      <CategoriesField
        isSkill={flags.isSkill}
        selectedIds={data.categories}
        available={availableCategories}
        onChange={onChange}
      />
      <SkillCategoryField
        isSkill={flags.isSkill}
        value={data.skillCategory}
        onChange={onChange}
      />
      <LocationField
        isMcp={flags.isMcp}
        value={data.location}
        onChange={onChange}
      />
      <PricingField
        isTool={flags.isTool}
        value={data.pricing}
        tiers={pricingTiers}
        onChange={onChange}
      />
    </div>
  );
}

export function CompatibleAgentsSection({
  isSkill,
  selected,
  onToggle,
}: {
  isSkill: boolean;
  selected: string[];
  onToggle: (agent: string) => void;
}) {
  if (!isSkill) return null;

  return (
    <div>
      <label className={LABEL_CLASS}>Compatible Agents</label>
      <div className='flex flex-wrap gap-2'>
        {AGENTS.map(agent => (
          <button
            type='button'
            key={agent}
            aria-pressed={selected.includes(agent)}
            onClick={() => onToggle(agent)}
            className={agentClass(selected.includes(agent))}
          >
            {agent}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TagsField({
  value,
  onChange,
}: {
  value: string;
  onChange: (tags: string) => void;
}) {
  return (
    <Field label='Tags'>
      <input
        type='text'
        value={value}
        onChange={e => onChange(e.target.value)}
        className={FIELD_INPUT_CLASS}
        placeholder='Comma separated tags (e.g. free, open source)'
      />
    </Field>
  );
}

export function SubmitButton({
  loading,
  requiresSignIn = false,
}: {
  loading: boolean;
  requiresSignIn?: boolean;
}) {
  return (
    <div className='pt-2'>
      <button
        type='submit'
        disabled={loading}
        className='flex w-full items-center justify-center gap-2 rounded-md bg-zinc-950 px-6 py-3 font-bold text-amber-300 shadow-[3px_3px_0_#ffb020] transition-transform hover:-translate-y-px focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:opacity-50 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]'
      >
        {loading ? (
          <Loader2 className='h-5 w-5 animate-spin' aria-hidden='true' />
        ) : requiresSignIn ? (
          'Sign in to submit'
        ) : (
          'Submit Resource'
        )}
      </button>
    </div>
  );
}
