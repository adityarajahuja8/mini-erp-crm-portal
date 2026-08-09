import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { NotificationBell } from './NotificationBell';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Clock, Server } from 'lucide-react';

export function Layout() {
  const { user } = useAuth();
  const todayStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="flex min-h-screen bg-[#f7f5f0] text-[#1b1c19] font-sans">
      <Sidebar />

      <div className="flex-1 ml-64 flex flex-col min-w-0">
        {/* Top Operational Status Bar */}
        <header className="h-12 bg-white border-b border-[#c5c6cc] px-6 flex items-center justify-between z-20">
          <div className="flex items-center gap-4 text-xs font-mono text-[#555f6b]">
            <span className="flex items-center gap-1.5 font-bold text-[#1b2430]">
              <Server size={14} className="text-[#e8a33d]" /> VYAPAR SYSTEM ONLINE
            </span>
            <span className="text-[#c5c6cc]">|</span>
            <span className="flex items-center gap-1">
              <Clock size={13} /> {todayStr}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />
            <span className="text-[#c5c6cc]">|</span>
            <span className="text-xs font-mono text-[#555f6b]">
              Logged in as <strong className="text-[#1b2430] uppercase font-bold">{user?.name}</strong>
            </span>
            <span className="badge-blue text-[10px]">
              <ShieldCheck size={12} className="mr-1 inline" />
              {user?.role}
            </span>
          </div>
        </header>

        {/* Main Content Body */}
        <main className="flex-1 p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
