import client from './client';

export const authApi = {
  login: async (username, password) => {
    const res = await client.post('/auth/login', { username, password });
    return res.data;
  },
  logout: async () => {
    const res = await client.post('/auth/logout');
    return res.data;
  },
  me: async () => {
    const res = await client.get('/auth/me');
    return res.data;
  },
  changePassword: async (old_password, new_password) => {
    const res = await client.post('/auth/change-password', { old_password, new_password });
    return res.data;
  }
};

