import React, { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { Activity, CalendarDays, ChevronRight, LayoutDashboard, LogOut, Pill } from 'lucide-react';
import Login from './pages/Login';
import Register from './pages/Register';
import Tracker from './pages/Tracker';
import { demoMode, loadTracker } from './services/tracker';
import './App.css';

const links = [
  { to: '/dashboard', label: 'Overview', Icon: LayoutDashboard },
  { to: '/medications', label: 'Medications', Icon: Pill },
  { to: '/analytics', label: 'Adherence', Icon: Activity }
];

function readUser() {
  try {
    return localStorage.getItem('token') ? JSON.parse(localStorage.getItem('user')) : null;
  } catch {
    return null;
  }
}

function Shell({ user, onLogout }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try {
      setData(await loadTracker());
      setError('');
    } catch (err) {
      setError('MedTrack could not load your records. Try again or sign in again if your session expired.');
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return <div className="app-shell">
    <a className="skip-link" href="#content">Skip to content</a>
    <aside className="sidebar">
      <NavLink to="/dashboard" className="brand">
        <span className="brand-icon"><Pill size={21} /></span><span>MedTrack<small>Medication tracker</small></span>
      </NavLink>
      <nav aria-label="Main navigation">
        {links.map(({ to, label, Icon }) => <NavLink key={to} to={to}>
          <Icon size={19} /><span>{label}</span><ChevronRight size={15} className="nav-arrow" />
        </NavLink>)}
      </nav>
      <div className="profile">
        <span className="avatar">{demoMode ? 'D' : user.username.slice(0, 1).toUpperCase()}</span>
        <span><strong>{demoMode ? 'Demo workspace' : user.username}</strong><small>{demoMode ? 'Sample data' : 'Personal workspace'}</small></span>
        {!demoMode && <button className="icon-button" title="Sign out" aria-label="Sign out" onClick={onLogout}><LogOut size={18} /></button>}
      </div>
    </aside>
    <main id="content" className="workspace">
      <header className="topbar"><span>My workspace</span><span><CalendarDays size={16} />{new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date())}</span></header>
      <div className="content">
        {demoMode && <p className="demo-note">Demo mode <span>·</span> Sample data and edits stay in this browser. Use fictional records here.</p>}
        {error && <div role="alert" className="notice">{error} <button className="quiet-button" onClick={refresh}>Retry</button></div>}
        {!data && !error && <p role="status">Loading your workspace…</p>}
        {data && <Tracker data={data} refresh={refresh} />}
      </div>
    </main>
  </div>;
}

export default function App() {
  const [user, setUser] = useState(readUser);

  function signIn(token, userData) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  }

  function signOut() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }

  return <BrowserRouter>
    {demoMode || user ? <Shell user={user} onLogout={signOut} /> :
      <Routes>
        <Route path="/login" element={<Login onLogin={signIn} />} />
        <Route path="/register" element={<Register onLogin={signIn} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>}
  </BrowserRouter>;
}
