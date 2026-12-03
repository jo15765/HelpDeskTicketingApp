import React, { useEffect } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { useAuth } from './AuthContext';
import * as api from './api';
import { initEmailJS } from './emailjs';

const sharedNav = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/tickets', label: 'Tickets' },
  { to: '/search', label: 'Search' },
];

const adminNav = [
  { to: '/users', label: 'Users' },
  { to: '/paychex', label: 'Paychex' },
  { to: '/settings', label: 'Settings' },
];

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const nav = isAdmin ? [...sharedNav, ...adminNav] : sharedNav;

  useEffect(() => {
    if (!user?.id) return;
    api.getEmailJSConfig().then((config) => {
      if (config?.publicKey) initEmailJS(config);
    }).catch(() => {});
  }, [user?.id]);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-surface-light border-b border-slate-700/50 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            <NavLink to="/" className="font-semibold text-white flex items-center gap-2 shrink-0">
              <span className="text-brand-400">◆</span> Help Desk
            </NavLink>
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-slate-400 text-sm truncate max-w-[180px]" title={user?.email}>
                {user?.display_name || user?.email}
              </span>
              <span className="hidden sm:inline text-xs uppercase tracking-wide text-slate-500">{user?.role}</span>
              <button type="button" onClick={logout} className="text-slate-400 hover:text-white text-sm shrink-0">
                Sign out
              </button>
            </div>
          </div>
          <nav className="flex items-center gap-1 overflow-x-auto pb-2">
            {nav.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${isActive ? 'bg-brand-600/20 text-brand-300' : 'text-slate-400 hover:text-white hover:bg-slate-700/50'}`
                }
              >
                {label}
                {label === 'Users' && user?.waitingUsers > 0 && (
                  <span className="ml-2 inline-flex min-w-5 justify-center rounded-full bg-amber-500/20 px-1.5 text-xs text-amber-300">
                    {user.waitingUsers}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <Outlet />
      </main>
    </div>
  );
}
