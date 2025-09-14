import { Input, Select } from '@/shared';

type PropertyItemProps = {
  label: string;
  type: 'text' | 'number' | 'select' | 'checkbox' | 'textarea';
  value: string | number | boolean | (string | number | boolean)[];
  onChange: (
    value: string | number | boolean | (string | number | boolean)[]
  ) => void;
  options?: { label: string; value: string | number }[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  readOnly?: boolean;
};

const PropertyItem = ({
  label: labelText,
  type,
  value,
  onChange,
  options,
  placeholder,
  disabled,
  className,
  readOnly,
}: PropertyItemProps) => {
  return (
    <div className="space-y-2">
      {/* <label className="text-sm capitalize font-medium text-[var(--color-text)]">
        {labelText}
      </label> */}
      {['text', 'number'].includes(type) && (
        <Input
          type={type}
          label={labelText}
          value={value as string | number}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          className={className}
        />
      )}
      {type === 'checkbox' && (
        <div className="flex flex-col space-y-2">
          {Array.isArray(options) && options.length > 0 ? (
            options.map((opt) => (
              <label
                key={String(opt.value)}
                className="flex gap-2 items-center space-x-2 text-sm capitalize font-medium text-[var(--color-text)]">
                <Input
                  type="checkbox"
                  checked={
                    Array.isArray(value)
                      ? (value as Array<string | number | boolean>).includes(
                          opt.value
                        )
                      : value === opt.value
                  }
                  onChange={(e) => {
                    if (Array.isArray(value)) {
                      const arr = value as Array<string | number>;
                      if (e.target.checked) {
                        onChange([...arr, opt.value]);
                      } else {
                        onChange(arr.filter((v) => v !== opt.value));
                      }
                    } else {
                      onChange(e.target.checked ? opt.value : '');
                    }
                  }}
                  disabled={disabled}
                />
                {opt.label}
              </label>
            ))
          ) : (
            <label className="flex items-center gap-2 text-sm font-medium capitalize text-[var(--color-text)]">
              <input
                type="checkbox"
                checked={Boolean(value)}
                onChange={(e) => onChange(e.target.checked)}
                disabled={disabled}
                className="form-checkbox h-4 w-4 accent-[var(--color-primary)]"
              />
              <span>{labelText}</span>
            </label>
          )}
        </div>
      )}

      {type === 'select' && (
        <Select
          label={labelText}
          value={value as string | number}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className={className}>
          {options?.map((opt) => (
            <option key={String(opt.value)} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      )}
    </div>
  );
};

export default PropertyItem;
