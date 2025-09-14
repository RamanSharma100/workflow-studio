import clsx from 'clsx';
import type { SelectHTMLAttributes, ReactNode } from 'react';

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  error?: string;
  children?: ReactNode;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
};

const Select = ({
  label,
  error,
  children,
  className = '',
  disabled = false,
  placeholder = 'Select',
  ...props
}: SelectProps) => {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-sm font-medium text-[var(--color-text)]">
          {label}
        </label>
      )}
      <select
        {...props}
        disabled={disabled}
        className={clsx(
          'px-3 py-2 border rounded-md bg-transparent text-[var(--color-text)] border-[var(--color-border)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]',
          className,
          {
            'border-red-500 focus:ring-red-500': error,
            'opacity-50 cursor-not-allowed': disabled,
            'focus:border-[var(--color-primary)]': !error && !disabled,
            'focus:border-[var(--color-border)]': error && !disabled,
          }
        )}>
        {placeholder && (
          <option value="" disabled hidden>
            {placeholder}
          </option>
        )}
        {children}
      </select>
      {error && <span className="text-sm text-red-500">{error}</span>}
    </div>
  );
};

export default Select;
