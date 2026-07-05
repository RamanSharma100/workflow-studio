import { type ReactNode } from 'react';
import clsx from 'clsx';
import Button from '../Button';

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  className?: string;
};

const Modal = ({ isOpen, onClose, title, children, className }: ModalProps) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 dark:bg-black/60"
      aria-modal="true"
      role="dialog"
      tabIndex={-1}>
      <div
        className={clsx(
          'bg-bg text-text rounded-xl shadow-2xl max-w-lg w-full mx-4 border border-border',
          className
        )}>
        <div className="flex justify-between items-center px-6 py-4 border-b border-border">
          {title && <h2 className="text-lg font-semibold text-text">{title}</h2>}
          <button
            onClick={onClose}
            className="text-text-muted hover:text-text transition-colors rounded-lg p-1 hover:bg-surface focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label="Close modal"
            type="button">
            <span aria-hidden="true" className="text-xl leading-none">&times;</span>
          </button>
        </div>
        <div className="px-6 py-4">{children}</div>
      </div>
    </div>
  );
};

export default Modal;
