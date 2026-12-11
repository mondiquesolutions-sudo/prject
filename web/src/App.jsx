import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { Icon } from './components/ui.jsx';
import TaskForm from './components/TaskForm.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Phases from './pages/Phases.jsx';
import Tasks from './pages/Tasks.jsx';
import Projects from './pages/Projects.jsx';

const VIEWS = [
  ['dashboard', 'Dashboard'],
  ['phases', 'Phases'],
  ['tasks', 'Task tracker'],
  ['projects', 'Projects'],
];
const NO_FILTERS = { q: '', phase: '', status: '', priority: '', assigned: '', testing: '', approval: '', overdue: '' };
const viewFromHash = () => {
  const v = window.location.hash.slice(1);
  return VIEWS.some(([k]) => k === v) ? v : 'dashboard';
};

export default function App() {
  const [view, setView] = useState(viewFromHash);
  const [meta, setMeta] = useState(null);
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState(() => localStorage.getItem('pm.project') || '');
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [openPhases, setOpenPhases] = useState(new Set());
  const [editing, setEditing] = useState(null); // { task } | { defaults }
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [navOpen, setNavOpen] = useState(false);

  const go = (v) => { window.location.hash = v; setView(v); setNavOpen(false); };
  useEffect(() => {
    const onHash = () => setView(viewFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2400); };

  const loadProjects = useCallback(async () => {
    const list = await api.projects();
    setProjects(list);
    setProjectId((cur) => (list.some((p) => p.id === cur) ? cur : list[0]?.id || ''));
    return list;
  }, []);

  const loadProjectData = useCallback(async (id) => {
    if (!id) { setTasks([]); setStats(null); return; }
    const [t, s, m] = await Promise.all([api.tasks({ project: id }), api.stats(id), api.meta()]);
    setTasks(t); setStats(s); setMeta(m);
  }, []);

  const bootstrap = useCallback(() => {
    setError('');
    Promise.all([api.meta(), loadProjects()])
      .then(([m]) => setMeta(m))
      .catch((e) => setError(`Cannot reach the API server (${e.message}). Start it with "npm run dev" in /server.`));
  }, [loadProjects]);

  useEffect(() => { bootstrap(); }, [bootstrap]);

  useEffect(() => {
    if (projectId) localStorage.setItem('pm.project', projectId);
    loadProjectData(projectId).catch((e) => setError(e.message));
  }, [projectId, loadProjectData]);

  const refresh = async () => { await Promise.all([loadProjectData(projectId), loadProjects()]); };

  const onTaskSaved = async (_saved, msg) => { setEditing(null); flash(msg); await refresh(); };
  const openPhase = (id) => { setOpenPhases(new Set([id])); go('phases'); setTimeout(() => document.getElementById(`phase-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); };
  const newTask = (phaseId) => setEditing({ defaults: phaseId ? { phase_id: phaseId } : { phase_id: filters.phase || 1 } });

  const project = projects.find((p) => p.id === projectId);

  if (error) {
    return (
      <div className="content">
        <div className="error">{error}</div>
        <div><button className="btn primary" onClick={bootstrap}>Retry</button></div>
      </div>
    );
  }
  if (!meta) return <div className="content muted">Loading…</div>;

  return (
    <div className="app">
      <aside className={`sidebar${navOpen ? ' open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M4 18 9 9l4 6 3-4 4 7" /></svg></div>
          PhaseTrack
        </div>
        <nav className="nav">
          <div className="nav-label">Workspace</div>
          {VIEWS.map(([k, label]) => (
            <button key={k} id={`nav-${k}`} className={view === k ? 'active' : ''} onClick={() => go(k)}>
              <Icon name={k} />{label}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">25-phase software delivery lifecycle</div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="btn ghost menu-btn" onClick={() => setNavOpen((o) => !o)} aria-label="Menu"><Icon name="menu" /></button>
          <select id="project-switcher" className="select" style={{ width: 'auto', maxWidth: 320 }} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            {!projects.length && <option value="">No projects</option>}
            {projects.map((p) => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
          </select>
          <div className="spacer" />
          {projectId && <button className="btn primary" onClick={() => newTask()} id="top-new-task"><Icon name="plus" /><span className="hide-sm">New task</span></button>}
        </header>

        <div className="content" key={view}>
          {view === 'dashboard' && <Dashboard stats={stats} project={project} onOpenTask={(t) => setEditing({ task: t })} onOpenPhase={openPhase} />}
          {view === 'phases' && <Phases stats={stats} tasks={tasks} openPhases={openPhases} setOpenPhases={setOpenPhases} onOpenTask={(t) => setEditing({ task: t })} onNewTask={newTask} />}
          {view === 'tasks' && <Tasks tasks={tasks} meta={meta} filters={filters} setFilters={setFilters} projectId={projectId} onOpenTask={(t) => setEditing({ task: t })} onNewTask={newTask} />}
          {view === 'projects' && (
            <Projects projects={projects} currentId={projectId}
              onSelect={(id) => { setProjectId(id); go('dashboard'); }}
              onChanged={async (saved, msg) => { flash(msg); const list = await loadProjects(); if (saved) setProjectId(saved.id); else if (!list.length) setProjectId(''); }} />
          )}
        </div>
      </main>

      {editing && projectId && (
        <TaskForm task={editing.task} defaults={editing.defaults} meta={meta} projectId={projectId} allTasks={tasks}
          onClose={() => setEditing(null)} onSaved={onTaskSaved} />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
