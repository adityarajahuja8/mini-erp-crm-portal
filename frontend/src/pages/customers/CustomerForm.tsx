import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { customersApi } from '../../api/customers';
import toast from 'react-hot-toast';
import { ArrowLeft, Save } from 'lucide-react';
import { Customer, CustomerType, CustomerStatus } from '../../types';

interface FormData {
  name: string; mobile: string; email: string; businessName: string;
  gstNumber: string; customerType: CustomerType; address: string;
  status: CustomerStatus; followUpDate: string; notes: string;
}

const EMPTY: FormData = {
  name: '', mobile: '', email: '', businessName: '',
  gstNumber: '', customerType: 'retail', address: '',
  status: 'lead', followUpDate: '', notes: '',
};

interface Props { mode: 'create' | 'edit'; initialData?: Customer; }

export function CustomerForm({ mode, initialData }: Props) {
  const navigate = useNavigate();
  const { id } = useParams();
  const [form, setForm] = useState<FormData>(
    initialData ? {
      name: initialData.name, mobile: initialData.mobile,
      email: initialData.email ?? '', businessName: initialData.businessName ?? '',
      gstNumber: initialData.gstNumber ?? '', customerType: initialData.customerType,
      address: initialData.address, status: initialData.status,
      followUpDate: initialData.followUpDate ? initialData.followUpDate.slice(0, 10) : '',
      notes: initialData.notes ?? '',
    } : EMPTY
  );
  const [saving, setSaving] = useState(false);

  const set = (k: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        followUpDate: form.followUpDate ? new Date(form.followUpDate).toISOString() : undefined,
        email: form.email || undefined,
        gstNumber: form.gstNumber || undefined,
        businessName: form.businessName || undefined,
      };
      if (mode === 'create') {
        await customersApi.create(payload);
        toast.success('Customer account registered!');
      } else {
        await customersApi.update(id!, payload);
        toast.success('Customer details updated!');
      }
      navigate('/customers');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="btn-secondary py-1 px-2.5 text-xs font-mono"><ArrowLeft size={14} /> Back</button>
        <h1 className="text-lg font-extrabold text-[#1b2430] font-headline uppercase">{mode === 'create' ? 'Register Customer Account' : 'Edit Customer Ledger'}</h1>
      </div>

      <form onSubmit={handleSubmit} className="card bg-white p-6 space-y-4 border border-[#c5c6cc]">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Full Name *</label>
            <input className="input" value={form.name} onChange={set('name')} required placeholder="e.g. Suresh Kumar" />
          </div>
          <div>
            <label className="label">Mobile Number *</label>
            <input className="input font-mono" value={form.mobile} onChange={set('mobile')} required placeholder="9876543210" />
          </div>
          <div>
            <label className="label">Email Address</label>
            <input className="input font-mono" type="email" value={form.email} onChange={set('email')} placeholder="user@company.com" />
          </div>
          <div>
            <label className="label">Business / Firm Name</label>
            <input className="input" value={form.businessName} onChange={set('businessName')} placeholder="Company name" />
          </div>
          <div>
            <label className="label">GST Identification Number</label>
            <input className="input font-mono uppercase" value={form.gstNumber} onChange={set('gstNumber')} placeholder="22AAAAA0000A1Z5" />
          </div>
          <div>
            <label className="label">Account Category *</label>
            <select className="input font-mono text-xs" value={form.customerType} onChange={set('customerType')}>
              <option value="retail">RETAIL</option>
              <option value="wholesale">WHOLESALE</option>
              <option value="distributor">DISTRIBUTOR</option>
            </select>
          </div>
          <div>
            <label className="label">Account Status *</label>
            <select className="input font-mono text-xs" value={form.status} onChange={set('status')}>
              <option value="lead">LEAD</option>
              <option value="active">ACTIVE</option>
              <option value="inactive">INACTIVE</option>
            </select>
          </div>
          <div>
            <label className="label">Next Follow-up Date</label>
            <input className="input font-mono text-xs" type="date" value={form.followUpDate} onChange={set('followUpDate')} />
          </div>
        </div>
        <div>
          <label className="label">Registered Address *</label>
          <textarea className="input" rows={2} value={form.address} onChange={set('address')} required placeholder="Full physical / billing address" />
        </div>
        <div>
          <label className="label">Operational Notes</label>
          <textarea className="input" rows={3} value={form.notes} onChange={set('notes')} placeholder="Notes, preferences, terms…" />
        </div>

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn-amber">
            {saving ? <span className="animate-spin rounded-full h-4 w-4 border-2 border-[#1b2430] border-t-transparent" /> : <Save size={15} />}
            {mode === 'create' ? 'Save Customer Account' : 'Update Account Details'}
          </button>
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Cancel</button>
        </div>
      </form>
    </div>
  );
}
