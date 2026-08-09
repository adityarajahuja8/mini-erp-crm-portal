import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { challansApi } from '../../api/challans';
import { Challan } from '../../types';
import { Plus, Eye, CheckCircle, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const STATUS_BADGE: Record<string, string> = {
  draft: 'badge-yellow',
  confirmed: 'badge-green',
  cancelled: 'badge-slate',
};

export function ChallanListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const canCreate = user?.role === 'admin' || user?.role === 'sales';

  const [challans, setChallans] = useState<Challan[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: '15' };
      if (status) params.status = status;
      const res = await challansApi.list(params);
      setChallans(res.data.data);
      setTotal(res.data.total);
      setTotalPages(res.data.totalPages);
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [status]);

  const handleConfirm = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await challansApi.confirm(id);
      toast.success('Sales Challan Confirmed & Dispatched!');
      load();
    } catch (err: any) {
      if (err.response?.status === 409) {
        const shortfalls = err.response.data.shortfalls;
        toast.error(`Stock Shortfall Error: ${shortfalls.map((s: any) => `${s.name} (Need ${s.required}, Stock ${s.available})`).join(', ')}`, { duration: 6000 });
      }
    }
  };

  const handleCancel = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Cancel this sales challan? If confirmed, stock will be restored.')) return;
    try {
      await challansApi.cancel(id);
      toast.success('Challan cancelled');
      load();
    } catch {}
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="card bg-white p-4 border-l-4 border-l-[#1b2430] flex items-center justify-between">
        <div>
          <h1 className="text-lg font-extrabold text-[#1b2430] font-headline uppercase tracking-wider">
            Sales Challans & Manifests
          </h1>
          <p className="text-xs font-mono text-[#555f6b]">
            Total Issued Delivery Challans: <span className="font-bold text-[#1b2430]">{total}</span>
          </p>
        </div>
        {canCreate && <Link to="/challans/new" className="btn-amber"><Plus size={14} /> New Sales Challan</Link>}
      </div>

      {/* Filter */}
      <div className="card bg-white p-3.5 flex gap-3">
        <select className="input w-44 font-mono text-xs" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">ALL STATUSES</option>
          <option value="draft">DRAFT</option>
          <option value="confirmed">CONFIRMED</option>
          <option value="cancelled">CANCELLED</option>
        </select>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th className="th">CHALLAN NUMBER</th>
              <th className="th">CUSTOMER / BUSINESS</th>
              <th className="th">LINE ITEMS</th>
              <th className="th">TOTAL QTY</th>
              <th className="th">TOTAL AMOUNT</th>
              <th className="th">MANIFEST STATUS</th>
              <th className="th">ISSUE DATE</th>
              <th className="th">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array(5).fill(0).map((_, i) => (
                <tr key={i} className="tr">{Array(8).fill(0).map((_, j) => <td key={j} className="td"><div className="h-4 bg-[#eae8e3] rounded animate-pulse w-16" /></td>)}</tr>
              ))
            ) : challans.length === 0 ? (
              <tr><td colSpan={8} className="td text-center py-10 font-mono text-xs text-[#75777c]">
                No sales challans recorded in ledger.
              </td></tr>
            ) : challans.map((c) => (
              <tr key={c.id} className="tr cursor-pointer" onClick={() => navigate(`/challans/${c.id}`)}>
                <td className="td font-mono font-bold text-xs"><code className="bg-[#eae8e3] px-1.5 py-0.5 rounded text-[#1b2430]">{c.challanNumber}</code></td>
                <td className="td font-bold text-[#1b2430]">{c.customerNameSnapshot}</td>
                <td className="td font-mono text-xs text-[#555f6b]">{(c as any)._count?.items ?? '—'} items</td>
                <td className="td font-mono font-bold">{c.totalQuantity}</td>
                <td className="td font-mono font-bold text-[#1b2430]">₹{Number(c.totalAmount).toLocaleString('en-IN')}</td>
                <td className="td"><span className={STATUS_BADGE[c.status]}>{c.status}</span></td>
                <td className="td font-mono text-xs text-[#555f6b]">{new Date(c.createdAt).toLocaleDateString('en-IN')}</td>
                <td className="td">
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <Link to={`/challans/${c.id}`} className="btn-ghost p-1.5"><Eye size={14} /></Link>
                    {canCreate && c.status === 'draft' && (
                      <>
                        <button onClick={(e) => handleConfirm(c.id, e)} className="btn-ghost p-1.5 text-[#1e6b37]" title="Confirm Dispatch"><CheckCircle size={14} /></button>
                        <button onClick={(e) => handleCancel(c.id, e)} className="btn-ghost p-1.5 text-[#ba1a1a]" title="Cancel"><XCircle size={14} /></button>
                      </>
                    )}
                    {canCreate && c.status === 'confirmed' && (
                      <button onClick={(e) => handleCancel(c.id, e)} className="btn-ghost p-1.5 text-[#ba1a1a]" title="Cancel & Restore Stock"><XCircle size={14} /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
