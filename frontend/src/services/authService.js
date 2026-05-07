/**
 * authService.js — Frontend auth API calls
 */

import api from './api';
import useAppStore from '../store/useAppStore';

/**
 * Register a new user.
 * @param {{ name, email, password, confirmPassword }} data
 */
export const register = async (data) => {
  const res = await api.post('/auth/register', data);
  // Auto login after registration
  useAppStore.getState().setAuth(res.data.data);
  return res.data;
};

/**
 * Login an existing user.
 * @param {{ email, password }} data
 */
export const login = async (data) => {
  const res = await api.post('/auth/login', data);
  useAppStore.getState().setAuth(res.data.data);
  return res.data;
};

/**
 * Logout the current user.
 */
export const logout = async () => {
  try {
    await api.post('/auth/logout');
  } finally {
    useAppStore.getState().clearAuth();
  }
};

/**
 * Get the current user's profile.
 */
export const getMe = () =>
  api.get('/auth/me').then((r) => r.data);
