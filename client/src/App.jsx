import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import Layout from './Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Tickets from './pages/Tickets';
import TicketDetail from './pages/TicketDetail';
import Search from './pages/Search';
import Users from './pages/Users';
import Settings from './pages/Settings';
import Paychex from './pages/Paychex';

function Loading() {
  return <div className="min-h-screen flex items-center justify-center"><div className="animate-pulse text-brand-400">Loading...</div></div>;
}

function PrivateRoute({ children, requireActive = false, admin = false }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (requireActive && !user.active) return <Navigate to="/waiting" replace />;
  if (admin && !user.isAdmin) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/waiting" element={<PrivateRoute><Waiting /></PrivateRoute>} />
      <Route path="/" element={<PrivateRoute requireActive><Layout /></PrivateRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="tickets" element={<Tickets />} />
        <Route path="tickets/:id" element={<TicketDetail />} />
        <Route path="search" element={<Search />} />
        <Route path="users" element={<PrivateRoute admin><Users /></PrivateRoute>} />
        <Route path="settings" element={<PrivateRoute admin><Settings /></PrivateRoute>} />
        <Route path="paychex" element={<PrivateRoute admin><Paychex /></PrivateRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function Waiting() {
  const { user, logout } = useAuth();
  if (user?.active) return <Navigate to="/" replace />;
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4">
      <div className="bg-surface-light border border-slate-600 rounded-2xl p-8 max-w-md text-center">
        <h1 className="text-xl font-semibold text-white mb-2">Waiting for an administrator</h1>
        <p className="text-slate-400 mb-6">Your account is signed in. An administrator needs to choose your group and mark you active before you can open tickets.</p>
        <button onClick={logout} className="text-brand-400 hover:underline text-sm">Sign out</button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
