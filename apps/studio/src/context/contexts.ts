import { createContext, type Dispatch } from 'react';

import { ToastStore } from '@/shared';
import type { FlowAction, FlowState } from '@/types/flowstate';
import type { ToastType } from '@/shared/ui/Toast/ToastStore';

export const toastStore = new ToastStore();
export const WorkflowContext = createContext<{
  state: FlowState;
  dispatch: Dispatch<FlowAction>;
} | null>(null);

export type ToastContextProps = {
  show: (message: string, type?: ToastType) => void;
  info: (message: string) => void;
  success: (message: string) => void;
  warning: (message: string) => void;
  error: (message: string) => void;
};

export const ToastContext = createContext<ToastContextProps | undefined>(
  undefined
);
