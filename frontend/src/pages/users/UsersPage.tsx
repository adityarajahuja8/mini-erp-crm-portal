import { useEffect, useState } from 'react';
import api from '../../api/client';
import { User } from '../../types';
import { Users, ToggleLeft, ToggleRight, ShieldCheck, Mail, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';

const ROLE_BADGE: Record<string, string> = {
  admin: 'badge-red', sales: 'badge-blue', warehouse: 'badge-yellow', accounts: 'badge-green',
};

export function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleActive = async (user: User) => {
    try {
      await api.put(`/users/${user.id}`, { isActive: !user.isActive });
      toast.success(`User ${user.isActive ? 'deactivated' : 'activated'}`);
      await load();
    } catch {}
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="card bg-white p-4 border-l-4 border-l-[#1b2430] flex items-center justify-between">
        <div>
          <h1 className="text-lg font-extrabold text-[#1b2430] font-headline uppercase tracking-wider flex items-center gap-2">
            <Users size={18} /> User Access Directory
          </h1>
          <p className="text-xs font-mono text-[#555f6b]">
            Admin Privileged View — System Accounts & Authorization Control
          </p>
        </div>
        <span className="badge-red hidden sm:inline-flex">
          <ShieldCheck size={13} className="mr-1 inline" /> ADMIN ONLY
        </span>
      </div>

      {/* User Table */}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th className="th">USER NAME</th>
              <th className="th">EMAIL ADDRESS</th>
              <th className="th">ASSIGNED ROLE</th>
              <th className="th">ACCOUNT STATUS</th>
              <th className="th">CREATION DATE</th>
              <th className="th">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array(4).fill(0).map((_, i) => (
                <tr key={i} className="tr">
                  {Array(6).fill(0).map((_, j) => (
                    <td key={j} className="td"><div className="h-4 bg-[#eae8e3] rounded animate-pulse w-24" /></td>
                  ))}
                </tr>
              ))
            ) : users.map((u) => (
              <tr key={u.id} className="tr">
                <td className="td font-bold text-[#1b2430]">{u.name}</td>
                <td className="td font-mono text-xs text-[#555f6b]">
                  <span className="flex items-center gap-1"><Mail size={12} className="text-[#75777c]" /> {u.email}</span>
                </td>
                <td className="td"><span className={ROLE_BADGE[u.role]}>{u.role}</span></td>
                <td className="td">
                  <span className={u.isActive ? 'badge-green' : 'badge-slate'}>{u.isActive ? 'Active' : 'Inactive'}</span>
                </td>
                <td className="td font-mono text-xs text-[#555f6b]">
                  <span className="flex items-center gap-1"><Calendar size={12} className="text-[#75777c]" /> {u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN') : '—'}</span>
                </td>
                <td className="td">
                  <button
                    onClick={() => toggleActive(u)}
                    className={`btn-ghost p-1.5 ${u.isActive ? 'text-[#bc7e17]' : 'text-[#1e6b37]'}`}
                    title={u.isActive ? 'Deactivate User' : 'Activate User'}
                  >
                    {u.isActive ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
