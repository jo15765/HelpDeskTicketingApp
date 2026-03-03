import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import Layout from './Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Tickets from './pages/Tickets';
import TicketDetail from './pages/TicketDetail';
import Search from './pages/Search';
import PendingUsers from './pages/PendingUsers';
import Users from './pages/Users';
import Settings from './pages/Settings';
import Paychex from './pages/Paychex';

function PrivateRoute({ children, requireApproved = false }) {
  const { user, loading, isApproved } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-pulse text-brand-400">Loading...</div></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (requireApproved && !isApproved) return <Navigate to="/pending" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/pending" element={<PrivateRoute><PendingApproval /></PrivateRoute>} />
      <Route path="/" element={<PrivateRoute requireApproved><Layout /></PrivateRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="tickets" element={<Tickets />} />
        <Route path="tickets/:id" element={<TicketDetail />} />
        <Route path="search" element={<Search />} />
        <Route path="users" element={<Users />} />
        <Route path="admin/pending" element={<PendingUsers />} />
        <Route path="settings" element={<Settings />} />
        <Route path="paychex" element={<Paychex />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function PendingApproval() {
  const { logout } = useAuth();
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4">
      <div className="bg-surface-light border border-slate-600 rounded-2xl p-8 max-w-md text-center">
        <h1 className="text-xl font-semibold text-white mb-2">Account Pending Approval</h1>
        <p className="text-slate-400 mb-6">You can create tickets once an administrator approves your account.</p>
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
