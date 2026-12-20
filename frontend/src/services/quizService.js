import api from './api';

export const quizService = {
  async generateQuiz(payload) {
    const { data } = await api.post('/quizzes/generate', payload);
    return data;
  },
  async listQuizzes() {
    const { data } = await api.get('/quizzes');
    return data;
  },
  async getQuiz(quizId) {
    const { data } = await api.get(`/quizzes/${quizId}`);
    return data;
  },
  async checkAnswer(quizId, payload) {
    const { data } = await api.post(`/quizzes/${quizId}/check-answer`, payload);
    return data;
  },
  async submitQuiz(quizId, answers) {
    const { data } = await api.post(`/quizzes/${quizId}/submit`, { answers });
    return data;
  },
  async getResults(quizId) {
    const { data } = await api.get(`/quizzes/${quizId}/results`);
    return data;
  },
  async regenerateRecommendations(quizId) {
    const { data } = await api.post(`/quizzes/${quizId}/recommendations/regenerate`);
    return data;
  },
};
