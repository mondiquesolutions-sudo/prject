import { Badge, Ring, fmtDate } from '../components/ui.jsx';

const TONE_VAR = { green: '--green', blue: '--blue', amber: '--amber', red: '--red', slate: '--slate', teal: '--teal' };
const STATUS_TONE = { 'Not Started': 'slate', 'In Progress': 'blue', 'On Hold': 'amber', Blocked: 'red', 'In Review': 'teal', Completed: 'green' };
const PRIORITY_TONE = { Critical: 'red', High: 'amber', Medium: 'blue', Low: 'slate' };

function Bars({ rows, tones }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className="bar-row" key={r.key}>
          <span>{r.key}</span>
          <div className="track"><div className="fill" style={{ width: `${(r.count / max) * 100}%`, background: `var(${TONE_VAR[tones[r.key]] || '--accent'})` }} /></div>
          <span className="n">{r.count}</span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard({ stats, project, onOpenTask, onOpenPhase }) {
  if (!stats) return null;
  const kpis = [
    ['Total tasks', stats.total, `${stats.byPhase.filter((p) => p.total).length} of 25 phases planned`, 'var(--accent)'],
    ['Completed', stats.completed, `${stats.total ? Math.round((stats.completed / stats.total) * 100) : 0}% of all tasks`, 'var(--green)'],
    ['In progress', stats.inProgress, `${stats.blocked} blocked`, 'var(--blue)'],
    ['Overdue', stats.overdue, 'Past due date, not completed', 'var(--red)'],
    ['Awaiting approval', stats.pendingApproval, `${stats.failedTests} failed tests`, 'var(--amber)'],
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{project?.name || 'Dashboard'}</h1>
          <p>{project ? `${project.id} · ${project.client || 'Internal'} · ${fmtDate(project.start_date)} → ${fmtDate(project.end_date)}` : 'Create a project to get started.'}</p>
        </div>
      </div>

      <div className="kpis">
        {kpis.map(([label, value, sub, color]) => (
          <div className="card kpi" key={label}>
            <span className="dot" style={{ background: color }} />
            <div className="label">{label}</div>
            <div className="value">{value}</div>
            <div className="sub">{sub}</div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-head"><h2>Phase progress</h2><span className="muted">Click a phase to view its tasks</span></div>
          <div className="card-body">
            <div className="phase-grid">
              {stats.byPhase.map((p) => (
                <button key={p.id} className={`phase-cell${p.total && p.completed === p.total ? ' complete' : ''}`} onClick={() => onOpenPhase(p.id)} id={`phase-cell-${p.id}`}>
                  <span className="code">{p.code} · {p.completed}/{p.total}</span>
                  <span className="name">{p.name}</span>
                  <span className="mini"><div style={{ width: `${p.progress}%` }} /></span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="card">
            <div className="card-head"><h2>Overall progress</h2></div>
            <div className="card-body" style={{ display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap' }}>
              <Ring value={stats.progress} />
              <div style={{ flex: 1, minWidth: 180 }}><Bars rows={stats.byStatus} tones={STATUS_TONE} /></div>
            </div>
          </section>
          <section className="card">
            <div className="card-head"><h2>Priority</h2></div>
            <div className="card-body"><Bars rows={stats.byPriority} tones={PRIORITY_TONE} /></div>
          </section>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-head"><h2>Upcoming & overdue</h2><span className="muted">Next open tasks by due date</span></div>
          <div className="table-wrap">
            <table>
              <tbody>
                {stats.upcoming.map((t) => (
                  <tr key={t.id} onClick={() => onOpenTask(t)}>
                    <td className="mono">{t.task_id}</td>
                    <td className="task-name">{t.name}<small>{t.phase_code} · {t.assigned_to || 'Unassigned'}</small></td>
                    <td className={t.overdue ? 'overdue-text' : ''}>{fmtDate(t.due_date)}</td>
                    <td><Badge value={t.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!stats.upcoming.length && <div className="empty">Nothing due. 🎉</div>}
          </div>
        </section>

        <section className="card">
          <div className="card-head"><h2>Team workload</h2></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Developer</th><th>Open</th><th>Total</th><th>Avg progress</th></tr></thead>
              <tbody>
                {stats.byAssignee.map((a) => (
                  <tr key={a.key} style={{ cursor: 'default' }}>
                    <td style={{ fontWeight: 500 }}>{a.key}</td><td>{a.open}</td><td>{a.count}</td><td>{a.progress}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
