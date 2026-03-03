import React, { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import * as api from '../api';

export default function Paychex() {
  const { userId } = useAuth();
  const [companies, setCompanies] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api.getPaychexCompanies(userId).then((data) => {
      const list = Array.isArray(data) ? data : data?.content || [];
      setCompanies(list);
      setLoading(false);
    }).catch((err) => {
      setError(err.message || 'Failed to load companies');
      setLoading(false);
    });
  }, [userId]);

  useEffect(() => {
    if (!selectedCompany) {
      setWorkers([]);
      return;
    }
    setLoading(true);
    api.getPaychexWorkers(userId, selectedCompany).then((data) => {
      const list = Array.isArray(data) ? data : data?.content || [];
      setWorkers(list);
      setLoading(false);
    }).catch((err) => {
      setError(err.message || 'Failed to load workers');
      setLoading(false);
    });
  }, [userId, selectedCompany]);

  return (
    <div>
      <h1 className="text-2xl font-semibold text-white mb-6">Paychex</h1>
      <p className="text-slate-500 mb-6">View company and worker data from Paychex. Configure API credentials in Settings.</p>
      {error && <div className="mb-4 p-3 rounded-lg bg-red-500/10 text-red-400 text-sm">{error}</div>}
      <div className="grid gap-6 max-w-4xl">
        <div className="bg-surface-light border border-slate-700 rounded-xl p-4">
          <label className="block text-sm font-medium text-slate-400 mb-2">Company</label>
          <select value={selectedCompany} onChange={(e) => setSelectedCompany(e.target.value)} className="w-full max-w-md px-4 py-3 rounded-xl bg-slate-800 border border-slate-600 text-white">
            <option value="">Select company</option>
            {companies.map((c) => (
              <option key={c.companyId || c.id} value={c.companyId || c.id}>{c.name || c.companyName || c.companyId}</option>
            ))}
          </select>
        </div>
        {loading && <div className="text-slate-500">Loading...</div>}
        {selectedCompany && workers.length >= 0 && (
          <div className="bg-surface-light border border-slate-700 rounded-xl overflow-hidden">
            <h2 className="px-4 py-3 border-b border-slate-700 font-medium text-white">Workers</h2>
            <ul className="divide-y divide-slate-700">
              {workers.length === 0 && !loading && <li className="px-4 py-8 text-slate-500 text-center">No workers.</li>}
              {workers.map((w) => (
                <li key={w.workerId || w.id} className="px-4 py-3 flex items-center justify-between">
                  <div>
                    <span className="text-white">{w.displayId || w.workerId}</span>
                    <span className="text-slate-500 ml-2">{w.name?.givenName} {w.name?.familyName}</span>
                  </div>
                  <span className="text-slate-500 text-sm">{w.employment?.status || ''}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
