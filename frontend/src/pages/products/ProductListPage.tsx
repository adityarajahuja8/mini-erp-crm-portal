import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { productsApi } from '../../api/products';
import { Product } from '../../types';
import { Search, Plus, Eye, Edit2, AlertTriangle, BarChart2, Package } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function ProductListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const canEdit = user?.role === 'admin' || user?.role === 'warehouse';

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [lowStock, setLowStock] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: '15' };
      if (search) params.search = search;
      if (category) params.category = category;
      if (lowStock) params.low_stock = 'true';
      const res = await productsApi.list(params);
      setProducts(res.data.data);
      setTotal(res.data.total);
      setTotalPages(res.data.totalPages);
    } finally {
      setLoading(false);
    }
  }, [page, search, category, lowStock]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [search, category, lowStock]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="card bg-white p-4 border-l-4 border-l-[#1b2430] flex items-center justify-between">
        <div>
          <h1 className="text-lg font-extrabold text-[#1b2430] font-headline uppercase tracking-wider">
            Warehouse Inventory Ledger
          </h1>
          <p className="text-xs font-mono text-[#555f6b]">
            Total Registered Product SKUs: <span className="font-bold text-[#1b2430]">{total}</span>
          </p>
        </div>
        {canEdit && (
          <Link to="/products/new" className="btn-amber">
            <Plus size={14} /> Register Product
          </Link>
        )}
      </div>

      {/* Filter Controls */}
      <div className="card bg-white p-3.5 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#75777c]" />
          <input className="input pl-9" placeholder="Search by name, SKU, or category…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <input className="input w-40 font-mono text-xs" placeholder="Category filter…" value={category} onChange={(e) => setCategory(e.target.value)} />
        <label className="flex items-center gap-2 text-xs font-mono font-bold text-[#1b2430] cursor-pointer">
          <input type="checkbox" checked={lowStock} onChange={(e) => setLowStock(e.target.checked)} className="accent-[#e8a33d]" />
          <AlertTriangle size={14} className="text-[#ba1a1a]" /> CRITICAL STOCK ONLY
        </label>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th className="th">ITEM NAME</th>
              <th className="th">SKU CODE</th>
              <th className="th">CATEGORY</th>
              <th className="th">UNIT PRICE</th>
              <th className="th">STOCK LEVEL</th>
              <th className="th">BIN LOCATION</th>
              <th className="th">ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array(5).fill(0).map((_, i) => (
                <tr key={i} className="tr">{Array(7).fill(0).map((_, j) => <td key={j} className="td"><div className="h-4 bg-[#eae8e3] rounded animate-pulse w-20" /></td>)}</tr>
              ))
            ) : products.length === 0 ? (
              <tr><td colSpan={7} className="td text-center py-10 font-mono text-xs text-[#75777c]">No inventory products match criteria.</td></tr>
            ) : products.map((p) => {
              const isLow = p.currentStock <= p.minStockAlert;
              return (
                <tr key={p.id} className="tr cursor-pointer" onClick={() => navigate(`/products/${p.id}`)}>
                  <td className="td font-bold text-[#1b2430]">{p.name}</td>
                  <td className="td font-mono font-bold text-xs"><code className="bg-[#eae8e3] px-1.5 py-0.5 rounded text-[#1b2430]">{p.sku}</code></td>
                  <td className="td text-xs text-[#555f6b]">{p.category}</td>
                  <td className="td font-mono font-bold">₹{Number(p.unitPrice).toLocaleString('en-IN')}</td>
                  <td className="td font-mono">
                    <span className={`font-bold ${isLow ? 'text-[#ba1a1a]' : 'text-[#1e6b37]'}`}>
                      {p.currentStock}
                    </span>
                    {isLow && <AlertTriangle size={12} className="inline ml-1 text-[#ba1a1a]" />}
                    <span className="text-[#75777c] text-[11px] ml-1">/ min {p.minStockAlert}</span>
                  </td>
                  <td className="td font-mono text-xs text-[#555f6b]">{p.location}</td>
                  <td className="td">
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <Link to={`/products/${p.id}`} className="btn-ghost p-1.5"><Eye size={14} /></Link>
                      {canEdit && <Link to={`/products/${p.id}/edit`} className="btn-ghost p-1.5"><Edit2 size={14} /></Link>}
                    </div>
                  </td>
                </tr>
              );
            })}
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
