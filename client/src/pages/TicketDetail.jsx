import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import * as api from '../api';
import { sendTicketEmail } from '../emailjs';

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isNew = id === 'new';

  useEffect(() => {
    if (isNew) {
      setTicket({});
      setComments([]);
      setLoading(false);
      return;
    }
    api.getTicket(userId, id).then(({ ticket: t, comments: c }) => {
      setTicket(t);
      setComments(c || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [userId, id, isNew]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const form = e.target;
    const title = form.title.value;
    const description = form.description.value;
    if (!title) return;
    setSaving(true);
    try {
      const { ticket: t } = await api.createTicket(userId, { title, description });
      await sendTicketEmail('created', t, null);
      navigate(`/tickets/${t.id}`);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleClose = async () => {
    if (!confirm('Close this ticket?')) return;
    setSaving(true);
    try {
      const { ticket: t } = await api.updateTicket(userId, id, { status: 'closed' });
      await sendTicketEmail('closed', t, null);
      setTicket(t);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSaving(true);
    try {
      const { comment: c } = await api.addComment(userId, id, comment.trim());
      setComments((prev) => [...prev, c]);
      setComment('');
      const { ticket: t } = await api.getTicket(userId, id);
      await sendTicketEmail('comment', t, c);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-slate-500 py-8">Loading...</div>;

  if (isNew) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold text-white mb-6">New ticket</h1>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Title</label>
            <input name="title" required className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent" placeholder="Brief summary" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Description</label>
            <textarea name="description" rows={4} className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600 text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent" placeholder="Details..." />
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium disabled:opacity-50">
              Create
            </button>
            <button type="button" onClick={() => navigate('/tickets')} className="px-4 py-2 rounded-xl bg-slate-700 text-slate-300 hover:bg-slate-600">
              Cancel
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (!ticket) return <div className="text-slate-500">Ticket not found.</div>;

  return (
    <div className="max-w-4xl">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-white">{ticket.title}</h1>
          <div className="text-slate-500 text-sm mt-1">
            {ticket.creator_name} · {new Date(ticket.created_at).toLocaleString()}
            {ticket.assignee_name && ` · Assigned to ${ticket.assignee_name}`}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-sm ${ticket.status === 'open' ? 'bg-brand-500/20 text-brand-400' : 'bg-slate-600 text-slate-400'}`}>
            {ticket.status}
          </span>
          {ticket.status === 'open' && (
            <button onClick={handleClose} disabled={saving} className="px-3 py-1 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600 text-sm disabled:opacity-50">
              Close
            </button>
          )}
        </div>
      </div>
      {ticket.description && (
        <div className="bg-surface-light border border-slate-700 rounded-xl p-4 mb-6 text-slate-300 whitespace-pre-wrap">
          {ticket.description}
        </div>
      )}
      <div className="border-t border-slate-700 pt-6">
        <h2 className="font-medium text-white mb-3">Comments</h2>
        <ul className="space-y-3 mb-6">
          {comments.map((c) => (
            <li key={c.id} className="bg-surface-light border border-slate-700 rounded-xl p-4">
              <div className="text-slate-500 text-sm mb-1">{c.user_name} · {new Date(c.created_at).toLocaleString()}</div>
              <div className="text-slate-300 whitespace-pre-wrap">{c.content}</div>
            </li>
          ))}
        </ul>
        <form onSubmit={handleComment} className="flex gap-2">
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} placeholder="Add a comment..." className="flex-1 px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600 text-white placeholder-slate-500 focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none" />
          <button type="submit" disabled={saving || !comment.trim()} className="self-end px-4 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium disabled:opacity-50">
            Comment
          </button>
        </form>
      </div>
    </div>
  );
}
