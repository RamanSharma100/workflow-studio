import clsx from 'clsx';
import type { InputHTMLAttributes } from 'react';

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
  type?: string;
  value?: string | number;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
};

const Input = ({
  label,
  error,
  value,
  onChange,
  placeholder,
  type = 'text',
  className = '',
  disabled = false,
  ...props
}: InputProps) => {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-sm font-medium text-text">{label}</label>
      )}
      <input
        {...props}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={clsx(
          'px-3 py-2 border rounded-md bg-transparent text-text border-border focus:outline-none focus:ring-2 focus:ring-text',
          className,
          {
            'border-red-500 focus:ring-red-500': error,
            'opacity-50 cursor-not-allowed': disabled,
            'focus:border-primary': !error && !disabled,
            'focus:border-border': error && !disabled,
          }
        )}
        disabled={disabled}
      />
      {error && <span className="text-sm text-red-500">{error}</span>}
    </div>
  );
};

export default Input;
