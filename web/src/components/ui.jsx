const STATUS = {
  'Not Started': 'slate', 'In Progress': 'blue', 'On Hold': 'amber', Blocked: 'red', 'In Review': 'teal', Completed: 'green',
};
const PRIORITY = { Critical: 'red', High: 'amber', Medium: 'blue', Low: 'slate' };
const TRI = { Pending: 'slate', Passed: 'green', Approved: 'green', Failed: 'red', Rejected: 'red' };

export const toneFor = {
  status: (v) => STATUS[v] || 'slate',
  priority: (v) => PRIORITY[v] || 'slate',
  tri: (v) => TRI[v] || 'slate',
};

export function Badge({ kind = 'status', value, plain }) {
  if (!value) return <span className="muted">—</span>;
  return <span className={`badge b-${toneFor[kind](value)}${plain ? ' plain' : ''}`}>{value}</span>;
}

export function Progress({ value = 0 }) {
  return (
    <div className="progress" title={`${value}%`}>
      <div className="track"><div className={`fill${value >= 100 ? ' done' : ''}`} style={{ width: `${value}%` }} /></div>
      <span className="pct">{value}%</span>
    </div>
  );
}

export function Ring({ value = 0, size = 132, label = 'complete' }) {
  const r = (size - 14) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line-2)" strokeWidth="12" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth="12" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (c * value) / 100} style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="center"><div><b>{value}%</b><span className="muted">{label}</span></div></div>
    </div>
  );
}

export const fmtDate = (d) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

const paths = {
  dashboard: 'M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z',
  phases: 'M4 6h16M4 12h16M4 18h10',
  tasks: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  projects: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z',
  plus: 'M12 5v14M5 12h14',
  download: 'M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2',
  close: 'M6 6l12 12M18 6 6 18',
  chevron: 'm9 6 6 6-6 6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3',
  edit: 'M4 20h4L19 9l-4-4L4 16v4Z',
};

export function Icon({ name, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
