import { createContext, type ReactNode } from 'react';

import ToastStore from '../shared/ui/Toast/ToastStore';
import type { ToastType } from '../shared/ui/Toast/ToastStore';

export const toastStore = new ToastStore();

type ToastContextProps = {
  show: (message: string, type?: ToastType) => void;
  info: (message: string) => void;
  success: (message: string) => void;
  warning: (message: string) => void;
  error: (message: string) => void;
};

export const ToastContext = createContext<ToastContextProps | undefined>(
  undefined
);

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
