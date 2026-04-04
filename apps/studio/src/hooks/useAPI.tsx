import useAuth from './useAuth';
import { axiosClient } from '../lib/axiosClient';

export type UseAPIReturn = {
  get: (url: string, params?: Record<string, any>) => Promise<any>;
  post: (url: string, data?: Record<string, any>) => Promise<any>;
  put: (url: string, data?: Record<string, any>) => Promise<any>;
  delete: (url: string, params?: Record<string, any>) => Promise<any>;
  patch: (url: string, data?: Record<string, any>) => Promise<any>;
};

const useAPI = (auth: boolean = false): UseAPIReturn => {
  const { session } = useAuth();

  const getHeaders = () => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (auth && session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
      console.log(
        '🔍 useAPI - Using Bearer token, token starts with:',
        session.access_token.substring(0, 50) + '...',
      );
    } else if (auth) {
      console.log('🔍 useAPI - No session token available despite auth=true');
    }

    return headers;
  };

  const get = async (url: string, params?: Record<string, any>) => {
    const headers = getHeaders();
    console.log('🔍 useAPI.get() - URL:', url, 'Headers:', headers);
    const response = await axiosClient.get(url, {
      headers,
      params,
    });
    console.log('🔍 useAPI.get() - Response:', response);
    return response;
  };

  const post = async (url: string, data?: Record<string, any>) => {
    return axiosClient.post(url, data, {
      headers: getHeaders(),
    });
  };

  const put = async (url: string, data?: Record<string, any>) => {
    return axiosClient.put(url, data, {
      headers: getHeaders(),
    });
  };

  const del = async (url: string, params?: Record<string, any>) => {
    return axiosClient.delete(url, {
      headers: getHeaders(),
      params,
    });
  };

  const patch = async (url: string, data?: Record<string, any>) => {
    return axiosClient.patch(url, data, {
      headers: getHeaders(),
    });
  };

  return {
    get,
    post,
    put,
    patch,
    delete: del,
  };
};

export default useAPI;
