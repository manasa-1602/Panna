import db from '../database/db.js';

const VALID_SESSION_STATUSES = ['Scheduled', 'Completed'];

function isValidTime(value) {
  return typeof value === 'string' && /^\d{2}:\d{2}$/.test(value);
}

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getSessions(req, res, next) {
  try {
    const userId = req.user.id;
    const { filter, search } = req.query;
    const today = typeof req.query.today === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.today)
      ? req.query.today
      : getTodayDateString();

    let sql = `
      SELECT id, user_id, subject, topic, session_date, start_time, end_time, description, status, created_at, updated_at
      FROM StudySessions
      WHERE user_id = ?
    `;
    const params = [userId];

    if (filter === 'today') {
      sql += ' AND session_date = ?';
      params.push(today);
    } else if (filter === 'upcoming') {
      sql += " AND session_date >= ? AND status = 'Scheduled'";
      params.push(today);
    } else if (filter === 'completed') {
      sql += " AND status = 'Completed'";
    }

    if (search && typeof search === 'string' && search.trim()) {
      sql += ' AND (subject LIKE ? OR topic LIKE ? OR description LIKE ?)';
      const likeTerm = `%${search.trim()}%`;
      params.push(likeTerm, likeTerm, likeTerm);
    }

    sql += ' ORDER BY session_date ASC, start_time ASC, id DESC';

    const sessions = db.prepare(sql).all(...params);
    return res.json({ sessions });
  } catch (err) {
    next(err);
  }
}

export function createSession(req, res, next) {
  try {
    const userId = req.user.id;
    const {
      subject,
      topic,
      session_date,
      start_time,
      end_time,
      description = '',
      status = 'Scheduled',
    } = req.body || {};

    if (!subject || typeof subject !== 'string' || !subject.trim()) {
      return res.status(400).json({ error: 'Subject is required.' });
    }
    if (!topic || typeof topic !== 'string' || !topic.trim()) {
      return res.status(400).json({ error: 'Study topic is required.' });
    }
    if (!session_date || typeof session_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(session_date)) {
      return res.status(400).json({ error: 'Please select a valid session date (YYYY-MM-DD).' });
    }
    if (!isValidTime(start_time) || !isValidTime(end_time)) {
      return res.status(400).json({ error: 'Please enter valid start and end times (HH:MM).' });
    }
    if (end_time <= start_time) {
      return res.status(400).json({ error: 'End time must be after start time.' });
    }
    if (!VALID_SESSION_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Status must be Scheduled or Completed.' });
    }

    const result = db
      .prepare(`
        INSERT INTO StudySessions (user_id, subject, topic, session_date, start_time, end_time, description, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        userId,
        subject.trim(),
        topic.trim(),
        session_date,
        start_time,
        end_time,
        typeof description === 'string' ? description.trim() : '',
        status
      );

    const session = db
      .prepare('SELECT * FROM StudySessions WHERE id = ? AND user_id = ?')
      .get(result.lastInsertRowid, userId);

    return res.status(201).json({
      message: 'Study session scheduled.',
      session,
    });
  } catch (err) {
    next(err);
  }
}

export function updateSession(req, res, next) {
  try {
    const userId = req.user.id;
    const sessionId = Number(req.params.id);

    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      return res.status(400).json({ error: 'Invalid session ID.' });
    }

    const existing = db
      .prepare('SELECT * FROM StudySessions WHERE id = ? AND user_id = ?')
      .get(sessionId, userId);

    if (!existing) {
      return res.status(404).json({ error: 'Study session not found.' });
    }

    const body = req.body || {};
    const nextSubject = body.subject !== undefined ? String(body.subject).trim() : existing.subject;
    const nextTopic = body.topic !== undefined ? String(body.topic).trim() : existing.topic;
    const nextDate = body.session_date !== undefined ? String(body.session_date) : existing.session_date;
    const nextStart = body.start_time !== undefined ? String(body.start_time) : existing.start_time;
    const nextEnd = body.end_time !== undefined ? String(body.end_time) : existing.end_time;
    const nextDesc = body.description !== undefined ? String(body.description).trim() : existing.description;
    const nextStatus = body.status !== undefined ? body.status : existing.status;

    if (!nextSubject || !nextTopic) {
      return res.status(400).json({ error: 'Subject and topic cannot be empty.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
      return res.status(400).json({ error: 'Please select a valid session date (YYYY-MM-DD).' });
    }
    if (!isValidTime(nextStart) || !isValidTime(nextEnd) || nextEnd <= nextStart) {
      return res.status(400).json({ error: 'End time must be after start time.' });
    }
    if (!VALID_SESSION_STATUSES.includes(nextStatus)) {
      return res.status(400).json({ error: 'Status must be Scheduled or Completed.' });
    }

    db.prepare(`
      UPDATE StudySessions
      SET subject = ?, topic = ?, session_date = ?, start_time = ?, end_time = ?, description = ?, status = ?, updated_at = datetime('now')
      WHERE id = ? AND user_id = ?
    `).run(nextSubject, nextTopic, nextDate, nextStart, nextEnd, nextDesc, nextStatus, sessionId, userId);

    const updated = db
      .prepare('SELECT * FROM StudySessions WHERE id = ? AND user_id = ?')
      .get(sessionId, userId);

    return res.json({
      message: 'Study session updated.',
      session: updated,
    });
  } catch (err) {
    next(err);
  }
}

export function deleteSession(req, res, next) {
  try {
    const userId = req.user.id;
    const sessionId = Number(req.params.id);

    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      return res.status(400).json({ error: 'Invalid session ID.' });
    }

    const result = db
      .prepare('DELETE FROM StudySessions WHERE id = ? AND user_id = ?')
      .run(sessionId, userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Study session not found.' });
    }

    return res.json({ message: 'Study session deleted.' });
  } catch (err) {
    next(err);
  }
}
