import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { challansApi } from '../../api/challans';
import { customersApi } from '../../api/customers';
import { productsApi } from '../../api/products';
import { Customer, Product } from '../../types';
import { ArrowLeft, Plus, Trash2, Send, FileText, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';

interface CartItem {
  productId: string;
  name: string;
  sku: string;
  unitPrice: number;
  maxStock: number;
  quantity: number;
}

export function ChallanCreatePage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [notes, setNotes] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveDraft, setSaveDraft] = useState(false);
  const [shortfalls, setShortfalls] = useState<Array<{ name: string; available: number; required: number }>>([]);

  useEffect(() => {
    Promise.all([
      customersApi.list({ limit: '200', status: 'active' }),
      productsApi.list({ limit: '200' }),
    ]).then(([cr, pr]) => {
      setCustomers(cr.data.data);
      setProducts(pr.data.data);
    });
  }, []);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) return prev.map((i) => i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, {
        productId: product.id,
        name: product.name,
        sku: product.sku,
        unitPrice: Number(product.unitPrice),
        maxStock: product.currentStock,
        quantity: 1,
      }];
    });
    setProductSearch('');
  };

  const updateQty = (productId: string, qty: number) => {
    if (qty < 1) return;
    setCart((prev) => prev.map((i) => i.productId === productId ? { ...i, quantity: qty } : i));
  };

  const removeItem = (productId: string) => setCart((prev) => prev.filter((i) => i.productId !== productId));

  const totalQty = cart.reduce((s, i) => s + i.quantity, 0);
  const totalAmt = cart.reduce((s, i) => s + i.quantity * i.unitPrice, 0);

  const filtered = products.filter((p) =>
    !cart.find((c) => c.productId === p.id) &&
    (productSearch
      ? p.name.toLowerCase().includes(productSearch.toLowerCase()) || p.sku.toLowerCase().includes(productSearch.toLowerCase())
      : true)
  ).slice(0, 8);

  const submit = async (confirm: boolean) => {
    if (!customerId) { toast.error('Select a customer'); return; }
    if (cart.length === 0) { toast.error('Add at least one product'); return; }
    setShortfalls([]);
    if (confirm) setSaving(true); else setSaveDraft(true);
    try {
      const challan = await challansApi.create({
        customerId,
        notes,
        items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      });
      const challanId = challan.data.data.id;

      if (confirm) {
        try {
          await challansApi.confirm(challanId);
          toast.success('Challan created and confirmed!');
        } catch (err: any) {
          if (err.response?.status === 409) {
            setShortfalls(err.response.data.shortfalls);
            toast.error('Insufficient stock — challan saved as draft');
            navigate(`/challans/${challanId}`);
            return;
          }
          throw err;
        }
      } else {
        toast.success('Challan saved as draft!');
      }
      navigate('/challans');
    } finally {
      setSaving(false);
      setSaveDraft(false);
    }
  };

  return (
    <div className="max-w-5xl space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="btn-secondary py-1 px-2.5 text-xs font-mono"><ArrowLeft size={14} /> Back</button>
        <h1 className="text-lg font-extrabold text-[#1b2430] font-headline uppercase">Create Sales Delivery Challan</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Customer + Product picker */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card bg-white p-5 border border-[#c5c6cc]">
            <label className="label">Select Customer Account *</label>
            <select className="input font-medium text-xs" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Choose customer account…</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}{c.businessName ? ` — ${c.businessName}` : ''}</option>
              ))}
            </select>
          </div>

          <div className="card bg-white p-5 border border-[#c5c6cc]">
            <h2 className="text-xs font-mono font-bold text-[#1b2430] uppercase tracking-wider mb-3 border-b border-[#e4e2dd] pb-2 flex items-center gap-1">
              <ShoppingBag size={14} className="text-[#e8a33d]" /> Add Items to Manifest
            </h2>
            <input
              className="input mb-3"
              placeholder="Search product name or SKU code…"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
            />
            {productSearch && (
              <div className="border border-[#c5c6cc] rounded-sm overflow-hidden mb-3 bg-[#f5f3ee]">
                {filtered.length === 0 ? (
                  <p className="text-[#75777c] font-mono text-xs p-3">No matching products found in inventory.</p>
                ) : filtered.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => addToCart(p)}
                    className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-[#eae8e3] transition text-left border-b border-[#e4e2dd] last:border-0 cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#1b2430]">{p.name}</p>
                      <p className="text-[11px] font-mono text-[#555f6b]">{p.sku} · Stock: {p.currentStock}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-mono font-bold text-[#1b2430]">₹{Number(p.unitPrice).toLocaleString('en-IN')}</p>
                      <span className="text-[10px] font-mono font-bold text-[#1e6b37] flex items-center gap-0.5 justify-end">+ Add</span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Cart */}
            {cart.length > 0 ? (
              <div className="space-y-2">
                {cart.map((item) => (
                  <div key={item.productId} className="flex items-center gap-3 p-3 bg-[#f5f3ee] border border-[#e4e2dd] rounded-sm">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#1b2430] truncate">{item.name}</p>
                      <p className="text-[11px] font-mono text-[#555f6b]">{item.sku} · ₹{item.unitPrice.toLocaleString('en-IN')} · Stock: {item.maxStock}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateQty(item.productId, item.quantity - 1)} className="btn-secondary px-2 py-0.5 text-xs font-mono">−</button>
                      <input
                        type="number" min="1" max={item.maxStock}
                        value={item.quantity}
                        onChange={(e) => updateQty(item.productId, parseInt(e.target.value, 10))}
                        className="input w-16 text-center py-1 font-mono font-bold"
                      />
                      <button onClick={() => updateQty(item.productId, item.quantity + 1)} className="btn-secondary px-2 py-0.5 text-xs font-mono">+</button>
                    </div>
                    <p className="text-xs font-mono font-bold text-[#1b2430] w-24 text-right">₹{(item.quantity * item.unitPrice).toLocaleString('en-IN')}</p>
                    <button onClick={() => removeItem(item.productId)} className="btn-ghost p-1.5 text-[#ba1a1a]"><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[#75777c] font-mono text-xs text-center py-6">Search and select items above to populate order manifest.</p>
            )}
          </div>

          <div className="card bg-white p-5 border border-[#c5c6cc]">
            <label className="label">Delivery & Operational Notes (optional)</label>
            <textarea className="input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Special dispatch instructions, terms…" />
          </div>
        </div>

        {/* Right: Summary */}
        <div>
          <div className="card bg-white p-5 sticky top-6 border border-[#1b2430] shadow-sm">
            <h2 className="text-xs font-mono font-bold text-[#1b2430] uppercase tracking-wider mb-4 border-b border-[#e4e2dd] pb-2">
              Manifest Order Summary
            </h2>
            <dl className="space-y-2 text-xs font-mono">
              <div className="flex justify-between text-[#555f6b]"><dt>Total Line Items</dt><dd className="font-bold text-[#1b2430]">{cart.length}</dd></div>
              <div className="flex justify-between text-[#555f6b]"><dt>Total Units Qty</dt><dd className="font-bold text-[#1b2430]">{totalQty}</dd></div>
              <div className="flex justify-between border-t-2 border-[#1b2430] pt-2 mt-2 text-[#1b2430] font-bold text-sm">
                <dt>Total Amount</dt>
                <dd className="text-base">₹{totalAmt.toLocaleString('en-IN')}</dd>
              </div>
            </dl>

            {shortfalls.length > 0 && (
              <div className="mt-4 p-3 bg-[#ffdad6]/40 border border-[#ba1a1a] rounded-sm">
                <p className="text-xs font-mono font-bold text-[#ba1a1a] mb-1">Stock Shortfalls:</p>
                {shortfalls.map((s) => (
                  <p key={s.name} className="text-[11px] font-mono text-[#93000a]">
                    • {s.name}: Required {s.required}, Available {s.available}
                  </p>
                ))}
              </div>
            )}

            <div className="mt-6 space-y-2">
              <button onClick={() => submit(true)} disabled={saving} className="btn-amber w-full justify-center py-2.5">
                {saving ? <span className="animate-spin rounded-full h-4 w-4 border-2 border-[#1b2430] border-t-transparent" /> : <Send size={15} />}
                Confirm Sales Challan
              </button>
              <button onClick={() => submit(false)} disabled={saveDraft} className="btn-secondary w-full justify-center">
                {saveDraft ? 'Saving…' : 'Save as Draft'}
              </button>
              <button onClick={() => navigate(-1)} className="btn-ghost w-full justify-center">Cancel</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
