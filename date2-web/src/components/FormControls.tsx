import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

const FIELD_BASE =
  'w-full rounded-lg border border-border bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted transition-colors duration-150 focus:border-bright-indigo focus:outline-none focus:ring-2 focus:ring-bright-indigo disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export function Input({
  label,
  helperText,
  error,
  id,
  className = '',
  ...props
}: InputProps) {
  const inputId = id ?? (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-bold text-midnight-indigo">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={[FIELD_BASE, error ? 'border-deep-indigo' : '', className]
          .filter(Boolean)
          .join(' ')}
        {...props}
      />
      {error ? (
        <p className="text-xs font-bold text-deep-indigo">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate">{helperText}</p>
      ) : null}
    </div>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export function Textarea({
  label,
  helperText,
  error,
  id,
  rows = 3,
  className = '',
  ...props
}: TextareaProps) {
  const textareaId = id ?? (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={textareaId} className="block text-sm font-bold text-midnight-indigo">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        className={[FIELD_BASE, 'resize-y', error ? 'border-deep-indigo' : '', className]
          .filter(Boolean)
          .join(' ')}
        {...props}
      />
      {error ? (
        <p className="text-xs font-bold text-deep-indigo">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate">{helperText}</p>
      ) : null}
    </div>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

export function Select({
  label,
  helperText,
  error,
  options,
  placeholder,
  id,
  className = '',
  ...props
}: SelectProps) {
  const selectId = id ?? (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-sm font-bold text-midnight-indigo">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={[FIELD_BASE, error ? 'border-deep-indigo' : '', className]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error ? (
        <p className="text-xs font-bold text-deep-indigo">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate">{helperText}</p>
      ) : null}
    </div>
  );
}
