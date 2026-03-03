import React, { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import * as api from '../api';

export default function Settings() {
  const { userId, canApproveUsers } = useAuth();
  const [settings, setSettings] = useState({ paychex: {}, emailjs: {} });
  const [paychex, setPaychex] = useState({ apiKey: '', apiSecret: '' });
  const [emailjs, setEmailjs] = useState({ serviceId: '', templateId: '', publicKey: '' });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!canApproveUsers) return;
    api.getSettings(userId).then(setSettings).catch(console.error);
  }, [userId, canApproveUsers]);

  const handleSavePaychex = async (e) => {
    e.preventDefault();
    try {
      await api.savePaychexSettings(userId, paychex);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSaveEmailJS = async (e) => {
    e.preventDefault();
    try {
      await api.saveEmailJSSettings(userId, emailjs);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      alert(err.message);
    }
  };

  if (!canApproveUsers) {
    return (
      <div>
        <h1 className="text-2xl font-semibold text-white mb-6">Settings</h1>
        <p className="text-slate-500">Only admins can change settings.</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-white mb-6">Settings</h1>
      {saved && <div className="mb-4 p-3 rounded-lg bg-brand-500/20 text-brand-400 text-sm">Saved.</div>}

      <div className="space-y-8 max-w-xl">
        <section className="bg-surface-light border border-slate-700 rounded-2xl p-6">
          <h2 className="text-lg font-medium text-white mb-4">Paychex</h2>
          <p className="text-slate-500 text-sm mb-4">API key and secret from Paychex Flex → Company Settings → Connected Applications.</p>
          <form onSubmit={handleSavePaychex} className="space-y-4">
            <input type="text" placeholder="API Key" value={paychex.apiKey} onChange={(e) => setPaychex((p) => ({ ...p, apiKey: e.target.value }))} className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-600 text-white placeholder-slate-500" />
            <input type="password" placeholder="API Secret" value={paychex.apiSecret} onChange={(e) => setPaychex((p) => ({ ...p, apiSecret: e.target.value }))} className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-600 text-white placeholder-slate-500" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white">Save Paychex</button>
          </form>
        </section>

        <section className="bg-surface-light border border-slate-700 rounded-2xl p-6">
          <h2 className="text-lg font-medium text-white mb-4">EmailJS (notifications)</h2>
          <p className="text-slate-500 text-sm mb-4">Used to send emails when a ticket is created, closed, or commented. Create a service and template at emailjs.com. Template variables: event, ticket_id, ticket_title, ticket_description, ticket_status, comment_content, comment_user.</p>
          <form onSubmit={handleSaveEmailJS} className="space-y-4">
            <input type="text" placeholder="Service ID" value={emailjs.serviceId} onChange={(e) => setEmailjs((p) => ({ ...p, serviceId: e.target.value }))} className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-600 text-white placeholder-slate-500" />
            <input type="text" placeholder="Template ID" value={emailjs.templateId} onChange={(e) => setEmailjs((p) => ({ ...p, templateId: e.target.value }))} className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-600 text-white placeholder-slate-500" />
            <input type="text" placeholder="Public Key" value={emailjs.publicKey} onChange={(e) => setEmailjs((p) => ({ ...p, publicKey: e.target.value }))} className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-600 text-white placeholder-slate-500" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white">Save EmailJS</button>
          </form>
        </section>
      </div>
    </div>
  );
}
