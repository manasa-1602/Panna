import db from '../database/db.js';

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDashboardStats(req, res, next) {
  try {
    const userId = req.user.id;
    const today = typeof req.query.today === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.today)
      ? req.query.today
      : getTodayDateString();

    const assignmentCounts = db
      .prepare(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending,
          SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress,
          SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed,
          SUM(CASE WHEN status != 'Completed' AND due_date < ? THEN 1 ELSE 0 END) AS overdue
        FROM Assignments
        WHERE user_id = ?
      `)
      .get(today, userId);

    const sessionCounts = db
      .prepare(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed,
          SUM(CASE WHEN status = 'Scheduled' THEN 1 ELSE 0 END) AS scheduled
        FROM StudySessions
        WHERE user_id = ?
      `)
      .get(userId);

    const resourceCountRow = db
      .prepare('SELECT COUNT(*) AS total FROM Resources WHERE user_id = ?')
      .get(userId);

    const upcomingDeadlines = db
      .prepare(`
        SELECT id, title, description, subject, due_date, priority, status
        FROM Assignments
        WHERE user_id = ? AND status != 'Completed'
        ORDER BY due_date ASC,
          CASE priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END ASC
        LIMIT 6
      `)
      .all(userId);

    const todaySchedule = db
      .prepare(`
        SELECT id, subject, topic, session_date, start_time, end_time, description, status
        FROM StudySessions
        WHERE user_id = ? AND session_date = ?
        ORDER BY start_time ASC
      `)
      .all(userId, today);

    const recentActivities = db
      .prepare(`
        SELECT * FROM (
          SELECT
            id,
            'assignment' AS entity_type,
            title AS label,
            subject AS context,
            status AS detail,
            updated_at AS timestamp
          FROM Assignments
          WHERE user_id = ?

          UNION ALL

          SELECT
            id,
            'resource' AS entity_type,
            title AS label,
            subject AS context,
            'Saved resource' AS detail,
            updated_at AS timestamp
          FROM Resources
          WHERE user_id = ?

          UNION ALL

          SELECT
            id,
            'session' AS entity_type,
            topic AS label,
            subject AS context,
            status AS detail,
            updated_at AS timestamp
          FROM StudySessions
          WHERE user_id = ?
        )
        ORDER BY timestamp DESC
        LIMIT 8
      `)
      .all(userId, userId, userId);

    return res.json({
      today,
      stats: {
        totalAssignments: assignmentCounts.total || 0,
        pendingAssignments: assignmentCounts.pending || 0,
        inProgressAssignments: assignmentCounts.in_progress || 0,
        completedAssignments: assignmentCounts.completed || 0,
        overdueAssignments: assignmentCounts.overdue || 0,
        totalResources: resourceCountRow.total || 0,
        totalSessions: sessionCounts.total || 0,
        completedSessions: sessionCounts.completed || 0,
        scheduledSessions: sessionCounts.scheduled || 0,
      },
      upcomingDeadlines,
      todaySchedule,
      recentActivities,
    });
  } catch (err) {
    next(err);
  }
}
