import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../api';
import { PRIORITY_LABELS, STATUS_LABELS, formatWhen, priorityClass, statusClass } from '../format';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getTicketStats()
      .then(setStats)
      .catch((err) => setError(err.message));
  }, []);

  const counts = stats?.counts || { open: 0, in_progress: 0, closed: 0 };
  const cards = [
    { label: 'Open', value: counts.open, to: '/tickets?status=open', tone: 'text-brand-300' },
    { label: 'In progress', value: counts.in_progress, to: '/tickets?status=in_progress', tone: 'text-amber-300' },
    { label: 'Closed', value: counts.closed, to: '/tickets?status=closed', tone: 'text-slate-300' },
    { label: 'Mine still open', value: stats?.mineOpen || 0, to: '/tickets?mine=1', tone: 'text-sky-300' },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-white">Dashboard</h1>
        <Link to="/tickets/new" className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium">
          New ticket
        </Link>
      </div>
      {error && <div className="mb-4 p-3 rounded-lg bg-red-500/10 text-red-300 text-sm">{error}</div>}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {cards.map((card) => (
          <Link key={card.label} to={card.to} className="bg-surface-light border border-slate-700 rounded-xl p-5 hover:border-brand-500/50 transition-colors">
            <div className={`text-3xl font-bold ${card.tone}`}>{card.value}</div>
            <div className="text-slate-500 mt-1">{card.label}</div>
          </Link>
        ))}
      </div>
      {stats?.priorities?.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {stats.priorities.map((row) => (
            <Link key={row.priority} to={`/tickets?priority=${row.priority}`} className={`text-sm px-3 py-1 rounded-full ${priorityClass(row.priority)}`}>
              {PRIORITY_LABELS[row.priority] || row.priority}: {row.count} active
            </Link>
          ))}
        </div>
      )}
      <div className="bg-surface-light border border-slate-700 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-700 flex items-center justify-between">
          <h2 className="font-medium text-white">Recent tickets</h2>
          <Link to="/tickets" className="text-brand-300 text-sm hover:underline">View all</Link>
        </div>
        <ul className="divide-y divide-slate-700">
          {!stats && <li className="px-4 py-8 text-center text-slate-500">Loading...</li>}
          {stats && stats.recent.length === 0 && (
            <li className="px-4 py-8 text-center text-slate-500">No tickets yet.</li>
          )}
          {stats?.recent.map((ticket) => (
            <li key={ticket.id}>
              <Link to={`/tickets/${ticket.id}`} className="block px-4 py-3 hover:bg-slate-800/50">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-white truncate">{ticket.title}</span>
                  <span className="flex gap-2 shrink-0">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${priorityClass(ticket.priority)}`}>
                      {PRIORITY_LABELS[ticket.priority] || ticket.priority}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${statusClass(ticket.status)}`}>
                      {STATUS_LABELS[ticket.status] || ticket.status}
                    </span>
                  </span>
                </div>
                <div className="text-slate-500 text-sm mt-1">{ticket.creator_name} · {formatWhen(ticket.created_at)}</div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
