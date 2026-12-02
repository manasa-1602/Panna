import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
} from 'lucide-react';
import FeedbackBanner from '../components/FeedbackBanner.jsx';
import { assignmentsApi, dashboardApi, sessionsApi } from '../services/api.js';
import { useAuth } from '../services/authContext.jsx';
import {
  formatReadableDate,
  formatRelativeTimestamp,
  formatTime12Hour,
  getLocalTodayString,
  isAssignmentOverdue,
} from '../services/dateUtils.js';

function PriorityText({ priority }) {
  if (priority === 'High') {
    return <span className="font-medium text-red-600 dark:text-red-400">High priority</span>;
  }
  if (priority === 'Medium') {
    return <span className="font-medium text-amber-600 dark:text-amber-400">Medium priority</span>;
  }
  return <span className="text-slate-500 dark:text-slate-400">Low priority</span>;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      const today = getLocalTodayString();
      const result = await dashboardApi.getStats(today);
      setData(result);
    } catch (err) {
      setError(err.message || 'Could not load dashboard overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleCompleteAssignment(assignment) {
    setBusyId(`assignment-${assignment.id}`);
    setError('');
    try {
      await assignmentsApi.update(assignment.id, { status: 'Completed' });
      setFeedback(`Marked "${assignment.title}" as completed.`);
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Failed to update assignment.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleSession(session) {
    const nextStatus = session.status === 'Completed' ? 'Scheduled' : 'Completed';
    setBusyId(`session-${session.id}`);
    setError('');
    try {
      await sessionsApi.update(session.id, { status: nextStatus });
      setFeedback(
        nextStatus === 'Completed'
          ? `Completed study session: ${session.topic}.`
          : `Reopened study session: ${session.topic}.`
      );
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Failed to update study session.');
    } finally {
      setBusyId(null);
    }
  }

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const stats = data?.stats || {
    totalAssignments: 0,
    pendingAssignments: 0,
    inProgressAssignments: 0,
    completedAssignments: 0,
    overdueAssignments: 0,
    totalResources: 0,
    totalSessions: 0,
    completedSessions: 0,
    scheduledSessions: 0,
  };

  const assignmentCompletionPct =
    stats.totalAssignments > 0
      ? Math.round((stats.completedAssignments / stats.totalAssignments) * 100)
      : 0;

  const sessionCompletionPct =
    stats.totalSessions > 0
      ? Math.round((stats.completedSessions / stats.totalSessions) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {todayFormatted}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            Welcome back, {user?.name}
          </h1>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/assignments?new=1"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4A7CE2] hover:bg-[#3A6AD0] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Assignment</span>
          </Link>
        </div>
      </div>

      {error && <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} />}
      {feedback && <FeedbackBanner type="success" message={feedback} onDismiss={() => setFeedback('')} />}

      {/* KPI Stat Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-28 rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 p-5 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
              <span>Total Assignments</span>
              <BookCheck className="w-4 h-4 text-[#4A7CE2] dark:text-[#7AA6FA]" />
            </div>
            <p className="mt-3 font-display text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {stats.totalAssignments}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {stats.inProgressAssignments} in progress · {stats.totalResources} saved resources
            </p>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
              <span>Pending Assignments</span>
              <Clock className="w-4 h-4 text-[#7E6EE6] dark:text-[#A89BF2]" />
            </div>
            <p className="mt-3 font-display text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {stats.pendingAssignments}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Waiting to be started
            </p>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
              <span>Completed</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-3 font-display text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {stats.completedAssignments}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {assignmentCompletionPct}% completion rate
            </p>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
              <span>Overdue</span>
              <AlertTriangle
                className={`w-4 h-4 ${
                  stats.overdueAssignments > 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
            </div>
            <p
              className={`mt-3 font-display text-3xl font-semibold tabular-nums ${
                stats.overdueAssignments > 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {stats.overdueAssignments}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {stats.overdueAssignments > 0 ? 'Past due date' : 'All deadlines on track'}
            </p>
          </div>
        </div>
      )}

      {/* Progress Indicators */}
      <div className="rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-slate-800 dark:text-slate-100">
                Assignment Progress
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {stats.completedAssignments} of {stats.totalAssignments} completed ({assignmentCompletionPct}%)
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full rounded-full bg-[#EBF2FE] dark:bg-[#1E2B45] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#4A7CE2] dark:bg-[#7AA6FA] transition-all duration-300"
                style={{ width: `${assignmentCompletionPct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-slate-800 dark:text-slate-100">
                Study Session Progress
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {stats.completedSessions} of {stats.totalSessions} completed ({sessionCompletionPct}%)
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full rounded-full bg-[#F2EFFD] dark:bg-[#252142] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#7E6EE6] dark:bg-[#A89BF2] transition-all duration-300"
                style={{ width: `${sessionCompletionPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upcoming Deadlines */}
        <section className="lg:col-span-7 rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 flex flex-col">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Upcoming Deadlines
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active assignments sorted by due date
              </p>
            </div>
            <Link
              to="/assignments"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#4A7CE2] dark:text-[#7AA6FA] hover:underline whitespace-nowrap shrink-0"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-slate-100 dark:divide-slate-800/80">
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
                ))}
              </div>
            ) : data?.upcomingDeadlines?.length > 0 ? (
              data.upcomingDeadlines.map((item) => {
                const overdue = isAssignmentOverdue(item.due_date, item.status);
                const isBusy = busyId === `assignment-${item.id}`;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span>{item.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`tabular-nums ${overdue ? 'text-red-600 dark:text-red-400 font-medium' : ''}`}>
                          {overdue ? `Overdue (${formatReadableDate(item.due_date)})` : `Due ${formatReadableDate(item.due_date)}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <PriorityText priority={item.priority} />
                        <span aria-hidden="true">·</span>
                        <span>{item.status}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleCompleteAssignment(item)}
                      className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isBusy ? 'Saving...' : 'Mark done'}</span>
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  No upcoming assignments
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Add your coursework deadlines to track them here.
                </p>
                <Link
                  to="/assignments?new=1"
                  className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EBF2FE] dark:bg-[#1E2B45] text-[#2F5EC4] dark:text-[#93B4FC] text-xs font-medium hover:opacity-90 transition-opacity"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add first assignment</span>
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Right Stack: Today's Study Schedule & Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          {/* Today's Study Schedule */}
          <section className="rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Today's Study Schedule
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Planned sessions for today
                </p>
              </div>
              <Link
                to="/planner"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#7E6EE6] dark:text-[#A89BF2] hover:underline whitespace-nowrap shrink-0"
              >
                <span>Planner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading ? (
                <div className="p-6 space-y-3">
                  <div className="h-10 rounded-lg bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
                  <div className="h-10 rounded-lg bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
                </div>
              ) : data?.todaySchedule?.length > 0 ? (
                data.todaySchedule.map((session) => {
                  const isDone = session.status === 'Completed';
                  const isBusy = busyId === `session-${session.id}`;
                  return (
                    <div
                      key={session.id}
                      className="flex items-center justify-between gap-3 px-6 py-3.5"
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium truncate ${
                            isDone
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {session.topic}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>{session.subject}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono-tabular">
                            {formatTime12Hour(session.start_time)} – {formatTime12Hour(session.end_time)}
                          </span>
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleSession(session)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          isDone
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                            : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isDone ? 'Completed' : 'Complete'}
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="p-6 text-center">
                  <CalendarClock className="w-6 h-6 mx-auto text-slate-400 dark:text-slate-500" />
                  <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                    Nothing scheduled for today
                  </p>
                  <Link
                    to="/planner?new=1"
                    className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F2EFFD] dark:bg-[#252142] text-[#6656C8] dark:text-[#B9AFFA] text-xs font-medium hover:opacity-90 transition-opacity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Schedule study block</span>
                  </Link>
                </div>
              )}
            </div>
          </section>

          {/* Recent Activities */}
          <section className="rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Recent Activities
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest updates across your workspace
              </p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading ? (
                <div className="p-6 space-y-3">
                  <div className="h-9 rounded-lg bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
                  <div className="h-9 rounded-lg bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
                </div>
              ) : data?.recentActivities?.length > 0 ? (
                data.recentActivities.map((activity) => (
                  <div
                    key={`${activity.entity_type}-${activity.id}-${activity.timestamp}`}
                    className="flex items-start justify-between gap-3 px-6 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-slate-800 dark:text-slate-200 truncate">
                        <span className="font-medium">{activity.label}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                        <span className="capitalize">{activity.entity_type}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{activity.context}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{activity.detail}</span>
                      </p>
                    </div>
                    <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                      {formatRelativeTimestamp(activity.timestamp)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  Your recent assignments, resources, and study sessions will appear here.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
