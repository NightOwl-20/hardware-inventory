import { useState, useMemo } from 'react';
import { makeApi } from './api';
import Login from './pages/Login';
import AdminApp from './pages/admin/AdminApp';
import StaffApp from './pages/staff/StaffApp';

export default function App() {
  const [session, setSessionState] = useState(() => {
    try { return JSON.parse(localStorage.getItem('session')); } catch { return null; }
  });

  const setSession = (s) => {
    if (s) localStorage.setItem('session', JSON.stringify(s));
    else localStorage.removeItem('session');
    setSessionState(s);
  };

  const onLogout = () => {
    if (window.confirm('Are you sure you want to log out?')) setSession(null);
  };

  const api = useMemo(() => makeApi(session?.token), [session?.token]);

  if (!session) return <Login onLogin={setSession} />;

  const Shell = session.role === 'admin' ? AdminApp : StaffApp;
  return <Shell session={session} api={api} onLogout={onLogout} setSession={setSession} />;
}