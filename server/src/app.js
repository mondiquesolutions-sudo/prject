import express from 'express';
import cors from 'cors';
import {
  PHASES, PRIORITIES, STATUSES, TESTING_STATUSES, APPROVAL_STATUSES, DELIVERABLES,
} from './constants.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const today = () => new Date().toISOString().slice(0, 10);

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const TASK_FIELDS = [
  'project_id', 'phase_id', 'name', 'assigned_to', 'priority', 'start_date', 'due_date',
  'actual_completion', 'progress', 'status', 'dependencies', 'testing_status',
  'build_version', 'approval_status', 'deliverables', 'remarks',
];

const listToText = (v) => (Array.isArray(v) ? v : String(v ?? '').split(','))
  .map((s) => String(s).trim()).filter(Boolean).join(', ');

function oneOf(field, value, allowed) {
  if (!allowed.includes(value)) throw new HttpError(400, `${field} must be one of: ${allowed.join(', ')}`);
}

function dateOrNull(field, value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (!DATE_RE.test(value)) throw new HttpError(400, `${field} must be a YYYY-MM-DD date`);
  return value;
}

/** Validate & normalise a task payload. `existing` is set on update. */
function normaliseTask(body, existing) {
  const t = {};
  for (const f of TASK_FIELDS) if (body[f] !== undefined) t[f] = body[f];

  if (!existing) {
    if (!t.project_id) throw new HttpError(400, 'project_id is required');
    if (!t.phase_id) throw new HttpError(400, 'phase_id is required');
    if (!t.name || !String(t.name).trim()) throw new HttpError(400, 'Task name is required');
  }
  if (t.name !== undefined) {
    t.name = String(t.name).trim();
    if (!t.name) throw new HttpError(400, 'Task name is required');
  }
  if (t.phase_id !== undefined) {
    t.phase_id = Number(t.phase_id);
    if (!PHASES.some((p) => p.id === t.phase_id)) throw new HttpError(400, 'phase_id must be 1-25');
  }
  if (t.priority !== undefined) oneOf('priority', t.priority, PRIORITIES);
  if (t.status !== undefined) oneOf('status', t.status, STATUSES);
  if (t.testing_status !== undefined) oneOf('testing_status', t.testing_status, TESTING_STATUSES);
  if (t.approval_status !== undefined) oneOf('approval_status', t.approval_status, APPROVAL_STATUSES);
  if (t.progress !== undefined) {
    t.progress = Math.round(Number(t.progress));
    if (!Number.isFinite(t.progress) || t.progress < 0 || t.progress > 100) {
      throw new HttpError(400, 'progress must be between 0 and 100');
    }
  }
  for (const f of ['start_date', 'due_date', 'actual_completion']) {
    const v = dateOrNull(f, t[f]);
    if (v !== undefined) t[f] = v;
  }
  if (t.dependencies !== undefined) t.dependencies = listToText(t.dependencies);
  if (t.deliverables !== undefined) {
    t.deliverables = listToText(t.deliverables);
    for (const d of t.deliverables.split(', ').filter(Boolean)) oneOf('deliverables', d, DELIVERABLES);
  }

  const merged = { ...existing, ...t };
  if (merged.start_date && merged.due_date && merged.due_date < merged.start_date) {
    throw new HttpError(400, 'Due date cannot be before start date');
  }

  // Keep status / progress / completion date consistent.
  if (t.status === 'Completed') {
    t.progress = 100;
    if (!merged.actual_completion) t.actual_completion = today();
  } else if (t.progress === 100 && t.status === undefined && merged.status !== 'Completed') {
    t.status = 'Completed';
    if (!merged.actual_completion) t.actual_completion = today();
  } else if (t.status && t.status !== 'Completed' && existing?.status === 'Completed') {
    if (t.actual_completion === undefined) t.actual_completion = null;
    if (t.progress === undefined && merged.progress === 100) t.progress = 90;
  }
  return t;
}

const shapeTask = (row) => row && ({
  ...row,
  phase_code: PHASES[row.phase_id - 1]?.code,
  phase_name: PHASES[row.phase_id - 1]?.name,
  dependencies: row.dependencies ? row.dependencies.split(', ') : [],
  deliverables: row.deliverables ? row.deliverables.split(', ') : [],
  overdue: row.status !== 'Completed' && !!row.due_date && row.due_date < today(),
});

