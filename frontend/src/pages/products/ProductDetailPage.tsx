import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { productsApi } from '../../api/products';
import { Product, StockMovement } from '../../types';
import { ArrowLeft, Plus, Edit2, AlertTriangle, Package, Tag, MapPin, DollarSign, Calendar } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const canEdit = user?.role === 'admin' || user?.role === 'warehouse';

  const [product, setProduct] = useState<Product | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [mvForm, setMvForm] = useState({ quantityChanged: '1', movementType: 'in' as 'in' | 'out', reason: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [pRes, mRes] = await Promise.all([
        productsApi.get(id!),
        productsApi.getMovements(id!, { limit: '20' }),
      ]);
      setProduct(pRes.data.data);
      setMovements(mRes.data.data);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const addMovement = async () => {
    setSaving(true);
    try {
      await productsApi.addMovement(id!, {
        quantityChanged: parseInt(mvForm.quantityChanged, 10),
        movementType: mvForm.movementType,
        reason: mvForm.reason,
      });
      toast.success('Stock movement recorded!');
      setShowForm(false);
      setMvForm({ quantityChanged: '1', movementType: 'in', reason: '' });
      await load();
    } catch (err: any) {
      if (err.response?.status === 409) toast.error(err.response.data.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="card p-6 animate-pulse h-48 bg-[#eae8e3]" />;
  if (!product) return <div className="text-[#555f6b] font-mono text-center mt-20">Product not found in inventory.</div>;

  const isLow = product.currentStock <= product.minStockAlert;

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between card bg-white border-l-4 border-l-[#1b2430]">
        <div className="flex items-center gap-3">
          <Link to="/products" className="btn-secondary py-1 px-2.5 text-xs font-mono"><ArrowLeft size={14} /> Back</Link>
          <div>
            <h1 className="text-xl font-extrabold text-[#1b2430] font-headline uppercase">{product.name}</h1>
            <code className="text-xs bg-[#eae8e3] px-2 py-0.5 rounded text-[#1b2430] font-mono font-bold">{product.sku}</code>
          </div>
        </div>
        {canEdit && <Link to={`/products/${id}/edit`} className="btn-amber"><Edit2 size={14} /> Edit Product</Link>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Info */}
          <div className="card bg-white p-5">
            <h2 className="text-xs font-mono font-bold text-[#1b2430] uppercase tracking-wider mb-4 border-b border-[#e4e2dd] pb-2">
              Product Specification Ledger
            </h2>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              {[
                ['Category', product.category, Tag],
                ['Bin Location', product.location, MapPin],
                ['Unit Price', `₹${Number(product.unitPrice).toLocaleString('en-IN')}`, DollarSign],
                ['Min Stock Alert', String(product.minStockAlert), Package],
              ].map(([k, v, Icon]: any) => (
                <div key={k} className="bg-[#f5f3ee] p-3 rounded-sm border border-[#e4e2dd]">
                  <dt className="text-[11px] font-mono font-bold text-[#555f6b] uppercase flex items-center gap-1">
                    <Icon size={12} /> {k}
                  </dt>
                  <dd className="text-sm font-bold text-[#1b2430] mt-1 font-mono">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Stock movements */}
          <div className="card bg-white p-5">
            <div className="flex items-center justify-between mb-4 border-b border-[#e4e2dd] pb-2">
              <h2 className="text-xs font-mono font-bold text-[#1b2430] uppercase tracking-wider">Stock Movement Ledger</h2>
              {canEdit && (
                <button onClick={() => setShowForm(!showForm)} className="btn-amber py-1 px-3 text-xs font-mono">
                  <Plus size={12} /> Record Movement
                </button>
              )}
            </div>

            {showForm && (
              <div className="mb-4 p-4 bg-[#f5f3ee] border border-[#a8a69f] rounded-sm space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="label text-xs">Movement Type</label>
                    <select className="input font-mono text-xs" value={mvForm.movementType} onChange={(e) => setMvForm(f => ({ ...f, movementType: e.target.value as 'in' | 'out' }))}>
                      <option value="in">IN (+)</option>
                      <option value="out">OUT (-)</option>
                    </select>
                  </div>
                  <div>
                    <label className="label text-xs">Quantity</label>
                    <input className="input font-mono" type="number" min="1" value={mvForm.quantityChanged} onChange={(e) => setMvForm(f => ({ ...f, quantityChanged: e.target.value }))} />
                  </div>
                  <div>
                    <label className="label text-xs">Reason / Ref</label>
                    <input className="input" value={mvForm.reason} onChange={(e) => setMvForm(f => ({ ...f, reason: e.target.value }))} placeholder="purchase, adjustment…" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={addMovement} disabled={saving || !mvForm.reason} className="btn-primary text-xs">Save</button>
                  <button onClick={() => setShowForm(false)} className="btn-secondary text-xs">Cancel</button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {movements.length === 0 ? (
                <p className="text-xs font-mono text-[#75777c]">No movements recorded yet.</p>
              ) : movements.map((m) => (
                <div key={m.id} className="flex items-center justify-between py-2 border-b border-[#e4e2dd] last:border-0">
                  <div className="flex items-center gap-3">
                    <span className={m.movementType === 'in' ? 'badge-green' : 'badge-red'}>{m.movementType}</span>
                    <div>
                      <p className="text-xs font-bold text-[#1b2430]">{m.reason}</p>
                      <p className="text-[11px] font-mono text-[#555f6b]">{m.creator?.name} · {new Date(m.createdAt).toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                  <span className={`font-mono font-bold ${m.movementType === 'in' ? 'text-[#1e6b37]' : 'text-[#ba1a1a]'}`}>
                    {m.movementType === 'in' ? '+' : '-'}{m.quantityChanged}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Stock level sidebar */}
        <div className="space-y-4">
          <div className={`card p-5 bg-white ${isLow ? 'border-[#ba1a1a] bg-[#ffdad6]/30' : 'border-[#1b2430]'}`}>
            {isLow && <AlertTriangle size={18} className="text-[#ba1a1a] mb-2" />}
            <p className="text-xs font-mono font-bold text-[#555f6b] uppercase mb-1">Current Stock Level</p>
            <p className={`text-4xl font-extrabold font-mono ${isLow ? 'text-[#ba1a1a]' : 'text-[#1e6b37]'}`}>{product.currentStock}</p>
            <p className="text-xs font-mono text-[#555f6b] mt-1 font-bold">Min alert threshold: {product.minStockAlert}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
