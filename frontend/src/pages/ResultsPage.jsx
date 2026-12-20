import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Brain,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { quizService } from '../services/quizService';
import { useToast } from '../hooks/useToast';
import ScoreProgressRing from '../components/ScoreProgressRing';
import {
  extractApiError,
  formatDateTime,
  getDifficultyBadgeClass,
  getScoreColorClass,
} from '../utils/formatters';

export default function ResultsPage() {
  const { quizId } = useParams();
  const toast = useToast();

  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [reviewFilter, setReviewFilter] = useState('all');
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    async function loadResults() {
      setLoading(true);
      setError('');
      try {
        const data = await quizService.getResults(quizId);
        if (mounted) setResults(data);
      } catch (err) {
        if (mounted) setError(extractApiError(err, 'Unable to load quiz results.'));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadResults();
    return () => {
      mounted = false;
    };
  }, [quizId]);

  const handleRegenerateAI = async () => {
    setRegenerating(true);
    try {
      const updated = await quizService.regenerateRecommendations(quizId);
      setResults(updated);
      toast.success('AI recommendations refreshed!');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not regenerate AI recommendations.'));
    } finally {
      setRegenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-cyan-400" />
        <p className="text-sm text-slate-400">Loading performance analysis...</p>
      </div>
    );
  }

  if (error || !results) {
    return (
      <div className="glass-card mx-auto max-w-lg border-rose-500/30 p-8 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-rose-400" />
        <h2 className="mt-3 text-lg font-semibold text-white">Results unavailable</h2>
        <p className="mt-1 text-sm text-slate-400">{error}</p>
        <Link to="/dashboard" className="btn-primary mt-6">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const donutData = [
    { name: 'Correct', value: results.correct_answers, color: '#10b981' },
    { name: 'Incorrect', value: results.incorrect_answers, color: '#f43f5e' },
    { name: 'Unanswered', value: results.unanswered_questions, color: '#64748b' },
  ].filter((d) => d.value > 0);

  const filteredReview = results.answer_review.filter((item) => {
    if (reviewFilter === 'correct') return item.is_correct;
    if (reviewFilter === 'incorrect') return !item.is_correct;
    return true;
  });

  const rec = results.recommendation;

  return (
    <div className="space-y-6">
      {/* Top Banner with results-visual.jpg */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl sm:p-8">
        <img
          src="/images/results-visual.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-navy-950/95 via-navy-950/80 to-navy-950/70" />

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <Link
              to="/history"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Quiz History</span>
            </Link>

            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {results.subject} — Results
              </h1>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getDifficultyBadgeClass(
                  results.difficulty
                )}`}
              >
                {results.difficulty}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-slate-300">
              Completed on {formatDateTime(results.completed_at)}
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/generate" className="btn-primary">
                <Sparkles className="h-4 w-4" />
                <span>Take Another Quiz</span>
              </Link>
              <Link to="/dashboard" className="btn-secondary">
                Dashboard Overview
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-6 rounded-2xl border border-white/10 bg-navy-950/75 p-5 backdrop-blur-xl">
            <ScoreProgressRing percentage={results.percentage} />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Final Score</p>
              <p className={`mt-1 text-3xl font-extrabold ${getScoreColorClass(results.percentage)}`}>
                {results.score} / {results.total_questions}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {results.percentage >= 80
                  ? 'Outstanding mastery!'
                  : results.percentage >= 60
                  ? 'Solid foundation — polish weak areas.'
                  : 'Focused revision recommended.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Score Overview Stat Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Questions</p>
          <p className="mt-2 text-2xl font-extrabold text-white">{results.total_questions}</p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">Correct Answers</p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-300">{results.correct_answers}</p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-400">Incorrect Answers</p>
          <p className="mt-2 text-2xl font-extrabold text-rose-300">{results.incorrect_answers}</p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Unanswered</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-200">{results.unanswered_questions}</p>
        </div>
      </section>

      {/* Visual Analytics: Donut + Topic-wise Chart */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="glass-card p-6 lg:col-span-4">
          <h2 className="text-base font-semibold text-white">Accuracy Distribution</h2>
          <p className="text-xs text-slate-400">Correct vs Incorrect vs Unanswered</p>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {donutData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: 'rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    color: '#f8fafc',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs">
            {donutData.map((d) => (
              <div key={d.name} className="flex items-center gap-1.5 text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                <span>
                  {d.name}: {d.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-6 lg:col-span-8">
          <h2 className="text-base font-semibold text-white">Topic-wise Performance</h2>
          <p className="text-xs text-slate-400">
            Topics scoring below 70% are automatically flagged as weak areas
          </p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={results.topic_performance}
                margin={{ top: 10, right: 14, left: -16, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="topic" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: 'rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    color: '#f8fafc',
                  }}
                  formatter={(value) => [`${value}%`, 'Accuracy']}
                />
                <Bar dataKey="percentage" radius={[8, 8, 0, 0]}>
                  {results.topic_performance.map((entry) => (
                    <Cell key={entry.topic} fill={entry.is_weak ? '#f43f5e' : '#22d3ee'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Weakness Identification & Personalized AI Recommendations */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Weak Topics */}
        <div className="glass-card p-6 lg:col-span-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Weakness Identification</h2>
              <p className="text-xs text-slate-400">Computed from your actual answers</p>
            </div>
          </div>

          {results.weak_topics.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <p className="text-sm font-semibold text-emerald-300">No weak topics detected</p>
              <p className="mt-1 text-xs text-emerald-100/80">
                You scored 70% or higher on every concept tested in this quiz.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {results.weak_topics.map((topic) => (
                <div
                  key={topic.topic}
                  className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">{topic.topic}</span>
                    <span className="text-xs font-bold text-rose-300">{topic.percentage}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full rounded-full bg-rose-500"
                      style={{ width: `${topic.percentage}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300">
                    {topic.correct}/{topic.total} correct • {topic.incorrect} incorrect
                    {topic.unanswered > 0 ? ` • ${topic.unanswered} unanswered` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Personalized AI Recommendations */}
        <div className="glass-card p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                <Brain className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Personalized AI Recommendations</h2>
                <p className="text-xs text-slate-400">Tailored study plan powered by Groq AI</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRegenerateAI}
              disabled={regenerating}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
              <span>{regenerating ? 'Refreshing...' : 'Regenerate Advice'}</span>
            </button>
          </div>

          {!rec || !rec.ai_generated ? (
            <div className="mt-5 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <p className="text-sm font-semibold text-amber-200">
                    AI Recommendations Currently Unavailable
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-amber-100/85">
                    {rec?.error_message ||
                      'Groq AI could not generate study recommendations. Ensure GROQ_API_KEY is configured in backend/.env and click Regenerate Advice.'}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {rec.summary && (
                <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/10 p-4 text-sm leading-relaxed text-cyan-100">
                  {rec.summary}
                </div>
              )}

              <div className="space-y-4">
                {rec.action_items.map((item, idx) => (
                  <div
                    key={`${item.weak_area}-${idx}`}
                    className="rounded-2xl border border-white/10 bg-slate-950/60 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-white">Focus Area: {item.weak_area}</h3>
                      <span className="rounded-full border border-violet-500/30 bg-violet-500/15 px-2.5 py-0.5 text-xs font-semibold text-violet-300">
                        Accuracy: {item.current_accuracy}%
                      </span>
                    </div>

                    <ul className="mt-3 space-y-1.5 text-sm text-slate-300">
                      {(item.recommendations || []).map((step, stepIdx) => (
                        <li key={stepIdx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>

                    {item.practice_tip && (
                      <p className="mt-3 rounded-xl border border-white/5 bg-white/5 px-3 py-2 text-xs text-slate-300">
                        <span className="font-semibold text-violet-300">Practice Tip: </span>
                        {item.practice_tip}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Full Answer Review */}
      <section className="glass-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white">Question-by-Question Answer Review</h2>
            <p className="text-xs text-slate-400">Review every response alongside its verified explanation</p>
          </div>

          <div className="flex gap-2">
            {[
              { id: 'all', label: `All (${results.answer_review.length})` },
              { id: 'incorrect', label: `Needs Review (${results.incorrect_answers + results.unanswered_questions})` },
              { id: 'correct', label: `Correct (${results.correct_answers})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReviewFilter(tab.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  reviewFilter === tab.id
                    ? 'border-violet-500 bg-violet-500/20 text-white'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {filteredReview.map((item) => (
            <div
              key={item.question_id}
              className={`rounded-2xl border p-5 ${
                item.is_correct
                  ? 'border-emerald-500/25 bg-slate-950/60'
                  : 'border-rose-500/25 bg-slate-950/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-400">Q{item.question_order}</span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                    {item.topic}
                  </span>
                </div>

                {item.is_correct ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Correct
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-300">
                    <XCircle className="h-3.5 w-3.5" />
                    {item.selected_answer ? 'Incorrect' : 'Unanswered'}
                  </span>
                )}
              </div>

              <h3 className="mt-3 text-base font-semibold text-white">{item.question_text}</h3>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Your Answer
                  </span>
                  <span
                    className={`mt-1 block font-medium ${
                      item.is_correct ? 'text-emerald-300' : item.selected_answer ? 'text-rose-300' : 'text-slate-400'
                    }`}
                  >
                    {item.selected_answer || 'Not answered'}
                  </span>
                </div>

                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-sm">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                    Correct Answer
                  </span>
                  <span className="mt-1 block font-medium text-emerald-200">{item.correct_answer}</span>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                <span className="font-semibold text-cyan-300">Explanation: </span>
                {item.explanation}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
