import { createContext, useEffect, useReducer } from 'react';

import { supabase } from '../helpers/supabase';
import type { Session, User } from '@supabase/supabase-js';

type AuthContextType = {
  user: User | null;
  session: Session | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;
};

export const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  signIn: async () => {},
  signOut: async () => {},
  signUp: async () => {},
  isLoading: false,
  error: null,
  isAuthenticated: false,
});

type InitialStateType = {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;
};

const initialState: InitialStateType = {
  user: null,
  session: null,
  isLoading: true,
  error: null,
  isAuthenticated: false,
};

const authReducer = (
  state: InitialStateType,
  action: any
): InitialStateType => {
  switch (action.type) {
    case 'SET_USER':
      return {
        ...state,
        user: action.payload.user,
        session: action.payload.session,
        isAuthenticated: !!action.payload.user,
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
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const signOut = async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      await supabase.auth.signOut();
      dispatch({ type: 'SET_USER', payload: { user: null, session: null } });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const signUp = async (email: string, password: string) => {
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
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const getUser = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user || session) {
      dispatch({ type: 'SET_USER', payload: { user, session } });
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  useEffect(() => {
    getUser();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
          dispatch({
            type: 'SET_USER',
            payload: { user: session?.user || null, session },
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
        isLoading: state.isLoading,
        error: state.error,
        isAuthenticated: state.isAuthenticated,
      }}>
      {children}
    </AuthContext.Provider>
  );
};
