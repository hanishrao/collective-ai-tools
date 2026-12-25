import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
}

export function Select({ value, onChange, options, placeholder = 'Select an option', className, buttonClassName }: SelectProps) {
  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <Listbox value={value} onChange={onChange}>
      <div className={cn('relative', className)}>
        <ListboxButton className={cn("relative flex w-full cursor-default items-center justify-between gap-2 rounded-xl border border-black/10 bg-white py-2.5 pl-3 pr-3 text-left text-sm font-medium text-zinc-950 shadow-xs transition-colors duration-200 hover:border-amber-500/60 focus:outline-hidden focus-visible:border-amber-500 focus-visible:ring-2 focus-visible:ring-amber-500/50 dark:border-white/10 dark:bg-[#1a1711] dark:text-zinc-50 dark:hover:border-amber-400/60 dark:focus-visible:border-amber-400", buttonClassName)}>
          <span className="block truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" />
        </ListboxButton>

        <ListboxOptions
          transition
          className="absolute z-50 mt-1 max-h-60 w-max min-w-full overflow-auto rounded-xl border border-black/10 bg-[#fffdf7] py-1 text-base shadow-[4px_4px_0_rgb(255_176_32/0.35)] ring-1 ring-black/5 transition duration-100 ease-in focus:outline-hidden data-[leave]:data-[closed]:opacity-0 dark:border-amber-400/30 dark:bg-[#1a1711] dark:ring-white/10 sm:text-sm"
        >
          {options.map((option, optionIdx) => (
            <ListboxOption
              key={optionIdx}
              className="group relative cursor-default select-none py-2 pl-10 pr-4 text-zinc-800 data-[focus]:bg-amber-100 data-[focus]:text-zinc-950 data-[selected]:font-semibold dark:text-zinc-200 dark:data-[focus]:bg-amber-400/15 dark:data-[focus]:text-amber-200"
              value={option.value}
            >
              <span className="block whitespace-nowrap pr-2 font-normal group-data-[selected]:font-medium">
                {option.label}
              </span>
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-amber-700 dark:text-amber-300 opacity-0 group-data-[selected]:opacity-100">
                <Check className="h-4 w-4" aria-hidden="true" />
              </span>
            </ListboxOption>
          ))}
        </ListboxOptions>
      </div>
    </Listbox>
  );
}
