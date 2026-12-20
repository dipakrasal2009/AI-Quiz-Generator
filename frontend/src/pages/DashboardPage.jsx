import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  History,
  Play,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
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
import { useAuth } from '../hooks/useAuth';
import { dashboardService } from '../services/dashboardService';
import { DashboardSkeleton } from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import {
  extractApiError,
  formatDate,
  getDifficultyBadgeClass,
  getScoreBadgeClass,
} from '../utils/formatters';

const MOTIVATIONAL_QUOTES = [
  'Consistency beats intensity — one focused quiz a day compounds your mastery.',
  'Identify weak concepts early and turn blind spots into your strongest skills.',
  'Every explanation you review today sharpens your problem-solving speed tomorrow.',
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [recentQuizzes, setRecentQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    async function fetchDashboard() {
      setLoading(true);
      setError('');
      try {
        const [sumData, perfData, recentData] = await Promise.all([
          dashboardService.getSummary(),
          dashboardService.getPerformance(),
          dashboardService.getRecentQuizzes(),
        ]);
        if (!mounted) return;
        setSummary(sumData);
        setPerformance(perfData);
        setRecentQuizzes(recentData);
      } catch (err) {
        if (!mounted) return;
        setError(extractApiError(err, 'Unable to load dashboard analytics.'));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchDashboard();
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="glass-card border-rose-500/30 p-8 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-rose-400" />
        <h2 className="mt-3 text-lg font-semibold text-white">Failed to load dashboard</h2>
        <p className="mt-1 text-sm text-slate-400">{error}</p>
      </div>
    );
  }

  const firstName = user?.full_name?.split(' ')[0] || 'Learner';
  const motivation = MOTIVATIONAL_QUOTES[(user?.id || 0) % MOTIVATIONAL_QUOTES.length];

  const accuracyData = [
    { name: 'Correct', value: performance?.accuracy_breakdown?.correct || 0, color: '#10b981' },
    { name: 'Incorrect', value: performance?.accuracy_breakdown?.incorrect || 0, color: '#f43f5e' },
    { name: 'Unanswered', value: performance?.accuracy_breakdown?.unanswered || 0, color: '#64748b' },
  ].filter((item) => item.value > 0);

  const hasAnalytics = (summary?.total_quizzes_attempted || 0) > 0;

  return (
    <div className="space-y-6">
      {/* Groq Configuration Warning if key not set */}
      {summary && !summary.groq_configured && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <h3 className="text-sm font-semibold text-amber-200">Groq API Key Not Configured</h3>
              <p className="mt-0.5 text-xs text-amber-100/80">
                Add your <code className="rounded bg-black/30 px-1.5 py-0.5">GROQ_API_KEY</code> inside{' '}
                <code className="rounded bg-black/30 px-1.5 py-0.5">backend/.env</code> and restart the server to generate live AI quizzes and recommendations.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Welcome Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl sm:p-8">
        <img
          src="/images/dashboard-hero.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-navy-950/90 via-navy-950/65 to-transparent" />

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Learning Workspace</span>
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{motivation}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link to="/generate" className="btn-primary px-6 py-3">
              <Sparkles className="h-4 w-4" />
              <span>Generate New Quiz</span>
            </Link>
          </div>
        </div>
      </section>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="glass-card-hover p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quizzes Attempted
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-white">{summary?.total_quizzes_attempted ?? 0}</p>
          <p className="mt-1 text-xs text-slate-400">Completed assessments</p>
        </div>

        <div className="glass-card-hover p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Average Score
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-white">{summary?.average_score ?? 0}%</p>
          <p className="mt-1 text-xs text-slate-400">Across all completed quizzes</p>
        </div>

        <div className="glass-card-hover p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Highest Score
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Award className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-white">{summary?.highest_score ?? 0}%</p>
          <p className="mt-1 text-xs text-slate-400">Personal best accuracy</p>
        </div>

        <div className="glass-card-hover p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Questions Answered
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
              <Target className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-white">{summary?.total_questions_answered ?? 0}</p>
          <p className="mt-1 text-xs text-slate-400">
            {summary?.total_correct_answers ?? 0} correct overall
          </p>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Link
          to="/generate"
          className="glass-card-hover flex items-center justify-between p-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Generate Quiz</p>
              <p className="text-xs text-slate-400">Pick subject, count & level</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>

        <Link
          to="/history"
          className="glass-card-hover flex items-center justify-between p-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <History className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">View Quiz History</p>
              <p className="text-xs text-slate-400">Search & filter attempts</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>

        <Link
          to="/performance"
          className="glass-card-hover flex items-center justify-between p-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">View Performance</p>
              <p className="text-xs text-slate-400">Weak topics & AI advice</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>
      </section>

      {/* Analytics Charts */}
      {hasAnalytics ? (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Subject-wise Performance */}
          <div className="glass-card p-6 lg:col-span-5">
            <h2 className="text-base font-semibold text-white">Subject-wise Performance</h2>
            <p className="mt-0.5 text-xs text-slate-400">Average percentage by subject</p>
            <div className="mt-5 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={performance.subject_performance} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="subject" stroke="#94a3b8" fontSize={12} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: 'rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      color: '#f8fafc',
                    }}
                    formatter={(value) => [`${value}%`, 'Avg Score']}
                  />
                  <Bar dataKey="average_percentage" radius={[8, 8, 0, 0]} fill="#8b5cf6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Score History Graph */}
          <div className="glass-card p-6 lg:col-span-4">
            <h2 className="text-base font-semibold text-white">Quiz Score History</h2>
            <p className="mt-0.5 text-xs text-slate-400">Recent attempt trend (%)</p>
            <div className="mt-5 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={performance.score_history} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="subject" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: 'rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      color: '#f8fafc',
                    }}
                    formatter={(value) => [`${value}%`, 'Score']}
                  />
                  <Area
                    type="monotone"
                    dataKey="percentage"
                    stroke="#22d3ee"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#scoreGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Correct vs Incorrect */}
          <div className="glass-card p-6 lg:col-span-3">
            <h2 className="text-base font-semibold text-white">Answer Breakdown</h2>
            <p className="mt-0.5 text-xs text-slate-400">Correct vs Incorrect</p>
            <div className="mt-4 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={accuracyData}
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={74}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {accuracyData.map((entry) => (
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
            <div className="mt-2 flex justify-center gap-4 text-xs">
              {accuracyData.map((item) => (
                <div key={item.name} className="flex items-center gap-1.5 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span>
                    {item.name}: {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <EmptyState
          icon={BarChart3}
          title="No performance analytics yet"
          description="Generate and complete your first AI quiz to unlock subject performance charts, score trends, and weak-topic diagnostics."
          actionLabel="Generate Your First Quiz"
          actionTo="/generate"
        />
      )}

      {/* Recent Quizzes */}
      <section className="glass-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-white">Recent Quizzes</h2>
            <p className="text-xs text-slate-400">Your latest generated and completed assessments</p>
          </div>
          {recentQuizzes.length > 0 && (
            <Link to="/history" className="text-xs font-semibold text-cyan-400 hover:text-cyan-300">
              View all history →
            </Link>
          )}
        </div>

        {recentQuizzes.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No quizzes created yet. Click <span className="font-semibold text-violet-400">Generate New Quiz</span> to begin.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-slate-950/50 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-6 py-3.5">Subject</th>
                  <th className="px-6 py-3.5">Questions</th>
                  <th className="px-6 py-3.5">Score</th>
                  <th className="px-6 py-3.5">Percentage</th>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentQuizzes.map((item) => (
                  <tr key={item.quiz_id} className="transition hover:bg-white/[0.03]">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-white">{item.subject}</span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${getDifficultyBadgeClass(
                            item.difficulty
                          )}`}
                        >
                          {item.difficulty}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-300">{item.total_questions}</td>
                    <td className="px-6 py-4 text-slate-300">
                      {item.status === 'completed' ? `${item.score} / ${item.total_questions}` : 'In Progress'}
                    </td>
                    <td className="px-6 py-4">
                      {item.status === 'completed' ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getScoreBadgeClass(
                            item.percentage
                          )}`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {item.percentage}%
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                          Unfinished
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-400">{formatDate(item.completed_at || item.date)}</td>
                    <td className="px-6 py-4 text-right">
                      {item.status === 'completed' ? (
                        <Link
                          to={`/results/${item.quiz_id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
                        >
                          <span>View Results</span>
                        </Link>
                      ) : (
                        <Link
                          to={`/quiz/${item.quiz_id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-300 transition hover:bg-violet-500/20"
                        >
                          <Play className="h-3 w-3" />
                          <span>Resume</span>
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
