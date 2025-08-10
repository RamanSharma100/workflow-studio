import { type ReactNode } from 'react';

import type { ToastType } from '@/shared/ui/Toast/ToastStore';

import { ToastContext, toastStore } from './contexts';

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const show = (message: string, type: ToastType = 'info') =>
    toastStore.show(message, type);
  const info = (message: string) => show(message, 'info');
  const success = (message: string) => show(message, 'success');
  const warning = (message: string) => show(message, 'warning');
  const error = (message: string) => show(message, 'error');

  return (
    <ToastContext.Provider value={{ show, info, success, warning, error }}>
      {children}
    </ToastContext.Provider>
  );
};

export default ToastProvider;
