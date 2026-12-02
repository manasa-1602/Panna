import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import BrandLogo from '../components/BrandLogo.jsx';
import FeedbackBanner from '../components/FeedbackBanner.jsx';
import { useAuth } from '../services/authContext.jsx';

export default function LoginPage() {
  const { user, login, theme, toggleTheme } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-2 bg-[#F7F9FC] dark:bg-[#0D131F] text-slate-900 dark:text-slate-100">
      {/* Left Column: Form */}
      <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-[#ffffff] dark:bg-[#141C2B] border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo className="w-9 h-9 shrink-0" />
            <div>
              <span className="block font-display text-lg font-semibold text-slate-900 dark:text-white leading-none">
                Panna
              </span>
              <span className="block mt-1 text-xs text-slate-500 dark:text-slate-400">
                Your Space to Learn.
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#6656C8]" />}
          </button>
        </div>

        <div className="w-full max-w-md mx-auto my-10">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            Sign in to your study space
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Access your assignments, saved study resources, and weekly schedule.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            {error && (
              <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} />
            )}

            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Student email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40 focus:border-[#5B8DEF]"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40 focus:border-[#5B8DEF]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0665af] hover:bg-[#3A6AD0] text-white text-sm font-medium transition-colors disabled:opacity-60"
            >
              <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-600 dark:text-slate-400">
            New to Panna?{' '}
            <Link
              to="/register"
              className="font-medium text-[#4A7CE2] dark:text-[#7AA6FA] hover:underline"
            >
              Create a student account
            </Link>
          </p>
        </div>

        <p className="text-xs text-slate-400 dark:text-slate-500">
          Panna Academic Workspace
        </p>
      </div>

      {/* Right Column: Visual Overview */}
      <div className="hidden lg:flex flex-col justify-center p-12 xl:p-16 bg-[#F2F6FC] dark:bg-[#0D131F]">
        <div className="max-w-lg mx-auto w-full">
          <div className="rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#141C2B]">
            {!imgFailed ? (
              <img
                src="/src/assets/images/panna_study_desk_1796221147786.jpg"
                alt="Minimalist student study desk with open notebook, laptop, and stacked textbooks"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full aspect-[4/3] object-cover"
              />
            ) : (
              <div className="w-full aspect-[4/3] bg-gradient-to-br from-[#EBF2FE] via-[#F7F9FC] to-[#F2EFFD] dark:from-[#1A263D] dark:via-[#141C2B] dark:to-[#221E3D] flex flex-col items-center justify-center p-8 text-center">
                <BrandLogo className="w-14 h-14 mb-4" />
                <p className="font-display text-lg font-semibold text-slate-800 dark:text-slate-100">
                  Panna Study Space
                </p>
              </div>
            )}
          </div>

          <div className="mt-8 space-y-4">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Everything for your semester in one place
            </h2>
            <div className="grid grid-cols-1 gap-3 text-sm text-slate-600 dark:text-slate-300">
              <p>
                <span className="font-medium text-slate-900 dark:text-slate-100">Assignments & Deadlines</span>
                {' · '}Track due dates, priorities, and completion progress by subject.
              </p>
              <p>
                <span className="font-medium text-slate-900 dark:text-slate-100">Study Resources</span>
                {' · '}Save lecture notes, documentation links, and reference material.
              </p>
              <p>
                <span className="font-medium text-slate-900 dark:text-slate-100">Study Planner</span>
                {' · '}Block focused study sessions and check them off as you finish.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
