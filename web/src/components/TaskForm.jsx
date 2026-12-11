import { useState } from 'react';
import { api } from '../api.js';
import { Icon } from './ui.jsx';

const EMPTY = {
  name: '', phase_id: 1, assigned_to: '', priority: 'Medium', start_date: '', due_date: '', actual_completion: '',
  progress: 0, status: 'Not Started', dependencies: '', testing_status: 'Pending', build_version: '',
  approval_status: 'Pending', deliverables: [], remarks: '', task_id: '',
};

export default function TaskForm({ task, defaults, meta, projectId, allTasks, onClose, onSaved }) {
  const isEdit = !!task?.id;
  const [form, setForm] = useState(() => (isEdit
    ? { ...EMPTY, ...task, dependencies: task.dependencies.join(', '), actual_completion: task.actual_completion || '',
        start_date: task.start_date || '', due_date: task.due_date || '', build_version: task.build_version || '',
        remarks: task.remarks || '', assigned_to: task.assigned_to || '' }
    : { ...EMPTY, ...defaults }));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggleDeliverable = (d) => setForm((f) => ({
    ...f, deliverables: f.deliverables.includes(d) ? f.deliverables.filter((x) => x !== d) : [...f.deliverables, d],
  }));

  async function submit(e) {
    e.preventDefault();
    setSaving(true); setError('');
    const payload = {
      ...form,
      project_id: projectId,
      phase_id: Number(form.phase_id),
      progress: Number(form.progress),
      start_date: form.start_date || null,
      due_date: form.due_date || null,
      actual_completion: form.actual_completion || null,
    };
    if (isEdit) delete payload.task_id;
    try {
      const saved = isEdit ? await api.updateTask(task.id, payload) : await api.createTask(payload);
      onSaved(saved, isEdit ? 'Task updated' : `Task ${saved.task_id} created`);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm(`Delete task ${task.task_id}? This cannot be undone.`)) return;
    try {
      await api.deleteTask(task.id);
      onSaved(null, 'Task deleted');
    } catch (err) { setError(err.message); }
  }

  const sel = (k, options) => (
    <select id={`task-${k}`} className="select" value={form[k]} onChange={set(k)}>
      {options.map((o) => (typeof o === 'object'
        ? <option key={o.id} value={o.id}>{o.code} — {o.name}</option>
        : <option key={o}>{o}</option>))}
    </select>
  );

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <form className="drawer" onSubmit={submit} aria-label={isEdit ? 'Edit task' : 'New task'}>
        <div className="drawer-head">
          <div style={{ flex: 1 }}>
            <h2>{isEdit ? form.name || 'Edit task' : 'New task'}</h2>
            <div className="muted">{isEdit ? <span className="mono">{task.task_id}</span> : 'Project'} · <span className="mono">{projectId}</span></div>
          </div>
          <button type="button" className="btn ghost" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </div>

        <div className="drawer-body">
          {error && <div className="error">{error}</div>}
          <div className="form-grid">
            <div className="form-section">Task</div>
            <label className="field full"><span>Task name *</span>
              <input id="task-name" className="input" value={form.name} onChange={set('name')} required autoFocus placeholder="Development activity" />
            </label>
            <label className="field full"><span>Phase ID *</span>{sel('phase_id', meta.phases)}</label>
            {!isEdit && (
              <label className="field"><span>Task ID</span>
                <input id="task-task_id" className="input mono" value={form.task_id} onChange={set('task_id')} placeholder="Auto (TSK-0000)" />
              </label>
            )}
            <label className="field"><span>Assigned to</span>
              <input id="task-assigned_to" className="input" list="assignees" value={form.assigned_to} onChange={set('assigned_to')} placeholder="Responsible developer" />
              <datalist id="assignees">{meta.assignees.map((a) => <option key={a} value={a} />)}</datalist>
            </label>
            <label className="field"><span>Priority</span>{sel('priority', meta.priorities)}</label>

            <div className="form-section">Schedule & progress</div>
            <label className="field"><span>Start date</span><input id="task-start_date" type="date" className="input" value={form.start_date} onChange={set('start_date')} /></label>
            <label className="field"><span>Due date</span><input id="task-due_date" type="date" className="input" value={form.due_date} onChange={set('due_date')} /></label>
            <label className="field"><span>Status</span>{sel('status', meta.statuses)}</label>
            <label className="field"><span>Actual completion</span><input id="task-actual_completion" type="date" className="input" value={form.actual_completion} onChange={set('actual_completion')} /></label>
            <label className="field full"><span>Progress — {form.progress}%</span>
              <input id="task-progress" type="range" min="0" max="100" step="5" value={form.progress} onChange={set('progress')} />
            </label>
            <label className="field full"><span>Dependencies</span>
              <input id="task-dependencies" className="input mono" list="task-ids" value={form.dependencies} onChange={set('dependencies')} placeholder="e.g. TSK-0001, TSK-0002" />
              <datalist id="task-ids">{allTasks.filter((t) => t.id !== task?.id).map((t) => <option key={t.id} value={t.task_id}>{t.name}</option>)}</datalist>
            </label>

            <div className="form-section">Quality & release</div>
            <label className="field"><span>Testing status</span>{sel('testing_status', meta.testingStatuses)}</label>
            <label className="field"><span>Approval status</span>{sel('approval_status', meta.approvalStatuses)}</label>
            <label className="field"><span>Build version</span><input id="task-build_version" className="input mono" value={form.build_version} onChange={set('build_version')} placeholder="v1.0.0" /></label>
            <div className="field full"><span>Deliverables</span>
              <div className="checks">
                {meta.deliverables.map((d) => (
                  <label key={d} className={`check${form.deliverables.includes(d) ? ' on' : ''}`}>
                    <input type="checkbox" checked={form.deliverables.includes(d)} onChange={() => toggleDeliverable(d)} />{d}
                  </label>
                ))}
              </div>
            </div>
            <label className="field full"><span>Remarks</span>
              <textarea id="task-remarks" className="textarea" value={form.remarks} onChange={set('remarks')} placeholder="Issues and additional information" />
            </label>
          </div>
        </div>

        <div className="drawer-foot">
          {isEdit && <button type="button" id="task-delete" className="btn danger" onClick={remove}><Icon name="trash" />Delete</button>}
          <div className="spacer" />
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" id="task-save" className="btn primary" disabled={saving}>{saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create task'}</button>
        </div>
      </form>
    </>
  );
}
