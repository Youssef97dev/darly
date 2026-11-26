'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import DashboardSidebar from '../../components/DashboardSidebar';
import { getAuthToken } from '../../lib/api';
import { Bell, Sparkles, ShieldCheck } from 'lucide-react';

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const token = getAuthToken();
    if (!token) {
      router.push('/login');
    }
  }, [router]);

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-400 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-slate-900 animate-ping"></div>
          <span>Loading workspace...</span>
        </div>
      </div>
    );
  }

  // Determine current breadcrumb
  let pageTitle = 'Overview';
  if (pathname.includes('/properties')) pageTitle = 'Properties & Room Inventory';
  else if (pathname.includes('/calendar')) pageTitle = 'Reservation Calendar & Timeline';
  else if (pathname.includes('/reservations')) pageTitle = 'Reservations & Direct Bookings';
  else if (pathname.includes('/share')) pageTitle = 'Share & Embed Center';

  return (
    <div className="min-h-screen flex bg-slate-50/70">
      <DashboardSidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Modern Topbar */}
        <header className="h-16 border-b border-slate-200/70 bg-white/80 backdrop-blur-md sticky top-0 z-20 px-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">Dashboard</span>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-bold text-slate-800">{pageTitle}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-semibold text-emerald-800 shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Online Engine Synced</span>
            </div>
          </div>
        </header>

        {/* Dashboard Content */}
        <main className="flex-1 p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
