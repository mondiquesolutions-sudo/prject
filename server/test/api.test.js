import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';
import { seed } from '../src/seed.js';

async function withServer(fn) {
  const db = openDb(':memory:');
  seed(db);
  const server = createApp(db).listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (method, url, body) => {
    const r = await fetch(base + url, {
      method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body),
    });
    const text = await r.text();
    return { status: r.status, body: text && r.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text };
  };
  try { await fn(call); } finally { server.close(); }
}

test('meta exposes 25 phases', () => withServer(async (call) => {
  const { body } = await call('GET', '/meta');
  assert.equal(body.phases.length, 25);
  assert.equal(body.phases[24].name, 'Maintenance and support');
}));

test('seed creates 3 tasks per phase', () => withServer(async (call) => {
  const { body } = await call('GET', '/tasks?project=PRJ-001');
  assert.equal(body.length, 75);
  const s = await call('GET', '/stats?project=PRJ-001');
  assert.ok(s.body.byPhase.every((p) => p.total === 3));
}));

test('task CRUD with validation and auto-completion', () => withServer(async (call) => {
  const bad = await call('POST', '/tasks', { project_id: 'PRJ-001', phase_id: 3, name: 'x', priority: 'Urgent' });
  assert.equal(bad.status, 400);

  const { status, body: t } = await call('POST', '/tasks', {
    project_id: 'PRJ-001', phase_id: 3, name: 'New task', priority: 'High', deliverables: ['Source code', 'Build'],
    start_date: '2026-01-01', due_date: '2026-01-10',
  });
  assert.equal(status, 201);
  assert.match(t.task_id, /^TSK-\d{4}$/);
  assert.deepEqual(t.deliverables, ['Source code', 'Build']);

  const done = await call('PUT', `/tasks/${t.task_id}`, { status: 'Completed' });
  assert.equal(done.body.progress, 100);
  assert.ok(done.body.actual_completion);

  const reopened = await call('PUT', `/tasks/${t.id}`, { status: 'In Progress' });
  assert.equal(reopened.body.actual_completion, null);

  const badDates = await call('PUT', `/tasks/${t.id}`, { due_date: '2025-12-01' });
  assert.equal(badDates.status, 400);

  assert.equal((await call('DELETE', `/tasks/${t.id}`)).status, 204);
  assert.equal((await call('GET', `/tasks/${t.id}`)).status, 404);
}));

test('CSV export uses tracking-format headers', () => withServer(async (call) => {
  const { body } = await call('GET', '/export.csv?project=PRJ-001');
  const header = body.split('\n')[0];
  assert.ok(header.startsWith('Project ID,Phase ID,Phase,Task ID,Task name,Assigned to,Priority'));
  assert.ok(header.endsWith('Approval status,Deliverables,Remarks'));
}));
