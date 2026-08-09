import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { customersApi } from '../api/customers';
import { productsApi } from '../api/products';
import { challansApi } from '../api/challans';
import { Users, Package, FileText, AlertTriangle, TrendingUp, ArrowRight, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Stats {
  totalCustomers: number;
  activeCustomers: number;
  leadCustomers: number;
  totalProducts: number;
  lowStockProducts: number;
  draftChallans: number;
  confirmedChallans: number;
}

export function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [custRes, allCustRes, prodRes, lowStockRes, draftRes, confRes, leadRes] = await Promise.allSettled([
          customersApi.list({ status: 'active', limit: '1' }),
          customersApi.list({ limit: '1' }),
          productsApi.list({ limit: '1' }),
          productsApi.lowStock(),
          challansApi.list({ status: 'draft', limit: '1' }),
          challansApi.list({ status: 'confirmed', limit: '1' }),
          customersApi.list({ status: 'lead', limit: '1' }),
        ]);

        setStats({
          totalCustomers: allCustRes.status === 'fulfilled' ? allCustRes.value.data.total : 0,
          activeCustomers: custRes.status === 'fulfilled' ? custRes.value.data.total : 0,
          leadCustomers: leadRes.status === 'fulfilled' ? leadRes.value.data.total : 0,
          totalProducts: prodRes.status === 'fulfilled' ? prodRes.value.data.total : 0,
          lowStockProducts: lowStockRes.status === 'fulfilled' ? lowStockRes.value.data.total : 0,
          draftChallans: draftRes.status === 'fulfilled' ? draftRes.value.data.total : 0,
          confirmedChallans: confRes.status === 'fulfilled' ? confRes.value.data.total : 0,
        });
      } catch {
        // handled
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const cards = [
    {
      label: 'Customer Accounts',
      value: stats?.totalCustomers,
      sub: `${stats?.activeCustomers ?? 0} ACTIVE · ${stats?.leadCustomers ?? 0} LEADS`,
      icon: Users,
      badge: 'badge-blue',
    },
    {
      label: 'Inventory Catalog',
      value: stats?.totalProducts,
      sub: stats?.lowStockProducts ? `⚠️ ${stats.lowStockProducts} BELOW ALERT THRESHOLD` : 'ALL ITEMS STOCKED',
      icon: Package,
      badge: stats?.lowStockProducts ? 'badge-yellow' : 'badge-green',
    },
    {
      label: 'Draft Challans',
      value: stats?.draftChallans,
      sub: 'PENDING CONFIRMATION',
      icon: FileText,
      badge: 'badge-yellow',
    },
    {
      label: 'Confirmed Dispatches',
      value: stats?.confirmedChallans,
      sub: 'DISPATCHED MANIFESTS',
      icon: TrendingUp,
      badge: 'badge-green',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="card bg-white p-5 border-l-4 border-l-[#e8a33d] flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-[#1b2430] font-headline uppercase tracking-wider">
            Operations & Inventory Overview
          </h1>
          <p className="text-xs font-mono text-[#555f6b] mt-1">
            Logged in as <strong className="text-[#1b2430]">{user?.name}</strong> ({user?.role}) · Vyapar Suite Stamped Ledger
          </p>
        </div>
        <span className="badge-blue hidden sm:inline-flex">
          <ShieldCheck size={13} className="mr-1 inline" /> ACTIVE SESSION
        </span>
      </div>

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array(4).fill(0).map((_, i) => (
            <div key={i} className="card h-28 animate-pulse bg-[#eae8e3]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((card) => (
            <div key={card.label} className="card bg-white border border-[#c5c6cc] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono font-bold uppercase text-[#555f6b]">
                  {card.label}
                </span>
                <card.icon size={18} className="text-[#1b2430]" />
              </div>
              <div>
                <p className="text-3xl font-extrabold text-[#1b2430] font-mono tracking-tight">
                  {card.value ?? '0'}
                </p>
                <p className="text-[10px] font-mono font-bold text-[#75777c] uppercase tracking-wider mt-1">
                  {card.sub}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Low Stock Warning Banner */}
      {stats && stats.lowStockProducts > 0 && (
        <div className="card bg-[#ffdad6]/40 border border-[#ba1a1a] p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle size={20} className="text-[#ba1a1a] flex-shrink-0" />
            <div>
              <p className="text-xs font-mono font-bold text-[#93000a] uppercase tracking-wider">
                INVENTORY CRITICAL: {stats.lowStockProducts} PRODUCT(S) AT OR BELOW MINIMUM STOCK
              </p>
              <p className="text-xs text-[#555f6b] mt-0.5">
                Replenishment required to avoid dispatch holds.
              </p>
            </div>
          </div>
          <Link to="/products" className="btn-danger text-xs flex-shrink-0">
            Inspect Stock <ArrowRight size={13} />
          </Link>
        </div>
      )}

      {/* Operational Quick Actions Panel */}
      <div className="card bg-white p-5">
        <h2 className="text-xs font-mono font-bold text-[#1b2430] uppercase tracking-widest mb-3 border-b border-[#e4e2dd] pb-2">
          Operational Quick Dispatch Actions
        </h2>
        <div className="flex flex-wrap gap-3">
          {(user?.role === 'admin' || user?.role === 'sales') && (
            <>
              <Link to="/customers/new" className="btn-primary">
                + Add Customer
              </Link>
              <Link to="/challans/new" className="btn-amber">
                + Create Sales Challan
              </Link>
            </>
          )}
          {(user?.role === 'admin' || user?.role === 'warehouse') && (
            <Link to="/products/new" className="btn-secondary">
              + Register New Product
            </Link>
          )}
          <Link to="/challans" className="btn-secondary">
            View All Challans & Manifests
          </Link>
        </div>
      </div>
    </div>
  );
}
