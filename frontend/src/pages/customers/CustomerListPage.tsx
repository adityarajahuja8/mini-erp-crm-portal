import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { customersApi } from '../../api/customers';
import { Customer } from '../../types';
import { Search, Plus, Eye, Edit2, Phone, Building } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const STATUS_BADGE: Record<string, string> = {
  active: 'badge-green',
  lead: 'badge-yellow',
  inactive: 'badge-slate',
};
const TYPE_BADGE: Record<string, string> = {
  wholesale: 'badge-blue',
  distributor: 'badge-red',
  retail: 'badge-green',
};

export function CustomerListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const canEdit = user?.role === 'admin' || user?.role === 'sales';

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: '15' };
      if (search) params.search = search;
      if (status) params.status = status;
      if (type) params.type = type;
      const res = await customersApi.list(params);
      setCustomers(res.data.data);
      setTotal(res.data.total);
      setTotalPages(res.data.totalPages);
    } finally {
      setLoading(false);
    }
  }, [page, search, status, type]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [search, status, type]);

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="card bg-white p-4 border-l-4 border-l-[#1b2430] flex items-center justify-between">
        <div>
          <h1 className="text-lg font-extrabold text-[#1b2430] font-headline uppercase tracking-wider">
            Customer Account Directory
          </h1>
          <p className="text-xs font-mono text-[#555f6b]">
            Total Registered Ledgers: <span className="font-bold text-[#1b2430]">{total}</span>
          </p>
        </div>
        {canEdit && (
          <Link to="/customers/new" className="btn-amber">
            <Plus size={14} /> Register Customer
          </Link>
        )}
      </div>

      {/* Filter Controls */}
      <div className="card bg-white p-3.5 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#75777c]" />
          <input
            className="input pl-9"
            placeholder="Filter by name, phone, business, email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="input w-36 font-mono text-xs" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">ALL STATUS</option>
          <option value="lead">LEAD</option>
          <option value="active">ACTIVE</option>
          <option value="inactive">INACTIVE</option>
        </select>
        <select className="input w-40 font-mono text-xs" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">ALL TYPES</option>
          <option value="retail">RETAIL</option>
          <option value="wholesale">WHOLESALE</option>
          <option value="distributor">DISTRIBUTOR</option>
        </select>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th className="th">CUSTOMER / BUSINESS NAME</th>
              <th className="th">CONTACT MOBILE</th>
              <th className="th">ACCOUNT TYPE</th>
              <th className="th">STATUS</th>
              <th className="th">NEXT FOLLOW-UP</th>
              <th className="th">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array(5).fill(0).map((_, i) => (
                <tr key={i} className="tr">
                  {Array(6).fill(0).map((_, j) => (
                    <td key={j} className="td"><div className="h-4 bg-[#eae8e3] rounded animate-pulse w-24" /></td>
                  ))}
                </tr>
              ))
            ) : customers.length === 0 ? (
              <tr>
                <td colSpan={6} className="td text-center py-10 font-mono text-xs text-[#75777c]">
                  No matching customer accounts found in ledger.
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.id} className="tr cursor-pointer" onClick={() => navigate(`/customers/${c.id}`)}>
                  <td className="td font-medium text-[#1b2430]">
                    <div className="font-bold">{c.name}</div>
                    {c.businessName && (
                      <div className="text-xs font-mono text-[#555f6b] flex items-center gap-1 mt-0.5">
                        <Building size={11} /> {c.businessName}
                      </div>
                    )}
                  </td>
                  <td className="td font-mono text-xs">
                    <span className="flex items-center gap-1">
                      <Phone size={12} className="text-[#75777c]" /> {c.mobile}
                    </span>
                  </td>
                  <td className="td"><span className={TYPE_BADGE[c.customerType]}>{c.customerType}</span></td>
                  <td className="td"><span className={STATUS_BADGE[c.status]}>{c.status}</span></td>
                  <td className="td font-mono text-xs text-[#555f6b]">
                    {c.followUpDate ? new Date(c.followUpDate).toLocaleDateString('en-IN') : '—'}
                  </td>
                  <td className="td">
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <Link to={`/customers/${c.id}`} className="btn-ghost p-1.5" title="View Detail"><Eye size={14} /></Link>
                      {canEdit && <Link to={`/customers/${c.id}/edit`} className="btn-ghost p-1.5" title="Edit"><Edit2 size={14} /></Link>}
                    </div>
                  </td>
                </tr>
              ))
            )}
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
    </div>
  );
}
