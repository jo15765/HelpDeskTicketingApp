import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import * as api from '../api';
import { PRIORITY_LABELS, STATUS_LABELS, formatWhen, priorityClass, statusClass } from '../format';

const filters = [
  { id: '', label: 'All', mine: false },
  { id: 'open', label: 'Open', mine: false },
  { id: 'in_progress', label: 'In progress', mine: false },
  { id: 'closed', label: 'Closed', mine: false },
  { id: '', label: 'Mine', mine: true },
];

export default function Tickets() {
  const [searchParams] = useSearchParams();
  const statusFilter = searchParams.get('status') || '';
  const priorityFilter = searchParams.get('priority') || '';
  const mine = searchParams.get('mine') === '1';
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = { limit: 100 };
    if (statusFilter) params.status = statusFilter;
    if (priorityFilter) params.priority = priorityFilter;
    if (mine) params.mine = '1';
    api.getTickets(params)
      .then(({ tickets: next }) => setTickets(next))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [statusFilter, priorityFilter, mine]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-3">
        <h1 className="text-2xl font-semibold text-white">Tickets</h1>
        <Link to="/tickets/new" className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium">
          New ticket
        </Link>
      </div>
      <div className="flex gap-2 mb-4 overflow-x-auto">
        {filters.map((filter) => {
          const active = filter.mine ? mine && !statusFilter : !mine && statusFilter === filter.id && !priorityFilter;
          const to = filter.mine ? '/tickets?mine=1' : filter.id ? `/tickets?status=${filter.id}` : '/tickets';
          return (
            <Link
              key={filter.label}
              to={to}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap ${active ? 'bg-brand-600/30 text-brand-300' : 'bg-slate-700/50 text-slate-400 hover:text-white'}`}
            >
              {filter.label}
            </Link>
          );
        })}
      </div>
      {priorityFilter && (
        <p className="text-sm text-slate-400 mb-4">
          Priority: {PRIORITY_LABELS[priorityFilter] || priorityFilter}. <Link to="/tickets" className="text-brand-300 hover:underline">Clear</Link>
        </p>
      )}
      {error && <div className="mb-4 p-3 rounded-lg bg-red-500/10 text-red-300 text-sm">{error}</div>}
      {loading ? (
        <div className="text-slate-500 py-8">Loading...</div>
      ) : (
        <div className="bg-surface-light border border-slate-700 rounded-xl overflow-hidden">
          <ul className="divide-y divide-slate-700">
            {tickets.length === 0 && <li className="px-4 py-12 text-center text-slate-500">No tickets match this view.</li>}
            {tickets.map((ticket) => (
              <li key={ticket.id}>
                <Link to={`/tickets/${ticket.id}`} className="block px-4 py-4 hover:bg-slate-800/50">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="font-medium text-white truncate">{ticket.title}</div>
                      <div className="text-slate-500 text-sm mt-0.5">
                        {ticket.creator_name} · {formatWhen(ticket.created_at)}
                        {ticket.assignee_name ? ` · ${ticket.assignee_name}` : ''}
                        {ticket.group_name ? ` · ${ticket.group_name}` : ''}
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <span className={`text-xs px-2 py-1 rounded-full ${priorityClass(ticket.priority)}`}>
                        {PRIORITY_LABELS[ticket.priority] || 'Normal'}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${statusClass(ticket.status)}`}>
                        {STATUS_LABELS[ticket.status] || ticket.status}
                      </span>
                    </div>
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
