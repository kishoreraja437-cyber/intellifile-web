import React, { useId, useState } from 'react';
import { ChevronDown, Eye, EyeOff } from 'lucide-react';

interface BaseFieldProps {
  label?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
}

function FieldWrapper({
  id,
  label,
  helperText,
  error,
  required,
  children,
}: BaseFieldProps & { id: string; children: React.ReactNode }) {
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-xs sm:text-sm font-semibold text-[var(--text)]">
          {label}
          {required && <span className="ml-0.5 text-[var(--danger)]">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs font-medium text-[var(--danger)]">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-[var(--text-muted)]">{helperText}</p>
      ) : null}
    </div>
  );
}

const INPUT_BASE_CLASSES =
  'w-full rounded-xl border bg-[var(--surface)] text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25 disabled:opacity-55 disabled:cursor-not-allowed';

function borderToneClass(error?: string) {
  return error
    ? 'border-[var(--danger)] focus:border-[var(--danger)]'
    : 'border-[var(--border-strong)] focus:border-[var(--primary)]';
}

export interface TextInputProps
  extends BaseFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id'> {
  id?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

/**
 * Single-line text field with optional leading icon, trailing action slot, helper and error text.
 */
export function TextInput({
  id: providedId,
  label,
  helperText,
  error,
  required,
  leftIcon,
  rightSlot,
  className = '',
  ...props
}: TextInputProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;

  return (
    <FieldWrapper id={id} label={label} helperText={helperText} error={error} required={required}>
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 text-[var(--text-muted)] flex items-center">
            {leftIcon}
          </span>
        )}
        <input
          id={id}
          aria-invalid={Boolean(error)}
          className={`${INPUT_BASE_CLASSES} ${borderToneClass(error)} h-10 ${
            leftIcon ? 'pl-10' : 'pl-3.5'
          } ${rightSlot ? 'pr-10' : 'pr-3.5'} ${className}`}
          {...props}
        />
        {rightSlot && (
          <span className="absolute right-2.5 flex items-center text-[var(--text-muted)]">
            {rightSlot}
          </span>
        )}
      </div>
    </FieldWrapper>
  );
}

export interface PasswordInputProps extends Omit<TextInputProps, 'type' | 'rightSlot'> {}

/**
 * Password field with built-in show/hide visibility toggle.
 */
export function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <TextInput
      {...props}
      type={visible ? 'text' : 'password'}
      rightSlot={
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="rounded-lg p-1 hover:bg-[var(--container)]/60 hover:text-[var(--text)] transition-colors cursor-pointer"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      }
    />
  );
}

export interface TextAreaProps
  extends BaseFieldProps,
    Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  id?: string;
}

/**
 * Multi-line text area with matching IntelliFile border and focus ring styling.
 */
export function TextArea({
  id: providedId,
  label,
  helperText,
  error,
  required,
  rows = 4,
  className = '',
  ...props
}: TextAreaProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;

  return (
    <FieldWrapper id={id} label={label} helperText={helperText} error={error} required={required}>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={Boolean(error)}
        className={`${INPUT_BASE_CLASSES} ${borderToneClass(error)} px-3.5 py-2.5 resize-y ${className}`}
        {...props}
      />
    </FieldWrapper>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps
  extends BaseFieldProps,
    Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  id?: string;
  options: SelectOption[];
}

/**
 * Styled native dropdown select for filters, categories, and priority assignment.
 */
export function Select({
  id: providedId,
  label,
  helperText,
  error,
  required,
  options,
  className = '',
  ...props
}: SelectProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;

  return (
    <FieldWrapper id={id} label={label} helperText={helperText} error={error} required={required}>
      <div className="relative">
        <select
          id={id}
          aria-invalid={Boolean(error)}
          className={`${INPUT_BASE_CLASSES} ${borderToneClass(error)} h-10 appearance-none pl-3.5 pr-9 cursor-pointer ${className}`}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
      </div>
    </FieldWrapper>
  );
}
