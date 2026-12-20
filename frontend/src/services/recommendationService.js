import api from './api';

export const recommendationService = {
  async listAll() {
    const { data } = await api.get('/recommendations');
    return data;
  },
  async getForQuiz(quizId) {
    const { data } = await api.get(`/recommendations/${quizId}`);
    return data;
  },
};
