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
  console.log(session);

  const getHeaders = () => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (auth && session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }

    return headers;
  };

  const get = async (url: string, params?: Record<string, any>) => {
    const response = await axiosClient.get(url, {
      headers: getHeaders(),
      params,
    });
    return response.data;
  };

  const post = async (url: string, data?: Record<string, any>) => {
    const response = await axiosClient.post(url, data, {
      headers: getHeaders(),
    });
    return response.data;
  };

  const put = async (url: string, data?: Record<string, any>) => {
    const response = await axiosClient.put(url, data, {
      headers: getHeaders(),
    });
    return response.data;
  };

  const del = async (url: string, params?: Record<string, any>) => {
    const response = await axiosClient.delete(url, {
      headers: getHeaders(),
      params,
    });
    return response.data;
  };

  const patch = async (url: string, data?: Record<string, any>) => {
    const response = await axiosClient.patch(url, data, {
      headers: getHeaders(),
    });
    return response.data;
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
