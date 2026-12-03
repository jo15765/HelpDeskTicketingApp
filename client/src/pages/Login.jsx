import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMsal } from '@azure/msal-react';
import { useAuth } from '../AuthContext';
import * as api from '../api';
import { fieldClass } from '../format';

const hasAzure = !!import.meta.env.VITE_AZURE_CLIENT_ID;

function AzureButton({ onError }) {
  const navigate = useNavigate();
  const { instance } = useMsal();
  const { completeAzureLogin, user } = useAuth();
  const [busy, setBusy] = useState(false);

  const handleAzure = async () => {
    onError('');
    setBusy(true);
    try {
      const result = await instance.loginPopup({
        scopes: ['openid', 'profile', 'email', 'User.Read'],
      });
      await completeAzureLogin(result.idToken);
      navigate('/');
    } catch (err) {
      onError(err.message || 'Microsoft sign-in failed');
    } finally {
      setBusy(false);
    }
  };

  if (user?.active) return null;

  return (
    <button
      type="button"
      onClick={handleAzure}
      disabled={busy}
      className="w-full py-3 px-4 rounded-xl bg-[#2f2f2f] hover:bg-[#3f3f3f] text-white font-medium flex items-center justify-center gap-2 border border-slate-600 disabled:opacity-50"
    >
      <svg className="w-5 h-5" viewBox="0 0 21 21" fill="currentColor" aria-hidden="true">
        <path d="M0 0h10v10H0zM11 0h10v10H11zM0 11h10v10H0zM11 11h10v10H11z" />
      </svg>
      {busy ? 'Signing in...' : 'Sign in with Microsoft'}
    </button>
  );
}

function AccountForm({ mode, onSubmit, busy }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ email: email.trim(), displayName: displayName.trim(), password });
      }}
      className="space-y-4"
    >
      {mode !== 'login' && (
        <input
          type="text"
          placeholder="Name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className={fieldClass}
          autoComplete="name"
        />
      )}
      <input
        type="email"
        required
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className={fieldClass}
        autoComplete="email"
      />
      <input
        type="password"
        required
        minLength={8}
        placeholder="Password (8+ characters)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={fieldClass}
        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
      />
      <button
        type="submit"
        disabled={busy}
        className="w-full py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium transition-colors disabled:opacity-50"
      >
        {busy ? 'Please wait...' : mode === 'setup' ? 'Create administrator' : mode === 'register' ? 'Create account' : 'Sign in'}
      </button>
    </form>
  );
}

export default function Login() {
  const [needsSetup, setNeedsSetup] = useState(null);
  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login, register, setup, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.getSetup().then((data) => setNeedsSetup(data.needsSetup)).catch(() => setNeedsSetup(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    navigate(user.active ? '/' : '/waiting', { replace: true });
  }, [user, navigate]);

  const submit = async (payload) => {
    setError('');
    setBusy(true);
    try {
      if (needsSetup) await setup(payload);
      else if (mode === 'register') await register(payload);
      else await login(payload.email, payload.password);
    } catch (err) {
      setError(err.message || 'Sign-in failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white flex items-center justify-center gap-2">
            <span className="text-brand-400">◆</span> Help Desk
          </h1>
          <p className="text-slate-500 mt-2">
            {needsSetup ? 'Create the administrator to finish setup' : 'Sign in to manage tickets'}
          </p>
        </div>
        <div className="bg-surface-light border border-slate-700 rounded-2xl p-8 shadow-xl">
          {needsSetup === null && <div className="text-slate-500 text-sm">Loading...</div>}
          {needsSetup && (
            <>
              {error && <div className="mb-4 p-3 rounded-lg bg-red-500/10 text-red-300 text-sm">{error}</div>}
              <p className="text-slate-400 text-sm mb-4">This account can manage users, set them active, reset passwords, and open Paychex.</p>
              <AccountForm mode="setup" busy={busy} onSubmit={submit} />
            </>
          )}
          {needsSetup === false && (
            <>
              {error && <div className="mb-4 p-3 rounded-lg bg-red-500/10 text-red-300 text-sm">{error}</div>}
              {hasAzure && (
                <>
                  <AzureButton onError={setError} />
                  <div className="my-4 text-center text-slate-500 text-sm">or use email</div>
                </>
              )}
              <div className="grid grid-cols-2 gap-2 mb-4">
                {['login', 'register'].map((next) => (
                  <button
                    key={next}
                    type="button"
                    onClick={() => { setMode(next); setError(''); }}
                    className={`py-2 rounded-lg text-sm font-medium ${mode === next ? 'bg-brand-600/30 text-brand-300' : 'bg-slate-800 text-slate-400'}`}
                  >
                    {next === 'login' ? 'Sign in' : 'Create account'}
                  </button>
                ))}
              </div>
              <AccountForm mode={mode} busy={busy} onSubmit={submit} />
              {mode === 'register' && (
                <p className="text-slate-500 text-xs mt-4">An administrator assigns your group and activates the account.</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
