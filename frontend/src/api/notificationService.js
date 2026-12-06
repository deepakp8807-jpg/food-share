import axiosClient from './axiosClient';

const notificationService = {
  async getNotifications() {
    const { data } = await axiosClient.get('/notifications');
    return data;
  },

  async markAsRead(id) {
    const { data } = await axiosClient.put(`/notifications/${id}/read`);
    return data;
  },

  async markAllAsRead() {
    const { data } = await axiosClient.put('/notifications/read-all');
    return data;
  },
};

export default notificationService;
