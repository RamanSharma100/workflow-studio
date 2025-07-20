import clsx from 'clsx';
import { Link } from 'react-router-dom';
import { useState, useRef, useEffect } from 'react';

import type { CSSProperties, HTMLAttributes } from 'react';
import type { IconType } from 'react-icons';

export type TopbarAction = {
  label: string;
  icon?: IconType;
  image?: string;
  imageAlt?: string;
  onClick?: () => void;
  href?: string;
  children?: TopbarAction[];
  isDropdown?: boolean;
  disabled?: boolean;
  divider?: boolean;
  badge?: {
    count?: number;
    text?: string;
    color?: 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'gray';
    variant?: 'solid' | 'outline' | 'dot';
    position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  };
};

type TopbarProps = HTMLAttributes<HTMLElement> & {
  children?: React.ReactNode;
  className?: string;
  height?: string;
  position?: 'top' | 'bottom';
  title?: React.ReactElement | string;
  actions?: TopbarAction[];
  leftContent?: React.ReactNode;
  rightContent?: React.ReactNode;
  actionclassname?: string;
  actionstyle?: CSSProperties;
  titleclassname?: string;
  titlestyle?: CSSProperties;
  centerclassname?: string;
  centerstyle?: CSSProperties;
};

const Topbar = ({
  children,
  className = '',
  height = '64px',
  position = 'top',
  title,
  actions = [],
  leftContent,
  rightContent,
  ...props
}: TopbarProps) => {
  const [openDropdowns, setOpenDropdowns] = useState<Set<string>>(new Set());
  const dropdownRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const toggleDropdown = (actionLabel: string) => {
    setOpenDropdowns((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(actionLabel)) {
        newSet.delete(actionLabel);
      } else {
        newSet.clear(); // Close other dropdowns
        newSet.add(actionLabel);
      }
      return newSet;
    });
  };

  const closeDropdown = (actionLabel: string) => {
    setOpenDropdowns((prev) => {
      const newSet = new Set(prev);
      newSet.delete(actionLabel);
      return newSet;
    });
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      let shouldClose = true;

      dropdownRefs.current.forEach((ref) => {
        if (ref && ref.contains(target)) {
          shouldClose = false;
        }
      });

      if (shouldClose) {
        setOpenDropdowns(new Set());
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const renderIconOrImage = (
    icon?: IconType,
    image?: string,
    imageAlt?: string,
    size = 'text-lg'
  ) => {
    if (image) {
      return (
        <img
          src={image}
          alt={imageAlt || 'Action image'}
          className={clsx(
            'rounded-full object-cover',
            size === 'text-lg' ? 'w-6 h-6' : 'w-5 h-5'
          )}
        />
      );
    }

    if (icon) {
      const IconComponent = icon;
      return typeof icon === 'string' ? (
        <span className={size}>{icon}</span>
      ) : (
        <IconComponent className={size} />
      );
    }

    return null;
  };

  const renderBadge = (badge?: TopbarAction['badge']) => {
    if (!badge) return null;

    const {
      count,
      text,
      color = 'red',
      variant = 'solid',
      position = 'top-right',
    } = badge;

    if (variant === 'dot') {
      return (
        <span
          className={clsx(
            'absolute w-2 h-2 rounded-full',
            // Position classes
            position === 'top-right' && '-top-0.5 -right-0.5',
            position === 'top-left' && '-top-0.5 -left-0.5',
            position === 'bottom-right' && '-bottom-0.5 -right-0.5',
            position === 'bottom-left' && '-bottom-0.5 -left-0.5',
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
          'absolute min-w-5 h-5 text-xs font-medium rounded-full flex items-center justify-center px-1',
          // Position classes
          position === 'top-right' && '-top-2 -right-2',
          position === 'top-left' && '-top-2 -left-2',
          position === 'bottom-right' && '-bottom-2 -right-2',
          position === 'bottom-left' && '-bottom-2 -left-2',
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
            'bg-white dark:bg-gray-800 border',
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

  const renderAction = (action: TopbarAction) => {
    const {
      label,
      icon: Icon,
      image,
      imageAlt,
      href,
      onClick,
      children,
      isDropdown,
      disabled,
      badge,
    } = action;
    const hasDropdown = isDropdown || (children && children.length > 0);
    const isOpen = openDropdowns.has(label);

    if (hasDropdown) {
      return (
        <div
          key={label + 'dropdown'}
          className="relative"
          ref={(el) => {
            if (el) {
              dropdownRefs.current.set(label, el);
            } else {
              dropdownRefs.current.delete(label);
            }
          }}>
          <div className="relative">
            <button
              className={clsx(
                'flex items-center gap-1 text-sm text-[var(--color-text)] dark:text-[var(--color-text-dark)] hover:bg-[var(--color-surface)] dark:hover:bg-[var(--color-surface-dark)] transition p-2 rounded',
                disabled && 'opacity-50 cursor-not-allowed',
                props.actionclassname
              )}
              style={props.actionstyle}
              onClick={() => !disabled && toggleDropdown(label)}
              disabled={disabled}
              title={label}>
              {renderIconOrImage(Icon, image, imageAlt)}
              {label && <span>{label}</span>}
            </button>
            {renderBadge(badge)}
          </div>

          {/* Dropdown Menu */}
          {isOpen && children && (
            <div className="absolute right-0 top-full mt-1 min-w-48 bg-[var(--color-bg)] dark:bg-[var(--color-bg-dark)] border border-[var(--color-border)] dark:border-[var(--color-border-dark)] rounded-md shadow-lg z-50">
              {children.map((childAction, index) => (
                <div key={childAction.label + '_' + index}>
                  {childAction.divider ? (
                    <div className="border-t border-[var(--color-border)] dark:border-[var(--color-border-dark)] my-1" />
                  ) : childAction.href ? (
                    <Link
                      to={childAction.href}
                      className={clsx(
                        'flex items-center gap-2 px-3 py-2 text-sm text-[var(--color-text)] dark:text-[var(--color-text-dark)] hover:bg-[var(--color-surface)] dark:hover:bg-[var(--color-surface-dark)] transition first:rounded-t-md last:rounded-b-md relative',
                        childAction.disabled && 'opacity-50 cursor-not-allowed'
                      )}
                      onClick={() => {
                        if (!childAction.disabled) {
                          childAction.onClick?.();
                          closeDropdown(label);
                        }
                      }}
                      title={childAction.label}>
                      <div className="relative">
                        {renderIconOrImage(
                          childAction.icon,
                          childAction.image,
                          childAction.imageAlt,
                          'text-base'
                        )}
                        {renderBadge(childAction.badge)}
                      </div>
                      <span>{childAction.label}</span>
                    </Link>
                  ) : (
                    <button
                      className={clsx(
                        'w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--color-text)] dark:text-[var(--color-text-dark)] hover:bg-[var(--color-surface)] dark:hover:bg-[var(--color-surface-dark)] transition first:rounded-t-md last:rounded-b-md text-left relative',
                        childAction.disabled && 'opacity-50 cursor-not-allowed'
                      )}
                      onClick={() => {
                        if (!childAction.disabled) {
                          childAction.onClick?.();
                          closeDropdown(label);
                        }
                      }}
                      disabled={childAction.disabled}
                      title={childAction.label}>
                      <div className="relative">
                        {renderIconOrImage(
                          childAction.icon,
                          childAction.image,
                          childAction.imageAlt,
                          'text-base'
                        )}
                        {renderBadge(childAction.badge)}
                      </div>
                      <span>{childAction.label}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // Regular action (non-dropdown)
    return href ? (
      <div key={label + 'button'} className="relative">
        <Link
          to={href}
          className={clsx(
            'flex items-center gap-1 text-sm text-[var(--color-text)] dark:text-[var(--color-text-dark)] hover:bg-[var(--color-surface)] dark:hover:bg-[var(--color-surface-dark)] transition p-2 rounded',
            disabled && 'opacity-50 cursor-not-allowed pointer-events-none',
            props.actionclassname
          )}
          style={props.actionstyle}
          onClick={onClick}
          title={label}>
          {renderIconOrImage(Icon, image, imageAlt)}
          {label && <span>{label}</span>}
        </Link>
        {renderBadge(badge)}
      </div>
    ) : (
      <div key={label + 'button'} className="relative">
        <button
          className={clsx(
            'flex items-center gap-1 text-sm text-[var(--color-text)] dark:text-[var(--color-text-dark)] hover:bg-[var(--color-surface)] dark:hover:bg-[var(--color-surface-dark)] transition p-2 rounded',
            disabled && 'opacity-50 cursor-not-allowed',
            props.actionclassname
          )}
          style={props.actionstyle}
          onClick={onClick}
          disabled={disabled}
          title={label}>
          {renderIconOrImage(Icon, image, imageAlt)}
          {label && <span>{label}</span>}
        </button>
        {renderBadge(badge)}
      </div>
    );
  };
  return (
    <header
      className={clsx(
        'w-full bg-[var(--color-bg)] dark:bg-[var(--color-bg-dark)] border-b border-[var(--color-border)] dark:border-[var(--color-border-dark)] flex items-center justify-between px-3 md:px-6 sticky z-30 transition-all',
        position === 'bottom' ? 'bottom-0' : 'top-0',
        className
      )}
      style={{ height }}
      {...props}>
      {/* Left Section */}
      <div
        className={clsx(
          'flex items-center text-lg font-semibold text-[var(--color-text)] dark:text-[var(--color-text-dark)] min-w-0 flex-1 md:flex-none',
          props.titleclassname
        )}
        style={props.titlestyle}>
        {leftContent || title}
      </div>

      {/* Center Section */}
      {children && (
        <div
          className={clsx(
            'hidden md:flex items-center flex-1 justify-center',
            props.centerclassname
          )}
          style={props.centerstyle}>
          {children}
        </div>
      )}

      {/* Right Section */}
      <div
        className={clsx(
          'flex items-center gap-2 md:gap-4 flex-shrink-0',
          props.actionclassname
        )}
        style={props.actionstyle}>
        {rightContent || <>{actions.map(renderAction)}</>}
      </div>
    </header>
  );
};

export default Topbar;
