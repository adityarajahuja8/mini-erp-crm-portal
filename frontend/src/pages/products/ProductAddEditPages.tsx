import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { productsApi } from '../../api/products';
import { Product } from '../../types';
import { ArrowLeft, Save } from 'lucide-react';
import toast from 'react-hot-toast';

interface FormData {
  name: string; sku: string; category: string; unitPrice: string;
  currentStock: string; minStockAlert: string; location: string;
}

const EMPTY: FormData = {
  name: '', sku: '', category: '', unitPrice: '',
  currentStock: '0', minStockAlert: '0', location: '',
};

interface Props { mode: 'create' | 'edit'; initialData?: Product; }

export function ProductForm({ mode, initialData }: Props) {
  const navigate = useNavigate();
  const { id } = useParams();
  const [form, setForm] = useState<FormData>(
    initialData ? {
      name: initialData.name, sku: initialData.sku,
      category: initialData.category, unitPrice: String(initialData.unitPrice),
      currentStock: String(initialData.currentStock),
      minStockAlert: String(initialData.minStockAlert),
      location: initialData.location,
    } : EMPTY
  );
  const [saving, setSaving] = useState(false);
  const set = (k: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        unitPrice: parseFloat(form.unitPrice),
        currentStock: parseInt(form.currentStock, 10),
        minStockAlert: parseInt(form.minStockAlert, 10),
      };
      if (mode === 'create') {
        await productsApi.create(payload);
        toast.success('Product registered in inventory!');
      } else {
        await productsApi.update(id!, payload);
        toast.success('Product updated!');
      }
      navigate('/products');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 max-w-xl">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="btn-secondary py-1 px-2.5 text-xs font-mono"><ArrowLeft size={14} /> Back</button>
        <h1 className="text-lg font-extrabold text-[#1b2430] font-headline uppercase">{mode === 'create' ? 'Register Inventory Product' : 'Edit Product Specification'}</h1>
      </div>
      <form onSubmit={handleSubmit} className="card bg-white p-6 space-y-4 border border-[#c5c6cc]">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Product Name *</label>
            <input className="input" value={form.name} onChange={set('name')} required placeholder="Industrial Bolt M12" />
          </div>
          <div>
            <label className="label">SKU Code *</label>
            <input className="input font-mono uppercase" value={form.sku} onChange={set('sku')} required placeholder="BOLT-M12-001" />
          </div>
          <div>
            <label className="label">Category *</label>
            <input className="input" value={form.category} onChange={set('category')} required placeholder="Fasteners, Metals…" />
          </div>
          <div>
            <label className="label">Unit Price (₹) *</label>
            <input className="input font-mono" type="number" step="0.01" min="0" value={form.unitPrice} onChange={set('unitPrice')} required placeholder="25.50" />
          </div>
          <div>
            <label className="label">BIN / Shelf Location *</label>
            <input className="input font-mono" value={form.location} onChange={set('location')} required placeholder="Rack A-1, Warehouse B" />
          </div>
          {mode === 'create' && (
            <div>
              <label className="label">Initial Opening Stock</label>
              <input className="input font-mono" type="number" min="0" value={form.currentStock} onChange={set('currentStock')} />
            </div>
          )}
          <div>
            <label className="label">Min Stock Threshold Alert</label>
            <input className="input font-mono" type="number" min="0" value={form.minStockAlert} onChange={set('minStockAlert')} />
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn-amber">
            {saving ? <span className="animate-spin rounded-full h-4 w-4 border-2 border-[#1b2430] border-t-transparent" /> : <Save size={15} />}
            {mode === 'create' ? 'Save Product' : 'Update Specifications'}
          </button>
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Cancel</button>
        </div>
      </form>
    </div>
  );
}

export function ProductCreatePage() {
  return <ProductForm mode="create" />;
}

export function ProductEditPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    productsApi.get(id!).then((r) => setProduct(r.data.data)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="card p-6 animate-pulse h-48 bg-[#eae8e3]" />;
  if (!product) return <div className="text-[#555f6b] font-mono text-center mt-20">Product not found.</div>;
  return <ProductForm mode="edit" initialData={product} />;
}
