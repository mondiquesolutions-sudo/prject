import { Badge, Progress, fmtDate } from './ui.jsx';

export default function TaskTable({ tasks, onOpen, showPhase = true }) {
  if (!tasks.length) return <div className="empty">No tasks match these filters.</div>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Task ID</th>
            <th>Task name</th>
            {showPhase && <th className="hide-sm">Phase</th>}
            <th className="hide-sm">Assigned to</th>
            <th>Priority</th>
            <th className="hide-sm">Due date</th>
            <th>Progress</th>
            <th>Status</th>
            <th className="hide-sm">Testing</th>
            <th className="hide-sm">Build</th>
            <th className="hide-sm">Approval</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((t) => (
            <tr key={t.id} onClick={() => onOpen(t)} id={`row-${t.task_id}`}>
              <td className="mono">{t.task_id}</td>
              <td className="task-name">
                {t.name}
                {(t.dependencies.length > 0 || t.remarks) && (
                  <small>{t.dependencies.length > 0 && `Depends on ${t.dependencies.join(', ')}`}{t.dependencies.length > 0 && t.remarks && ' · '}{t.remarks}</small>
                )}
              </td>
              {showPhase && <td className="hide-sm mono">{t.phase_code.replace('Phase ', 'P')}</td>}
              <td className="hide-sm">{t.assigned_to || <span className="muted">Unassigned</span>}</td>
              <td><Badge kind="priority" value={t.priority} plain /></td>
              <td className={`hide-sm${t.overdue ? ' overdue-text' : ''}`}>{fmtDate(t.due_date)}</td>
              <td><Progress value={t.progress} /></td>
              <td><Badge value={t.status} /></td>
              <td className="hide-sm"><Badge kind="tri" value={t.testing_status} /></td>
              <td className="hide-sm mono">{t.build_version || <span className="muted">—</span>}</td>
              <td className="hide-sm"><Badge kind="tri" value={t.approval_status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
