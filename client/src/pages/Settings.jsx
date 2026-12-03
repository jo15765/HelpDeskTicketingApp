import React, { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import * as api from '../api';

export default function Settings() {
  const { isAdmin } = useAuth();
  const [settings, setSettings] = useState({ paychex: {}, emailjs: {} });
  const [paychex, setPaychex] = useState({ apiKey: '', apiSecret: '' });
  const [emailjs, setEmailjs] = useState({ serviceId: '', templateId: '', publicKey: '' });
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAdmin) return;
    api.getSettings().then((next) => {
      setSettings(next);
      setEmailjs({
        serviceId: next.emailjs?.serviceId || '',
        templateId: next.emailjs?.templateId || '',
        publicKey: '',
      });
    }).catch((err) => setError(err.message));
  }, [isAdmin]);

  const flash = (message) => {
    setSaved(message);
    setTimeout(() => setSaved(''), 2000);
  };

  const handleSavePaychex = async (e) => {
    e.preventDefault();
    const body = {};
    if (paychex.apiKey) body.apiKey = paychex.apiKey;
    if (paychex.apiSecret) body.apiSecret = paychex.apiSecret;
    if (!body.apiKey && !body.apiSecret) return;
    try {
      await api.savePaychexSettings(body);
      setPaychex({ apiKey: '', apiSecret: '' });
      setSettings((prev) => ({
        ...prev,
        paychex: {
          apiKey: body.apiKey ? '[SET]' : prev.paychex?.apiKey,
          apiSecret: body.apiSecret ? '[SET]' : prev.paychex?.apiSecret,
        },
      }));
      flash('Paychex credentials saved.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveEmailJS = async (e) => {
    e.preventDefault();
    const body = {};
    if (emailjs.serviceId) body.serviceId = emailjs.serviceId;
    if (emailjs.templateId) body.templateId = emailjs.templateId;
    if (emailjs.publicKey) body.publicKey = emailjs.publicKey;
    try {
      await api.saveEmailJSSettings(body);
      setEmailjs((prev) => ({ ...prev, publicKey: '' }));
      if (body.publicKey) setSettings((prev) => ({ ...prev, emailjs: { ...prev.emailjs, publicKey: '[SET]' } }));
      flash('Email settings saved.');
    } catch (err) {
      setError(err.message);
    }
  };

  if (!isAdmin) {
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
      {saved && <div className="mb-4 p-3 rounded-lg bg-brand-500/20 text-brand-300 text-sm">{saved}</div>}
      {error && <div className="mb-4 p-3 rounded-lg bg-red-500/10 text-red-300 text-sm">{error}</div>}

      <div className="space-y-8 max-w-xl">
        <section className="bg-surface-light border border-slate-700 rounded-2xl p-6">
          <h2 className="text-lg font-medium text-white mb-4">Paychex</h2>
          <p className="text-slate-500 text-sm mb-4">API key and secret from Paychex Flex → Company Settings → Connected Applications. Leave a field blank to keep the saved value.</p>
          {settings.paychex?.apiKey === '[SET]' && <p className="text-brand-300 text-sm mb-3">Credentials are saved.</p>}
          <form onSubmit={handleSavePaychex} className="space-y-4">
            <input type="text" placeholder="API Key" value={paychex.apiKey} onChange={(e) => setPaychex((p) => ({ ...p, apiKey: e.target.value }))} className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-600 text-white placeholder-slate-500" autoComplete="off" />
            <input type="password" placeholder="API Secret" value={paychex.apiSecret} onChange={(e) => setPaychex((p) => ({ ...p, apiSecret: e.target.value }))} className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-600 text-white placeholder-slate-500" autoComplete="new-password" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white">Save Paychex</button>
          </form>
        </section>

        <section className="bg-surface-light border border-slate-700 rounded-2xl p-6">
          <h2 className="text-lg font-medium text-white mb-4">EmailJS (notifications)</h2>
          <p className="text-slate-500 text-sm mb-4">Used when a ticket is created, closed, or commented. Template variables: event, ticket_id, ticket_title, ticket_description, ticket_status, ticket_priority, ticket_assignee, comment_content, comment_user. Leave the public key blank to keep the saved key.</p>
          {settings.emailjs?.publicKey === '[SET]' && <p className="text-brand-300 text-sm mb-3">Public key is saved.</p>}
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
