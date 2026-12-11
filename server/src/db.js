import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PHASES } from './constants.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function openDb(file = process.env.DB_FILE || path.join(__dirname, '..', 'data', 'pm.db')) {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  migrate(db);
  return db;
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS phases (
      id    INTEGER PRIMARY KEY,
      code  TEXT NOT NULL,
      name  TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id          TEXT PRIMARY KEY,           -- Project ID, e.g. PRJ-001
      name        TEXT NOT NULL,
      client      TEXT,
      manager     TEXT,
      description TEXT,
      start_date  TEXT,
      end_date    TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id           TEXT UNIQUE,            -- Task ID, e.g. TSK-0001
      project_id        TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      phase_id          INTEGER NOT NULL REFERENCES phases(id),
      name              TEXT NOT NULL,
      assigned_to       TEXT,
      priority          TEXT NOT NULL DEFAULT 'Medium',
      start_date        TEXT,
      due_date          TEXT,
      actual_completion TEXT,
      progress          INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
      status            TEXT NOT NULL DEFAULT 'Not Started',
      dependencies      TEXT NOT NULL DEFAULT '',   -- comma separated Task IDs
      testing_status    TEXT NOT NULL DEFAULT 'Pending',
      build_version     TEXT,
      approval_status   TEXT NOT NULL DEFAULT 'Pending',
      deliverables      TEXT NOT NULL DEFAULT '',   -- comma separated: Source code, Build, Documentation
      remarks           TEXT,
      created_at        TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_phase   ON tasks(phase_id);
  `);

  const insert = db.prepare('INSERT OR REPLACE INTO phases (id, code, name) VALUES (?, ?, ?)');
  for (const p of PHASES) insert.run(p.id, p.code, p.name);
}
