import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import FeedbackBanner from '../components/FeedbackBanner.jsx';
import Modal from '../components/Modal.jsx';
import { resourcesApi } from '../services/api.js';
import { extractDomain } from '../services/dateUtils.js';

const EMPTY_FORM = {
  title: '',
  subject: '',
  resource_link: '',
  description: '',
};

export default function ResourcesPage() {
  const [resources, setResources] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subjectFilter, setSubjectFilter] = useState('All');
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

  const loadResources = useCallback(async () => {
    try {
      setError('');
      const data = await resourcesApi.list({
        subject: subjectFilter,
        search: searchQuery,
      });
      setResources(data.resources || []);
      setSubjects(data.subjects || []);
    } catch (err) {
      setError(err.message || 'Unable to load study resources.');
    } finally {
      setLoading(false);
    }
  }, [subjectFilter, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadResources();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadResources]);

  function openCreateModal() {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    setForm({
      title: item.title,
      subject: item.subject,
      resource_link: item.resource_link,
      description: item.description || '',
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(event) {
    event.preventDefault();
    setFormError('');

    if (!form.title.trim()) {
      setFormError('Please enter a resource title.');
      return;
    }
    if (!form.subject.trim()) {
      setFormError('Please enter a subject or category.');
      return;
    }

    let normalizedLink = form.resource_link.trim();
    if (!normalizedLink) {
      setFormError('Please enter a resource link.');
      return;
    }
    if (!/^https?:\/\//i.test(normalizedLink)) {
      normalizedLink = `https://${normalizedLink}`;
    }

    try {
      const parsed = new URL(normalizedLink);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setFormError('Please enter a valid web link (http:// or https://).');
        return;
      }
    } catch {
      setFormError('Please enter a valid URL.');
      return;
    }

    setSaving(true);
    try {
      const payload = { ...form, resource_link: normalizedLink };
      if (editingItem) {
        await resourcesApi.update(editingItem.id, payload);
        setFeedback(`Updated "${form.title.trim()}".`);
      } else {
        await resourcesApi.create(payload);
        setFeedback(`Saved "${form.title.trim()}".`);
      }
      setModalOpen(false);
      await loadResources();
    } catch (err) {
      setFormError(err.message || 'Could not save resource.');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await resourcesApi.remove(deleteTarget.id);
      setFeedback(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      await loadResources();
    } catch (err) {
      setError(err.message || 'Could not delete resource.');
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
            Study Resources
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Keep textbooks, lecture links, documentation, and reference guides in one library.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4A7CE2] hover:bg-[#3A6AD0] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Resource</span>
        </button>
      </div>

      {error && <FeedbackBanner type="error" message={error} onDismiss={() => setError('')} />}
      {feedback && <FeedbackBanner type="success" message={feedback} onDismiss={() => setFeedback('')} />}

      {/* Filter & Search Bar */}
      <div className="rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <label htmlFor="resource-subject-filter" className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Subject:
          </label>
          <select
            id="resource-subject-filter"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
          >
            <option value="All">All subjects</option>
            {subjects.map((subj) => (
              <option key={subj} value={subj}>{subj}</option>
            ))}
          </select>
        </div>

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search resources..."
            className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
          />
        </div>
      </div>

      {/* Resources Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : resources.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 p-10 text-center">
          <BookOpen className="w-7 h-7 mx-auto text-slate-400 dark:text-slate-500" />
          <p className="mt-3 text-base font-medium text-slate-900 dark:text-slate-100">
            {searchQuery || subjectFilter !== 'All'
              ? 'No matching resources found'
              : 'Your study library is empty'}
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {searchQuery || subjectFilter !== 'All'
              ? 'Try another search query or switch the subject filter.'
              : 'Save helpful articles, video lectures, and reference guides here.'}
          </p>
          {!searchQuery && subjectFilter === 'All' && (
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EBF2FE] dark:bg-[#1E2B45] text-[#2F5EC4] dark:text-[#93B4FC] text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" />
              <span>Add first resource</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {resources.map((item) => (
            <article
              key={item.id}
              className="rounded-xl bg-white dark:bg-[#141C2B] border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-xs font-medium text-[#4A7CE2] dark:text-[#7AA6FA]">
                  {item.subject}
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600"> · </span>
                  <span className="text-slate-500 dark:text-slate-400 font-normal">
                    {extractDomain(item.resource_link)}
                  </span>
                </p>

                <h2 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-white leading-snug">
                  {item.title}
                </h2>

                {item.description && (
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <a
                  href={item.resource_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4A7CE2] dark:text-[#7AA6FA] hover:underline whitespace-nowrap"
                >
                  <span>Open resource</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <div className="flex items-center gap-1">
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
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit Study Resource' : 'Add Study Resource'}
        subtitle="Save an external reference link organized by subject."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && <FeedbackBanner type="error" message={formError} onDismiss={() => setFormError('')} />}

          <div>
            <label htmlFor="res-title" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Resource title
            </label>
            <input
              id="res-title"
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., MIT OpenCourseWare Linear Algebra Notes"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
            />
          </div>

          <div>
            <label htmlFor="res-subject" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Subject or category
            </label>
            <input
              id="res-subject"
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="e.g., Mathematics"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
            />
          </div>

          <div>
            <label htmlFor="res-link" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Resource link
            </label>
            <input
              id="res-link"
              type="url"
              required
              value={form.resource_link}
              onChange={(e) => setForm({ ...form, resource_link: e.target.value })}
              placeholder="https://ocw.mit.edu/..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131F] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8DEF]/40"
            />
          </div>

          <div>
            <label htmlFor="res-desc" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Notes or description (optional)
            </label>
            <textarea
              id="res-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Why this resource is useful or which chapters to focus on..."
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
              {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Resource'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Study Resource"
        message={`Remove "${deleteTarget?.title}" from your saved study resources?`}
      />
    </div>
  );
}
