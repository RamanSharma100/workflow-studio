import clsx from 'clsx';
import { type CSSProperties, type HTMLAttributes } from 'react';
import { Link } from 'react-router-dom';
import type { IconType } from 'react-icons';

export type NavItem = {
  label: string;
  icon?: IconType;
  onClick?: () => void;
  href?: string;
  badge?: {
    count?: number;
    text?: string;
    color?: 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'gray';
    variant?: 'solid' | 'outline' | 'dot';
  };
  active?: boolean;
};

type SidebarProps = HTMLAttributes<HTMLDivElement> & {
  children?: React.ReactNode;
  className?: string;
  width?: string;
  position?: 'left' | 'right';
  logo?: React.ReactElement | string;
  navItems?: NavItem[];
  logoclassname?: string;
  logostyle?: CSSProperties;
  navclassname?: string;
  navstyle?: CSSProperties;
  navitemclassname?: string;
  navitemstyle?: CSSProperties;
  open?: boolean;
};

const Sidebar = ({
  children,
  className = '',
  width = '200px',
  position = 'left',
  logo,
  navItems = [],
  open = true,
  ...props
}: SidebarProps) => {
  const renderBadge = (badge?: NavItem['badge']) => {
    if (!badge) return null;

    const { count, text, color = 'red', variant = 'solid' } = badge;

    if (variant === 'dot') {
      return (
        <span
          className={clsx(
            'w-2 h-2 rounded-full ml-auto',
            // Color classes
            color === 'red' && 'bg-red-500',
            color === 'blue' && 'bg-blue-500',
            color === 'green' && 'bg-green-500',
            color === 'yellow' && 'bg-yellow-500',
            color === 'purple' && 'bg-purple-500',
            color === 'gray' && 'bg-gray-500'
          )}
        />
      );
    }

    const displayText =
      count !== undefined ? (count > 99 ? '99+' : count.toString()) : text;

    if (!displayText) return null;

    return (
      <span
        className={clsx(
          'ml-auto min-w-5 h-5 text-xs font-medium rounded-full flex items-center justify-center px-1',
          // Variant and color classes
          variant === 'solid' && [
            color === 'red' && 'bg-red-500 text-white',
            color === 'blue' && 'bg-blue-500 text-white',
            color === 'green' && 'bg-green-500 text-white',
            color === 'yellow' && 'bg-yellow-500 text-black',
            color === 'purple' && 'bg-purple-500 text-white',
            color === 'gray' && 'bg-gray-500 text-white',
          ],
          variant === 'outline' && [
            'bg-transparent border',
            color === 'red' && 'border-red-500 text-red-500',
            color === 'blue' && 'border-blue-500 text-blue-500',
            color === 'green' && 'border-green-500 text-green-500',
            color === 'yellow' && 'border-yellow-500 text-yellow-500',
            color === 'purple' && 'border-purple-500 text-purple-500',
            color === 'gray' && 'border-gray-500 text-gray-500',
          ]
        )}>
        {displayText}
      </span>
    );
  };
  return (
    <aside
      className={clsx(
        'min-h-screen bg-bg dark:bg-bg-dark shadow-lg flex flex-col transition-all',
        'md:w-sidebar-width transition-all',
        position === 'right' ? 'right-0' : 'left-0',
        open ? 'block' : 'hidden',
        className
      )}
      style={
        { '--sidebar-width': width } as CSSProperties & {
          '--sidebar-width': string;
        }
      }
      {...props}>
      <div
        className={clsx(
          'p-3 md:p-4 text-lg md:text-xl font-bold flex items-center text-text dark:text-text-dark',
          props.logoclassname
        )}
        style={props.logostyle}>
        {logo}
      </div>
      <nav
        className={clsx('flex-1', props.navclassname)}
        style={props.navstyle}>
        {navItems.map(({ label, icon: Icon, href, onClick, badge, active }) =>
          href ? (
            <Link
              key={label}
              to={href}
              className={clsx(
                'flex items-center px-3 py-2.5 mx-1 mb-1 text-sm text-[var(--color-text)] dark:text-[var(--color-text-dark)] hover:bg-[var(--color-surface)] dark:hover:bg-[var(--color-surface-dark)] transition rounded-lg',
                active &&
                  'bg-[var(--color-surface)] dark:bg-[var(--color-surface-dark)]',
                props.navitemclassname
              )}
              style={props.navitemstyle}
              onClick={onClick}>
              {Icon &&
                (typeof Icon === 'string' ? (
                  <span className="mr-3 text-lg">{Icon}</span>
                ) : (
                  <Icon className="mr-3 text-lg flex-shrink-0" />
                ))}
              <span className="flex-1 truncate">{label}</span>
              {renderBadge(badge)}
            </Link>
          ) : (
            <button
              key={label}
              className={clsx(
                'flex items-center w-full px-3 py-2.5 mx-1 mb-1 text-sm text-[var(--color-text)] dark:text-[var(--color-text-dark)] hover:bg-[var(--color-surface)] dark:hover:bg-[var(--color-surface-dark)] transition text-left rounded-lg',
                active &&
                  'bg-[var(--color-surface)] dark:bg-[var(--color-surface-dark)]',
                props.navitemclassname
              )}
              style={props.navitemstyle}
              onClick={onClick}>
              {Icon &&
                (typeof Icon === 'string' ? (
                  <span className="mr-3 text-lg">{Icon}</span>
                ) : (
                  <Icon className="mr-3 text-lg flex-shrink-0" />
                ))}
              <span className="flex-1 truncate">{label}</span>
              {renderBadge(badge)}
            </button>
          )
        )}
      </nav>
    </aside>
  );
};

export default Sidebar;
