import clsx from 'clsx';
import type { HTMLAttributes } from 'react';

type CardProps = HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode;
  className?: string;
  shadow?: 'small' | 'medium' | 'large';
  rounded?: 'small' | 'medium' | 'large';
};

const base =
  'rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] p-4 shadow-sm';

const shadows = {
  small: 'shadow-sm',
  medium: 'shadow-md',
  large: 'shadow-lg',
};

const roundedStyles = {
  small: 'rounded-sm',
  medium: 'rounded-md',
  large: 'rounded-lg',
};

const Card = ({
  children,
  className = '',
  shadow = 'small',
  rounded = 'small',
  ...props
}: CardProps) => {
  return (
    <div
      {...props}
      className={clsx(
        base,
        {
          [shadows[shadow as keyof typeof shadows] || '']: shadow,
          [roundedStyles[rounded as keyof typeof roundedStyles] || '']: rounded,
        },
        className
      )}>
      {children}
    </div>
  );
};

export default Card;
