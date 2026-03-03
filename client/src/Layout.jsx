import React from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useEffect } from 'react';
import * as api from './api';
import { initEmailJS } from './emailjs';

const nav = [
  { to: '/', label: 'Dashboard' },
  { to: '/tickets', label: 'Tickets' },
  { to: '/search', label: 'Search' },
  { to: '/paychex', label: 'Paychex' },
  { to: '/users', label: 'Users' },
  { to: '/admin/pending', label: 'Pending' },
  { to: '/settings', label: 'Settings' },
];

export default function Layout() {
  const { user, logout, canApproveUsers } = useAuth();

  useEffect(() => {
    if (!user?.id) return;
    api.getEmailJSConfig(user.id).then((config) => {
      if (config?.publicKey) initEmailJS(config);
    }).catch(() => {});
  }, [user?.id]);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-surface-light border-b border-slate-700/50 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
          <NavLink to="/" className="font-semibold text-white flex items-center gap-2">
            <span className="text-brand-400">◆</span> Help Desk
          </NavLink>
          <nav className="flex items-center gap-1">
            {nav.map(({ to, label }) => {
              if (label === 'Pending' && !canApproveUsers) return null;
              return (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-brand-600/20 text-brand-400' : 'text-slate-400 hover:text-white hover:bg-slate-700/50'}`
                  }
                >
                  {label}
                </NavLink>
              );
            })}
          </nav>
          <div className="flex items-center gap-3">
            <span className="text-slate-500 text-sm truncate max-w-[160px]" title={user?.email}>
              {user?.display_name || user?.email}
            </span>
            <button
              onClick={logout}
              className="text-slate-500 hover:text-white text-sm"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <Outlet />
      </main>
    </div>
  );
}
