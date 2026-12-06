import axiosClient from './axiosClient';

const requestService = {
  async createRequest(payload) {
    const { data } = await axiosClient.post('/requests', payload);
    return data;
  },

  async getMyRequests() {
    const { data } = await axiosClient.get('/requests/my');
    return data;
  },

  async getReceivedRequests() {
    const { data } = await axiosClient.get('/requests/received');
    return data;
  },

  async updateRequestStatus(id, status) {
    const { data } = await axiosClient.put(`/requests/${id}/status`, { status });
    return data;
  },

  async cancelRequest(id) {
    const { data } = await axiosClient.put(`/requests/${id}/cancel`);
    return data;
  },
};

export default requestService;
