import clsx from 'clsx';
import type { HTMLAttributes } from 'react';

type CardProps = HTMLAttributes<HTMLDivElement> & {
  children?: React.ReactNode;
  className?: string;
  shadow?: 'small' | 'medium' | 'large' | 'none';
  rounded?: 'small' | 'medium' | 'large' | 'xl' | 'full';
  loading?: boolean;
  number?: number;
  hover?: boolean;
};

const base =
  'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 transition-all duration-300';

const shadows = {
  none: '',
  small: 'shadow-sm hover:shadow-md',
  medium: 'shadow-md hover:shadow-lg',
  large: 'shadow-lg hover:shadow-xl',
};

const roundedStyles = {
  small: 'rounded-sm',
  medium: 'rounded-md',
  large: 'rounded-lg',
  xl: 'rounded-xl',
  full: 'rounded-full',
};

const Card = ({
  children,
  className = '',
  shadow = 'small',
  rounded = 'medium',
  loading = false,
  number = 1,
  hover = false,
  ...props
}: CardProps) => {
  const computedClassName = clsx(
    base,
    shadows[shadow as keyof typeof shadows],
    roundedStyles[rounded as keyof typeof roundedStyles],
    hover && 'hover:scale-[1.02]',
    className
  );

  return (
    <>
      {new Array(number).fill(null).map((_, index) => (
        <div key={`card-${index}`} {...props} className={computedClassName}>
          {loading ? (
            <div className="animate-pulse p-6">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-4 w-3/4"></div>
              <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-2 w-1/2"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
            </div>
          ) : (
            children
          )}
        </div>
      ))}
    </>
  );
};

export default Card;
