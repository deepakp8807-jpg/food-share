import axiosClient from './axiosClient';

const dashboardService = {
  async getStats() {
    const { data } = await axiosClient.get('/dashboard/stats');
    return data;
  },

  async getHistory() {
    const { data } = await axiosClient.get('/dashboard/history');
    return data;
  },

  async getAnalytics() {
    const { data } = await axiosClient.get('/dashboard/analytics');
    return data;
  },
};

export default dashboardService;
