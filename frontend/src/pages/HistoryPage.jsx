import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  Eye,
  Filter,
  History,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { historyService } from '../services/historyService';
import EmptyState from '../components/EmptyState';
import {
  extractApiError,
  formatDateTime,
  getDifficultyBadgeClass,
  getScoreBadgeClass,
} from '../utils/formatters';

export default function HistoryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [performance, setPerformance] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await historyService.getHistory({
        search,
        performance,
        date_from: dateFrom,
        date_to: dateTo,
      });
      setItems(data.items || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load quiz history.'));
    } finally {
      setLoading(false);
    }
  }, [search, performance, dateFrom, dateTo]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHistory();
    }, 220);
    return () => clearTimeout(timer);
  }, [fetchHistory]);

  const handleReset = () => {
    setSearch('');
    setPerformance('');
    setDateFrom('');
    setDateTo('');
  };

  const hasFilters = Boolean(search || performance || dateFrom || dateTo);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Quiz History</h1>
          <p className="mt-1 text-sm text-slate-400">
            Browse all completed assessments, filter by score or date, and reopen full explanations.
          </p>
        </div>
        <Link to="/generate" className="btn-primary">
          <Sparkles className="h-4 w-4" />
          <span>New Quiz</span>
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="glass-card p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by subject..."
              aria-label="Search by subject"
              className="input-field pl-10"
            />
          </div>

          <div className="relative md:col-span-3">
            <Filter className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <select
              value={performance}
              onChange={(e) => setPerformance(e.target.value)}
              aria-label="Filter by performance"
              className="input-field pl-10"
            >
              <option value="">All Performance Levels</option>
              <option value="high">High (80% – 100%)</option>
              <option value="medium">Moderate (50% – 79%)</option>
              <option value="low">Needs Work (&lt; 50%)</option>
            </select>
          </div>

          <div className="relative md:col-span-2">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
              className="input-field pl-9 text-xs"
            />
          </div>

          <div className="relative md:col-span-2">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
              className="input-field pl-9 text-xs"
            />
          </div>

          <div className="flex items-center md:col-span-1">
            <button
              type="button"
              onClick={handleReset}
              disabled={!hasFilters}
              title="Reset filters"
              className="btn-secondary w-full justify-center px-3"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Results Table */}
      {error ? (
        <div className="glass-card border-rose-500/30 p-8 text-center">
          <AlertTriangle className="mx-auto h-9 w-9 text-rose-400" />
          <p className="mt-2 text-sm text-rose-200">{error}</p>
        </div>
      ) : loading ? (
        <div className="glass-card space-y-3 p-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-14 animate-pulse rounded-xl bg-slate-800/70" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={History}
          title={hasFilters ? 'No quizzes match your filters' : 'No completed quizzes yet'}
          description={
            hasFilters
              ? 'Try clearing your search query or adjusting the date and performance filters.'
              : 'Complete your first AI-generated quiz to see your full historical record here.'
          }
          actionLabel={hasFilters ? 'Reset Filters' : 'Generate Your First Quiz'}
          actionTo={hasFilters ? undefined : '/generate'}
          onAction={hasFilters ? handleReset : undefined}
        />
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Quiz ID</th>
                  <th className="px-5 py-3.5">Subject</th>
                  <th className="px-5 py-3.5">Difficulty</th>
                  <th className="px-5 py-3.5">Questions</th>
                  <th className="px-5 py-3.5">Correct</th>
                  <th className="px-5 py-3.5">Score</th>
                  <th className="px-5 py-3.5">Percentage</th>
                  <th className="px-5 py-3.5">Attempt Date</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {items.map((item) => (
                  <tr key={item.quiz_id} className="transition hover:bg-white/[0.03]">
                    <td className="px-5 py-4 font-mono text-xs text-slate-400">#{item.quiz_id}</td>
                    <td className="px-5 py-4 font-semibold text-white">{item.subject}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getDifficultyBadgeClass(
                          item.difficulty
                        )}`}
                      >
                        {item.difficulty}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-300">{item.total_questions}</td>
                    <td className="px-5 py-4 text-emerald-300">{item.correct_answers}</td>
                    <td className="px-5 py-4 font-medium text-slate-200">
                      {item.score} / {item.total_questions}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getScoreBadgeClass(
                          item.percentage
                        )}`}
                      >
                        {item.percentage}%
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-400">
                      {formatDateTime(item.completed_at || item.created_at)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        to={`/results/${item.quiz_id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/25"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View Results</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
