import clsx from 'clsx';
import { FaSpinner } from 'react-icons/fa6';
import type { ButtonHTMLAttributes } from 'react';
import { Link } from 'react-router-dom';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: React.ReactNode;
  variant?:
    | 'primary'
    | 'secondary'
    | 'outline'
    | 'icon'
    | 'iconActive'
    | 'iconSecondary'
    | 'danger'
    | 'success'
    | 'warning'
    | 'link';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  className?: string;
  onClick?: () => void;
  href?: string;
};

const base =
  'rounded-md font-semibold transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2';

const variants = {
  primary:
    'bg-[var(--color-primary)] text-white hover:opacity-90 focus:ring-[var(--color-primary)]',
  secondary:
    'bg-[var(--color-secondary)] text-white hover:opacity-90 focus:ring-[var(--color-secondary)]',
  outline:
    'border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface)]',
  icon: 'rounded-full bg-transparent hover:bg-[var(--color-surface)] text-[var(--color-text)] focus:ring-[var(--color-primary)]',
  iconActive:
    'rounded-full bg-[var(--color-primary)] text-white focus:ring-[var(--color-primary)]',
  iconSecondary:
    'rounded-full bg-transparent hover:bg-[var(--color-secondary)] text-[var(--color-secondary)] focus:ring-[var(--color-secondary)]',
  success:
    'rounded-full bg-[var(--color-success)] text-white hover:opacity-90 focus:ring-[var(--color-success)]',
  danger:
    'rounded-full bg-[var(--color-error)] text-white hover:opacity-90 focus:ring-[var(--color-error)]',
  warning:
    'rounded-full bg-[var(--color-warning)] text-white hover:opacity-90 focus:ring-[var(--color-warning)]',
  link: 'bg-transparent text-primary hover:opacity-90 focus:ring-[var(--color-primary)]',
};

const sizes = {
  sm: 'text-sm px-3 py-1.5',
  md: 'text-base px-4 py-2',
  lg: 'text-lg px-5 py-3',
};

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading,
  disabled,
  className,
  onClick,
  ...props
}: ButtonProps) => {
  if (props.href) {
    if (props.href?.startsWith('/')) {
      const { href, ...rest } = props;
      return (
        <Link
          {...(rest as any)}
          to={href}
          className={clsx(
            base,
            variants[variant],
            sizes[size],
            className,
            {
              'd-flex items-center justify-center': !loading,
            },
            {
              'opacity-50 cursor-not-allowed!': disabled || loading,
            },
          )}
          onClick={onClick as any}>
          {loading && <FaSpinner className="animate-spin mr-2" />}
          {children}
        </Link>
      );
    }

    const linkProps = props as React.AnchorHTMLAttributes<HTMLAnchorElement>;
    return (
      <a
        {...linkProps}
        className={clsx(
          base,
          variants[variant],
          sizes[size],
          className,
          {
            'd-flex items-center justify-center': !loading,
          },
          {
            'opacity-50 cursor-not-allowed!': disabled || loading,
          },
        )}
        onClick={onClick}>
        {loading && <FaSpinner className="animate-spin mr-2" />}
        {children}
      </a>
    );
  }
  return (
    <button
      {...props}
      className={clsx(
        base,
        variants[variant],
        sizes[size],
        className,
        {
          'opacity-50 cursor-not-allowed!': disabled || loading,
        },
        {
          'd-flex items-center justify-center': !loading,
        },
      )}
      disabled={disabled || loading}
      onClick={onClick}>
      {loading && <FaSpinner className="animate-spin mr-2" />}
      {children}
    </button>
  );
};

export default Button;
