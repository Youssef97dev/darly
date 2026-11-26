'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  Clock, 
  CheckCircle2, 
  Calendar, 
  DollarSign, 
  Building2, 
  Bed, 
  Check, 
  X,
  AlertCircle,
  ArrowUpRight,
  Sparkles
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatCurrency, formatDate } from '../../lib/utils';
import StatusBadge from '../../components/StatusBadge';

export default function DashboardOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [error, setError] = useState('');

  const loadOverview = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/api/dashboard/overview');
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard overview');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleStatusChange = async (reservationId, newStatus) => {
    try {
      setActionLoading(reservationId);
      await apiFetch(`/api/reservations/${reservationId}/status`, {
        method: 'PATCH',
        body: { status: newStatus }
      });
      await loadOverview();
    } catch (err) {
      alert(`Action failed: ${err.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-slate-200/60 w-48 rounded-xl"></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-32 bg-white rounded-2xl border border-slate-200/70 p-6"></div>
          ))}
        </div>
        <div className="h-64 bg-white rounded-2xl border border-slate-200/70"></div>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const pendingReservations = data?.pendingReservations || [];

  return (
    <div className="space-y-8">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200/80">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
            Real-Time Telemetry
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Hospitality Overview</h1>
          <p className="text-xs text-slate-500 mt-1">
            Live overview of guest reservations, occupancy demand, and properties
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/reservations"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 shadow-xs transition-colors"
          >
            <span>All Bookings</span>
          </Link>
          <Link
            href="/dashboard/calendar"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 shadow-sm transition-all hover:scale-[1.02]"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Interactive Calendar</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Modern KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Pending Requests */}
        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase font-bold tracking-wider text-slate-400">Pending Requests</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200/60">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-slate-900 tracking-tight">{kpis.pendingRequests ?? 0}</div>
            <div className="text-xs text-slate-500 mt-1 font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
              <span>Awaiting manager response</span>
            </div>
          </div>
        </div>

        {/* Confirmed Bookings */}
        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase font-bold tracking-wider text-slate-400">Confirmed Stays</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/60">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-slate-900 tracking-tight">{kpis.confirmedBookings ?? 0}</div>
            <div className="text-xs text-slate-500 mt-1 font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span>Active direct reservations</span>
            </div>
          </div>
        </div>

        {/* Check-ins This Week */}
        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase font-bold tracking-wider text-slate-400">Arrivals (7 Days)</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-200/60">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-slate-900 tracking-tight">{kpis.upcomingCheckInsThisWeek ?? 0}</div>
            <div className="text-xs text-slate-500 mt-1 font-medium">Guest check-ins this week</div>
          </div>
        </div>

        {/* Confirmed Revenue */}
        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase font-bold tracking-wider text-slate-400">Confirmed Revenue</span>
            <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-xs">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {formatCurrency(kpis.totalRevenue || 0, 'EUR')}
            </div>
            <div className="text-xs text-slate-500 mt-1 font-medium">Direct bookings total</div>
          </div>
        </div>
      </div>

      {/* Property & Inventory Banner */}
      <div className="p-4 bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl text-white shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-white">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-slate-300">Managed Properties</div>
              <div className="text-sm font-bold">{kpis.totalProperties || 0} Locations</div>
            </div>
          </div>
          <div className="h-8 w-px bg-white/10 hidden sm:block"></div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-white">
              <Bed className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs text-slate-300">Active Suites</div>
              <div className="text-sm font-bold">{kpis.totalRooms || 0} Rooms Online</div>
            </div>
          </div>
        </div>

        <Link
          href="/dashboard/properties"
          className="text-xs font-semibold px-4 py-2 rounded-xl bg-white text-slate-900 hover:bg-slate-100 transition-colors shadow-xs inline-flex items-center gap-1.5"
        >
          <span>Manage Inventory</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Pending Requests Section */}
      <div className="border border-slate-200/80 rounded-2xl bg-white overflow-hidden shadow-card">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Pending Requests Needing Review</h2>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                {pendingReservations.length} Pending
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Review booking requests and 1-click confirm or decline</p>
          </div>
        </div>

        {pendingReservations.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
            <p className="font-semibold text-slate-700">All caught up!</p>
            <p className="text-slate-400 mt-0.5">There are no pending guest reservation requests waiting.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 uppercase tracking-wider text-[10px] font-bold text-slate-400">
                  <th className="py-3 px-5">Booking Ref</th>
                  <th className="py-3 px-5">Guest</th>
                  <th className="py-3 px-5">Property &amp; Suite</th>
                  <th className="py-3 px-5">Dates</th>
                  <th className="py-3 px-5">Estimated Total</th>
                  <th className="py-3 px-5 text-right">Instant Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingReservations.map((res) => {
                  const isActing = actionLoading === res.id;
                  return (
                    <tr key={res.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5 font-mono font-bold text-slate-900">
                        {res.bookingRef}
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-slate-900">{res.guestName}</div>
                        <div className="text-[11px] text-slate-400">{res.guestEmail}</div>
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-slate-900">{res.property?.name}</div>
                        <div className="text-[11px] text-slate-500">{res.room?.name}</div>
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap text-slate-700 font-medium">
                        {formatDate(res.checkIn)} &rarr; {formatDate(res.checkOut)}
                      </td>
                      <td className="py-3.5 px-5 font-bold text-slate-900 whitespace-nowrap">
                        {formatCurrency(res.totalPrice, res.property?.currency || 'EUR')}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => handleStatusChange(res.id, 'CONFIRMED')}
                            disabled={isActing}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 shadow-xs transition-colors disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Confirm</span>
                          </button>
                          <button
                            onClick={() => handleStatusChange(res.id, 'DECLINED')}
                            disabled={isActing}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-rose-200 text-rose-700 rounded-lg hover:bg-rose-50 transition-colors disabled:opacity-50"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Decline</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
