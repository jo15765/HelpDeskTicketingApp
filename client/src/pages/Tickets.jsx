import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import * as api from '../api';

export default function Tickets() {
  const { userId } = useAuth();
  const [searchParams] = useSearchParams();
  const statusFilter = searchParams.get('status') || '';
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = { limit: 100 };
    if (statusFilter) params.status = statusFilter;
    api.getTickets(userId, params).then(({ tickets }) => {
      setTickets(tickets);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [userId, statusFilter]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-white">Tickets</h1>
        <Link to="/tickets/new" className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium">
          New ticket
        </Link>
      </div>
      <div className="flex gap-2 mb-4">
        {['', 'open', 'closed'].map((s) => (
          <Link
            key={s || 'all'}
            to={s ? `/tickets?status=${s}` : '/tickets'}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${(!s && !statusFilter) || statusFilter === s ? 'bg-brand-600/30 text-brand-400' : 'bg-slate-700/50 text-slate-400 hover:text-white'}`}
          >
            {s || 'All'}
          </Link>
        ))}
      </div>
      {loading ? (
        <div className="text-slate-500 py-8">Loading...</div>
      ) : (
        <div className="bg-surface-light border border-slate-700 rounded-xl overflow-hidden">
          <ul className="divide-y divide-slate-700">
            {tickets.length === 0 && <li className="px-4 py-12 text-center text-slate-500">No tickets.</li>}
            {tickets.map((t) => (
              <li key={t.id}>
                <Link to={`/tickets/${t.id}`} className="block px-4 py-4 hover:bg-slate-800/50">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="font-medium text-white truncate">{t.title}</div>
                      <div className="text-slate-500 text-sm mt-0.5">{t.creator_name} · {new Date(t.created_at).toLocaleDateString()}</div>
                    </div>
                    <span className={`shrink-0 text-xs px-2 py-1 rounded-full ${t.status === 'open' ? 'bg-brand-500/20 text-brand-400' : 'bg-slate-600 text-slate-400'}`}>
                      {t.status}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
