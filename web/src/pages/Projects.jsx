import { useState } from 'react';
import { api } from '../api.js';
import { Icon, Progress, fmtDate } from '../components/ui.jsx';

const EMPTY = { id: '', name: '', client: '', manager: '', description: '', start_date: '', end_date: '' };

function ProjectForm({ project, onClose, onSaved }) {
  const isEdit = !!project;
  const [form, setForm] = useState(isEdit ? { ...EMPTY, ...Object.fromEntries(Object.entries(project).map(([k, v]) => [k, v ?? ''])) } : EMPTY);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    try {
      const payload = { ...form, start_date: form.start_date || null, end_date: form.end_date || null };
      const saved = isEdit ? await api.updateProject(project.id, payload) : await api.createProject(payload);
      onSaved(saved, isEdit ? 'Project updated' : `Project ${saved.id} created`);
    } catch (err) { setError(err.message); }
  }

  async function remove() {
    if (!confirm(`Delete ${project.id} and all its tasks?`)) return;
    try { await api.deleteProject(project.id); onSaved(null, 'Project deleted'); } catch (err) { setError(err.message); }
  }

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <form className="drawer" onSubmit={submit}>
        <div className="drawer-head">
          <h2 style={{ flex: 1 }}>{isEdit ? `Edit ${project.id}` : 'New project'}</h2>
          <button type="button" className="btn ghost" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </div>
        <div className="drawer-body">
          {error && <div className="error">{error}</div>}
          <div className="form-grid">
            {!isEdit && <label className="field"><span>Project ID</span><input id="project-id" className="input mono" value={form.id} onChange={set('id')} placeholder="Auto (PRJ-000)" /></label>}
            <label className={`field${isEdit ? ' full' : ''}`}><span>Project name *</span><input id="project-name" className="input" value={form.name} onChange={set('name')} required autoFocus /></label>
            <label className="field"><span>Client</span><input id="project-client" className="input" value={form.client} onChange={set('client')} /></label>
            <label className="field"><span>Project manager</span><input id="project-manager" className="input" value={form.manager} onChange={set('manager')} /></label>
            <label className="field"><span>Start date</span><input id="project-start" type="date" className="input" value={form.start_date} onChange={set('start_date')} /></label>
            <label className="field"><span>End date</span><input id="project-end" type="date" className="input" value={form.end_date} onChange={set('end_date')} /></label>
            <label className="field full"><span>Description</span><textarea id="project-description" className="textarea" value={form.description} onChange={set('description')} /></label>
          </div>
        </div>
        <div className="drawer-foot">
          {isEdit && <button type="button" className="btn danger" onClick={remove}><Icon name="trash" />Delete</button>}
          <div className="spacer" />
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" id="project-save" className="btn primary">{isEdit ? 'Save changes' : 'Create project'}</button>
        </div>
      </form>
    </>
  );
}

export default function Projects({ projects, currentId, onSelect, onChanged }) {
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new

  return (
    <>
      <div className="page-head">
        <div><h1>Projects</h1><p>{projects.length} project{projects.length === 1 ? '' : 's'}</p></div>
        <div className="actions"><button className="btn primary" id="new-project" onClick={() => setEditing(null)}><Icon name="plus" />New project</button></div>
      </div>
      <div className="project-grid">
        {projects.map((p) => (
          <article key={p.id} className="card project-card">
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <div style={{ flex: 1 }}>
                <span className="mono muted">{p.id}</span>
                <h2>{p.name}</h2>
              </div>
              {p.id === currentId && <span className="badge b-teal">Current</span>}
            </div>
            {p.description && <p className="muted" style={{ margin: 0 }}>{p.description}</p>}
            <div className="meta">
              <div><b>Client</b>{p.client || '—'}</div>
              <div><b>Manager</b>{p.manager || '—'}</div>
              <div><b>Start</b>{fmtDate(p.start_date)}</div>
              <div><b>End</b>{fmtDate(p.end_date)}</div>
              <div><b>Tasks</b>{p.completed_count}/{p.task_count} done</div>
            </div>
            <Progress value={p.progress} />
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn sm primary" onClick={() => onSelect(p.id)}>Open</button>
              <button className="btn sm" onClick={() => setEditing(p)}><Icon name="edit" size={14} />Edit</button>
            </div>
          </article>
        ))}
      </div>
      {editing !== undefined && (
        <ProjectForm project={editing} onClose={() => setEditing(undefined)}
          onSaved={(saved, msg) => { setEditing(undefined); onChanged(saved, msg); }} />
      )}
    </>
  );
}
