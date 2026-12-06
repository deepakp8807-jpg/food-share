import axiosClient from './axiosClient';

const userService = {
  async getProfile() {
    const { data } = await axiosClient.get('/users/profile');
    return data;
  },

  async updateProfile(payload) {
    const { data } = await axiosClient.put('/users/profile', payload);
    return data;
  },

  async addSavedLocation(payload) {
    const { data } = await axiosClient.post('/users/locations', payload);
    return data;
  },

  async removeSavedLocation(locationId) {
    const { data } = await axiosClient.delete(`/users/locations/${locationId}`);
    return data;
  },
};

export default userService;
