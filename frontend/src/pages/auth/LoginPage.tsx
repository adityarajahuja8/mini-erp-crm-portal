import { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { LogIn, Eye, EyeOff, Box, Shield, ArrowRight } from 'lucide-react';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Authenticated to Vyapar Suite');
      navigate('/');
    } catch {
      // Toast handled by API interceptor
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role: string) => {
    const creds: Record<string, string> = {
      admin: 'admin@erp.dev',
      sales: 'sales@erp.dev',
      warehouse: 'warehouse@erp.dev',
      accounts: 'accounts@erp.dev',
    };
    setEmail(creds[role]);
    setPassword('Admin@123');
  };

  return (
    <div className="min-h-screen bg-[#f7f5f0] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-sm bg-[#1b2430] border border-[#1b2430] text-[#e8a33d] mb-3 shadow-md">
            <Box size={32} strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-extrabold text-[#1b2430] font-headline uppercase tracking-wider">
            Vyapar Suite
          </h1>
          <p className="text-xs font-mono text-[#555f6b] uppercase tracking-widest mt-1">
            Operations & Wholesale ERP Portal
          </p>
        </div>

        {/* Login Card */}
        <div className="card p-6 shadow-md border border-[#c5c6cc] bg-white">
          <div className="border-b border-[#e4e2dd] pb-3 mb-4 flex items-center justify-between">
            <span className="text-xs font-bold font-mono uppercase tracking-wider text-[#1b2430] flex items-center gap-1.5">
              <Shield size={14} className="text-[#e8a33d]" /> System Authentication
            </span>
            <span className="badge-slate text-[10px]">v1.0.0</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">User Email Address</label>
              <input
                id="email"
                type="email"
                className="input font-mono"
                placeholder="user@erp.dev"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div>
              <label className="label">Security Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  className="input font-mono pr-10"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#75777c] hover:text-[#1b2430]"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              id="login-btn"
              type="submit"
              disabled={loading}
              className="btn-amber w-full justify-center py-2.5 mt-2"
            >
              {loading ? (
                <span className="animate-spin rounded-full h-4 w-4 border-2 border-[#1b2430] border-t-transparent" />
              ) : (
                <>
                  <LogIn size={15} /> Authenticate Session <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>

          {/* Quick Fill Section */}
          <div className="mt-6 pt-4 border-t border-[#e4e2dd]">
            <p className="text-[11px] font-mono font-bold text-[#555f6b] uppercase tracking-wider mb-2 text-center">
              Quick Role Authentication (Demo Mode):
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { role: 'admin', label: 'Admin User' },
                { role: 'sales', label: 'Sales User' },
                { role: 'warehouse', label: 'Warehouse' },
                { role: 'accounts', label: 'Accounts' },
              ].map(({ role, label }) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => fillDemo(role)}
                  className="btn-secondary text-[11px] py-1.5 justify-center font-mono"
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-[10px] font-mono text-[#75777c] mt-2 text-center">
              Default password: <code className="bg-[#f0eee9] px-1 py-0.5 rounded text-[#1b2430]">Admin@123</code>
            </p>
          </div>
        </div>

        <p className="text-[10px] font-mono text-[#75777c] text-center mt-4">
          © Vyapar Suite Logistics & Wholesale ERP. Stamped Manifest & Ledger.
        </p>
      </div>
    </div>
  );
}
