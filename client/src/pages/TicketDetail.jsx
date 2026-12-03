import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import * as api from '../api';
import { sendTicketEmail } from '../emailjs';
import { PRIORITY_LABELS, STATUS_LABELS, fieldClass, formatWhen, priorityClass, statusClass } from '../format';

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { canViewAllTickets } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [users, setUsers] = useState([]);
  const [comment, setComment] = useState('');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ title: '', description: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const isNew = id === 'new';

  useEffect(() => {
    if (!canViewAllTickets) return;
    api.getAssignees().then(({ users: next }) => setUsers(next || [])).catch(() => {});
  }, [canViewAllTickets]);

  useEffect(() => {
    if (isNew) {
      setTicket({});
      setComments([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    api.getTicket(id)
      .then(({ ticket: next, comments: nextComments }) => {
        setTicket(next);
        setComments(nextComments || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const title = String(form.get('title') || '').trim();
    if (!title) return;
    setSaving(true);
    setError('');
    try {
      const { ticket: created } = await api.createTicket({
        title,
        description: String(form.get('description') || ''),
        priority: form.get('priority') || 'normal',
        assigneeId: form.get('assigneeId') || null,
        groupId: form.get('groupId') || null,
      });
      await sendTicketEmail('created', created, null);
      navigate(`/tickets/${created.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const save = async (body) => {
    if (body.status === 'closed' && ticket.status !== 'closed' && !confirm('Close this ticket?')) return;
    setSaving(true);
    setError('');
    try {
      const { ticket: next } = await api.updateTicket(id, body);
      setTicket(next);
      if (body.status === 'closed') await sendTicketEmail('closed', next, null);
      if (body.title !== undefined) setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSaving(true);
    setError('');
    try {
      const { comment: created } = await api.addComment(id, comment.trim());
      setComments((prev) => [...prev, created]);
      setComment('');
      const { ticket: next } = await api.getTicket(id);
      setTicket(next);
      await sendTicketEmail('comment', next, created);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-slate-500 py-8">Loading...</div>;

  if (isNew) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold text-white mb-6">New ticket</h1>
        {error && <div className="mb-4 p-3 rounded-lg bg-red-500/10 text-red-300 text-sm">{error}</div>}
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Title</label>
            <input name="title" required maxLength={200} className={fieldClass} placeholder="Brief summary" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Description</label>
            <textarea name="description" rows={5} className={fieldClass} placeholder="What happened, and what does done look like?" />
          </div>
          <div className={`grid gap-3 ${canViewAllTickets ? 'sm:grid-cols-2' : ''}`}>
            <Select name="priority" label="Priority" defaultValue="normal" options={Object.entries(PRIORITY_LABELS)} />
            {canViewAllTickets && (
              <Select name="assigneeId" label="Assignee" defaultValue="" options={[['', 'Unassigned'], ...users.map((person) => [person.id, person.display_name || person.email])]} />
            )}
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

  if (!ticket) return <div className="text-slate-500">{error || 'Ticket not found.'}</div>;

  return (
    <div className="max-w-4xl">
      {error && <div className="mb-4 p-3 rounded-lg bg-red-500/10 text-red-300 text-sm">{error}</div>}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold text-white">{ticket.title}</h1>
          <div className="text-slate-500 text-sm mt-1">
            {ticket.creator_name} · {formatWhen(ticket.created_at)}
            {ticket.updated_at ? ` · Updated ${formatWhen(ticket.updated_at)}` : ''}
          </div>
        </div>
        {canViewAllTickets && (
          <button
            type="button"
            onClick={() => {
              setDraft({ title: ticket.title, description: ticket.description || '' });
              setEditing((open) => !open);
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600 text-sm shrink-0"
          >
            {editing ? 'Cancel edit' : 'Edit'}
          </button>
        )}
      </div>

      {canViewAllTickets && <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
        <label className="text-sm text-slate-400">
          Status
          <select
            value={ticket.status}
            disabled={saving}
            onChange={(e) => save({ status: e.target.value })}
            className={`${fieldClass} mt-1`}
          >
            {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="text-sm text-slate-400">
          Priority
          <select
            value={ticket.priority || 'normal'}
            disabled={saving}
            onChange={(e) => save({ priority: e.target.value })}
            className={`${fieldClass} mt-1`}
          >
            {Object.entries(PRIORITY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="text-sm text-slate-400">
          Assignee
          <select
            value={ticket.assignee_id || ''}
            disabled={saving}
            onChange={(e) => save({ assigneeId: e.target.value })}
            className={`${fieldClass} mt-1`}
          >
            <option value="">Unassigned</option>
            {users.map((person) => <option key={person.id} value={person.id}>{person.display_name || person.email}</option>)}
          </select>
        </label>
      </div>}

      <div className="flex gap-2 mb-4">
        <span className={`text-xs px-2 py-1 rounded-full ${statusClass(ticket.status)}`}>{STATUS_LABELS[ticket.status] || ticket.status}</span>
        <span className={`text-xs px-2 py-1 rounded-full ${priorityClass(ticket.priority)}`}>{PRIORITY_LABELS[ticket.priority] || 'Normal'}</span>
      </div>

      {editing ? (
        <form
          className="space-y-3 mb-6"
          onSubmit={(e) => {
            e.preventDefault();
            save({ title: draft.title, description: draft.description });
          }}
        >
          <input value={draft.title} onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))} className={fieldClass} required maxLength={200} />
          <textarea value={draft.description} onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))} rows={5} className={fieldClass} />
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white disabled:opacity-50">Save details</button>
        </form>
      ) : (
        <div className="bg-surface-light border border-slate-700 rounded-xl p-4 mb-6 text-slate-300 whitespace-pre-wrap">
          {ticket.description || <span className="text-slate-500">No description.</span>}
        </div>
      )}

      <div className="border-t border-slate-700 pt-6">
        <h2 className="font-medium text-white mb-3">Comments</h2>
        <ul className="space-y-3 mb-6">
          {comments.length === 0 && <li className="text-slate-500 text-sm">No comments yet.</li>}
          {comments.map((item) => (
            <li key={item.id} className="bg-surface-light border border-slate-700 rounded-xl p-4">
              <div className="text-slate-500 text-sm mb-1">{item.user_name} · {formatWhen(item.created_at)}</div>
              <div className="text-slate-300 whitespace-pre-wrap">{item.content}</div>
            </li>
          ))}
        </ul>
        <form onSubmit={handleComment} className="flex gap-2">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleComment(e);
            }}
            rows={2}
            placeholder="Add a comment... (Ctrl+Enter to send)"
            className={`flex-1 resize-none ${fieldClass}`}
          />
          <button type="submit" disabled={saving || !comment.trim()} className="self-end px-4 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium disabled:opacity-50">
            Comment
          </button>
        </form>
      </div>
    </div>
  );
}

function Select({ name, label, defaultValue, options }) {
  return (
    <label className="text-sm text-slate-400">
      {label}
      <select name={name} defaultValue={defaultValue} className={`${fieldClass} mt-1`}>
        {options.map(([value, text]) => <option key={value || 'empty'} value={value}>{text}</option>)}
      </select>
    </label>
  );
}
