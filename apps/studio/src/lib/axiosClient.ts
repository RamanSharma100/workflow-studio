import axios from 'axios';
import { API_FALLBACK_URL } from '@/lib/constants';

const backendBase = (
  (import.meta.env.VITE_APP_BACKEND_URL as string | undefined)?.trim() ||
  API_FALLBACK_URL
).replace(/\/+$/, '');
const backendPrefix =
  (import.meta.env.VITE_APP_BACKEND_URL_PREFIX as string | undefined)?.trim() ||
  '/api';

export const axiosClient = axios.create({
  baseURL: `${backendBase}${backendPrefix}`,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use((config) => {
  const isAuthAllowed = config.headers?.['x-auth-allowed'] !== false;
  if (isAuthAllowed) {
    let token = '';
    const authHeader = config.headers?.['Authorization'];
    if (typeof authHeader === 'string') {
      token = authHeader.split(' ')[1] || '';
    }
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
  }

  delete config.headers['x-auth-allowed'];
  return config;
});

axiosClient.interceptors.response.use(
  (response) => {
    return response.data || response;
  },
  (error) => Promise.reject(error),
);
