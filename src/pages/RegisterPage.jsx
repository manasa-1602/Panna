import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import BrandLogo from '../components/BrandLogo.jsx';
import FeedbackBanner from '../components/FeedbackBanner.jsx';
import { useAuth } from '../services/authContext.jsx';

export default function RegisterPage() {
  const { user, register, theme, toggleTheme } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!email.trim()) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Unable to create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-2 bg-[#F7F9FC] dark:bg-[#0D131F] text-slate-900 dark:text-slate-100">
      {/* Left Column: Form */}
      <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white dark:bg-[#141C2B] border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-slate-800">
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

        <div className="w-full max-w-md mx-auto my-8">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            Create your student account
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Start organizing your coursework, notes, and study blocks in seconds.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
            {error && (
              <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} />
            )}

            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40 focus:border-[#5B8DEF]"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Student email
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40 focus:border-[#5B8DEF]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                  Password
                </label>
                <input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40 focus:border-[#5B8DEF]"
                />
              </div>

              <div>
                <label htmlFor="reg-confirm" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                  Confirm password
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40 focus:border-[#5B8DEF]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#4A7CE2] hover:bg-[#3A6AD0] text-white text-sm font-medium transition-colors disabled:opacity-60"
            >
              <span>{submitting ? 'Creating account...' : 'Create account'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-600 dark:text-slate-400">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-[#4A7CE2] dark:text-[#7AA6FA] hover:underline"
            >
              Sign in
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

          <div className="mt-8 space-y-3">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Built for calm, consistent academic progress
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Keep every syllabus link, lab deadline, and revision session organized inside your own private student space.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
