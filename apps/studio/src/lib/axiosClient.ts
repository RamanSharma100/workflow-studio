import axios from 'axios';

export const axiosClient = axios.create({
  baseURL:
    import.meta.env.VITE_APP_BACKEND_URL +
    import.meta.env.VITE_APP_BACKEND_URL_PREFIX,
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
