import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMsal } from '@azure/msal-react';
import { useAuth } from '../AuthContext';

const hasAzure = !!import.meta.env.VITE_AZURE_CLIENT_ID;

function LoginForm({ onAzure, error, setError }) {
  const [email, setEmail] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login(email.trim() || 'dev@local');
      navigate('/');
    } catch (err) {
      setError(err.message || 'Login failed');
    }
  };

  return (
    <>
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-500/10 text-red-400 text-sm">{error}</div>
      )}
      {onAzure && (
        <>
          <button
            type="button"
            onClick={onAzure}
            className="w-full py-3 px-4 rounded-xl bg-[#2f2f2f] hover:bg-[#3f3f3f] text-white font-medium flex items-center justify-center gap-2 border border-slate-600"
          >
            <svg className="w-5 h-5" viewBox="0 0 21 21" fill="currentColor">
              <path d="M0 0h10v10H0zM11 0h10v10H11zM0 11h10v10H0zM11 11h10v10H11z"/>
            </svg>
            Sign in with Microsoft
          </button>
          <div className="my-4 text-center text-slate-500 text-sm">or</div>
        </>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="email"
          placeholder="Email (or leave blank for dev)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
        />
        <button
          type="submit"
          className="w-full py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium transition-colors"
        >
          Sign in
        </button>
      </form>
    </>
  );
}

function LoginWithAzure() {
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { instance } = useMsal();
  const { completeAzureLogin } = useAuth();

  const handleAzure = async () => {
    setError('');
    try {
      const result = await instance.loginPopup({ scopes: ['User.Read'] });
      await completeAzureLogin(result.account);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Azure login failed');
    }
  };

  return <LoginForm onAzure={handleAzure} error={error} setError={setError} />;
}

export default function Login() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white flex items-center justify-center gap-2">
            <span className="text-brand-400">◆</span> Help Desk
          </h1>
          <p className="text-slate-500 mt-2">Sign in to continue</p>
        </div>
        <div className="bg-surface-light border border-slate-700 rounded-2xl p-8 shadow-xl">
          {hasAzure ? <LoginWithAzure /> : <LoginForm error={null} setError={() => {}} />}
        </div>
      </div>
    </div>
  );
}
