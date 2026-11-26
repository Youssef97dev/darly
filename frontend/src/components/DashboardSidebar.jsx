'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  Building2, 
  CalendarDays, 
  BookOpenCheck, 
  Share2, 
  LogOut, 
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import DarlyLogo from './DarlyLogo';
import { setAuthToken, setAuthUser, getAuthUser, apiFetch } from '../lib/api';

const navItems = [
  { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Properties & Rooms', href: '/dashboard/properties', icon: Building2 },
  { name: 'Calendar', href: '/dashboard/calendar', icon: CalendarDays },
  { name: 'Reservations', href: '/dashboard/reservations', icon: BookOpenCheck },
  { name: 'Share & Embed', href: '/dashboard/share', icon: Share2 },
];

export default function DashboardSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [liveSlug, setLiveSlug] = useState('pure-house-marrakech');

  useEffect(() => {
    // 1. Initial cached user state
    const cached = getAuthUser();
    if (cached) {
      setUser(cached);
    }

    // 2. Fetch fresh user information from /api/auth/me
    apiFetch('/api/auth/me')
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          setAuthUser(data.user);
        }
      })
      .catch((err) => {
        console.error('Failed to load user profile in sidebar', err);
      });

    // 3. Fetch properties to link to this manager's property
    apiFetch('/api/properties')
      .then((props) => {
        if (Array.isArray(props) && props.length > 0) {
          setLiveSlug(props[0].slug);
        }
      })
      .catch(() => {});
  }, []);

  const handleLogout = () => {
    setAuthToken(null);
    setAuthUser(null);
    router.push('/login');
  };

  const displayName = user?.name || 'Property Owner';
  const displayEmail = user?.email || 'owner@darly.com';
  const initial = displayName.trim().charAt(0).toUpperCase() || 'O';

  return (
    <aside className="w-64 border-r border-slate-200/80 bg-white flex flex-col justify-between min-h-screen sticky top-0 h-screen select-none">
      <div>
        {/* Darly Brand Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <Link href="/dashboard" className="flex flex-col group">
            <DarlyLogo />
            <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400 pl-[42px] -mt-1 block">
              Hospitality OS
            </span>
          </Link>
        </div>

        {/* Navigation Section */}
        <div className="px-3 py-6">
          <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between px-3 py-2.5 text-xs font-semibold rounded-xl transition-all duration-150 ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.name}</span>
                  </div>
                  {isActive && <ChevronRight className="w-3.5 h-3.5 text-slate-400 opacity-60" />}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Footer Profile & Actions */}
      <div className="p-4 border-t border-slate-100 space-y-3 bg-slate-50/50">
        <Link
          href={`/book/${liveSlug}`}
          target="_blank"
          className="flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/80 rounded-xl shadow-xs transition-colors"
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Live Guest Engine</span>
          </div>
          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
        </Link>

        {/* Dynamic Manager User Pill */}
        <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200/70 shadow-xs">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
              {initial}
            </div>
            <div className="truncate">
              <div className="text-xs font-bold text-slate-900 truncate" title={displayName}>
                {displayName}
              </div>
              <div className="text-[10px] text-slate-400 truncate" title={displayEmail}>
                {displayEmail}
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
