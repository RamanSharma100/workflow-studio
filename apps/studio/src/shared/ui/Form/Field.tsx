import type {
  InputHTMLAttributes,
  TextareaHTMLAttributes,
  ReactNode,
} from 'react';
import { useFormContext, Controller } from 'react-hook-form';
import clsx from 'clsx';
import { Input, Select } from '../';

type FieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement | HTMLSelectElement>,
  'type'
> &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'type'> & {
    name: string;
    label?: string;
    type?: 'text' | 'number' | 'email' | 'password' | 'select' | 'textarea';
    options?: { label: string; value: string | number }[]; // For select type
    className?: string;
    placeholder?: string;
    children?: ReactNode; // For nested options if prefer manual
  };

export const Field = ({
  name,
  label,
  type = 'text',
  options,
  className,
  children,
  ...props
}: FieldProps) => {
  const { control } = useFormContext();

  return (
    <Controller
      name={name}
      control={control}
      render={({
        field: { onChange, onBlur, value },
        fieldState: { error },
      }) => {
        if (type === 'select') {
          return (
            <Select
              label={label}
              error={error?.message}
              onChange={onChange}
              onBlur={onBlur}
              value={value || ''}
              className={className}
              disabled={props.disabled}
              placeholder={props.placeholder}>
              {options
                ? options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))
                : children}
            </Select>
          );
        }

        if (type === 'textarea') {
          return (
            <div className="flex flex-col gap-1">
              {label && (
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {label}
                </label>
              )}
              <textarea
                onChange={onChange}
                onBlur={onBlur}
                value={value || ''}
                disabled={props.disabled}
                placeholder={props.placeholder}
                className={clsx(
                  'px-3 py-2 border rounded-md bg-transparent text-gray-900 dark:text-white border-gray-300 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
                  className,
                  error &&
                    'border-red-500 focus:ring-red-500 focus:border-red-500',
                )}
                {...(props as any)}
              />
              {error?.message && (
                <span className="text-sm text-red-500">{error.message}</span>
              )}
            </div>
          );
        }

        return (
          <Input
            label={label}
            type={type}
            error={error?.message}
            onChange={onChange}
            onBlur={onBlur}
            value={value || ''}
            className={className}
            disabled={props.disabled}
            placeholder={props.placeholder}
            {...(props as any)}
          />
        );
      }}
    />
  );
};
