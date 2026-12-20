import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BrainCircuit, Eye, EyeOff, Lock, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { extractApiError } from '../utils/formatters';

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password, rememberMe });
      toast.success(`Welcome back, ${user.full_name}!`);
      navigate(fromPath, { replace: true });
    } catch (err) {
      const msg = extractApiError(err, 'Invalid credentials.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="relative flex min-h-screen items-center justify-center bg-navy-950 bg-cover bg-center px-4 py-10"
      style={{ backgroundImage: "url('/images/login-bg.svg')" }}
    >
      <div className="absolute inset-0 bg-navy-950/60 backdrop-blur-[2px]" />

      <div className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-slate-900/75 shadow-2xl backdrop-blur-2xl lg:grid-cols-2">
        {/* Left Visual Showcase */}
        <div className="hidden flex-col justify-between border-r border-white/10 bg-gradient-to-br from-slate-900/90 via-indigo-950/50 to-slate-950/90 p-10 lg:flex">
          <div>
            <div className="inline-flex items-center gap-2.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1.5 text-xs font-semibold text-violet-300">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              <span>AI-Powered Adaptive Assessment</span>
            </div>
            <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-white">
              Master any subject with intelligent feedback.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Generate custom MCQs in seconds with Groq AI, verify every answer with explanations, and pinpoint your exact weak concepts.
            </p>
          </div>

          <div className="my-6 overflow-hidden rounded-2xl border border-white/10 bg-navy-950/60 p-3">
            <img
              src="/images/auth-visual.svg"
              alt="AI Neural Learning Network"
              className="h-56 w-full rounded-xl object-cover"
            />
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <p className="text-lg font-bold text-white">Dynamic</p>
              <p className="text-xs text-slate-400">Groq MCQs</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <p className="text-lg font-bold text-cyan-400">Instant</p>
              <p className="text-xs text-slate-400">Explanations</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <p className="text-lg font-bold text-violet-400">Smart</p>
              <p className="text-xs text-slate-400">Weakness Coach</p>
            </div>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="flex flex-col justify-center p-7 sm:p-10">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500">
              <BrainCircuit className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white">NeuroQuiz AI</span>
          </div>

          <div className="mt-4 lg:mt-0">
            <h2 className="text-2xl font-bold tracking-tight text-white">Welcome back</h2>
            <p className="mt-1.5 text-sm text-slate-400">Sign in to access your quiz dashboard and analytics.</p>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-slate-200">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1.5 block text-sm font-medium text-slate-200">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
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

            <div className="flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-slate-900 text-violet-600 focus:ring-violet-500"
                />
                <span>Remember session</span>
              </label>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            New to NeuroQuiz AI?{' '}
            <Link to="/register" className="font-semibold text-cyan-400 transition hover:text-cyan-300">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
