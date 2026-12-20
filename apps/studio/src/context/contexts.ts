import { createContext, type Dispatch } from 'react';

import { ToastStore } from '@/shared';
import type { FlowAction, FlowState } from '@/types/flowstate';
import type { ToastType } from '@/shared/ui/Toast/ToastStore';
import type { AppSession, AppUser, AppUserMetadata } from '@/types/auth';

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

export type InitialStateType = {
  user: AppUser | null;
  session: AppSession | null;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;
};

export type AuthContextType = {
  user: AppUser | null;
  session: AppSession | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (newPassword: string, token?: string) => Promise<void>;
  updateProfile: (metadata: AppUserMetadata) => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  state: InitialStateType;
  dispatch: Dispatch<any>;
};

export const initialState: InitialStateType = {
  user: null,
  session: null,
  isLoading: true,
  error: null,
  isAuthenticated: false,
};

export const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  signIn: async () => {},
  signOut: async () => {},
  signUp: async () => {},
  forgotPassword: async () => {},
  resetPassword: async () => {},
  updateProfile: async () => {},
  changePassword: async () => {},
  isLoading: false,
  error: null,
  isAuthenticated: false,
  state: initialState,
  dispatch: () => {},
});
