import axios from 'axios';

let memoryBearerToken: string | null = null;

export function setMemoryBearerToken(token: string | null) {
  memoryBearerToken = token;
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'SmartHotel',
  },
});

apiClient.interceptors.request.use((config) => {
  if (memoryBearerToken) {
    config.headers.Authorization = `Bearer ${memoryBearerToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response.data?.data ?? response.data,
  (error) => {
    const message =
      error?.response?.data?.error?.message || error?.message || 'Network error';
    return Promise.reject(new Error(message));
  }
);
