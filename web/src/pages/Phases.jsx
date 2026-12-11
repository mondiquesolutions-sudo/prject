import { Icon, Progress } from '../components/ui.jsx';
import TaskTable from '../components/TaskTable.jsx';

export default function Phases({ stats, tasks, openPhases, setOpenPhases, onOpenTask, onNewTask }) {
  if (!stats) return null;
  const toggle = (id) => setOpenPhases((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Development phases</h1>
          <p>25-stage software delivery lifecycle — from planning to maintenance.</p>
        </div>
        <div className="actions">
          <button className="btn" onClick={() => setOpenPhases(new Set(stats.byPhase.map((p) => p.id)))}>Expand all</button>
          <button className="btn" onClick={() => setOpenPhases(new Set())}>Collapse all</button>
        </div>
      </div>

      <div className="phase-list">
        {stats.byPhase.map((p) => {
          const open = openPhases.has(p.id);
          const complete = p.total > 0 && p.completed === p.total;
          return (
            <section key={p.id} id={`phase-${p.id}`} className={`card phase-item${open ? ' open' : ''}${complete ? ' complete' : ''}`}>
              <div className="phase-row" onClick={() => toggle(p.id)}>
                <div className="phase-num">{String(p.id).padStart(2, '0')}</div>
                <div className="info">
                  <h2>{p.name}</h2>
                  <div className="muted">{p.code} · {p.total} tasks · {p.completed} completed{p.overdue ? ` · ` : ''}{p.overdue ? <span className="overdue-text">{p.overdue} overdue</span> : null}</div>
                </div>
                <div className="hide-sm" style={{ width: 180 }}><Progress value={p.progress} /></div>
                <button className="btn sm" onClick={(e) => { e.stopPropagation(); onNewTask(p.id); }} id={`phase-add-${p.id}`}><Icon name="plus" size={14} />Task</button>
                <span className="chev"><Icon name="chevron" /></span>
              </div>
              {open && (
                <div className="phase-tasks">
                  <TaskTable tasks={tasks.filter((t) => t.phase_id === p.id)} onOpen={onOpenTask} showPhase={false} />
                </div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
