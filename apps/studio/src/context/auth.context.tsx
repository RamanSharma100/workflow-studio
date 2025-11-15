import { useEffect, useReducer } from 'react';

import { supabase } from '../helpers/supabase';
import { AuthContext, initialState, type InitialStateType } from './contexts';

const authReducer = (
  state: InitialStateType,
  action: any
): InitialStateType => {
  switch (action.type) {
    case 'SET_USER':
      return {
        ...state,
        user: action.payload?.user,
        session: action.payload?.session,
        isAuthenticated: !!action.payload?.user,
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
    return new Promise<void>((resolve, reject) => {
      (async () => {
        dispatch({ type: 'SET_LOADING', payload: true });
        try {
          const {
            data: { user, session },
            error,
          } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (error) throw error;
          dispatch({ type: 'SET_USER', payload: { user, session } });
          resolve();
        } catch (error: any) {
          dispatch({ type: 'SET_ERROR', payload: error.message });
          if (error.message.includes('not confirmed')) {
            await supabase.auth.resend({ type: 'signup', email });
          }
          reject(error);
          throw error;
        } finally {
          dispatch({ type: 'SET_LOADING', payload: false });
        }
      })();
    });
  };

  const signOut = async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      await supabase.auth.signOut();
      dispatch({ type: 'SET_USER', payload: { user: null, session: null } });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const signUp = async (email: string, password: string) => {
    return new Promise<void>((resolve, reject) => {
      (async () => {
        dispatch({ type: 'SET_LOADING', payload: true });
        try {
          const {
            data: { user, session },
            error,
          } = await supabase.auth.signUp({
            email,
            password,
          });
          if (error) throw error;
          dispatch({ type: 'SET_USER', payload: { user, session } });
          resolve();
        } catch (error: any) {
          dispatch({ type: 'SET_ERROR', payload: error.message });
          reject(error);
          throw error;
        } finally {
          dispatch({ type: 'SET_LOADING', payload: false });
        }
      })();
    });
  };

  const forgotPassword = async (email: string) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const resetPassword = async (password: string) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const getUser = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user || session) {
        dispatch({ type: 'SET_USER', payload: { user, session } });
      }
    } catch (error: any) {
      console.error('Get user error:', error);
      dispatch({ type: 'SET_ERROR', payload: error.message });
      throw error;
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  useEffect(() => {
    getUser();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (
          event === 'SIGNED_IN' ||
          event === 'TOKEN_REFRESHED' ||
          event === 'INITIAL_SESSION'
        ) {
          dispatch({
            type: 'SET_USER',
            payload: { user: session?.user || null, session },
          });
        } else if (event === 'SIGNED_OUT') {
          dispatch({
            type: 'SET_USER',
            payload: { user: null, session: null },
          });
        }
      }
    );

    return () => {
      authListener?.subscription.unsubscribe();
    };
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
