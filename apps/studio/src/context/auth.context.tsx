import { useEffect, useReducer } from 'react';

import { AuthService } from '@/services/auth.service';
import type { AppUserMetadata } from '@/types/auth';
import { AuthContext, initialState, type InitialStateType } from './contexts';

const authReducer = (
  state: InitialStateType,
  action: any,
): InitialStateType => {
  switch (action.type) {
    case 'SET_USER':
      return {
        ...state,
        user: action.payload?.user ?? null,
        session: action.payload?.session ?? null,
        isAuthenticated: Boolean(action.payload?.user),
      };
    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload,
      };
    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload,
      };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  const signIn = async (email: string, password: string) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: null });
    try {
      const { user, session } = await AuthService.login(email, password);
      dispatch({ type: 'SET_USER', payload: { user, session } });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const signOut = async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      AuthService.saveSession(null);
      dispatch({ type: 'SET_USER', payload: { user: null, session: null } });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const signUp = async (email: string, password: string) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: null });
    try {
      const { user, session } = await AuthService.signup(email, password);
      dispatch({ type: 'SET_USER', payload: { user, session } });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const forgotPassword = async (email: string) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      await AuthService.forgotPassword(email);
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const resetPassword = async (password: string, token?: string) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      await AuthService.resetPassword(
        password,
        token,
        state.session?.access_token,
      );
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const updateProfile = async (metadata: AppUserMetadata) => {
    if (!state.session?.access_token) {
      throw new Error('Not authenticated');
    }
    const updatedUser = await AuthService.updateProfile(
      state.session.access_token,
      metadata,
    );
    const nextSession = { ...state.session, user: updatedUser };
    dispatch({
      type: 'SET_USER',
      payload: { user: updatedUser, session: nextSession },
    });
  };

  const changePassword = async (newPassword: string) => {
    if (!state.session?.access_token) {
      throw new Error('Not authenticated');
    }
    await AuthService.changePassword(state.session.access_token, newPassword);
  };

  useEffect(() => {
    const hydrateSession = async () => {
      try {
        const stored = AuthService.getStoredSession();
        if (!stored?.access_token) {
          return;
        }

        const nowSec = Math.floor(Date.now() / 1000);
        if (stored.expires_at && stored.expires_at - 60 <= nowSec && stored.refresh_token) {
          const refreshed = await AuthService.refresh(stored.refresh_token);
          dispatch({
            type: 'SET_USER',
            payload: { user: refreshed.user, session: refreshed.session },
          });
          return;
        }

        try {
          const freshUser = await AuthService.getMe(stored.access_token);
          const nextSession = { ...stored, user: freshUser };
          AuthService.saveSession(nextSession);
          dispatch({
            type: 'SET_USER',
            payload: { user: freshUser, session: nextSession },
          });
        } catch {
          if (stored.refresh_token) {
            const refreshed = await AuthService.refresh(stored.refresh_token);
            dispatch({
              type: 'SET_USER',
              payload: { user: refreshed.user, session: refreshed.session },
            });
          } else {
            AuthService.saveSession(null);
          }
        }
      } catch {
        AuthService.saveSession(null);
        dispatch({ type: 'SET_USER', payload: { user: null, session: null } });
      } finally {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    };

    hydrateSession();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: state.user,
        session: state.session,
        signIn,
        signOut,
        signUp,
        forgotPassword,
        resetPassword,
        updateProfile,
        changePassword,
        isLoading: state.isLoading,
        error: state.error,
        isAuthenticated: state.isAuthenticated,
        state,
        dispatch,
      }}>
      {children}
    </AuthContext.Provider>
  );
};
