import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import FeedbackBanner from '../components/FeedbackBanner.jsx';
import Modal from '../components/Modal.jsx';
import { sessionsApi } from '../services/api.js';
import {
  computeDurationLabel,
  formatReadableDate,
  formatTime12Hour,
  getLocalTodayString,
} from '../services/dateUtils.js';

const FILTER_TABS = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'today', label: 'Today' },
  { key: 'completed', label: 'Completed' },
  { key: 'all', label: 'All Sessions' },
];

const EMPTY_FORM = {
  subject: '',
  topic: '',
  session_date: getLocalTodayString(),
  start_time: '09:00',
  end_time: '10:30',
  description: '',
  status: 'Scheduled',
};

export default function StudyPlannerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('upcoming');
  const [searchQuery, setSearchQuery] = useState('');

  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadSessions = useCallback(async () => {
    try {
      setError('');
      const data = await sessionsApi.list({
        filter: activeFilter,
        search: searchQuery,
        today: getLocalTodayString(),
      });
      setSessions(data.sessions || []);
    } catch (err) {
      setError(err.message || 'Unable to load study sessions.');
    } finally {
      setLoading(false);
    }
  }, [activeFilter, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSessions();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadSessions]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  function openCreateModal() {
    setEditingItem(null);
    setForm({ ...EMPTY_FORM, session_date: getLocalTodayString() });
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    setForm({
      subject: item.subject,
      topic: item.topic,
      session_date: item.session_date,
      start_time: item.start_time,
      end_time: item.end_time,
      description: item.description || '',
      status: item.status,
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(event) {
    event.preventDefault();
    setFormError('');

    if (!form.subject.trim()) {
      setFormError('Please enter a subject.');
      return;
    }
    if (!form.topic.trim()) {
      setFormError('Please enter a study topic.');
      return;
    }
    if (!form.session_date) {
      setFormError('Please choose a date.');
      return;
    }
    if (!form.start_time || !form.end_time || form.end_time <= form.start_time) {
      setFormError('End time must be later than start time.');
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await sessionsApi.update(editingItem.id, form);
        setFeedback(`Updated study session "${form.topic.trim()}".`);
      } else {
        await sessionsApi.create(form);
        setFeedback(`Scheduled "${form.topic.trim()}".`);
      }
      setModalOpen(false);
      await loadSessions();
    } catch (err) {
      setFormError(err.message || 'Could not save study session.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleComplete(session) {
    const nextStatus = session.status === 'Completed' ? 'Scheduled' : 'Completed';
    try {
      setError('');
      await sessionsApi.update(session.id, { status: nextStatus });
      setFeedback(
        nextStatus === 'Completed'
          ? `Marked "${session.topic}" as completed.`
          : `Moved "${session.topic}" back to scheduled.`
      );
      await loadSessions();
    } catch (err) {
      setError(err.message || 'Could not update session.');
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await sessionsApi.remove(deleteTarget.id);
      setFeedback(`Deleted session "${deleteTarget.topic}".`);
      setDeleteTarget(null);
      await loadSessions();
    } catch (err) {
      setError(err.message || 'Could not delete study session.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Study Planner
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Schedule focused revision blocks and track completed study sessions.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4A7CE2] hover:bg-[#3A6AD0] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule Session</span>
        </button>
      </div>

      {error && <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} />}
      {feedback && <FeedbackBanner type="success" message={feedback} onDismiss={() => setFeedback('')} />}

      {/* Toolbar */}
      <div className="rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#F2F6FC] dark:bg-[#0D131F] rounded-lg overflow-x-auto">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveFilter(tab.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeFilter === tab.key
                  ? 'bg-white dark:bg-[#1E2B45] text-[#6656C8] dark:text-[#B9AFFA] shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topic or subject..."
            className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
          />
        </div>
      </div>

      {/* Study Sessions List */}
      <div className="rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-lg bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <div className="p-10 text-center">
            <CalendarClock className="w-7 h-7 mx-auto text-slate-400 dark:text-slate-500" />
            <p className="mt-3 text-base font-medium text-slate-900 dark:text-slate-100">
              {searchQuery
                ? 'No matching study sessions found'
                : activeFilter === 'today'
                  ? 'No study sessions scheduled for today'
                  : activeFilter === 'completed'
                    ? 'No completed sessions yet'
                    : 'No study sessions planned'}
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Plan a dedicated study block with a subject, topic, and time slot.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F2EFFD] dark:bg-[#252142] text-[#6656C8] dark:text-[#B9AFFA] text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule a session</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {sessions.map((session) => {
              const isCompleted = session.status === 'Completed';
              const duration = computeDurationLabel(session.start_time, session.end_time);
              const isToday = session.session_date === getLocalTodayString();

              return (
                <div
                  key={session.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(session)}
                      aria-label={isCompleted ? `Reopen ${session.topic}` : `Mark ${session.topic} completed`}
                      className={`mt-0.5 shrink-0 transition-colors ${
                        isCompleted
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400 hover:text-[#7E6EE6]'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-[#6656C8] dark:text-[#B9AFFA]">
                          {session.subject}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {isToday ? 'Today' : formatReadableDate(session.session_date)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {formatTime12Hour(session.start_time)} – {formatTime12Hour(session.end_time)}
                        </span>
                        {duration && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{duration}</span>
                          </>
                        )}
                      </div>

                      <h2
                        className={`mt-1 text-base font-medium ${
                          isCompleted
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {session.topic}
                      </h2>

                      {session.description && (
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                          {session.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 pl-8 sm:pl-0 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(session)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        isCompleted
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isCompleted ? 'Completed' : 'Mark completed'}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(session)}
                      aria-label={`Edit ${session.topic}`}
                      className="p-2 rounded-lg text-slate-500 hover:text-[#4A7CE2] hover:bg-[#EBF2FE] dark:text-slate-400 dark:hover:text-[#93B4FC] dark:hover:bg-[#1E2B45] transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(session)}
                      aria-label={`Delete ${session.topic}`}
                      className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-950/30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit Study Session' : 'Schedule Study Session'}
        subtitle="Block dedicated time for focused revision or coursework."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && <FeedbackBanner type="error" message={formError} onDismiss={() => setFormError('')} />}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ses-subject" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Subject
              </label>
              <input
                id="ses-subject"
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="e.g., Database Systems"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
              />
            </div>

            <div>
              <label htmlFor="ses-date" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Date
              </label>
              <input
                id="ses-date"
                type="date"
                required
                value={form.session_date}
                onChange={(e) => setForm({ ...form, session_date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ses-topic" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Topic or focus area
            </label>
            <input
              id="ses-topic"
              type="text"
              required
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              placeholder="e.g., Normalization & SQL Joins Practice"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="ses-start" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Start time
              </label>
              <input
                id="ses-start"
                type="time"
                required
                value={form.start_time}
                onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
              />
            </div>

            <div>
              <label htmlFor="ses-end" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                End time
              </label>
              <input
                id="ses-end"
                type="time"
                required
                value={form.end_time}
                onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
              />
            </div>

            <div>
              <label htmlFor="ses-status" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Status
              </label>
              <select
                id="ses-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ses-desc" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Session goals (optional)
            </label>
            <textarea
              id="ses-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Problems to solve, pages to read, or key concepts to revise..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#4A7CE2] hover:bg-[#3A6AD0] text-white text-sm font-medium transition-colors disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Schedule Session'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Study Session"
        message={`Are you sure you want to delete "${deleteTarget?.topic}"?`}
      />
    </div>
  );
}
