import { useState, useEffect, useCallback } from 'react';
import { activityLogsApi } from '../../api/activityLogs';
import { ActivityLog } from '../../types';
import { Search, Shield, Filter, Calendar, User, ArrowUpDown, Code, Eye, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ACTION_BADGE: Record<string, string> = {
  CREATE: 'badge-green',
  UPDATE: 'badge-yellow',
  DELETE: 'badge-red',
  CONFIRM: 'badge-green',
  CANCEL: 'badge-red',
  STOCK_IN: 'badge-blue',
  STOCK_OUT: 'badge-red',
  LOGIN: 'badge-slate',
};

const ROLE_BADGE: Record<string, string> = {
  admin: 'badge-red',
  sales: 'badge-blue',
  warehouse: 'badge-yellow',
  accounts: 'badge-green',
};

export function ActivityLogsPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [module, setModule] = useState('');
  const [action, setAction] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  // Metadata inspector modal
  const [activeMeta, setActiveMeta] = useState<{ title: string; json: any } | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: '20', sortOrder };
      if (search) params.search = search;
      if (role) params.role = role;
      if (module) params.module = module;
      if (action) params.action = action;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await activityLogsApi.list(params);
      const logList = Array.isArray(res.data.data) ? res.data.data : ((res.data.data as any)?.logs || []);
      setLogs(logList);
      setTotal(res.data.total);
      setTotalPages(res.data.totalPages);
    } finally {
      setLoading(false);
    }
  }, [page, search, role, module, action, startDate, endDate, sortOrder]);

  useEffect(() => { loadLogs(); }, [loadLogs]);
  useEffect(() => { setPage(1); }, [search, role, module, action, startDate, endDate, sortOrder]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="card bg-white p-4 border-l-4 border-l-[#1b2430] flex items-center justify-between">
        <div>
          <h1 className="text-lg font-extrabold text-[#1b2430] font-headline uppercase tracking-wider flex items-center gap-2">
            <Shield size={18} className="text-[#e8a33d]" /> System Activity & Security Audit Log
          </h1>
          <p className="text-xs font-mono text-[#555f6b]">
            Immutable Append-Only Audit Records · Total Logged Actions: <span className="font-bold text-[#1b2430]">{total}</span>
          </p>
        </div>
        <button onClick={loadLogs} className="btn-secondary text-xs font-mono">
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh Logs
        </button>
      </div>

      {/* Filter Controls */}
      <div className="card bg-white p-4 space-y-3 border border-[#c5c6cc]">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-56">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#75777c]" />
            <input
              className="input pl-9"
              placeholder="Search user, action, entity ID, description…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="input w-36 font-mono text-xs" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">ALL ROLES</option>
            <option value="admin">ADMIN</option>
            <option value="sales">SALES</option>
            <option value="warehouse">WAREHOUSE</option>
            <option value="accounts">ACCOUNTS</option>
          </select>
          <select className="input w-40 font-mono text-xs" value={module} onChange={(e) => setModule(e.target.value)}>
            <option value="">ALL MODULES</option>
            <option value="Customer">CUSTOMER</option>
            <option value="Inventory">INVENTORY</option>
            <option value="SalesChallan">SALES CHALLAN</option>
            <option value="UserManagement">USER MANAGEMENT</option>
            <option value="Auth">AUTHENTICATION</option>
          </select>
          <select className="input w-36 font-mono text-xs" value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">ALL ACTIONS</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
            <option value="CONFIRM">CONFIRM</option>
            <option value="CANCEL">CANCEL</option>
            <option value="STOCK_IN">STOCK IN</option>
            <option value="STOCK_OUT">STOCK OUT</option>
            <option value="LOGIN">LOGIN</option>
          </select>
        </div>

        {/* Second Filter Row: Date Range & Order */}
        <div className="flex flex-wrap gap-3 items-center pt-2 border-t border-[#e4e2dd] text-xs font-mono">
          <div className="flex items-center gap-2">
            <Calendar size={13} className="text-[#555f6b]" />
            <span className="font-bold text-[#555f6b]">Date Range:</span>
            <input type="date" className="input w-36 py-1 text-xs" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <span className="text-[#75777c]">to</span>
            <input type="date" className="input w-36 py-1 text-xs" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>

          <div className="ml-auto flex items-center gap-2">
            <ArrowUpDown size={13} className="text-[#555f6b]" />
            <button
              onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
              className="btn-ghost py-1 px-2.5 text-xs font-mono border border-[#a8a69f]"
            >
              Order: {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th className="th">TIMESTAMP</th>
              <th className="th">PERFORMED BY</th>
              <th className="th">ROLE</th>
              <th className="th">ACTION</th>
              <th className="th">MODULE / ENTITY</th>
              <th className="th">ACTIVITY DESCRIPTION</th>
              <th className="th">META</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array(6).fill(0).map((_, i) => (
                <tr key={i} className="tr">
                  {Array(7).fill(0).map((_, j) => (
                    <td key={j} className="td"><div className="h-4 bg-[#eae8e3] rounded animate-pulse w-20" /></td>
                  ))}
                </tr>
              ))
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={7} className="td text-center py-10 font-mono text-xs text-[#75777c]">
                  No activity audit logs match criteria.
                </td>
              </tr>
            ) : logs.map((log) => (
              <tr key={log.id} className="tr">
                <td className="td font-mono text-xs text-[#555f6b] whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString('en-IN', {
                    month: 'short', day: '2-digit', year: 'numeric',
                    hour: '2-digit', minute: '2-digit', second: '2-digit',
                  })}
                </td>
                <td className="td font-bold text-[#1b2430] flex items-center gap-1.5">
                  <User size={13} className="text-[#75777c]" /> {log.userName}
                </td>
                <td className="td"><span className={ROLE_BADGE[log.userRole]}>{log.userRole}</span></td>
                <td className="td"><span className={ACTION_BADGE[log.action] || 'badge-slate'}>{log.action}</span></td>
                <td className="td font-mono text-xs">
                  <span className="font-bold text-[#1b2430]">{log.module}</span>
                  {log.entityId && (
                    <div className="text-[10px] text-[#75777c] truncate max-w-28 font-mono">
                      ID: {log.entityId.slice(0, 8)}…
                    </div>
                  )}
                </td>
                <td className="td font-sans text-xs text-[#1b1c19] font-medium">{log.description}</td>
                <td className="td">
                  {log.metadata ? (
                    <button
                      onClick={() => setActiveMeta({ title: `${log.action} - ${log.module}`, json: log.metadata })}
                      className="btn-ghost p-1 text-[#1b2430]"
                      title="Inspect Metadata Payload"
                    >
                      <Code size={14} />
                    </button>
                  ) : (
                    <span className="text-[#c5c6cc] text-xs font-mono">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#f5f3ee] border-t border-[#c5c6cc]">
            <p className="text-xs font-mono text-[#555f6b]">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
              <button className="btn-secondary py-1 px-3 text-xs font-mono" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <button className="btn-secondary py-1 px-3 text-xs font-mono" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Metadata Inspector Modal */}
      {activeMeta && (
        <div className="fixed inset-0 bg-[#050e1a]/60 flex items-center justify-center p-4 z-50">
          <div className="card bg-white max-w-lg w-full p-5 space-y-3 shadow-xl border border-[#1b2430]">
            <div className="flex items-center justify-between border-b border-[#e4e2dd] pb-2">
              <h2 className="text-xs font-mono font-bold text-[#1b2430] uppercase flex items-center gap-1.5">
                <Code size={14} className="text-[#e8a33d]" /> Metadata Payload: {activeMeta.title}
              </h2>
              <button onClick={() => setActiveMeta(null)} className="btn-ghost text-xs py-0.5">✕</button>
            </div>
            <pre className="bg-[#1b2430] text-[#e8a33d] p-3 rounded-sm text-xs font-mono overflow-x-auto max-h-72">
              {JSON.stringify(activeMeta.json, null, 2)}
            </pre>
            <div className="flex justify-end">
              <button onClick={() => setActiveMeta(null)} className="btn-secondary text-xs">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
