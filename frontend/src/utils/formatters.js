export function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function getScoreColorClass(percentage) {
  if (percentage >= 80) return 'text-emerald-400';
  if (percentage >= 60) return 'text-cyan-400';
  if (percentage >= 40) return 'text-amber-400';
  return 'text-rose-400';
}

export function getScoreBadgeClass(percentage) {
  if (percentage >= 80) return 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300';
  if (percentage >= 60) return 'border-cyan-500/30 bg-cyan-500/15 text-cyan-300';
  if (percentage >= 40) return 'border-amber-500/30 bg-amber-500/15 text-amber-300';
  return 'border-rose-500/30 bg-rose-500/15 text-rose-300';
}

export function getDifficultyBadgeClass(difficulty) {
  const level = (difficulty || '').toLowerCase();
  if (level === 'easy') return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
  if (level === 'hard') return 'border-rose-500/30 bg-rose-500/10 text-rose-300';
  return 'border-violet-500/30 bg-violet-500/10 text-violet-300';
}

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (error.response?.data?.detail) {
    return String(error.response.data.detail);
  }
  if (error.code === 'ECONNABORTED') {
    return 'Request timed out. Please try again.';
  }
  if (error.message === 'Network Error') {
    return 'Cannot reach the server. Please verify the backend is running.';
  }
  return error.message || fallback;
}
