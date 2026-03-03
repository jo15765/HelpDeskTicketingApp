import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import * as api from '../api';

export default function Dashboard() {
  const { userId } = useAuth();
  const [stats, setStats] = useState({ open: 0, closed: 0, tickets: [] });

  useEffect(() => {
    api.getTickets(userId, { limit: 10 }).then(({ tickets }) => {
      const open = tickets.filter((t) => t.status === 'open').length;
      const closed = tickets.filter((t) => t.status === 'closed').length;
      setStats({ open, closed, tickets });
    }).catch(console.error);
  }, [userId]);

  return (
    <div>
      <h1 className="text-2xl font-semibold text-white mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <Link to="/tickets?status=open" className="bg-surface-light border border-slate-700 rounded-xl p-6 hover:border-brand-500/50 transition-colors">
          <div className="text-3xl font-bold text-brand-400">{stats.open}</div>
          <div className="text-slate-500 mt-1">Open tickets</div>
        </Link>
        <Link to="/tickets?status=closed" className="bg-surface-light border border-slate-700 rounded-xl p-6 hover:border-brand-500/50 transition-colors">
          <div className="text-3xl font-bold text-slate-400">{stats.closed}</div>
          <div className="text-slate-500 mt-1">Closed tickets</div>
        </Link>
        <Link to="/search" className="bg-surface-light border border-slate-700 rounded-xl p-6 hover:border-brand-500/50 transition-colors">
          <div className="text-brand-400 font-medium">Search</div>
          <div className="text-slate-500 mt-1">Tickets & comments</div>
        </Link>
      </div>
      <div className="bg-surface-light border border-slate-700 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-700 flex items-center justify-between">
          <h2 className="font-medium text-white">Recent tickets</h2>
          <Link to="/tickets" className="text-brand-400 text-sm hover:underline">View all</Link>
        </div>
        <ul className="divide-y divide-slate-700">
          {stats.tickets.length === 0 && (
            <li className="px-4 py-8 text-center text-slate-500">No tickets yet.</li>
          )}
          {stats.tickets.slice(0, 5).map((t) => (
            <li key={t.id}>
              <Link to={`/tickets/${t.id}`} className="block px-4 py-3 hover:bg-slate-800/50 flex items-center justify-between">
                <span className="text-white truncate pr-4">{t.title}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${t.status === 'open' ? 'bg-brand-500/20 text-brand-400' : 'bg-slate-600 text-slate-400'}`}>
                  {t.status}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
