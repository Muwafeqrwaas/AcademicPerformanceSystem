import { http } from './http';

export const register = async (userData: any) => {
  const response = await http.post('/api/Auth/register', userData);
  return response.data;
};

export const login = async (userData: any) => {
  const response = await http.post('/api/Auth/login', userData);
  if (response.data.token) {
    localStorage.setItem('user', JSON.stringify(response.data));
  }
  return response.data;
};

export const logout = () => {
  localStorage.removeItem('user');
};

export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  if (userStr) return JSON.parse(userStr);
  return null;
};
