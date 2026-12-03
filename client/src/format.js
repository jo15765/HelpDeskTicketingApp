export const ROLE_LABELS = {
  admin: 'Admin',
  technician: 'Technician',
  reporter: 'Reporter',
};

export const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In progress',
  closed: 'Closed',
};

export const PRIORITY_LABELS = {
  low: 'Low',
  normal: 'Normal',
  high: 'High',
  urgent: 'Urgent',
};

export const fieldClass = 'w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent';

export function statusClass(status) {
  if (status === 'open') return 'bg-brand-500/20 text-brand-300';
  if (status === 'in_progress') return 'bg-amber-500/20 text-amber-300';
  return 'bg-slate-600 text-slate-300';
}

export function priorityClass(priority) {
  if (priority === 'urgent') return 'bg-red-500/20 text-red-300';
  if (priority === 'high') return 'bg-orange-500/20 text-orange-300';
  if (priority === 'low') return 'bg-slate-600 text-slate-400';
  return 'bg-sky-500/15 text-sky-300';
}

export function formatWhen(value) {
  if (!value) return '';
  const date = new Date(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}
