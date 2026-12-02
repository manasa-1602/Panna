import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import FeedbackBanner from '../components/FeedbackBanner.jsx';
import Modal from '../components/Modal.jsx';
import { assignmentsApi } from '../services/api.js';
import {
  formatReadableDate,
  getLocalTodayString,
  isAssignmentOverdue,
} from '../services/dateUtils.js';

const STATUS_TABS = ['All', 'Pending', 'In Progress', 'Completed'];
const PRIORITIES = ['Low', 'Medium', 'High'];
const STATUSES = ['Pending', 'In Progress', 'Completed'];

const EMPTY_FORM = {
  title: '',
  subject: '',
  due_date: getLocalTodayString(),
  priority: 'Medium',
  status: 'Pending',
  description: '',
};

function PriorityLabel({ priority }) {
  if (priority === 'High') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
        <AlertCircle className="w-3.5 h-3.5" />
        <span>High</span>
      </span>
    );
  }
  if (priority === 'Medium') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
        <Clock className="w-3.5 h-3.5" />
        <span>Medium</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
      <Circle className="w-3 h-3" />
      <span>Low</span>
    </span>
  );
}

export default function AssignmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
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

  const loadAssignments = useCallback(async () => {
    try {
      setError('');
      const data = await assignmentsApi.list({
        status: statusFilter,
        priority: priorityFilter,
        search: searchQuery,
      });
      setAssignments(data.assignments || []);
    } catch (err) {
      setError(err.message || 'Unable to load assignments.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAssignments();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadAssignments]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  function openCreateModal() {
    setEditingItem(null);
    setForm({ ...EMPTY_FORM, due_date: getLocalTodayString() });
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    setForm({
      title: item.title,
      subject: item.subject,
      due_date: item.due_date,
      priority: item.priority,
      status: item.status,
      description: item.description || '',
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(event) {
    event.preventDefault();
    setFormError('');

    if (!form.title.trim()) {
      setFormError('Please enter an assignment title.');
      return;
    }
    if (!form.subject.trim()) {
      setFormError('Please enter the subject name.');
      return;
    }
    if (!form.due_date) {
      setFormError('Please select a due date.');
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await assignmentsApi.update(editingItem.id, form);
        setFeedback(`Updated "${form.title.trim()}".`);
      } else {
        await assignmentsApi.create(form);
        setFeedback(`Added "${form.title.trim()}".`);
      }
      setModalOpen(false);
      await loadAssignments();
    } catch (err) {
      setFormError(err.message || 'Could not save assignment.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleComplete(item) {
    const nextStatus = item.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      setError('');
      await assignmentsApi.update(item.id, { status: nextStatus });
      setFeedback(
        nextStatus === 'Completed'
          ? `Marked "${item.title}" as completed.`
          : `Moved "${item.title}" back to pending.`
      );
      await loadAssignments();
    } catch (err) {
      setError(err.message || 'Could not update assignment status.');
    }
  }

  async function handleInlineStatusChange(item, nextStatus) {
    try {
      setError('');
      await assignmentsApi.update(item.id, { status: nextStatus });
      setFeedback(`Updated status for "${item.title}" to ${nextStatus}.`);
      await loadAssignments();
    } catch (err) {
      setError(err.message || 'Could not update status.');
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await assignmentsApi.remove(deleteTarget.id);
      setFeedback(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      await loadAssignments();
    } catch (err) {
      setError(err.message || 'Could not delete assignment.');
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
            Assignments
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Organize coursework, track priorities, and stay ahead of due dates.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4A7CE2] hover:bg-[#3A6AD0] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Assignment</span>
        </button>
      </div>

      {error && <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} />}
      {feedback && <FeedbackBanner type="success" message={feedback} onDismiss={() => setFeedback('')} />}

      {/* Filter & Search Toolbar */}
      <div className="rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#F2F6FC] dark:bg-[#0D131F] rounded-lg overflow-x-auto">
          {STATUS_TABS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === status
                  ? 'bg-white dark:bg-[#1E2B45] text-[#2F5EC4] dark:text-[#93B4FC] shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
          >
            <option value="All">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p} priority</option>
            ))}
          </select>

          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search assignments..."
              className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
            />
          </div>
        </div>
      </div>

      {/* Assignments Table / List */}
      <div className="rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
            ))}
          </div>
        ) : assignments.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-base font-medium text-slate-900 dark:text-slate-100">
              {searchQuery || statusFilter !== 'All' || priorityFilter !== 'All'
                ? 'No matching assignments found'
                : 'No assignments added yet'}
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {searchQuery || statusFilter !== 'All' || priorityFilter !== 'All'
                ? 'Try clearing your filters or searching with another term.'
                : 'Add your first assignment to keep track of subjects and deadlines.'}
            </p>
            {!searchQuery && statusFilter === 'All' && priorityFilter === 'All' && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EBF2FE] dark:bg-[#1E2B45] text-[#2F5EC4] dark:text-[#93B4FC] text-sm font-medium hover:opacity-90 transition-opacity"
              >
                <Plus className="w-4 h-4" />
                <span>Add your first assignment</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-[#F8FAFD] dark:bg-[#101726] text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 pl-6 pr-3 w-10">
                      <span className="sr-only">Complete</span>
                    </th>
                    <th className="py-3.5 px-3">Assignment</th>
                    <th className="py-3.5 px-3">Subject</th>
                    <th className="py-3.5 px-3">Due Date</th>
                    <th className="py-3.5 px-3">Priority</th>
                    <th className="py-3.5 px-3">Status</th>
                    <th className="py-3.5 pl-3 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  {assignments.map((item) => {
                    const isCompleted = item.status === 'Completed';
                    const overdue = isAssignmentOverdue(item.due_date, item.status);

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="py-3.5 pl-6 pr-3 align-middle">
                          <button
                            type="button"
                            onClick={() => handleToggleComplete(item)}
                            aria-label={isCompleted ? `Mark ${item.title} pending` : `Mark ${item.title} completed`}
                            className={`p-1 rounded-md transition-colors ${
                              isCompleted
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400 hover:text-[#4A7CE2]'
                            }`}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="w-5 h-5" />
                            ) : (
                              <Circle className="w-5 h-5" />
                            )}
                          </button>
                        </td>
                        <td className="py-3.5 px-3 max-w-xs">
                          <p
                            className={`font-medium ${
                              isCompleted
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {item.title}
                          </p>
                          {item.description && (
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                              {item.description}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {item.subject}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap tabular-nums">
                          <span
                            className={
                              overdue
                                ? 'text-red-600 dark:text-red-400 font-medium'
                                : 'text-slate-700 dark:text-slate-300'
                            }
                          >
                            {formatReadableDate(item.due_date)}
                          </span>
                          {overdue && (
                            <span className="block text-[11px] text-red-600 dark:text-red-400">
                              Overdue
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <PriorityLabel priority={item.priority} />
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <select
                            aria-label={`Status for ${item.title}`}
                            value={item.status}
                            onChange={(e) => handleInlineStatusChange(item, e.target.value)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              aria-label={`Edit ${item.title}`}
                              className="p-2 rounded-lg text-slate-500 hover:text-[#4A7CE2] hover:bg-[#EBF2FE] dark:text-slate-400 dark:hover:text-[#93B4FC] dark:hover:bg-[#1E2B45] transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              aria-label={`Delete ${item.title}`}
                              className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-950/30 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {assignments.map((item) => {
                const isCompleted = item.status === 'Completed';
                const overdue = isAssignmentOverdue(item.due_date, item.status);
                return (
                  <div key={item.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleToggleComplete(item)}
                          aria-label={isCompleted ? `Mark ${item.title} pending` : `Mark ${item.title} completed`}
                          className={`mt-0.5 shrink-0 ${
                            isCompleted ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                          }`}
                        >
                          {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              isCompleted
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {item.subject} · <span className={`tabular-nums ${overdue ? 'text-red-600 dark:text-red-400 font-medium' : ''}`}>{formatReadableDate(item.due_date)}</span>
                          </p>
                        </div>
                      </div>
                      <PriorityLabel priority={item.priority} />
                    </div>

                    {item.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 pl-7">
                        {item.description}
                      </p>
                    )}

                    <div className="flex items-center justify-between pl-7 pt-1">
                      <select
                        aria-label={`Status for ${item.title}`}
                        value={item.status}
                        onChange={(e) => handleInlineStatusChange(item, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-xs font-medium text-slate-700 dark:text-slate-200"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`Edit ${item.title}`}
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Delete ${item.title}`}
                          className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit Assignment' : 'Add Assignment'}
        subtitle="Keep track of deadlines, subject details, and progress."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && <FeedbackBanner type="error" message={formError} onDismiss={() => setFormError('')} />}

          <div>
            <label htmlFor="asg-title" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Assignment title
            </label>
            <input
              id="asg-title"
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Operating Systems Lab Report 4"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="asg-subject" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Subject
              </label>
              <input
                id="asg-subject"
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="e.g., Computer Science"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
              />
            </div>

            <div>
              <label htmlFor="asg-due" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Due date
              </label>
              <input
                id="asg-due"
                type="date"
                required
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="asg-priority" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Priority
              </label>
              <select
                id="asg-priority"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="asg-status" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Status
              </label>
              <select
                id="asg-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="asg-desc" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Description (optional)
            </label>
            <textarea
              id="asg-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Chapters to review, submission portal notes, or deliverables..."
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
              {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Assignment'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Assignment"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
      />
    </div>
  );
}
