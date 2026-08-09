import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Users, Package, FileText,
  UserCircle, LogOut, Truck, Building2, Box, ShieldAlert
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Operations Overview', icon: LayoutDashboard, roles: ['admin', 'sales', 'warehouse', 'accounts'] },
  { to: '/customers', label: 'Customer Directory', icon: Users, roles: ['admin', 'sales', 'accounts', 'warehouse'] },
  { to: '/products', label: 'Warehouse & Stock', icon: Package, roles: ['admin', 'sales', 'warehouse', 'accounts'] },
  { to: '/challans', label: 'Sales Challans', icon: FileText, roles: ['admin', 'sales', 'warehouse', 'accounts'] },
  { to: '/vendors', label: 'Vendors & Procurement', icon: Building2, roles: ['admin', 'warehouse', 'accounts'] },
  { to: '/activity-logs', label: 'Activity Audit Log', icon: ShieldAlert, roles: ['admin'] },
  { to: '/users', label: 'User Directory', icon: UserCircle, roles: ['admin'] },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleBadge: Record<string, string> = {
    admin: 'badge-red',
    sales: 'badge-blue',
    warehouse: 'badge-yellow',
    accounts: 'badge-green',
  };

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-[#1b2430] border-r border-[#2d3848] flex flex-col z-30 shadow-md">
      {/* Brand Header */}
      <div className="p-4 border-b border-[#2d3848] bg-[#050e1a]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-sm bg-[#e8a33d] flex items-center justify-center text-[#1b2430] font-bold shadow">
            <Box size={20} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-white tracking-wider font-headline uppercase leading-none">
              Vyapar Suite
            </h1>
            <p className="text-[10px] font-mono text-[#828b9a] tracking-widest uppercase mt-1">
              Operations & ERP Portal
            </p>
          </div>
        </div>
      </div>

      {/* Nav Section Header */}
      <div className="px-4 pt-4 pb-1">
        <p className="text-[10px] font-mono font-bold text-[#828b9a] uppercase tracking-widest">
          Main Navigation
        </p>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-2 py-1 space-y-1 overflow-y-auto">
        {navItems
          .filter((item) => user && (user.role === 'admin' || item.roles.includes(user.role)))
          .map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-sm text-xs font-semibold tracking-wide transition-all ${
                  isActive
                    ? 'bg-[#253040] text-white border-l-4 border-[#e8a33d]'
                    : 'text-[#9ca3af] hover:text-white hover:bg-[#253040]/50'
                }`
              }
            >
              <Icon size={16} className="flex-shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
      </nav>

      {/* User Info footer */}
      <div className="p-3 border-t border-[#2d3848] bg-[#0d1520]">
        <div className="flex items-center gap-3 mb-2.5">
          <div className="w-8 h-8 rounded-sm bg-[#e8a33d] flex items-center justify-center text-xs font-extrabold text-[#1b2430] font-mono">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-white truncate font-sans">{user?.name}</p>
            <span className={`${roleBadge[user?.role ?? 'accounts']} text-[10px]`}>{user?.role}</span>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-1.5 bg-[#1b2430] hover:bg-[#253040] text-[#9ca3af] hover:text-white border border-[#2d3848] rounded-sm text-xs font-mono font-bold uppercase transition"
        >
          <LogOut size={13} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
