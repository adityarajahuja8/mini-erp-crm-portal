import { useState, useEffect, useRef } from 'react';
import { notificationsApi } from '../api/notifications';
import { AppNotification } from '../types';
import { Bell, CheckCheck, Clock, ShieldAlert, Package, Users, FileText, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const BADGE_CLASS: Record<string, string> = {
  LOW_STOCK: 'badge-red',
  CHALLAN: 'badge-yellow',
  CUSTOMER: 'badge-green',
  STOCK: 'badge-blue',
  PRODUCT: 'badge-blue',
  USER: 'badge-slate',
  SYSTEM: 'badge-slate',
};

const ICON_MAP: Record<string, any> = {
  LOW_STOCK: ShieldAlert,
  CHALLAN: FileText,
  CUSTOMER: Users,
  STOCK: Package,
  PRODUCT: Package,
  USER: Users,
  SYSTEM: Activity,
};

export function NotificationBell() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const loadNotifications = async () => {
    try {
      const res = await notificationsApi.list(25);
      setNotifications(res.data.data.notifications);
      setUnreadCount(res.data.data.unreadCount);
    } catch {
      // ignore silent poll failure
    }
  };

  useEffect(() => {
    loadNotifications();
    // Poll every 12s for real-time notification updates
    const timer = setInterval(loadNotifications, 12000);
    return () => clearInterval(timer);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await notificationsApi.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {}
  };

  const handleMarkAllRead = async () => {
    setLoading(true);
    try {
      await notificationsApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleNotificationClick = (n: AppNotification) => {
    if (!n.isRead) {
      notificationsApi.markRead(n.id).catch(() => {});
      setNotifications((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    setOpen(false);

    if (n.module === 'Customer' && n.entityId) navigate(`/customers/${n.entityId}`);
    else if (n.module === 'Inventory' && n.entityId) navigate(`/products/${n.entityId}`);
    else if (n.module === 'SalesChallan' && n.entityId) navigate(`/challans/${n.entityId}`);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-sm bg-[#f5f3ee] hover:bg-[#eae8e3] border border-[#a8a69f] text-[#1b2430] transition cursor-pointer flex items-center justify-center"
        title="Operational Notifications"
      >
        <Bell size={16} />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 bg-[#ba1a1a] text-white font-mono text-[10px] font-extrabold px-1.5 py-0.5 rounded-full shadow-xs animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#1b2430] rounded-sm shadow-xl z-50 overflow-hidden font-sans">
          {/* Panel Header */}
          <div className="p-3 bg-[#1b2430] text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell size={15} className="text-[#e8a33d]" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider">
                System Notifications ({unreadCount} Unread)
              </span>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                disabled={loading}
                className="text-[11px] font-mono text-[#e8a33d] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck size={13} /> Mark all read
              </button>
            )}
          </div>

          {/* List Body */}
          <div className="max-h-80 overflow-y-auto divide-y divide-[#e4e2dd] bg-[#f7f5f0]">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-[#75777c] font-mono text-xs">
                No recent business notifications.
              </div>
            ) : (
              notifications.map((n) => {
                const IconComponent = ICON_MAP[n.type] || Activity;
                return (
                  <div
                    key={n.id}
                    onClick={() => handleNotificationClick(n)}
                    className={`p-3 transition cursor-pointer flex gap-3 ${
                      n.isRead ? 'bg-white text-[#44474c]' : 'bg-[#f5f3ee] border-l-4 border-l-[#e8a33d] font-semibold text-[#1b2430]'
                    } hover:bg-[#eae8e3]`}
                  >
                    <div className="pt-0.5 flex-shrink-0">
                      <IconComponent size={16} className={n.type === 'LOW_STOCK' ? 'text-[#ba1a1a]' : 'text-[#1b2430]'} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className={`${BADGE_CLASS[n.type] || 'badge-slate'} text-[9px]`}>
                          {n.type}
                        </span>
                        <span className="text-[10px] font-mono text-[#75777c] flex items-center gap-0.5">
                          <Clock size={10} /> {new Date(n.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#1b2430] truncate">{n.title}</p>
                      <p className="text-xs text-[#555f6b] line-clamp-2 mt-0.5">{n.message}</p>
                    </div>
                    {!n.isRead && (
                      <button
                        onClick={(e) => handleMarkRead(n.id, e)}
                        className="text-[#75777c] hover:text-[#1b2430] p-1 flex-shrink-0 self-center"
                        title="Mark read"
                      >
                        •
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="p-2 bg-[#eae8e3] border-t border-[#c5c6cc] text-center">
            <span className="text-[10px] font-mono text-[#555f6b] uppercase">
              Vyapar Suite Operational Event System
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
