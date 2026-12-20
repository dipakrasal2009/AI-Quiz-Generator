import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, BrainCircuit, Gauge, Layers, Loader2, Sparkles } from 'lucide-react';
import { quizService } from '../services/quizService';
import { useToast } from '../hooks/useToast';
import { extractApiError } from '../utils/formatters';

const POPULAR_SUBJECTS = [
  'Python',
  'Java',
  'SQL',
  'Machine Learning',
  'Computer Networks',
  'Data Structures & Algorithms',
  'Operating Systems',
  'React.js',
];

const QUESTION_COUNTS = [5, 10, 15, 20, 25];

const DIFFICULTIES = [
  {
    value: 'Easy',
    label: 'Easy',
    desc: 'Core fundamentals, syntax & foundational concepts',
    accent: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
  {
    value: 'Medium',
    label: 'Medium',
    desc: 'Practical problem solving, debugging & architecture',
    accent: 'border-violet-500/40 bg-violet-500/15 text-violet-300',
  },
  {
    value: 'Hard',
    label: 'Hard',
    desc: 'Deep internals, edge cases & interview-grade challenges',
    accent: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  },
];

export default function GenerateQuizPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [subject, setSubject] = useState('');
  const [numQuestions, setNumQuestions] = useState(10);
  const [difficulty, setDifficulty] = useState('Medium');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');

    const cleaned = subject.trim();
    if (cleaned.length < 2) {
      setError('Please enter a subject name (at least 2 characters).');
      return;
    }

    setGenerating(true);
    try {
      const quiz = await quizService.generateQuiz({
        subject: cleaned,
        num_questions: numQuestions,
        difficulty,
      });
      toast.success(`Generated ${quiz.total_questions} ${quiz.difficulty} questions for ${quiz.subject}!`);
      navigate(`/quiz/${quiz.id}`);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to generate quiz. Please check your Groq API configuration.');
      setError(msg);
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-300">
          <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
          <span>Groq AI Quiz Studio</span>
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Generate a Custom AI Quiz
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Choose any technical or academic subject, pick your question count, and set the challenge level.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <div>
            <p className="font-semibold">Quiz generation failed</p>
            <p className="mt-0.5 text-rose-200/90">{error}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleGenerate} className="glass-card space-y-8 p-6 sm:p-8" noValidate>
        {/* Subject Input */}
        <div>
          <label htmlFor="quiz-subject" className="flex items-center gap-2 text-sm font-semibold text-white">
            <BrainCircuit className="h-4 w-4 text-cyan-400" />
            <span>Subject Name</span>
          </label>
          <p className="mt-1 text-xs text-slate-400">
            Enter any topic (e.g., Python, SQL, Machine Learning, Computer Networks, Operating Systems).
          </p>
          <input
            id="quiz-subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g., Python Programming, Database Normalization, React Hooks..."
            className="input-field mt-3"
            disabled={generating}
            required
          />

          <div className="mt-3 flex flex-wrap gap-2">
            {POPULAR_SUBJECTS.map((chip) => {
              const active = subject.trim().toLowerCase() === chip.toLowerCase();
              return (
                <button
                  key={chip}
                  type="button"
                  disabled={generating}
                  onClick={() => setSubject(chip)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:bg-white/10'
                  }`}
                >
                  {chip}
                </button>
              );
            })}
          </div>
        </div>

        {/* Question Count */}
        <div>
          <span className="flex items-center gap-2 text-sm font-semibold text-white">
            <Layers className="h-4 w-4 text-violet-400" />
            <span>Number of Questions</span>
          </span>
          <p className="mt-1 text-xs text-slate-400">Select how many multiple-choice questions to generate.</p>
          <div className="mt-3 grid grid-cols-5 gap-2.5">
            {QUESTION_COUNTS.map((count) => {
              const selected = numQuestions === count;
              return (
                <button
                  key={count}
                  type="button"
                  disabled={generating}
                  onClick={() => setNumQuestions(count)}
                  className={`rounded-xl border py-3 text-center text-sm font-bold transition ${
                    selected
                      ? 'border-violet-500 bg-gradient-to-br from-violet-600/30 to-indigo-600/20 text-white shadow-glow'
                      : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25 hover:bg-white/5'
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>
        </div>

        {/* Difficulty */}
        <div>
          <span className="flex items-center gap-2 text-sm font-semibold text-white">
            <Gauge className="h-4 w-4 text-emerald-400" />
            <span>Difficulty Level</span>
          </span>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {DIFFICULTIES.map((item) => {
              const selected = difficulty === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  disabled={generating}
                  onClick={() => setDifficulty(item.value)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    selected
                      ? `${item.accent} shadow-lg`
                      : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25 hover:bg-white/5'
                  }`}
                >
                  <p className="text-sm font-bold text-white">{item.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300/85">{item.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Submit */}
        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center">
          <div className="text-xs text-slate-400">
            Each question includes 4 options, a concept tag for weak-topic tracking, and an explanation.
          </div>
          <button type="submit" disabled={generating} className="btn-primary w-full px-7 py-3.5 sm:w-auto">
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Generating {numQuestions} Questions...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Generate Quiz</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
