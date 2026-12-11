import { PHASES } from './constants.js';

// Three starter tasks for each of the 25 phases.
const STARTER_TASKS = [
  ['Define project charter and objectives', 'Identify stakeholders and RACI', 'Prepare project schedule and budget'],
  ['Conduct stakeholder requirement workshops', 'Prepare SRS document', 'Define acceptance criteria'],
  ['Design high-level system architecture', 'Design multi-tenant data model', 'Define API contracts'],
  ['Create wireframes', 'Build high-fidelity UI mockups', 'Create design system and style guide'],
  ['Set up Git repository and branching strategy', 'Configure CI pipeline', 'Provision dev and staging servers'],
  ['Implement authentication and RBAC', 'Build core domain services', 'Implement notification engine'],
  ['Build tenant management console', 'Implement global settings and audit logs', 'Super Admin analytics dashboard'],
  ['Develop CRM module', 'Develop inventory module', 'Develop invoicing and accounting module'],
  ['Build REST API gateway', 'Implement background job workers', 'API rate limiting and versioning'],
  ['Implement responsive web layout', 'Integrate web app with APIs', 'Web performance optimisation'],
  ['Set up React Native project', 'Build mobile core screens', 'Push notifications and offline sync'],
  ['Set up Electron desktop shell', 'Implement desktop auto-update', 'Desktop offline data cache'],
  ['Design subscription plans and tiers', 'Implement plan upgrade/downgrade', 'Usage metering and quotas'],
  ['Implement license key generation', 'License activation and validation service', 'Offline license verification'],
  ['Integrate Stripe payments', 'Integrate PayPal / local gateways', 'Recurring billing and invoices'],
  ['Integrate email/SMS provider', 'Integrate Google / Microsoft SSO', 'Integrate maps and geolocation API'],
  ['Database schema migrations', 'Backup and restore strategy', 'Query optimisation and indexing'],
  ['Security threat modelling', 'Implement data encryption at rest and in transit', 'GDPR compliance review'],
  ['Write unit and integration tests', 'Perform UAT', 'Performance and load testing'],
  ['Containerise services with Docker', 'Set up Kubernetes deployment', 'Configure monitoring and alerting'],
  ['Write API documentation', 'Prepare user manuals', 'Prepare admin and installation guide'],
  ['Draft EULA and terms of service', 'Prepare privacy policy', 'Prepare commercial proposal and SLA'],
  ['Weekly status reporting', 'Risk and issue log management', 'Change request management'],
  ['Generate release build', 'Release sign-off', 'Hand over source code and deliverables'],
  ['Set up support ticketing', 'Bug fix and patch releases', 'Quarterly maintenance review'],
];

const DEVELOPERS = ['Aisha Khan', 'Rahul Mehta', 'Daniel Brooks', 'Mei Lin', 'Carlos Rivera', 'Sara Ahmed', 'John Okafor'];
const PRIORITY_CYCLE = ['Critical', 'High', 'Medium', 'High', 'Low', 'Medium'];

const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export function seed(db, { reset = false, today = new Date().toISOString().slice(0, 10) } = {}) {
  if (reset) db.exec('DELETE FROM tasks; DELETE FROM projects; DELETE FROM sqlite_sequence WHERE name = \'tasks\';');
  if (db.prepare('SELECT COUNT(*) AS c FROM projects').get().c > 0) return false;

  // Project started ~120 days ago; each phase is ~2 weeks, overlapping.
  const projectStart = addDays(today, -120);
  db.prepare(`INSERT INTO projects (id, name, client, manager, description, start_date, end_date)
              VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    'PRJ-001', 'Enterprise SaaS Platform', 'Mondique Solutions', 'Priya Nair',
    'Multi-tenant SaaS product with web, mobile and desktop clients, subscription billing and licensing.',
    projectStart, addDays(projectStart, 25 * 12 + 30),
  );

  const insert = db.prepare(`INSERT INTO tasks
    (task_id, project_id, phase_id, name, assigned_to, priority, start_date, due_date, actual_completion,
     progress, status, dependencies, testing_status, build_version, approval_status, deliverables, remarks)
    VALUES (?, 'PRJ-001', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  let n = 0;
  db.exec('BEGIN');
  try {
    PHASES.forEach((phase, pi) => {
      STARTER_TASKS[pi].forEach((name, ti) => {
        n += 1;
        const taskId = `TSK-${String(n).padStart(4, '0')}`;
        const start = addDays(projectStart, pi * 12 + ti * 3);
        const due = addDays(start, 10 + ti * 2);
        const daysIn = (new Date(today) - new Date(start)) / 864e5;
        const span = (new Date(due) - new Date(start)) / 864e5;

        let status; let progress; let actual = null; let testing = 'Pending'; let approval = 'Pending';
        if (daysIn >= span + 4 && n % 11 !== 0) {
          status = 'Completed'; progress = 100; actual = addDays(due, (n % 5) - 2);
          testing = 'Passed'; approval = n % 4 === 0 ? 'Pending' : 'Approved';
        } else if (daysIn > 0) {
          progress = Math.min(95, Math.max(5, Math.round((daysIn / span) * 80)));
          status = n % 13 === 0 ? 'Blocked' : n % 9 === 0 ? 'In Review' : 'In Progress';
          if (n % 7 === 0) testing = 'Failed';
        } else {
          status = 'Not Started'; progress = 0;
        }

        const deps = ti > 0 ? `TSK-${String(n - 1).padStart(4, '0')}` : pi > 0 ? `TSK-${String(n - 3).padStart(4, '0')}` : '';
        const deliverables = pi === 20 || pi === 21 ? 'Documentation'
          : pi >= 5 && pi <= 19 ? 'Source code, Build, Documentation' : 'Documentation';
        const build = pi >= 5 && progress > 0 ? `v0.${Math.floor(pi / 3) + 1}.${ti}` : '';
        const remarks = status === 'Blocked' ? 'Waiting on third-party credentials'
          : testing === 'Failed' ? 'Regression found in QA; fix in progress' : '';

        insert.run(taskId, phase.id, name, DEVELOPERS[n % DEVELOPERS.length], PRIORITY_CYCLE[n % PRIORITY_CYCLE.length],
          start, due, actual, progress, status, deps, testing, build, approval, deliverables, remarks);
      });
    });
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  return true;
}

// `npm run seed` -> reset & reseed the database
if (import.meta.url === `file://${process.argv[1]}`) {
  const { openDb } = await import('./db.js');
  const db = openDb();
  seed(db, { reset: process.argv.includes('--reset') });
  console.log('Database seeded.');
}
