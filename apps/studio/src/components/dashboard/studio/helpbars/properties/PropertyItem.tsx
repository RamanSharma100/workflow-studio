import { Input } from '@/shared';

type PropertyItemProps = {
  label: string;
  type: 'text' | 'number' | 'select' | 'checkbox' | 'textarea';
  value: string | number | boolean;
  onChange: (value: string | number | boolean) => void;
  options?: { label: string; value: string | number }[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
};

const PropertyItem = ({
  label: labelText,
  type,
  value,
  onChange,
  //   options,
  placeholder,
  disabled,
  className,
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
          className={className}
        />
      )}
    </div>
  );
};

export default PropertyItem;
