import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import {
  hasDuplicateTag,
  MAX_PROFILE_TAGS,
  MAX_TAG_LENGTH,
  normalizeTag,
} from '../../utils/studentValidation';

export function TagInput({
  id,
  label,
  singularLabel = 'item',
  placeholder = 'Type and press Enter',
  values = [],
  onChange,
  disabled = false,
  tone = 'indigo',
  maxItems = MAX_PROFILE_TAGS,
  helperText = '',
}) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');

  const toneClasses =
    tone === 'violet'
      ? 'bg-violet-50 text-violet-700 ring-violet-100 hover:bg-violet-100/70'
      : 'bg-indigo-50 text-indigo-700 ring-indigo-100 hover:bg-indigo-100/70';

  const commitDraft = () => {
    const cleaned = normalizeTag(draft);
    if (!cleaned) {
      setError(`Enter a ${singularLabel} before adding.`);
      return;
    }
    if (cleaned.length > MAX_TAG_LENGTH) {
      setError(`Each ${singularLabel} cannot exceed ${MAX_TAG_LENGTH} characters.`);
      return;
    }
    if (values.length >= maxItems) {
      setError(`You can add up to ${maxItems} unique ${label.toLowerCase()}.`);
      return;
    }
    if (hasDuplicateTag(values, cleaned)) {
      setError(`"${cleaned}" is already added.`);
      return;
    }

    onChange([...values, cleaned]);
    setDraft('');
    setError('');
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitDraft();
    }
  };

  const handleRemove = (target) => {
    onChange(values.filter((item) => item !== target));
    if (error) setError('');
  };

  const isAtLimit = values.length >= maxItems;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-700">
          {label}
        </label>
        <span className="font-[var(--font-mono)] text-[11px] font-medium text-slate-400">
          {values.length} / {maxItems}
        </span>
      </div>

      {!disabled && (
        <div className="flex gap-2">
          <input
            id={id}
            type="text"
            value={draft}
            disabled={isAtLimit}
            onChange={(event) => {
              setDraft(event.target.value);
              if (error) setError('');
            }}
            onKeyDown={handleKeyDown}
            placeholder={isAtLimit ? `Limit of ${maxItems} reached` : placeholder}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : helperText ? `${id}-hint` : undefined}
            className={cn(
              'min-w-0 flex-1 rounded-xl border bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-50',
              error
                ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                : 'border-slate-200 hover:border-slate-300 focus:border-indigo-500',
            )}
          />
          <button
            type="button"
            onClick={commitDraft}
            disabled={isAtLimit}
            className="inline-flex h-[42px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-navy-900 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
      )}

      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : helperText && !disabled ? (
        <p id={`${id}-hint`} className="text-xs text-slate-500">
          {helperText}
        </p>
      ) : null}

      {values.length > 0 ? (
        <div className="flex flex-wrap gap-2 pt-1">
          {values.map((item) => (
            <span
              key={item}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition-colors',
                toneClasses,
              )}
            >
              <span>{item}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(item)}
                  aria-label={`Remove ${item}`}
                  className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full opacity-70 transition-opacity hover:bg-white/80 hover:opacity-100"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </span>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3.5 py-3 text-xs text-slate-400">
          No {label.toLowerCase()} added yet.
        </p>
      )}
    </div>
  );
}
