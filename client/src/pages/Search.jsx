import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../api';
import { STATUS_LABELS, formatWhen, statusClass } from '../format';

export default function Search() {
  const [q, setQ] = useState('');
  const [results, setResults] = useState({ tickets: [], comments: [] });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    setLoading(true);
    try {
      const query = q.trim();
      const data = await api.searchTickets(query);
      setSubmitted(query);
      setResults({ tickets: data.tickets || [], comments: data.comments || [] });
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-white mb-6">Search tickets & comments</h1>
      <form onSubmit={handleSearch} className="flex gap-2 mb-8">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search..."
          className="flex-1 max-w-md px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600 text-white placeholder-slate-500 focus:ring-2 focus:ring-brand-500 focus:border-transparent"
        />
        <button type="submit" disabled={loading} className="px-4 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium disabled:opacity-50">
          Search
        </button>
      </form>
      <div className="grid gap-6">
        {results.tickets.length > 0 && (
          <div>
            <h2 className="text-lg font-medium text-slate-300 mb-3">Tickets</h2>
            <ul className="bg-surface-light border border-slate-700 rounded-xl divide-y divide-slate-700">
              {results.tickets.map((t) => (
                <li key={t.id}>
                  <Link to={`/tickets/${t.id}`} className="block px-4 py-3 hover:bg-slate-800/50">
                    <div className="flex items-center justify-between gap-3">
                      <div className="font-medium text-white">{t.title}</div>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${statusClass(t.status)}`}>{STATUS_LABELS[t.status] || t.status}</span>
                    </div>
                    <div className="text-slate-500 text-sm">{t.creator_name} · {formatWhen(t.created_at)}</div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {results.comments.length > 0 && (
          <div>
            <h2 className="text-lg font-medium text-slate-300 mb-3">Comments</h2>
            <ul className="bg-surface-light border border-slate-700 rounded-xl divide-y divide-slate-700">
              {results.comments.map((c) => (
                <li key={c.id} className="px-4 py-3">
                  <Link to={`/tickets/${c.ticket_id}`} className="text-brand-400 hover:underline">{c.ticket_title}</Link>
                  <div className="text-slate-400 text-sm mt-1">{c.user_name} · {formatWhen(c.created_at)}</div>
                  <div className="text-slate-300 mt-1 line-clamp-2">{c.content}</div>
                </li>
              ))}
            </ul>
          </div>
        )}
        {!loading && submitted && results.tickets.length === 0 && results.comments.length === 0 && (
          <p className="text-slate-500">{`No results for "${submitted}".`}</p>
        )}
      </div>
    </div>
  );
}
