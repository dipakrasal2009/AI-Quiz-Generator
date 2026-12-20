import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, BarChart3, Brain, Sparkles, Target } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { dashboardService } from '../services/dashboardService';
import { recommendationService } from '../services/recommendationService';
import { DashboardSkeleton } from '../components/SkeletonLoader';
import EmptyState from '../components/EmptyState';
import { extractApiError, formatDate, getScoreBadgeClass } from '../utils/formatters';

export default function PerformancePage() {
  const [performance, setPerformance] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    async function loadAll() {
      setLoading(true);
      setError('');
      try {
        const [perfData, recData] = await Promise.all([
          dashboardService.getPerformance(),
          recommendationService.listAll(),
        ]);
        if (!mounted) return;
        setPerformance(perfData);
        setRecommendations(recData.items || []);
      } catch (err) {
        if (mounted) setError(extractApiError(err, 'Failed to load performance insights.'));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadAll();
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="glass-card border-rose-500/30 p-8 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-rose-400" />
        <p className="mt-2 text-sm text-rose-200">{error}</p>
      </div>
    );
  }

  const subjects = performance?.subject_performance || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Performance & AI Coaching
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Track subject mastery and revisit personalized improvement roadmaps across all quizzes.
          </p>
        </div>
        <Link to="/generate" className="btn-primary">
          <Sparkles className="h-4 w-4" />
          <span>Practice Weak Topics</span>
        </Link>
      </div>

      {subjects.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No performance metrics recorded yet"
          description="Complete at least one quiz to unlock subject comparisons, weak-topic tracking, and personalized Groq AI coaching."
          actionLabel="Generate a Quiz"
          actionTo="/generate"
        />
      ) : (
        <>
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="glass-card p-6 lg:col-span-7">
              <h2 className="text-base font-semibold text-white">Subject Mastery Comparison</h2>
              <p className="text-xs text-slate-400">Average vs Best percentage per subject</p>
              <div className="mt-5 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjects} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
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
                    />
                    <Bar dataKey="average_percentage" name="Avg %" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="best_percentage" name="Best %" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card p-6 lg:col-span-5">
              <h2 className="text-base font-semibold text-white">Subject Breakdown</h2>
              <p className="text-xs text-slate-400">Questions solved and accuracy per subject</p>
              <div className="mt-4 space-y-3">
                {subjects.map((subj) => (
                  <div key={subj.subject} className="rounded-xl border border-white/10 bg-slate-950/60 p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{subj.subject}</span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getScoreBadgeClass(
                          subj.average_percentage
                        )}`}
                      >
                        {subj.average_percentage}% avg
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400">
                      {subj.quizzes_count} {subj.quizzes_count === 1 ? 'quiz' : 'quizzes'} •{' '}
                      {subj.correct_answers}/{subj.total_questions} correct • Best {subj.best_percentage}%
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Saved AI Recommendations */}
          <section className="space-y-4">
            <div className="flex items-center gap-2.5">
              <Brain className="h-5 w-5 text-violet-400" />
              <h2 className="text-lg font-bold text-white">Saved AI Recommendations</h2>
            </div>

            {recommendations.length === 0 ? (
              <div className="glass-card p-6 text-sm text-slate-400">
                No AI recommendation logs found yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {recommendations.map((rec) => (
                  <div key={rec.id} className="glass-card flex flex-col justify-between p-6">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-white">{rec.subject}</h3>
                          <p className="text-xs text-slate-400">
                            {rec.difficulty} • {formatDate(rec.created_at)}
                          </p>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getScoreBadgeClass(
                            rec.percentage
                          )}`}
                        >
                          {rec.percentage}%
                        </span>
                      </div>

                      {rec.weak_topics?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {rec.weak_topics.map((wt) => (
                            <span
                              key={wt.topic}
                              className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-medium text-rose-300"
                            >
                              <Target className="h-3 w-3" />
                              {wt.topic} ({wt.percentage}%)
                            </span>
                          ))}
                        </div>
                      )}

                      {rec.ai_generated ? (
                        <div className="mt-4 space-y-3">
                          <p className="text-sm leading-relaxed text-slate-300">{rec.summary}</p>
                          {rec.action_items?.slice(0, 2).map((item, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl border border-white/10 bg-slate-950/60 p-3 text-xs text-slate-300"
                            >
                              <p className="font-semibold text-cyan-300">{item.weak_area}</p>
                              <ul className="mt-1.5 space-y-1">
                                {(item.recommendations || []).slice(0, 3).map((step, sIdx) => (
                                  <li key={sIdx}>• {step}</li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                          {rec.error_message || 'AI recommendations were not generated for this attempt.'}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 border-t border-white/10 pt-3">
                      <Link
                        to={`/results/${rec.quiz_id}`}
                        className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                      >
                        Open full quiz review →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
