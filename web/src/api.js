async function request(method, url, body) {
  const res = await fetch(`/api${url}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

const qs = (params = {}) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
  return s ? `?${s}` : '';
};

export const api = {
  meta: () => request('GET', '/meta'),
  projects: () => request('GET', '/projects'),
  createProject: (p) => request('POST', '/projects', p),
  updateProject: (id, p) => request('PUT', `/projects/${id}`, p),
  deleteProject: (id) => request('DELETE', `/projects/${id}`),
  tasks: (filters) => request('GET', `/tasks${qs(filters)}`),
  createTask: (t) => request('POST', '/tasks', t),
  updateTask: (id, t) => request('PUT', `/tasks/${id}`, t),
  deleteTask: (id) => request('DELETE', `/tasks/${id}`),
  stats: (project) => request('GET', `/stats${qs({ project })}`),
  exportUrl: (filters) => `/api/export.csv${qs(filters)}`,
};
