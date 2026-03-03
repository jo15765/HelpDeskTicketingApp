import React, { useEffect, useState } from 'react';
import { useMsal } from '@azure/msal-react';
import { useAuth } from '../AuthContext';
import * as api from '../api';

const hasAzure = !!import.meta.env.VITE_AZURE_CLIENT_ID;

function ImportFromAzureButton({ onImported }) {
  const { instance } = useMsal();
  const { userId } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleImport = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await instance.acquireTokenSilent({ scopes: ['User.Read.All'] }).catch(() => instance.acquireTokenPopup({ scopes: ['User.Read.All'] }));
      const res = await fetch('https://graph.microsoft.com/v1.0/users?$select=id,displayName,mail,userPrincipalName,jobTitle', {
        headers: { Authorization: `Bearer ${result.accessToken}` },
      });
      if (!res.ok) throw new Error('Failed to fetch users from Microsoft Graph');
      const data = await res.json();
      const users = (data.value || []).map((u) => ({
        id: u.id,
        mail: u.mail,
        userPrincipalName: u.userPrincipalName,
        displayName: u.displayName,
        jobTitle: u.jobTitle,
      }));
      await api.importAzureUsers(userId, users);
      onImported?.();
    } catch (err) {
      setError(err.message || 'Import failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mb-4">
      <button type="button" onClick={handleImport} disabled={loading} className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-sm disabled:opacity-50">
        {loading ? 'Importing...' : 'Import from Azure AD'}
      </button>
      {error && <span className="ml-3 text-red-400 text-sm">{error}</span>}
    </div>
  );
}

export default function Users() {
  const { userId, canApproveUsers } = useAuth();
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingGroups, setEditingGroups] = useState(null);
  const [selectedGroupIds, setSelectedGroupIds] = useState([]);
  const [resettingPassword, setResettingPassword] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    Promise.all([api.getUsers(userId), api.getGroups(userId)]).then(([u, g]) => {
      setUsers(u.users || []);
      setGroups(g.groups || []);
    }).finally(() => setLoading(false));
  }, [userId]);

  const openGroupEdit = (user) => {
    api.getGroupsForUser(userId, user.id).then(({ groups: gs }) => {
      setSelectedGroupIds((gs || []).map((g) => g.id));
      setEditingGroups(user);
    }).catch(() => setEditingGroups(user));
  };

  const saveGroups = async () => {
    if (!editingGroups) return;
    try {
      await api.setUserGroups(userId, editingGroups.id, selectedGroupIds);
      setEditingGroups(null);
      const { users: u } = await api.getUsers(userId);
      setUsers(u || []);
    } catch (err) {
      alert(err.message);
    }
  };

  const resetPassword = async (targetUserId) => {
    if (!newPassword.trim()) return;
    try {
      await api.resetPassword(userId, targetUserId, newPassword);
      setResettingPassword(null);
      setNewPassword('');
    } catch (err) {
      alert(err.message);
    }
  };

  const getUserGroups = (user) => {
    const names = user.group_names;
    return names ? names.split(',') : [];
  };

  if (loading) return <div className="text-slate-500 py-8">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-white mb-6">Users</h1>
      {hasAzure && canApproveUsers && <ImportFromAzureButton onImported={() => api.getUsers(userId).then((u) => setUsers(u.users || []))} />}
      <div className="bg-surface-light border border-slate-700 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="text-left text-slate-500 text-sm border-b border-slate-700">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Groups</th>
              {canApproveUsers && <th className="px-4 py-3">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-slate-700/50">
                <td className="px-4 py-3 text-white">{u.display_name || u.email}</td>
                <td className="px-4 py-3 text-slate-400">{u.email}</td>
                <td className="px-4 py-3">
                  <span className={u.approved ? 'text-brand-400' : 'text-amber-400'}>{u.approved ? 'Approved' : 'Pending'}</span>
                </td>
                <td className="px-4 py-3 text-slate-400">{getUserGroups(u).join(', ') || '—'}</td>
                {canApproveUsers && (
                  <td className="px-4 py-3">
                    <button onClick={() => openGroupEdit(u)} className="text-brand-400 hover:underline text-sm mr-3">Edit groups</button>
                    <button onClick={() => setResettingPassword(u.id)} className="text-slate-400 hover:underline text-sm">Reset password</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingGroups && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setEditingGroups(null)}>
          <div className="bg-surface-light border border-slate-700 rounded-2xl p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-medium text-white mb-4">Edit groups for {editingGroups.display_name || editingGroups.email}</h2>
            <div className="space-y-2 mb-6">
              {groups.map((g) => (
                <label key={g.id} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={selectedGroupIds.includes(g.id)} onChange={(e) => setSelectedGroupIds((prev) => e.target.checked ? [...prev, g.id] : prev.filter((id) => id !== g.id))} className="rounded border-slate-600 text-brand-600" />
                  <span className="text-slate-300">{g.name}</span>
                  {g.can_approve_users ? <span className="text-xs text-slate-500">(can approve)</span> : null}
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={saveGroups} className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white">Save</button>
              <button onClick={() => setEditingGroups(null)} className="px-4 py-2 rounded-xl bg-slate-700 text-slate-300">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {resettingPassword && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setResettingPassword(null)}>
          <div className="bg-surface-light border border-slate-700 rounded-2xl p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-medium text-white mb-4">Reset password</h2>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password" className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-600 text-white mb-4" />
            <div className="flex gap-2">
              <button onClick={() => resetPassword(resettingPassword)} className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white">Reset</button>
              <button onClick={() => { setResettingPassword(null); setNewPassword(''); }} className="px-4 py-2 rounded-xl bg-slate-700 text-slate-300">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
