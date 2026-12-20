import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Loader2,
  Lock,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { quizService } from '../services/quizService';
import { useToast } from '../hooks/useToast';
import ConfirmModal from '../components/ConfirmModal';
import { extractApiError, getDifficultyBadgeClass } from '../utils/formatters';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export default function QuizPage() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [quiz, setQuiz] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  // Draft selections for unchecked questions: { [questionId]: optionString }
  const [draftAnswers, setDraftAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    async function loadQuiz() {
      setLoading(true);
      setError('');
      try {
        const data = await quizService.getQuiz(quizId);
        if (!mounted) return;
        if (data.status === 'completed') {
          navigate(`/results/${quizId}`, { replace: true });
          return;
        }
        setQuiz(data);
        const initialDrafts = {};
        data.questions.forEach((q) => {
          if (q.selected_answer) {
            initialDrafts[q.id] = q.selected_answer;
          }
        });
        setDraftAnswers(initialDrafts);
      } catch (err) {
        if (!mounted) return;
        setError(extractApiError(err, 'Could not load this quiz.'));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadQuiz();
    return () => {
      mounted = false;
    };
  }, [quizId, navigate]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-violet-400" />
        <p className="text-sm text-slate-400">Loading your quiz session...</p>
      </div>
    );
  }

  if (error || !quiz) {
    return (
      <div className="glass-card mx-auto max-w-lg border-rose-500/30 p-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
        <h2 className="mt-3 text-lg font-semibold text-white">Unable to open quiz</h2>
        <p className="mt-1 text-sm text-slate-400">{error || 'Quiz not found.'}</p>
        <button type="button" onClick={() => navigate('/dashboard')} className="btn-primary mt-6">
          Back to Dashboard
        </button>
      </div>
    );
  }

  const questions = quiz.questions || [];
  const currentQuestion = questions[currentIndex];
  const selectedForCurrent = currentQuestion.checked
    ? currentQuestion.selected_answer
    : draftAnswers[currentQuestion.id] || '';

  const answeredCount = questions.filter((q) => q.checked || Boolean(draftAnswers[q.id])).length;
  const checkedCount = questions.filter((q) => q.checked).length;
  const unansweredCount = questions.length - answeredCount;
  const progressPercent = questions.length > 0 ? Math.round(((currentIndex + 1) / questions.length) * 100) : 0;

  const handleSelectOption = (option) => {
    if (currentQuestion.checked || submitting) return;
    setDraftAnswers((prev) => ({ ...prev, [currentQuestion.id]: option }));
  };

  const handleCheckAnswer = async () => {
    if (currentQuestion.checked || !selectedForCurrent) return;
    setChecking(true);
    try {
      const feedback = await quizService.checkAnswer(quiz.id, {
        question_id: currentQuestion.id,
        selected_answer: selectedForCurrent,
      });
      setQuiz((prev) => ({
        ...prev,
        questions: prev.questions.map((q) =>
          q.id === currentQuestion.id
            ? {
                ...q,
                checked: true,
                selected_answer: feedback.selected_answer,
                is_correct: feedback.is_correct,
                correct_answer: feedback.correct_answer,
                explanation: feedback.explanation,
              }
            : q
        ),
      }));
      if (feedback.is_correct) {
        toast.success('Correct answer!');
      } else {
        toast.warning('Incorrect — review the explanation below.');
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to verify answer.'));
    } finally {
      setChecking(false);
    }
  };

  const handleFinalSubmit = async () => {
    setSubmitting(true);
    try {
      const payloadAnswers = {};
      questions.forEach((q) => {
        const chosen = q.checked ? q.selected_answer : draftAnswers[q.id];
        if (chosen) {
          payloadAnswers[q.id] = chosen;
        }
      });
      await quizService.submitQuiz(quiz.id, payloadAnswers);
      setConfirmOpen(false);
      toast.success('Quiz submitted! Analyzing your performance...');
      navigate(`/results/${quiz.id}`, { replace: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to submit quiz.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="relative min-h-[calc(100vh-5rem)] rounded-3xl bg-cover bg-center p-1 sm:p-2"
      style={{ backgroundImage: "url('/images/quiz-bg.svg')" }}
    >
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Quiz Header Bar */}
        <div className="glass-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold text-white sm:text-2xl">{quiz.subject}</h1>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getDifficultyBadgeClass(
                    quiz.difficulty
                  )}`}
                >
                  {quiz.difficulty}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Question {currentIndex + 1} of {questions.length} • {answeredCount} answered • {checkedCount} checked
              </p>
            </div>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
              className="btn-primary"
            >
              <Send className="h-4 w-4" />
              <span>Submit Quiz</span>
            </button>
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Question Navigator Pills */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isDrafted = Boolean(draftAnswers[q.id]);
              let pillClass = 'border-white/10 bg-slate-950/70 text-slate-400 hover:border-white/25';

              if (q.checked) {
                pillClass = q.is_correct
                  ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                  : 'border-rose-500/40 bg-rose-500/20 text-rose-300';
              } else if (isDrafted) {
                pillClass = 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-semibold transition ${pillClass} ${
                    isCurrent ? 'ring-2 ring-violet-400 ring-offset-2 ring-offset-slate-950' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Question Card */}
        <div className="glass-card p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
              Topic: {currentQuestion.topic}
            </span>
            {currentQuestion.checked && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
                <Lock className="h-3.5 w-3.5 text-cyan-400" />
                <span>Answer Locked</span>
              </span>
            )}
          </div>

          <h2 className="mt-4 text-lg font-semibold leading-relaxed text-white sm:text-xl">
            {currentQuestion.question_order}. {currentQuestion.question_text}
          </h2>

          {/* Four Options */}
          <div className="mt-6 space-y-3">
            {currentQuestion.options.map((option, optIdx) => {
              const isSelected = selectedForCurrent === option;
              const isChecked = currentQuestion.checked;
              const isCorrectOption = isChecked && option === currentQuestion.correct_answer;
              const isWrongSelected = isChecked && isSelected && !currentQuestion.is_correct;

              let optionStyle =
                'border-white/10 bg-slate-950/70 text-slate-200 hover:border-violet-400/50 hover:bg-slate-900';
              let badgeStyle = 'border-white/15 bg-white/5 text-slate-300';

              if (isChecked) {
                if (isCorrectOption) {
                  optionStyle = 'border-emerald-500/70 bg-emerald-500/15 text-emerald-100';
                  badgeStyle = 'border-emerald-400 bg-emerald-500 text-slate-950';
                } else if (isWrongSelected) {
                  optionStyle = 'border-rose-500/70 bg-rose-500/15 text-rose-100';
                  badgeStyle = 'border-rose-400 bg-rose-500 text-white';
                } else {
                  optionStyle = 'border-white/5 bg-slate-950/40 text-slate-400 opacity-75';
                }
              } else if (isSelected) {
                optionStyle = 'border-violet-500 bg-violet-500/15 text-white shadow-glow';
                badgeStyle = 'border-violet-400 bg-violet-500 text-white';
              }

              return (
                <button
                  key={`${currentQuestion.id}-${optIdx}`}
                  type="button"
                  disabled={isChecked}
                  onClick={() => handleSelectOption(option)}
                  className={`flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-all duration-150 ${optionStyle} ${
                    isChecked ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${badgeStyle}`}
                    >
                      {OPTION_LETTERS[optIdx]}
                    </span>
                    <span className="text-sm font-medium leading-snug sm:text-base">{option}</span>
                  </div>

                  {isChecked && isCorrectOption && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                  )}
                  {isChecked && isWrongSelected && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Feedback Panel after Check Answer */}
          {currentQuestion.checked && (
            <div
              className={`mt-6 rounded-2xl border p-5 ${
                currentQuestion.is_correct
                  ? 'border-emerald-500/35 bg-emerald-500/10'
                  : 'border-rose-500/35 bg-rose-500/10'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {currentQuestion.is_correct ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    <span className="text-sm font-bold text-emerald-300">Correct Answer!</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-rose-400" />
                    <span className="text-sm font-bold text-rose-300">Incorrect Answer</span>
                  </>
                )}
              </div>

              {!currentQuestion.is_correct && (
                <p className="mt-2 text-sm text-slate-200">
                  <span className="font-semibold text-emerald-300">Correct Answer: </span>
                  {currentQuestion.correct_answer}
                </p>
              )}

              <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                <span className="font-semibold text-cyan-300">Explanation: </span>
                {currentQuestion.explanation}
              </p>
            </div>
          )}

          {/* Action & Navigation Controls */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="btn-secondary"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            <div className="flex flex-wrap items-center gap-3">
              {!currentQuestion.checked && (
                <button
                  type="button"
                  onClick={handleCheckAnswer}
                  disabled={!selectedForCurrent || checking}
                  className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {checking ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Checking...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      <span>Check Answer</span>
                    </>
                  )}
                </button>
              )}

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                  className="btn-primary"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  disabled={submitting}
                  className="btn-primary"
                >
                  <Send className="h-4 w-4" />
                  <span>Submit Quiz</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Helpful Hint */}
        <div className="flex items-center gap-2 px-2 text-xs text-slate-400">
          <HelpCircle className="h-4 w-4 shrink-0 text-slate-500" />
          <span>
            Click &ldquo;Check Answer&rdquo; for instant feedback and explanations, or navigate freely and submit when ready.
          </span>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Submit Quiz for Evaluation?"
        message={
          unansweredCount > 0
            ? `You have answered ${answeredCount} of ${questions.length} questions (${unansweredCount} unanswered). Once submitted, your answers will be evaluated on the server and personalized AI recommendations will be generated.`
            : `You have answered all ${questions.length} questions. Ready to submit for final scoring and AI performance analysis?`
        }
        confirmLabel="Submit Quiz"
        cancelLabel="Continue Quiz"
        loading={submitting}
        onConfirm={handleFinalSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
