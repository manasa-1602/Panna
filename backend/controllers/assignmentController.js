import db from '../database/db.js';

const VALID_PRIORITIES = ['Low', 'Medium', 'High'];
const VALID_STATUSES = ['Pending', 'In Progress', 'Completed'];

export function getAssignments(req, res, next) {
  try {
    const userId = req.user.id;
    const { status, priority, search } = req.query;

    let sql = `
      SELECT id, user_id, title, description, subject, due_date, priority, status, created_at, updated_at
      FROM Assignments
      WHERE user_id = ?
    `;
    const params = [userId];

    if (status && VALID_STATUSES.includes(status)) {
      sql += ' AND status = ?';
      params.push(status);
    }

    if (priority && VALID_PRIORITIES.includes(priority)) {
      sql += ' AND priority = ?';
      params.push(priority);
    }

    if (search && typeof search === 'string' && search.trim()) {
      sql += ' AND (title LIKE ? OR subject LIKE ? OR description LIKE ?)';
      const likeTerm = `%${search.trim()}%`;
      params.push(likeTerm, likeTerm, likeTerm);
    }

    sql += `
      ORDER BY
        CASE WHEN status = 'Completed' THEN 1 ELSE 0 END ASC,
        due_date ASC,
        id DESC
    `;

    const assignments = db.prepare(sql).all(...params);
    return res.json({ assignments });
  } catch (err) {
    next(err);
  }
}

export function createAssignment(req, res, next) {
  try {
    const userId = req.user.id;
    const { title, description = '', subject, due_date, priority = 'Medium', status = 'Pending' } = req.body || {};

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Assignment title is required.' });
    }
    if (!subject || typeof subject !== 'string' || !subject.trim()) {
      return res.status(400).json({ error: 'Subject name is required.' });
    }
    if (!due_date || typeof due_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(due_date)) {
      return res.status(400).json({ error: 'Please select a valid due date (YYYY-MM-DD).' });
    }
    if (!VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: 'Priority must be Low, Medium, or High.' });
    }
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Status must be Pending, In Progress, or Completed.' });
    }

    const result = db
      .prepare(`
        INSERT INTO Assignments (user_id, title, description, subject, due_date, priority, status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        userId,
        title.trim(),
        typeof description === 'string' ? description.trim() : '',
        subject.trim(),
        due_date,
        priority,
        status
      );

    const assignment = db
      .prepare('SELECT * FROM Assignments WHERE id = ? AND user_id = ?')
      .get(result.lastInsertRowid, userId);

    return res.status(201).json({
      message: 'Assignment added successfully.',
      assignment,
    });
  } catch (err) {
    next(err);
  }
}

export function updateAssignment(req, res, next) {
  try {
    const userId = req.user.id;
    const assignmentId = Number(req.params.id);

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return res.status(400).json({ error: 'Invalid assignment ID.' });
    }

    const existing = db
      .prepare('SELECT * FROM Assignments WHERE id = ? AND user_id = ?')
      .get(assignmentId, userId);

    if (!existing) {
      return res.status(404).json({ error: 'Assignment not found.' });
    }

    const body = req.body || {};
    const nextTitle = body.title !== undefined ? String(body.title).trim() : existing.title;
    const nextDescription = body.description !== undefined ? String(body.description).trim() : existing.description;
    const nextSubject = body.subject !== undefined ? String(body.subject).trim() : existing.subject;
    const nextDueDate = body.due_date !== undefined ? String(body.due_date) : existing.due_date;
    const nextPriority = body.priority !== undefined ? body.priority : existing.priority;
    const nextStatus = body.status !== undefined ? body.status : existing.status;

    if (!nextTitle) {
      return res.status(400).json({ error: 'Assignment title cannot be empty.' });
    }
    if (!nextSubject) {
      return res.status(400).json({ error: 'Subject name cannot be empty.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDueDate)) {
      return res.status(400).json({ error: 'Please select a valid due date (YYYY-MM-DD).' });
    }
    if (!VALID_PRIORITIES.includes(nextPriority)) {
      return res.status(400).json({ error: 'Priority must be Low, Medium, or High.' });
    }
    if (!VALID_STATUSES.includes(nextStatus)) {
      return res.status(400).json({ error: 'Status must be Pending, In Progress, or Completed.' });
    }

    db.prepare(`
      UPDATE Assignments
      SET title = ?, description = ?, subject = ?, due_date = ?, priority = ?, status = ?, updated_at = datetime('now')
      WHERE id = ? AND user_id = ?
    `).run(nextTitle, nextDescription, nextSubject, nextDueDate, nextPriority, nextStatus, assignmentId, userId);

    const updated = db
      .prepare('SELECT * FROM Assignments WHERE id = ? AND user_id = ?')
      .get(assignmentId, userId);

    return res.json({
      message: 'Assignment updated successfully.',
      assignment: updated,
    });
  } catch (err) {
    next(err);
  }
}

export function deleteAssignment(req, res, next) {
  try {
    const userId = req.user.id;
    const assignmentId = Number(req.params.id);

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return res.status(400).json({ error: 'Invalid assignment ID.' });
    }

    const result = db
      .prepare('DELETE FROM Assignments WHERE id = ? AND user_id = ?')
      .run(assignmentId, userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Assignment not found.' });
    }

    return res.json({ message: 'Assignment deleted successfully.' });
  } catch (err) {
    next(err);
  }
}
