import { useId, useState } from 'react';
import { X } from 'lucide-react';
import {
  FIELD_INPUT_CLASS,
  LABEL_CLASS,
  filterCategories,
  type CategoryOption,
} from './form';

function CategoryOptions({
  available,
  search,
  selectedIds,
  onSelect,
}: {
  available: CategoryOption[];
  search: string;
  selectedIds: string[];
  onSelect: (id: string) => void;
}) {
  if (available.length === 0) {
    return (
      <div className='p-3 text-center text-sm text-zinc-500 dark:text-zinc-400'>
        Loading categories...
      </div>
    );
  }

  const filtered = filterCategories(available, search, selectedIds);

  if (filtered.length === 0) {
    return (
      <div className='p-3 text-center text-sm text-zinc-500 dark:text-zinc-400'>
        No categories found.
      </div>
    );
  }

  return (
    <>
      {filtered.map(cat => (
        <button
          key={cat._id}
          type='button'
          onClick={() => onSelect(cat._id)}
          className='w-full px-4 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-amber-50 hover:text-zinc-950 focus:outline-hidden focus-visible:bg-amber-50 dark:text-zinc-200 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50 dark:focus-visible:bg-amber-400/10'
        >
          {cat.name}
        </button>
      ))}
    </>
  );
}

export function CategoryPicker({
  selectedIds,
  available,
  onChange,
  required = false,
}: {
  required?: boolean;
  selectedIds: string[];
  available: CategoryOption[];
  onChange: (ids: string[]) => void;
}) {
  const inputId = useId();
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const selected = available.filter(cat => selectedIds.includes(cat._id));

  const removeCategory = (id: string) => {
    onChange(selectedIds.filter(selectedId => selectedId !== id));
  };

  const addCategory = (id: string) => {
    onChange([...selectedIds, id]);
    setSearch('');
    setIsOpen(false);
  };

  return (
    <div>
      <label htmlFor={inputId} className={LABEL_CLASS}>Categories {required ? '(required; select at least one)' : '(Select multiple)'}</label>
      <div className='flex flex-col gap-2'>
        {selected.length > 0 && (
          <div className='flex flex-wrap gap-2'>
            {selected.map(cat => (
              <span
                key={cat._id}
                className='inline-flex items-center gap-1 rounded-full border border-zinc-950 bg-zinc-950 px-3 py-1 text-sm font-bold text-amber-300 dark:border-amber-400 dark:bg-amber-400 dark:text-zinc-950'
              >
                {cat.name}
                <button
                  type='button'
                  aria-label={`Remove ${cat.name}`}
                  onClick={() => removeCategory(cat._id)}
                  className='rounded-full p-0.5 transition-colors hover:bg-amber-400 hover:text-zinc-950 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 dark:hover:bg-zinc-950 dark:hover:text-amber-300'
                >
                  <X className='w-3 h-3' />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className='relative'>
          <input
            id={inputId}
            aria-required={required}
            type='text'
            placeholder='Search and select categories...'
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onBlur={() => setTimeout(() => setIsOpen(false), 200)}
            className={FIELD_INPUT_CLASS}
          />

          {isOpen && (
            <div className='absolute z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-black/10 bg-white py-1 shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]'>
              <CategoryOptions
                available={available}
                search={search}
                selectedIds={selectedIds}
                onSelect={addCategory}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
