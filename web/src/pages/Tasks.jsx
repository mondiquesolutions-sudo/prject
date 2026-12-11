import { useMemo } from 'react';
import { api } from '../api.js';
import { Icon } from '../components/ui.jsx';
import TaskTable from '../components/TaskTable.jsx';

export default function Tasks({ tasks, meta, filters, setFilters, projectId, onOpenTask, onNewTask }) {
  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    const today = new Date().toISOString().slice(0, 10);
    return tasks.filter((t) => (!filters.phase || t.phase_id === Number(filters.phase))
      && (!filters.status || t.status === filters.status)
      && (!filters.priority || t.priority === filters.priority)
      && (!filters.assigned || t.assigned_to === filters.assigned)
      && (!filters.testing || t.testing_status === filters.testing)
      && (!filters.approval || t.approval_status === filters.approval)
      && (!filters.overdue || (t.status !== 'Completed' && t.due_date && t.due_date < today))
      && (!q || [t.name, t.task_id, t.remarks, t.assigned_to].some((v) => v?.toLowerCase().includes(q))));
  }, [tasks, filters]);

  const active = Object.entries(filters).some(([, v]) => v);
  const exportFilters = { project: projectId, ...filters, overdue: filters.overdue ? 'true' : '' };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Task tracker</h1>
          <p>{filtered.length} of {tasks.length} tasks</p>
        </div>
        <div className="actions">
          <a className="btn" href={api.exportUrl(exportFilters)} id="export-csv"><Icon name="download" />Export CSV</a>
          <button className="btn primary" onClick={() => onNewTask()} id="new-task"><Icon name="plus" />New task</button>
        </div>
      </div>

      <section className="card">
        <div className="filters">
          <input id="filter-q" className="input" placeholder="Search name, ID, developer, remarks…" value={filters.q} onChange={set('q')} />
          <select id="filter-phase" className="select" value={filters.phase} onChange={set('phase')}>
            <option value="">All phases</option>
            {meta.phases.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
          </select>
          <select id="filter-status" className="select" value={filters.status} onChange={set('status')}>
            <option value="">All statuses</option>{meta.statuses.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select id="filter-priority" className="select" value={filters.priority} onChange={set('priority')}>
            <option value="">All priorities</option>{meta.priorities.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select id="filter-assigned" className="select" value={filters.assigned} onChange={set('assigned')}>
            <option value="">All developers</option>{meta.assignees.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select id="filter-testing" className="select" value={filters.testing} onChange={set('testing')}>
            <option value="">Testing: any</option>{meta.testingStatuses.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select id="filter-approval" className="select" value={filters.approval} onChange={set('approval')}>
            <option value="">Approval: any</option>{meta.approvalStatuses.map((s) => <option key={s}>{s}</option>)}
          </select>
          <label className={`check${filters.overdue ? ' on' : ''}`}>
            <input type="checkbox" checked={!!filters.overdue} onChange={(e) => setFilters((f) => ({ ...f, overdue: e.target.checked ? '1' : '' }))} />Overdue only
          </label>
          {active && <button className="btn ghost sm" onClick={() => setFilters({ q: '', phase: '', status: '', priority: '', assigned: '', testing: '', approval: '', overdue: '' })}>Clear</button>}
        </div>
        <TaskTable tasks={filtered} onOpen={onOpenTask} />
      </section>
    </>
  );
}
