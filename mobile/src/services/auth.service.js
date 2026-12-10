import { api } from './api';

export const authService = {
  async getCurrentUser() {
    const response = await api.get('/auth/me');
    return response.data.data;
  },
  async loginWithGoogle(idToken) {
    const response = await api.post('/auth/google', { idToken });
    return response.data.data;
  },
};
