import { axiosClient } from '@/lib/axiosClient';
import type { AppSession, AppUser, AppUserMetadata, AuthResponsePayload } from '@/types/auth';

const SESSION_STORAGE_KEY = 'workflow_studio_auth_session';

const extractErrorMessage = (err: unknown, fallback: string): string => {
  const anyErr = err as {
    response?: { data?: { error?: string; message?: string } | string };
    message?: string;
  };
  if (typeof anyErr?.response?.data === 'string' && anyErr.response.data.trim()) {
    return anyErr.response.data;
  }
  if (anyErr?.response?.data && typeof anyErr.response.data === 'object') {
    return anyErr.response.data.error || anyErr.response.data.message || fallback;
  }
  return anyErr?.message || fallback;
};

export const AuthService = {
  getStoredSession(): AppSession | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AppSession;
    } catch {
      return null;
    }
  },

  saveSession(session: AppSession | null): void {
    if (typeof window === 'undefined') return;
    if (!session) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return;
    }
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  },

  async login(email: string, password: string): Promise<AuthResponsePayload> {
    try {
      const data = (await axiosClient.post('/auth/login', {
        email,
        password,
      })) as unknown as AuthResponsePayload;
      if (data?.session) {
        this.saveSession(data.session);
      }
      return data;
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Invalid email or password'));
    }
  },

  async signup(email: string, password: string, name?: string): Promise<AuthResponsePayload> {
    try {
      const data = (await axiosClient.post('/auth/signup', {
        email,
        password,
        name,
      })) as unknown as AuthResponsePayload;
      if (data?.session) {
        this.saveSession(data.session);
      }
      return data;
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Signup failed'));
    }
  },

  async refresh(refreshToken: string): Promise<AuthResponsePayload> {
    try {
      const data = (await axiosClient.post('/auth/refresh', {
        refresh_token: refreshToken,
      })) as unknown as AuthResponsePayload;
      if (data?.session) {
        this.saveSession(data.session);
      }
      return data;
    } catch (err) {
      this.saveSession(null);
      throw new Error(extractErrorMessage(err, 'Session expired'));
    }
  },

  async getMe(accessToken: string): Promise<AppUser> {
    const res = (await axiosClient.get('/auth/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })) as unknown as { user: AppUser };
    return res.user;
  },

  async updateProfile(accessToken: string, metadata: AppUserMetadata): Promise<AppUser> {
    try {
      const res = (await axiosClient.patch('/auth/profile', metadata, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })) as unknown as { user: AppUser };
      const existing = this.getStoredSession();
      if (existing && res?.user) {
        this.saveSession({ ...existing, user: res.user });
      }
      return res.user;
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Failed to update profile'));
    }
  },

  async changePassword(accessToken: string, password: string): Promise<void> {
    try {
      await axiosClient.post(
        '/auth/change-password',
        { password },
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Failed to change password'));
    }
  },

  async forgotPassword(email: string): Promise<void> {
    try {
      await axiosClient.post('/auth/forgot-password', { email });
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Failed to send password reset request'));
    }
  },

  async resetPassword(password: string, token?: string, accessToken?: string): Promise<void> {
    try {
      await axiosClient.post(
        '/auth/reset-password',
        { password, token },
        accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : undefined,
      );
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Failed to reset password'));
    }
  },
};
