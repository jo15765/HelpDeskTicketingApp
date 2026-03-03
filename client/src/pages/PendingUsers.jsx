import React, { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import * as api from '../api';

export default function PendingUsers() {
  const { userId } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getPendingUsers(userId).then(({ users: u }) => setUsers(u)).catch(() => setUsers([])).finally(() => setLoading(false));
  }, [userId]);

  const handleApprove = async (id, approved) => {
    try {
      await api.approveUser(userId, id, approved);
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <div className="text-slate-500 py-8">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-white mb-6">Pending approvals</h1>
      <div className="bg-surface-light border border-slate-700 rounded-xl overflow-hidden">
        {users.length === 0 ? (
          <div className="px-4 py-12 text-center text-slate-500">No pending users.</div>
        ) : (
          <ul className="divide-y divide-slate-700">
            {users.map((u) => (
              <li key={u.id} className="px-4 py-4 flex items-center justify-between">
                <div>
                  <div className="font-medium text-white">{u.display_name || u.email}</div>
                  <div className="text-slate-500 text-sm">{u.email}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleApprove(u.id, true)} className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-sm">Approve</button>
                  <button onClick={() => handleApprove(u.id, false)} className="px-3 py-1.5 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600 text-sm">Deny</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
