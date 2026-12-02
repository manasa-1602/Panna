import db from '../database/db.js';

function validateExternalUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return null;
  }
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getResources(req, res, next) {
  try {
    const userId = req.user.id;
    const { subject, search } = req.query;

    let sql = `
      SELECT id, user_id, title, description, subject, resource_link, created_at, updated_at
      FROM Resources
      WHERE user_id = ?
    `;
    const params = [userId];

    if (subject && typeof subject === 'string' && subject.trim() && subject !== 'All') {
      sql += ' AND subject = ?';
      params.push(subject.trim());
    }

    if (search && typeof search === 'string' && search.trim()) {
      sql += ' AND (title LIKE ? OR subject LIKE ? OR description LIKE ?)';
      const likeTerm = `%${search.trim()}%`;
      params.push(likeTerm, likeTerm, likeTerm);
    }

    sql += ' ORDER BY updated_at DESC, id DESC';

    const resources = db.prepare(sql).all(...params);
    const subjectRows = db
      .prepare('SELECT DISTINCT subject FROM Resources WHERE user_id = ? ORDER BY subject ASC')
      .all(userId);

    return res.json({
      resources,
      subjects: subjectRows.map((row) => row.subject),
    });
  } catch (err) {
    next(err);
  }
}

export function createResource(req, res, next) {
  try {
    const userId = req.user.id;
    const { title, description = '', subject, resource_link } = req.body || {};

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Resource title is required.' });
    }
    if (!subject || typeof subject !== 'string' || !subject.trim()) {
      return res.status(400).json({ error: 'Subject or category is required.' });
    }

    const safeLink = validateExternalUrl(resource_link);
    if (!safeLink) {
      return res.status(400).json({ error: 'Please enter a valid URL starting with http:// or https://.' });
    }

    const result = db
      .prepare(`
        INSERT INTO Resources (user_id, title, description, subject, resource_link)
        VALUES (?, ?, ?, ?, ?)
      `)
      .run(
        userId,
        title.trim(),
        typeof description === 'string' ? description.trim() : '',
        subject.trim(),
        safeLink
      );

    const resource = db
      .prepare('SELECT * FROM Resources WHERE id = ? AND user_id = ?')
      .get(result.lastInsertRowid, userId);

    return res.status(201).json({
      message: 'Study resource saved.',
      resource,
    });
  } catch (err) {
    next(err);
  }
}

export function updateResource(req, res, next) {
  try {
    const userId = req.user.id;
    const resourceId = Number(req.params.id);

    if (!Number.isInteger(resourceId) || resourceId <= 0) {
      return res.status(400).json({ error: 'Invalid resource ID.' });
    }

    const existing = db
      .prepare('SELECT * FROM Resources WHERE id = ? AND user_id = ?')
      .get(resourceId, userId);

    if (!existing) {
      return res.status(404).json({ error: 'Resource not found.' });
    }

    const body = req.body || {};
    const nextTitle = body.title !== undefined ? String(body.title).trim() : existing.title;
    const nextDescription = body.description !== undefined ? String(body.description).trim() : existing.description;
    const nextSubject = body.subject !== undefined ? String(body.subject).trim() : existing.subject;
    const nextLink = body.resource_link !== undefined ? validateExternalUrl(body.resource_link) : existing.resource_link;

    if (!nextTitle) {
      return res.status(400).json({ error: 'Resource title cannot be empty.' });
    }
    if (!nextSubject) {
      return res.status(400).json({ error: 'Subject or category cannot be empty.' });
    }
    if (!nextLink) {
      return res.status(400).json({ error: 'Please enter a valid URL starting with http:// or https://.' });
    }

    db.prepare(`
      UPDATE Resources
      SET title = ?, description = ?, subject = ?, resource_link = ?, updated_at = datetime('now')
      WHERE id = ? AND user_id = ?
    `).run(nextTitle, nextDescription, nextSubject, nextLink, resourceId, userId);

    const updated = db
      .prepare('SELECT * FROM Resources WHERE id = ? AND user_id = ?')
      .get(resourceId, userId);

    return res.json({
      message: 'Resource updated successfully.',
      resource: updated,
    });
  } catch (err) {
    next(err);
  }
}

export function deleteResource(req, res, next) {
  try {
    const userId = req.user.id;
    const resourceId = Number(req.params.id);

    if (!Number.isInteger(resourceId) || resourceId <= 0) {
      return res.status(400).json({ error: 'Invalid resource ID.' });
    }

    const result = db
      .prepare('DELETE FROM Resources WHERE id = ? AND user_id = ?')
      .run(resourceId, userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Resource not found.' });
    }

    return res.json({ message: 'Resource deleted successfully.' });
  } catch (err) {
    next(err);
  }
}
