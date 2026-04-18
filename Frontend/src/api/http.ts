import axios from 'axios';
import { getCurrentUser } from './authService';
import { API_BASE } from '../config';

export const http = axios.create({
  baseURL: API_BASE,
});

http.interceptors.request.use((config) => {
  const user = getCurrentUser();
  if (user?.token) {
    config.headers.Authorization = `Bearer ${user.token}`;
  }
  return config;
});
