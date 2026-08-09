import { useState } from 'react';
import { Building2, Plus, Phone, Mail, MapPin, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

interface Vendor {
  id: string;
  code: string;
  name: string;
  contactPerson: string;
  mobile: string;
  email: string;
  category: string;
  city: string;
  status: 'active' | 'preferred' | 'hold';
}

const INITIAL_VENDORS: Vendor[] = [
  { id: '1', code: 'VND-001', name: 'National Steel & Alloys Ltd', contactPerson: 'Vijay Sharma', mobile: '9821098210', email: 'supplies@nationalsteel.com', category: 'Raw Metals', city: 'Mumbai', status: 'preferred' },
  { id: '2', code: 'VND-002', name: 'Apex Fasteners & Hardware Co', contactPerson: 'Anil Kumar', mobile: '9845012345', email: 'orders@apexfasteners.in', category: 'Fasteners', city: 'Bengaluru', status: 'active' },
  { id: '3', code: 'VND-003', name: 'Industrial Polymers & Rubber', contactPerson: 'Suresh Patel', mobile: '9712044332', email: 'sales@iprpolymers.com', category: 'Plastics & Rubber', city: 'Ahmedabad', status: 'active' },
  { id: '4', code: 'VND-004', name: 'Precision Tools & Dies Corp', contactPerson: 'Meera Rao', mobile: '9900112233', email: 'info@precisiontools.in', category: 'Tooling & Machinery', city: 'Pune', status: 'hold' },
];

export function VendorsPage() {
  const { user } = useAuth();
  const canEdit = user?.role === 'admin' || user?.role === 'warehouse';

  const [vendors, setVendors] = useState<Vendor[]>(INITIAL_VENDORS);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    name: '', contactPerson: '', mobile: '', email: '', category: '', city: '', status: 'active' as Vendor['status']
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const newVendor: Vendor = {
      id: String(Date.now()),
      code: `VND-00${vendors.length + 1}`,
      ...form,
    };
    setVendors([newVendor, ...vendors]);
    toast.success('Vendor registered in ledger!');
    setShowModal(false);
    setForm({ name: '', contactPerson: '', mobile: '', email: '', category: '', city: '', status: 'active' });
  };

  const filtered = vendors.filter(v =>
    v.name.toLowerCase().includes(search.toLowerCase()) ||
    v.code.toLowerCase().includes(search.toLowerCase()) ||
    v.category.toLowerCase().includes(search.toLowerCase()) ||
    v.city.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="card bg-white p-4 border-l-4 border-l-[#1b2430] flex items-center justify-between">
        <div>
          <h1 className="text-lg font-extrabold text-[#1b2430] font-headline uppercase tracking-wider flex items-center gap-2">
            <Building2 size={18} /> Vendor Directory & Procurement Ledger
          </h1>
          <p className="text-xs font-mono text-[#555f6b]">
            Total Supplier Partners: <span className="font-bold text-[#1b2430]">{vendors.length}</span>
          </p>
        </div>
        {canEdit && (
          <button onClick={() => setShowModal(true)} className="btn-amber">
            <Plus size={14} /> Add Supplier Vendor
          </button>
        )}
      </div>

      {/* Filter */}
      <div className="card bg-white p-3.5 flex gap-3">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#75777c]" />
          <input
            className="input pl-9"
            placeholder="Search vendor name, code, category, city…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th className="th">VENDOR CODE</th>
              <th className="th">COMPANY / SUPPLIER NAME</th>
              <th className="th">CONTACT PERSON</th>
              <th className="th">CATEGORY</th>
              <th className="th">MOBILE / EMAIL</th>
              <th className="th">CITY</th>
              <th className="th">SUPPLIER STATUS</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((v) => (
              <tr key={v.id} className="tr">
                <td className="td font-mono font-bold text-xs"><code className="bg-[#eae8e3] px-1.5 py-0.5 rounded text-[#1b2430]">{v.code}</code></td>
                <td className="td font-bold text-[#1b2430]">{v.name}</td>
                <td className="td text-xs text-[#555f6b]">{v.contactPerson}</td>
                <td className="td font-mono text-xs"><span className="badge-blue">{v.category}</span></td>
                <td className="td font-mono text-xs">
                  <div className="flex items-center gap-1"><Phone size={11} className="text-[#75777c]" /> {v.mobile}</div>
                  <div className="flex items-center gap-1 text-[11px] text-[#75777c] mt-0.5"><Mail size={11} /> {v.email}</div>
                </td>
                <td className="td font-mono text-xs flex items-center gap-1"><MapPin size={12} className="text-[#75777c]" /> {v.city}</td>
                <td className="td">
                  <span className={v.status === 'preferred' ? 'badge-green' : v.status === 'active' ? 'badge-yellow' : 'badge-red'}>
                    {v.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-[#050e1a]/60 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleAdd} className="card bg-white max-w-lg w-full p-5 space-y-4 shadow-xl border border-[#1b2430]">
            <h2 className="text-sm font-extrabold text-[#1b2430] font-headline uppercase border-b border-[#e4e2dd] pb-2">
              Register New Vendor Supplier
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="label">Company Name *</label>
                <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div>
                <label className="label">Contact Person *</label>
                <input className="input" value={form.contactPerson} onChange={e => setForm({ ...form, contactPerson: e.target.value })} required />
              </div>
              <div>
                <label className="label">Category *</label>
                <input className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Raw Materials, Packaging…" required />
              </div>
              <div>
                <label className="label">Mobile Number *</label>
                <input className="input" value={form.mobile} onChange={e => setForm({ ...form, mobile: e.target.value })} required />
              </div>
              <div>
                <label className="label">Email Address *</label>
                <input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div>
                <label className="label">City Location *</label>
                <input className="input" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} required />
              </div>
              <div>
                <label className="label">Supplier Status</label>
                <select className="input font-mono text-xs" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as Vendor['status'] })}>
                  <option value="active">ACTIVE</option>
                  <option value="preferred">PREFERRED</option>
                  <option value="hold">HOLD</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-amber">Save Vendor</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
