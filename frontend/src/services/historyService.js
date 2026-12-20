import api from './api';

export const historyService = {
  async getHistory(params = {}) {
    const cleanParams = {};
    if (params.search?.trim()) cleanParams.search = params.search.trim();
    if (params.performance) cleanParams.performance = params.performance;
    if (params.date_from) cleanParams.date_from = params.date_from;
    if (params.date_to) cleanParams.date_to = params.date_to;
    const { data } = await api.get('/history', { params: cleanParams });
    return data;
  },
  async getHistoryDetail(quizId) {
    const { data } = await api.get(`/history/${quizId}`);
    return data;
  },
};
