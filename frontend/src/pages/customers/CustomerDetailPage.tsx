import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { customersApi } from '../../api/customers';
import { Customer, CustomerFollowup } from '../../types';
import { ArrowLeft, Edit2, MessageSquare, Plus, Building, Phone, Mail, FileText, MapPin, Calendar, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const STATUS_BADGE: Record<string, string> = {
  active: 'badge-green', lead: 'badge-yellow', inactive: 'badge-slate',
};

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const canEdit = user?.role === 'admin' || user?.role === 'sales';

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [followups, setFollowups] = useState<CustomerFollowup[]>([]);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');
  const [followDate, setFollowDate] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [showNoteForm, setShowNoteForm] = useState(false);

  const load = async () => {
    try {
      const [cRes, fRes] = await Promise.all([
        customersApi.get(id!),
        customersApi.getFollowups(id!, { limit: '20' }),
      ]);
      setCustomer(cRes.data.data);
      setFollowups(fRes.data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const addFollowup = async () => {
    if (!note.trim()) return;
    setAddingNote(true);
    try {
      await customersApi.addFollowup(id!, {
        note,
        followUpDate: followDate ? new Date(followDate).toISOString() : undefined,
      });
      toast.success('Follow-up recorded!');
      setNote('');
      setFollowDate('');
      setShowNoteForm(false);
      await load();
    } finally {
      setAddingNote(false);
    }
  };

  if (loading) {
    return <div className="card p-6 animate-pulse h-48 bg-[#eae8e3]" />;
  }
  if (!customer) {
    return <div className="text-[#555f6b] font-mono text-center mt-20">Customer account not found in ledger.</div>;
  }

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between card bg-white border-l-4 border-l-[#1b2430]">
        <div className="flex items-center gap-3">
          <Link to="/customers" className="btn-secondary py-1 px-2.5 text-xs font-mono"><ArrowLeft size={14} /> Back</Link>
          <div>
            <h1 className="text-xl font-extrabold text-[#1b2430] font-headline uppercase">{customer.name}</h1>
            {customer.businessName && (
              <p className="text-xs font-mono text-[#555f6b] flex items-center gap-1 mt-0.5">
                <Building size={12} /> {customer.businessName}
              </p>
            )}
          </div>
        </div>
        {canEdit && (
          <Link to={`/customers/${id}/edit`} className="btn-amber"><Edit2 size={14} /> Edit Customer</Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main info */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card bg-white p-5">
            <h2 className="text-xs font-mono font-bold text-[#1b2430] uppercase tracking-wider mb-4 border-b border-[#e4e2dd] pb-2">
              Customer Information Ledger
            </h2>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              {[
                ['Mobile Number', customer.mobile, Phone],
                ['Email Address', customer.email || '—', Mail],
                ['GST Registration', customer.gstNumber || '—', FileText],
                ['Address Location', customer.address, MapPin],
                ['Account Category', customer.customerType.toUpperCase(), Building],
                ['Scheduled Follow-up', customer.followUpDate ? new Date(customer.followUpDate).toLocaleDateString('en-IN') : '—', Calendar],
              ].map(([k, v, Icon]: any) => (
                <div key={k} className="bg-[#f5f3ee] p-3 rounded-sm border border-[#e4e2dd]">
                  <dt className="text-[11px] font-mono font-bold text-[#555f6b] uppercase flex items-center gap-1">
                    <Icon size={12} /> {k}
                  </dt>
                  <dd className="text-sm font-bold text-[#1b2430] mt-1 font-mono">{v}</dd>
                </div>
              ))}
            </dl>
            {customer.notes && (
              <div className="mt-4 pt-4 border-t border-[#e4e2dd]">
                <dt className="text-xs font-mono font-bold text-[#555f6b] uppercase mb-1">Latest Operational Note</dt>
                <dd className="text-sm text-[#1b2430] bg-[#f5f3ee] p-3 rounded-sm border border-[#e4e2dd] font-sans">{customer.notes}</dd>
              </div>
            )}
          </div>

          {/* Follow-ups */}
          <div className="card bg-white p-5">
            <div className="flex items-center justify-between mb-4 border-b border-[#e4e2dd] pb-2">
              <h2 className="text-xs font-mono font-bold text-[#1b2430] uppercase tracking-wider flex items-center gap-2">
                <MessageSquare size={14} className="text-[#e8a33d]" /> Follow-up Log & Notes
              </h2>
              {canEdit && (
                <button onClick={() => setShowNoteForm(!showNoteForm)} className="btn-amber py-1 px-3 text-xs font-mono">
                  <Plus size={12} /> Add Follow-up Note
                </button>
              )}
            </div>

            {showNoteForm && (
              <div className="mb-4 p-4 bg-[#f5f3ee] border border-[#a8a69f] rounded-sm space-y-3">
                <textarea
                  className="input"
                  rows={3}
                  placeholder="Record follow-up conversation notes, requirements, or progress…"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <div className="flex items-center gap-3">
                  <input type="date" className="input w-48 font-mono text-xs" value={followDate} onChange={(e) => setFollowDate(e.target.value)} />
                  <button onClick={addFollowup} disabled={addingNote || !note.trim()} className="btn-primary">
                    {addingNote ? 'Saving…' : 'Save Note'}
                  </button>
                  <button onClick={() => setShowNoteForm(false)} className="btn-secondary">Cancel</button>
                </div>
              </div>
            )}

            {followups.length === 0 ? (
              <p className="text-xs font-mono text-[#75777c]">No follow-up activity logged yet.</p>
            ) : (
              <div className="space-y-3">
                {followups.map((f) => (
                  <div key={f.id} className="border-l-3 border-[#e8a33d] bg-[#f5f3ee] p-3 rounded-sm border border-[#e4e2dd]">
                    <p className="text-sm font-medium text-[#1b2430]">{f.note}</p>
                    <p className="text-[11px] font-mono text-[#555f6b] mt-1 flex items-center gap-2">
                      <User size={11} /> {f.creator?.name} · {new Date(f.createdAt).toLocaleString('en-IN')}
                      {f.followUpDate && ` · Next: ${new Date(f.followUpDate).toLocaleDateString('en-IN')}`}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar info */}
        <div className="space-y-4">
          <div className="card bg-white p-4">
            <p className="text-xs font-mono font-bold text-[#555f6b] uppercase mb-1">Account Status</p>
            <span className={`${STATUS_BADGE[customer.status]} text-xs`}>{customer.status}</span>
          </div>
          <div className="card bg-white p-4 space-y-2">
            <div>
              <p className="text-xs font-mono font-bold text-[#555f6b] uppercase">Recorded By</p>
              <p className="text-sm font-bold text-[#1b2430] font-sans">{customer.creator?.name || '—'}</p>
            </div>
            <div>
              <p className="text-xs font-mono font-bold text-[#555f6b] uppercase">Created Date</p>
              <p className="text-xs font-mono text-[#1b2430] font-bold">{new Date(customer.createdAt).toLocaleDateString('en-IN')}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
