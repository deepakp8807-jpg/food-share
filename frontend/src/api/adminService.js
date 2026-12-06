import axiosClient from './axiosClient';

const adminService = {
  async getOverview() {
    const { data } = await axiosClient.get('/admin/overview');
    return data;
  },

  async getUsers(params = {}) {
    const { data } = await axiosClient.get('/admin/users', { params });
    return data;
  },

  async toggleUserStatus(userId, isActive) {
    const { data } = await axiosClient.put(`/admin/users/${userId}/status`, {
      isActive,
    });
    return data;
  },

  async getFoods(params = {}) {
    const { data } = await axiosClient.get('/admin/foods', { params });
    return data;
  },

  async moderateFood(foodId, payload) {
    const { data } = await axiosClient.put(`/admin/foods/${foodId}/moderate`, payload);
    return data;
  },

  async getRequests(params = {}) {
    const { data } = await axiosClient.get('/admin/requests', { params });
    return data;
  },

  async getReports(params = {}) {
    const { data } = await axiosClient.get('/admin/reports', { params });
    return data;
  },

  async resolveReport(reportId, payload) {
    const { data } = await axiosClient.put(`/admin/reports/${reportId}/resolve`, payload);
    return data;
  },
};

export default adminService;
