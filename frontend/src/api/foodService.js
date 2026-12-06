import axiosClient from './axiosClient';

const foodService = {
  async getFoods(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== ''
      )
    );
    const { data } = await axiosClient.get('/foods', { params: cleanParams });
    return data;
  },

  async getFoodById(id, params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== ''
      )
    );
    const { data } = await axiosClient.get(`/foods/${id}`, { params: cleanParams });
    return data;
  },

  async createFood(payload) {
    const { data } = await axiosClient.post('/foods', payload);
    return data;
  },

  async updateFood(id, payload) {
    const { data } = await axiosClient.put(`/foods/${id}`, payload);
    return data;
  },

  async deleteFood(id) {
    const { data } = await axiosClient.delete(`/foods/${id}`);
    return data;
  },

  async reportFood(id, payload) {
    const { data } = await axiosClient.post(`/foods/${id}/report`, payload);
    return data;
  },
};

export default foodService;
