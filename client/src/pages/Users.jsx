import React, { useEffect, useState } from 'react';
import { useMsal } from '@azure/msal-react';
import { useAuth } from '../AuthContext';
import * as api from '../api';
import { ROLE_LABELS } from '../format';

const hasAzure = !!import.meta.env.VITE_AZURE_CLIENT_ID;
const roleOptions = [['', 'Unassigned'], ...Object.entries(ROLE_LABELS)];

function ImportFromAzureButton({ onImported }) {
  const { instance } = useMsal();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleImport = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await instance.acquireTokenSilent({ scopes: ['User.Read.All'] }).catch(() => instance.acquireTokenPopup({ scopes: ['User.Read.All'] }));
      const res = await fetch('https://graph.microsoft.com/v1.0/users?$select=id,displayName,mail,userPrincipalName', {
        headers: { Authorization: `Bearer ${result.accessToken}` },
      });
      if (!res.ok) throw new Error('Failed to fetch users from Microsoft Graph');
      const data = await res.json();
      await api.importAzureUsers(data.value || []);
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
  const { refresh } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resettingPassword, setResettingPassword] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const load = () => api.getUsers().then(({ users: next }) => setUsers(next || []));

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const changeAccess = async (user, patch) => {
    setError('');
    const role = patch.role === undefined ? user.role : patch.role;
    const active = role ? (patch.active === undefined ? user.active : patch.active) : false;
    try {
      const { user: next } = await api.updateUserAccess(user.id, { role: role || null, active });
      setUsers((rows) => rows.map((row) => (row.id === next.id ? next : row)));
      await refresh();
    } catch (err) {
      setError(err.message);
      await load();
    }
  };

  const resetPassword = async (targetUserId) => {
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    try {
      await api.resetPassword(targetUserId, newPassword);
      setResettingPassword(null);
      setNewPassword('');
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="text-slate-500 py-8">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-white mb-2">Users</h1>
      <p className="text-slate-500 mb-6">Assign each person to Admin, Technician, or Reporter, then mark them active.</p>
      {error && <div className="mb-4 p-3 rounded-lg bg-red-500/10 text-red-300 text-sm">{error}</div>}
      {hasAzure && <ImportFromAzureButton onImported={() => load().then(refresh)} />}
      <div className="bg-surface-light border border-slate-700 rounded-xl overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left text-slate-500 text-sm border-b border-slate-700">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Group</th>
              <th className="px-4 py-3">Active</th>
              <th className="px-4 py-3">Password</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-slate-700/50">
                <td className="px-4 py-3 text-white">{user.display_name || user.email}</td>
                <td className="px-4 py-3 text-slate-400">{user.email}</td>
                <td className="px-4 py-3">
                  <select
                    value={user.role || ''}
                    onChange={(e) => changeAccess(user, { role: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-600 text-white"
                  >
                    {roleOptions.map(([value, label]) => <option key={value || 'none'} value={value}>{label}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={!!user.active}
                    disabled={!user.role}
                    onChange={(e) => changeAccess(user, { active: e.target.checked })}
                    aria-label={`Active ${user.email}`}
                  />
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => { setResettingPassword(user.id); setNewPassword(''); }} className="text-slate-300 hover:underline text-sm">Reset</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {resettingPassword && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setResettingPassword(null)}>
          <div className="bg-surface-light border border-slate-700 rounded-2xl p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-medium text-white mb-4">Reset password</h2>
            <input type="password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (8+ characters)" className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-600 text-white mb-4" />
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
