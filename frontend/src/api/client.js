import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const TOKEN_STORAGE_KEY = 'tb_token';

export class ConflictError extends Error {
  constructor(current) {
    super('Task was modified by another client');
    this.name = 'ConflictError';
    this.code = 'STALE_UPDATE';
    this.current = current;
  }
}

const client = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response && error.response.status;
    const data = error.response && error.response.data;

    if (status === 401) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }

    if (status === 409 && data && data.code === 'STALE_UPDATE') {
      return Promise.reject(new ConflictError(data.current));
    }

    return Promise.reject(error);
  }
);

export default client;
