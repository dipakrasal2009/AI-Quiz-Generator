import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, BrainCircuit, Eye, EyeOff, Lock, Mail, Sparkles, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { extractApiError } from '../utils/formatters';

export default function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        confirm_password: confirmPassword,
      });
      toast.success(`Account created! Welcome, ${user.full_name}.`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = extractApiError(err, 'Registration failed.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="relative flex min-h-screen items-center justify-center bg-navy-950 bg-cover bg-center px-4 py-10"
      style={{ backgroundImage: "url('/images/register-bg.svg')" }}
    >
      <div className="absolute inset-0 bg-navy-950/60 backdrop-blur-[2px]" />

      <div className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-slate-900/75 shadow-2xl backdrop-blur-2xl lg:grid-cols-2">
        {/* Form Side */}
        <div className="flex flex-col justify-center p-7 sm:p-10">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500">
              <BrainCircuit className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white">NeuroQuiz AI</span>
          </div>

          <div className="mt-4 lg:mt-0">
            <h2 className="text-2xl font-bold tracking-tight text-white">Create your account</h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Start tracking your quiz scores, weak topics, and AI study roadmaps.
            </p>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="reg-name" className="mb-1.5 block text-sm font-medium text-slate-200">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="input-field pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="mb-1.5 block text-sm font-medium text-slate-200">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@university.edu"
                  className="input-field pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="mb-1.5 block text-sm font-medium text-slate-200">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="input-field pl-10 pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reg-confirm" className="mb-1.5 block text-sm font-medium text-slate-200">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="input-field pl-10"
                  required
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full py-3">
              {submitting ? (
                <span>Creating account...</span>
              ) : (
                <>
                  <span>Register & Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-cyan-400 transition hover:text-cyan-300">
              Sign in here
            </Link>
          </p>
        </div>

        {/* Visual Showcase */}
        <div className="hidden flex-col justify-between border-l border-white/10 bg-gradient-to-br from-indigo-950/60 via-slate-900/90 to-slate-950/90 p-10 lg:flex">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Built for Engineers & Exam Learners</span>
            </div>
            <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-white">
              Turn every mistake into targeted mastery.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Every question carries a concept tag so your dashboard builds an accurate map of your strengths and blind spots over time.
            </p>
          </div>

          <div className="my-6 overflow-hidden rounded-2xl border border-white/10 bg-navy-950/60 p-3">
            <img
              src="/images/auth-visual.svg"
              alt="Adaptive Learning Architecture"
              className="h-56 w-full rounded-xl object-cover"
            />
          </div>

          <ul className="space-y-2.5 text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
              <span>Custom quizzes from 5 to 25 questions across any technical subject</span>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-violet-400" />
              <span>Authoritative backend grading & locked per-question feedback</span>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>Actionable Groq AI study plans saved in your personal history</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
