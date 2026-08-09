import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { challansApi } from '../../api/challans';
import { Challan } from '../../types';
import { ArrowLeft, CheckCircle, XCircle, FileText, User, Calendar, Phone, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const STATUS_BADGE: Record<string, string> = {
  draft: 'badge-yellow', confirmed: 'badge-green', cancelled: 'badge-slate',
};

export function ChallanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const canAct = user?.role === 'admin' || user?.role === 'sales';
  const [challan, setChallan] = useState<Challan | null>(null);
  const [loading, setLoading] = useState(true);
  const [actioning, setActioning] = useState(false);
  const [shortfalls, setShortfalls] = useState<any[]>([]);

  const load = async () => {
    try {
      const res = await challansApi.get(id!);
      setChallan(res.data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleConfirm = async () => {
    setActioning(true);
    setShortfalls([]);
    try {
      await challansApi.confirm(id!);
      toast.success('Sales Challan Confirmed & Dispatched!');
      await load();
    } catch (err: any) {
      if (err.response?.status === 409) {
        setShortfalls(err.response.data.shortfalls);
        toast.error('Insufficient stock for one or more items');
      }
    } finally {
      setActioning(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Cancel this sales challan? Restores inventory.')) return;
    setActioning(true);
    try {
      await challansApi.cancel(id!);
      toast.success('Challan cancelled');
      await load();
    } finally {
      setActioning(false);
    }
  };

  if (loading) return <div className="card p-6 animate-pulse h-64 bg-[#eae8e3]" />;
  if (!challan) return <div className="text-[#555f6b] font-mono text-center mt-20">Challan not found in ledger.</div>;

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between card bg-white border-l-4 border-l-[#1b2430]">
        <div className="flex items-center gap-3">
          <Link to="/challans" className="btn-secondary py-1 px-2.5 text-xs font-mono"><ArrowLeft size={14} /> Back</Link>
          <div>
            <h1 className="text-xl font-extrabold text-[#1b2430] font-mono uppercase">{challan.challanNumber}</h1>
            <span className={`${STATUS_BADGE[challan.status]} text-xs mt-1`}>{challan.status}</span>
          </div>
        </div>
        {canAct && (
          <div className="flex gap-2">
            {challan.status === 'draft' && (
              <>
                <button onClick={handleConfirm} disabled={actioning} className="btn-success">
                  <CheckCircle size={14} /> Confirm Dispatch
                </button>
                <button onClick={handleCancel} disabled={actioning} className="btn-danger">
                  <XCircle size={14} /> Cancel Manifest
                </button>
              </>
            )}
            {challan.status === 'confirmed' && (
              <button onClick={handleCancel} disabled={actioning} className="btn-danger">
                <XCircle size={14} /> Cancel & Restore Stock
              </button>
            )}
          </div>
        )}
      </div>

      {/* Stock shortfall warning */}
      {shortfalls.length > 0 && (
        <div className="card p-4 border-[#ba1a1a] bg-[#ffdad6]/40">
          <p className="text-xs font-mono font-bold text-[#ba1a1a] mb-2 uppercase flex items-center gap-1">
            <AlertTriangle size={14} /> Critical Stock Shortfalls — Confirmation Prevented
          </p>
          <div className="space-y-1">
            {shortfalls.map((s) => (
              <p key={s.productId} className="text-xs font-mono text-[#93000a] font-bold">
                • {s.name}: Required {s.required}, Available Stock {s.available} (Shortfall: {s.required - s.available})
              </p>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Items table */}
          <div className="table-wrap">
            <div className="px-4 py-3 bg-[#eae8e3] border-b border-[#c5c6cc]">
              <h2 className="text-xs font-mono font-bold text-[#1b2430] uppercase tracking-wider">Line Items Manifest</h2>
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th className="th">ITEM NAME</th>
                  <th className="th">SKU CODE</th>
                  <th className="th">UNIT PRICE</th>
                  <th className="th">QTY</th>
                  <th className="th">SUBTOTAL</th>
                </tr>
              </thead>
              <tbody>
                {challan.items?.map((item) => (
                  <tr key={item.id} className="tr">
                    <td className="td font-bold text-[#1b2430]">{item.productNameSnapshot}</td>
                    <td className="td font-mono font-bold text-xs"><code className="bg-[#eae8e3] px-1.5 py-0.5 rounded text-[#1b2430]">{item.productSkuSnapshot}</code></td>
                    <td className="td font-mono">₹{Number(item.unitPriceSnapshot).toLocaleString('en-IN')}</td>
                    <td className="td font-mono font-bold">{item.quantity}</td>
                    <td className="td font-mono font-bold text-[#1b2430]">₹{(item.quantity * Number(item.unitPriceSnapshot)).toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-[#1b2430] bg-[#f5f3ee]">
                <tr>
                  <td colSpan={3} className="td text-right font-mono font-bold text-[#1b2430] uppercase">Manifest Totals:</td>
                  <td className="td font-mono font-bold text-[#1b2430]">{challan.totalQuantity}</td>
                  <td className="td font-mono font-bold text-[#1b2430] text-base">₹{Number(challan.totalAmount).toLocaleString('en-IN')}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {challan.notes && (
            <div className="card bg-white p-5">
              <p className="text-xs font-mono font-bold text-[#555f6b] uppercase mb-1">Operational Notes</p>
              <p className="text-sm text-[#1b2430] bg-[#f5f3ee] p-3 rounded-sm border border-[#e4e2dd]">{challan.notes}</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="card bg-white p-4 space-y-3">
            <div>
              <p className="text-xs font-mono font-bold text-[#555f6b] uppercase">Customer Account</p>
              <p className="text-sm font-bold text-[#1b2430] font-sans">{challan.customerNameSnapshot}</p>
              <p className="text-xs font-mono text-[#555f6b] flex items-center gap-1 mt-0.5"><Phone size={11} /> {challan.customer?.mobile}</p>
            </div>
            <div className="border-t border-[#e4e2dd] pt-2">
              <p className="text-xs font-mono font-bold text-[#555f6b] uppercase">Created By</p>
              <p className="text-sm font-bold text-[#1b2430] flex items-center gap-1"><User size={12} /> {challan.creator?.name}</p>
              <p className="text-xs font-mono text-[#555f6b] flex items-center gap-1 mt-0.5"><Calendar size={11} /> {new Date(challan.createdAt).toLocaleString('en-IN')}</p>
            </div>
            {challan.confirmedAt && (
              <div className="border-t border-[#e4e2dd] pt-2">
                <p className="text-xs font-mono font-bold text-[#1e6b37] uppercase">Confirmed At</p>
                <p className="text-xs font-mono font-bold text-[#1e6b37]">{new Date(challan.confirmedAt).toLocaleString('en-IN')}</p>
              </div>
            )}
            {challan.cancelledAt && (
              <div className="border-t border-[#e4e2dd] pt-2">
                <p className="text-xs font-mono font-bold text-[#ba1a1a] uppercase">Cancelled At</p>
                <p className="text-xs font-mono font-bold text-[#ba1a1a]">{new Date(challan.cancelledAt).toLocaleString('en-IN')}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
