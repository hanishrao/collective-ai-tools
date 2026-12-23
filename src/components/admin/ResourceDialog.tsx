import React, { useEffect, useRef } from 'react';
import { X, Trash2, Save, Plus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type FieldType = 'text' | 'textarea' | 'url' | 'date' | 'multi-select';

export interface FieldDef {
  key: string;
  label: string;
  type?: FieldType; // defaults to 'text'
  required?: boolean;
  placeholder?: string;
  /** For multi-select: the available options list */
  options?: Array<{ _id: string; name: string; slug: string }>;
}

export type DialogMode = 'create' | 'edit' | 'delete';

export interface ResourceDialogProps {
  mode: DialogMode;
  title: string;
  fields: FieldDef[];
  /** Current form values (key → value). For multi-select, value is string[] of _ids. */
  values: Record<string, any>;
  onChange: (key: string, value: any) => void;
  onConfirm: () => Promise<void>;
  onClose: () => void;
  loading?: boolean;
  /** Name of the record being deleted (shown in confirmation text) */
  recordName?: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function ResourceDialog({
  mode,
  title,
  fields,
  values,
  onChange,
  onConfirm,
  onClose,
  loading = false,
  recordName,
}: ResourceDialogProps) {
  const backdropRef = useRef<HTMLDivElement>(null);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleBackdrop = (e: React.MouseEvent) => {
    if (e.target === backdropRef.current) onClose();
  };

  const toggleMultiSelect = (key: string, id: string) => {
    const current: string[] = Array.isArray(values[key]) ? values[key] : [];
    const next = current.includes(id) ? current.filter(v => v !== id) : [...current, id];
    onChange(key, next);
  };

  const isDelete = mode === 'delete';

  return (
    <div
      ref={backdropRef}
      onClick={handleBackdrop}
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-sm"
    >
      <div role="dialog" aria-modal="true" aria-label={title} className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-black/10 bg-[#fffdf7] shadow-[6px_6px_0_rgb(255_176_32/0.45)] animate-in fade-in zoom-in-95 duration-200 dark:border-amber-400/30 dark:bg-[#14120e] dark:shadow-[6px_6px_0_rgb(255_176_32/0.25)]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/8">
          <h2 className="text-lg font-black tracking-tight text-zinc-950 dark:text-zinc-50">{title}</h2>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-amber-50 hover:text-zinc-950 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {isDelete ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-zinc-950 dark:text-zinc-50">
                {recordName ?? 'this record'}
              </span>
              ? This action cannot be undone.
            </p>
          ) : (
            fields.map(field => {
              const fieldType = field.type ?? 'text';
              const value = values[field.key] ?? '';

              return (
                <div key={field.key}>
                  <label className="mb-1.5 block text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                    {field.label}
                    {field.required && <span className="text-red-500 ml-0.5">*</span>}
                  </label>

                  {fieldType === 'textarea' ? (
                    <Textarea
                      value={value}
                      onChange={e => onChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      rows={3}
                      className="resize-none"
                    />
                  ) : fieldType === 'multi-select' ? (
                    <div className="flex min-h-[2.5rem] flex-wrap gap-2 rounded-lg border border-black/10 bg-[#fbf8ef] p-3 dark:border-white/10 dark:bg-[#100e0a]">
                      {(field.options ?? []).length === 0 ? (
                        <span className="text-sm text-zinc-400 italic">No options available</span>
                      ) : (
                        (field.options ?? []).map(opt => {
                          const selected = Array.isArray(value) && value.includes(opt._id);
                          return (
                            <button
                              key={opt._id}
                              type="button"
                              onClick={() => toggleMultiSelect(field.key, opt._id)}
                              aria-pressed={selected}
                              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                                selected
                                  ? 'bg-zinc-950 text-amber-300 border-zinc-950 shadow-[2px_2px_0_#ffb020] dark:bg-amber-400 dark:text-zinc-950 dark:border-amber-400'
                                  : 'bg-white text-zinc-700 border-black/15 hover:border-amber-500 hover:bg-amber-50 hover:text-zinc-950 dark:bg-[#1a1711] dark:text-zinc-300 dark:border-white/15 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500'
                              }`}
                            >
                              {opt.name}
                            </button>
                          );
                        })
                      )}
                    </div>
                  ) : (
                    <Input
                      type={fieldType === 'url' || fieldType === 'date' ? fieldType : 'text'}
                      value={value}
                      onChange={e => onChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-black/8 dark:border-white/8">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            disabled={loading}
            className={
              isDelete
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-zinc-950 text-amber-300 shadow-[2px_2px_0_#ffb020] hover:bg-zinc-900 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)] dark:hover:bg-amber-300'
            }
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : isDelete ? (
              <Trash2 className="w-4 h-4 mr-2" />
            ) : mode === 'create' ? (
              <Plus className="w-4 h-4 mr-2" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            {isDelete ? 'Delete' : mode === 'create' ? 'Create' : 'Save Changes'}
          </Button>
        </div>
      </div>
    </div>
  );
}
