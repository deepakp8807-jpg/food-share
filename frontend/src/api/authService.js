import axiosClient from './axiosClient';

const authService = {
  async register(payload) {
    const { data } = await axiosClient.post('/auth/register', payload);
    return data;
  },

  async login(payload) {
    const { data } = await axiosClient.post('/auth/login', payload);
    return data;
  },

  async getMe() {
    const { data } = await axiosClient.get('/auth/me');
    return data;
  },
};

export default authService;