function buildTaskFilter(q) {
  const where = [];
  const params = [];
  const eq = (col, val) => { if (val) { where.push(`${col} = ?`); params.push(val); } };
  eq('project_id', q.project);
  eq('phase_id', q.phase ? Number(q.phase) : undefined);
  eq('status', q.status);
  eq('priority', q.priority);
  eq('assigned_to', q.assigned);
  eq('testing_status', q.testing);
  eq('approval_status', q.approval);
  if (q.overdue === 'true') {
    where.push("status <> 'Completed' AND due_date IS NOT NULL AND due_date < ?");
    params.push(today());
  }
  if (q.q) {
    where.push('(name LIKE ? OR task_id LIKE ? OR remarks LIKE ? OR assigned_to LIKE ?)');
    const like = `%${q.q}%`;
    params.push(like, like, like, like);
  }
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

const csvCell = (v) => {
  const s = Array.isArray(v) ? v.join('; ') : String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function createApp(db) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  const getTask = (id) => shapeTask(db.prepare('SELECT * FROM tasks WHERE id = ? OR task_id = ?').get(id, id));
  const getProject = (id) => db.prepare('SELECT * FROM projects WHERE id = ?').get(id);

  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  app.get('/api/meta', (_req, res) => {
    const assignees = db.prepare(
      "SELECT DISTINCT assigned_to AS a FROM tasks WHERE assigned_to IS NOT NULL AND assigned_to <> '' ORDER BY a",
    ).all().map((r) => r.a);
    res.json({
      phases: PHASES,
      priorities: PRIORITIES,
      statuses: STATUSES,
      testingStatuses: TESTING_STATUSES,
      approvalStatuses: APPROVAL_STATUSES,
      deliverables: DELIVERABLES,
      assignees,
    });
  });

  // ---------- Projects ----------
  app.get('/api/projects', (_req, res) => {
    const rows = db.prepare(`
      SELECT p.*, COUNT(t.id) AS task_count,
             COALESCE(ROUND(AVG(t.progress)), 0) AS progress,
             SUM(CASE WHEN t.status = 'Completed' THEN 1 ELSE 0 END) AS completed_count
      FROM projects p LEFT JOIN tasks t ON t.project_id = p.id
      GROUP BY p.id ORDER BY p.id`).all();
    res.json(rows);
  });

  app.get('/api/projects/:id', (req, res) => {
    const p = getProject(req.params.id);
    if (!p) throw new HttpError(404, 'Project not found');
    res.json(p);
  });

  app.post('/api/projects', (req, res) => {
    const b = req.body || {};
    if (!b.name?.trim()) throw new HttpError(400, 'Project name is required');
    let id = b.id?.trim();
    if (!id) {
      const n = db.prepare("SELECT COUNT(*) AS c FROM projects").get().c + 1;
      id = `PRJ-${String(n).padStart(3, '0')}`;
      while (getProject(id)) id = `PRJ-${String(Number(id.slice(4)) + 1).padStart(3, '0')}`;
    }
    if (getProject(id)) throw new HttpError(409, `Project ID ${id} already exists`);
    db.prepare(`INSERT INTO projects (id, name, client, manager, description, start_date, end_date)
                VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
      id, b.name.trim(), b.client ?? null, b.manager ?? null, b.description ?? null,
      dateOrNull('start_date', b.start_date) ?? null, dateOrNull('end_date', b.end_date) ?? null,
    );
    res.status(201).json(getProject(id));
  });

  app.put('/api/projects/:id', (req, res) => {
    const p = getProject(req.params.id);
    if (!p) throw new HttpError(404, 'Project not found');
    const b = { ...p, ...req.body };
    if (!b.name?.trim()) throw new HttpError(400, 'Project name is required');
    db.prepare(`UPDATE projects SET name=?, client=?, manager=?, description=?, start_date=?, end_date=? WHERE id=?`).run(
      b.name.trim(), b.client ?? null, b.manager ?? null, b.description ?? null,
      dateOrNull('start_date', b.start_date) ?? null, dateOrNull('end_date', b.end_date) ?? null, p.id,
    );
    res.json(getProject(p.id));
  });

  app.delete('/api/projects/:id', (req, res) => {
    const r = db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
    if (!r.changes) throw new HttpError(404, 'Project not found');
    res.status(204).end();
  });

  // ---------- Tasks ----------
  app.get('/api/tasks', (req, res) => {
    const { sql, params } = buildTaskFilter(req.query);
    const rows = db.prepare(`SELECT * FROM tasks ${sql} ORDER BY phase_id, id`).all(...params);
    res.json(rows.map(shapeTask));
  });

  app.get('/api/tasks/:id', (req, res) => {
    const t = getTask(req.params.id);
    if (!t) throw new HttpError(404, 'Task not found');
    res.json(t);
  });

  app.post('/api/tasks', (req, res) => {
    const t = normaliseTask(req.body || {});
    if (!getProject(t.project_id)) throw new HttpError(400, 'Unknown project_id');
    const cols = Object.keys(t);
    const info = db.prepare(
      `INSERT INTO tasks (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
    ).run(...cols.map((c) => t[c]));
    const id = Number(info.lastInsertRowid);
    const taskId = req.body.task_id?.trim() || `TSK-${String(id).padStart(4, '0')}`;
    try {
      db.prepare('UPDATE tasks SET task_id = ? WHERE id = ?').run(taskId, id);
    } catch {
      db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
      throw new HttpError(409, `Task ID ${taskId} already exists`);
    }
    res.status(201).json(getTask(id));
  });

  app.put('/api/tasks/:id', (req, res) => {
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ? OR task_id = ?').get(req.params.id, req.params.id);
    if (!existing) throw new HttpError(404, 'Task not found');
    const t = normaliseTask(req.body || {}, existing);
    if (t.project_id && !getProject(t.project_id)) throw new HttpError(400, 'Unknown project_id');
    const cols = Object.keys(t);
    if (cols.length) {
      db.prepare(
        `UPDATE tasks SET ${cols.map((c) => `${c} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`,
      ).run(...cols.map((c) => t[c]), existing.id);
    }
    res.json(getTask(existing.id));
  });

  app.delete('/api/tasks/:id', (req, res) => {
    const r = db.prepare('DELETE FROM tasks WHERE id = ? OR task_id = ?').run(req.params.id, req.params.id);
    if (!r.changes) throw new HttpError(404, 'Task not found');
    res.status(204).end();
  });

  // ---------- Stats ----------
  app.get('/api/stats', (req, res) => {
    const { sql, params } = buildTaskFilter({ project: req.query.project });
    const tasks = db.prepare(`SELECT * FROM tasks ${sql}`).all(...params).map(shapeTask);
    const count = (fn) => tasks.filter(fn).length;
    const group = (key, values) => values.map((v) => ({ key: v, count: count((t) => t[key] === v) }));
    const avg = (arr) => (arr.length ? Math.round(arr.reduce((s, t) => s + t.progress, 0) / arr.length) : 0);

    const byPhase = PHASES.map((p) => {
      const pt = tasks.filter((t) => t.phase_id === p.id);
      return {
        ...p,
        total: pt.length,
        completed: pt.filter((t) => t.status === 'Completed').length,
        overdue: pt.filter((t) => t.overdue).length,
        progress: avg(pt),
      };
    });

    const people = [...new Set(tasks.map((t) => t.assigned_to).filter(Boolean))].sort();
    const byAssignee = people.map((a) => {
      const at = tasks.filter((t) => t.assigned_to === a);
      return { key: a, count: at.length, open: at.filter((t) => t.status !== 'Completed').length, progress: avg(at) };
    });

    const upcoming = tasks
      .filter((t) => t.status !== 'Completed' && t.due_date)
      .sort((a, b) => a.due_date.localeCompare(b.due_date))
      .slice(0, 8);

    res.json({
      total: tasks.length,
      completed: count((t) => t.status === 'Completed'),
      inProgress: count((t) => t.status === 'In Progress'),
      blocked: count((t) => t.status === 'Blocked'),
      overdue: count((t) => t.overdue),
      progress: avg(tasks),
      pendingApproval: count((t) => t.approval_status === 'Pending' && t.status === 'Completed'),
      failedTests: count((t) => t.testing_status === 'Failed'),
      byStatus: group('status', STATUSES),
      byPriority: group('priority', PRIORITIES),
      byTesting: group('testing_status', TESTING_STATUSES),
      byApproval: group('approval_status', APPROVAL_STATUSES),
      byPhase,
      byAssignee,
      upcoming,
    });
  });

  // ---------- CSV export ----------
  app.get('/api/export.csv', (req, res) => {
    const { sql, params } = buildTaskFilter(req.query);
    const rows = db.prepare(`SELECT * FROM tasks ${sql} ORDER BY project_id, phase_id, id`).all(...params).map(shapeTask);
    const columns = [
      ['Project ID', 'project_id'], ['Phase ID', 'phase_code'], ['Phase', 'phase_name'], ['Task ID', 'task_id'],
      ['Task name', 'name'], ['Assigned to', 'assigned_to'], ['Priority', 'priority'],
      ['Start date', 'start_date'], ['Due date', 'due_date'], ['Actual completion', 'actual_completion'],
      ['Progress', 'progress'], ['Status', 'status'], ['Dependencies', 'dependencies'],
      ['Testing status', 'testing_status'], ['Build version', 'build_version'],
      ['Approval status', 'approval_status'], ['Deliverables', 'deliverables'], ['Remarks', 'remarks'],
    ];
    const lines = [columns.map((c) => c[0]).join(',')];
    for (const r of rows) lines.push(columns.map(([, k]) => csvCell(k === 'progress' ? `${r.progress}%` : r[k])).join(','));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="tasks-${today()}.csv"`);
    res.send(lines.join('\n'));
  });

  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found')));

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
  });

  return app;
}
