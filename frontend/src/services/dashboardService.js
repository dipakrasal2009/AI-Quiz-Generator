import api from './api';

export const dashboardService = {
  async getSummary() {
    const { data } = await api.get('/dashboard/summary');
    return data;
  },
  async getPerformance() {
    const { data } = await api.get('/dashboard/performance');
    return data;
  },
  async getRecentQuizzes() {
    const { data } = await api.get('/dashboard/recent-quizzes');
    return data;
  },
};
