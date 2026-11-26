'use client';

import { useEffect, useState } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  X, 
  Check, 
  AlertCircle, 
  Ban, 
  Calendar as CalendarIcon,
  User,
  Mail,
  Phone,
  Clock,
  Sparkles
} from 'lucide-react';
import { apiFetch } from '../../../lib/api';
import { formatCurrency, formatDate } from '../../../lib/utils';
import StatusBadge from '../../../components/StatusBadge';

export default function ReservationCalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [calendarData, setCalendarData] = useState([]);
  const [loading, setLoading] = useState(true);

  // Drawer & Modal States
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [blockFormData, setBlockFormData] = useState({
    roomId: '',
    startDate: '',
    endDate: '',
    reason: 'Scheduled Maintenance'
  });
  const [selectedBlock, setSelectedBlock] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Month calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const loadProperties = async () => {
    try {
      const data = await apiFetch('/api/properties');
      setProperties(data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadCalendar = async () => {
    try {
      setLoading(true);
      const query = selectedPropertyId ? `?propertyId=${selectedPropertyId}` : '';
      const data = await apiFetch(`/api/reservations/calendar${query}`);
      setCalendarData(data);
    } catch (err) {
      console.error('Failed to load calendar data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProperties();
  }, []);

  useEffect(() => {
    loadCalendar();
  }, [selectedPropertyId]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const getBookingForDay = (room, day) => {
    const dayStart = new Date(year, month, day, 0, 0, 0).getTime();
    const dayEnd = new Date(year, month, day, 23, 59, 59).getTime();

    for (const res of room.reservations || []) {
      const cIn = new Date(res.checkIn).getTime();
      const cOut = new Date(res.checkOut).getTime();
      if (dayStart < cOut && dayEnd > cIn) {
        return { type: 'reservation', data: res };
      }
    }

    for (const block of room.blockedDates || []) {
      const bIn = new Date(block.startDate).getTime();
      const bOut = new Date(block.endDate).getTime();
      if (dayStart < bOut && dayEnd > bIn) {
        return { type: 'blocked', data: block };
      }
    }

    return null;
  };

  const handleStatusChange = async (resId, newStatus) => {
    try {
      setActionLoading(true);
      await apiFetch(`/api/reservations/${resId}/status`, {
        method: 'PATCH',
        body: { status: newStatus }
      });
      setSelectedBooking(null);
      await loadCalendar();
    } catch (err) {
      alert(`Failed to update status: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateBlock = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      await apiFetch('/api/blocked-dates', {
        method: 'POST',
        body: blockFormData
      });
      setIsBlockModalOpen(false);
      setBlockFormData({ roomId: '', startDate: '', endDate: '', reason: 'Scheduled Maintenance' });
      await loadCalendar();
    } catch (err) {
      alert(`Failed to block dates: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteBlock = async (blockId) => {
    if (!confirm('Unblock these dates?')) return;
    try {
      setActionLoading(true);
      await apiFetch(`/api/blocked-dates/${blockId}`, { method: 'DELETE' });
      setSelectedBlock(null);
      await loadCalendar();
    } catch (err) {
      alert(`Failed to remove block: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const allRooms = calendarData.flatMap(prop => 
    (prop.rooms || []).map(room => ({ ...room, propertyName: prop.name, currency: prop.currency }))
  );

  return (
    <div className="space-y-6">
      {/* Top Header & Timeline Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200/80">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
            Timeline Occupancy
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reservation Calendar</h1>
          <p className="text-xs text-slate-500 mt-1">
            Visual room availability matrix, guest stay spans, and date blockouts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Property Selector */}
          <select
            value={selectedPropertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
            className="px-3.5 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white text-slate-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          >
            <option value="">All Properties</option>
            {properties.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          {/* Month Stepper */}
          <div className="flex items-center border border-slate-200 rounded-xl bg-white shadow-xs p-0.5">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 text-xs font-bold text-slate-900 min-w-[130px] text-center">
              {monthNames[month]} {year}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleToday}
            className="px-3.5 py-2 text-xs font-semibold border border-slate-200 bg-white text-slate-700 rounded-xl hover:bg-slate-50 shadow-xs transition-colors"
          >
            Today
          </button>

          <button
            onClick={() => {
              if (allRooms.length > 0 && !blockFormData.roomId) {
                setBlockFormData(prev => ({ ...prev, roomId: allRooms[0].id }));
              }
              setIsBlockModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-xl hover:bg-slate-800 shadow-sm transition-all hover:scale-[1.02]"
          >
            <Ban className="w-3.5 h-3.5" />
            <span>Block Dates</span>
          </button>
        </div>
      </div>

      {/* Legend Bar */}
      <div className="flex items-center gap-6 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-xs"></span>
          <span className="font-medium text-slate-700">Confirmed Booking</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-xs"></span>
          <span className="font-medium text-slate-700">Pending Review</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shadow-xs"></span>
          <span className="font-medium text-slate-700">Blocked (Maintenance/OTA)</span>
        </div>
      </div>

      {/* Calendar Timeline Grid */}
      <div className="border border-slate-200/80 rounded-2xl bg-white overflow-hidden shadow-card">
        {loading ? (
          <div className="p-16 text-center text-xs text-slate-400">Loading timeline grid...</div>
        ) : allRooms.length === 0 ? (
          <div className="p-16 text-center text-xs text-slate-400">No rooms found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-500">
                  <th className="p-4 w-64 min-w-[220px] sticky left-0 bg-slate-50/95 backdrop-blur-sm z-10 border-r border-slate-200/80">
                    Room Suite
                  </th>
                  {daysArray.map((day) => {
                    const d = new Date(year, month, day);
                    const isToday = new Date().toDateString() === d.toDateString();
                    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                    const dayLabel = d.toLocaleDateString('en-US', { weekday: 'narrow' });

                    return (
                      <th
                        key={day}
                        className={`p-2 text-center min-w-[36px] border-r border-slate-100 ${
                          isToday ? 'bg-slate-900 text-white font-extrabold' : isWeekend ? 'bg-slate-100/40 text-slate-600' : 'text-slate-500'
                        }`}
                      >
                        <div className="font-mono text-xs">{day}</div>
                        <div className={`text-[10px] uppercase ${isToday ? 'text-slate-300' : 'text-slate-400'}`}>
                          {dayLabel}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {allRooms.map((room) => (
                  <tr key={room.id} className="hover:bg-slate-50/40 transition-colors">
                    {/* Sticky Room Label */}
                    <td className="p-4 sticky left-0 bg-white/95 backdrop-blur-sm z-10 border-r border-slate-200/80 shadow-xs">
                      <div className="font-bold text-slate-900 truncate">{room.name}</div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">
                        {room.propertyName} &bull; {room.roomType}
                      </div>
                    </td>

                    {/* Day Cells */}
                    {daysArray.map((day) => {
                      const booking = getBookingForDay(room, day);

                      if (!booking) {
                        return (
                          <td
                            key={day}
                            className="p-0 border-r border-slate-100 h-14 text-center align-middle hover:bg-slate-100/60 cursor-pointer transition-colors"
                            onClick={() => {
                              const dtStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                              setBlockFormData({
                                roomId: room.id,
                                startDate: dtStr,
                                endDate: dtStr,
                                reason: 'Manual Block'
                              });
                              setIsBlockModalOpen(true);
                            }}
                          ></td>
                        );
                      }

                      if (booking.type === 'blocked') {
                        return (
                          <td
                            key={day}
                            onClick={() => setSelectedBlock(booking.data)}
                            className="p-1 border-r border-slate-100 h-14 align-middle cursor-pointer"
                            title={`Blocked: ${booking.data.reason || 'Maintenance'}`}
                          >
                            <div className="h-full w-full bg-slate-200/80 text-slate-600 rounded-lg flex items-center justify-center font-mono text-[10px] hover:bg-slate-300 transition-colors shadow-xs">
                              <Ban className="w-3.5 h-3.5 text-slate-500" />
                            </div>
                          </td>
                        );
                      }

                      // Reservation
                      const res = booking.data;
                      const isConfirmed = res.status === 'CONFIRMED';
                      const cellStyle = isConfirmed
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                        : 'bg-amber-500 hover:bg-amber-600 text-white shadow-xs';

                      return (
                        <td
                          key={day}
                          onClick={() => setSelectedBooking({ ...res, roomName: room.name, propertyName: room.propertyName, currency: room.currency })}
                          className="p-1 border-r border-slate-100 h-14 align-middle cursor-pointer"
                          title={`${res.guestName} (${res.status})`}
                        >
                          <div className={`h-full w-full ${cellStyle} rounded-lg flex flex-col justify-center px-1.5 text-[10px] leading-tight font-semibold truncate transition-transform hover:scale-[1.03]`}>
                            <span className="truncate">{res.guestName.split(' ')[0]}</span>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modern Slide-Drawer: Booking Details */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs transition-opacity">
          <div className="w-full max-w-md bg-white h-full border-l border-slate-200/80 shadow-modal flex flex-col justify-between animate-in slide-in-from-right duration-200">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                  Direct Reservation
                </span>
                <h3 className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                  {selectedBooking.bookingRef}
                </h3>
              </div>
              <button
                onClick={() => setSelectedBooking(null)}
                className="p-2 text-slate-400 hover:text-slate-900 rounded-xl hover:bg-slate-200/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-6 overflow-y-auto space-y-6 text-sm flex-1">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="text-xs font-semibold text-slate-500">Current Status</span>
                <StatusBadge status={selectedBooking.status} />
              </div>

              {/* Guest Information */}
              <div className="space-y-3">
                <h4 className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
                  Guest Contact
                </h4>
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-2">
                  <div className="flex items-center gap-2.5 font-bold text-slate-900">
                    <User className="w-4 h-4 text-slate-500" />
                    <span>{selectedBooking.guestName}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-slate-600">
                    <Mail className="w-4 h-4 text-slate-400" />
                    <span>{selectedBooking.guestEmail}</span>
                  </div>
                  {selectedBooking.guestPhone && (
                    <div className="flex items-center gap-2.5 text-xs text-slate-600">
                      <Phone className="w-4 h-4 text-slate-400" />
                      <span>{selectedBooking.guestPhone}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Stay Particulars */}
              <div className="space-y-3">
                <h4 className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
                  Stay Details
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Check-in</span>
                    <span className="font-bold text-slate-900 text-sm mt-0.5 block">{formatDate(selectedBooking.checkIn)}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Check-out</span>
                    <span className="font-bold text-slate-900 text-sm mt-0.5 block">{formatDate(selectedBooking.checkOut)}</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 text-xs">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Suite</span>
                  <span className="font-bold text-slate-900 mt-0.5 block">
                    {selectedBooking.propertyName} &bull; {selectedBooking.roomName}
                  </span>
                  <span className="text-slate-500 mt-1 block">
                    {selectedBooking.adults} Adults {selectedBooking.children > 0 ? `, ${selectedBooking.children} Children` : ''}
                  </span>
                </div>
              </div>

              {/* Total Price */}
              <div className="p-4 rounded-xl bg-slate-900 text-white flex items-center justify-between shadow-xs">
                <span className="text-xs text-slate-300 font-medium">Total Booking Amount</span>
                <span className="text-xl font-bold tracking-tight">
                  {formatCurrency(selectedBooking.totalPrice, selectedBooking.currency || 'EUR')}
                </span>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="p-6 border-t border-slate-100 bg-slate-50/70 space-y-2">
              {selectedBooking.status === 'PENDING' && (
                <button
                  onClick={() => handleStatusChange(selectedBooking.id, 'CONFIRMED')}
                  disabled={actionLoading}
                  className="w-full py-3 bg-emerald-600 text-white font-semibold text-xs rounded-xl hover:bg-emerald-700 shadow-sm transition-colors flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Confirm Stay &amp; Notify Guest</span>
                </button>
              )}

              {selectedBooking.status !== 'CANCELLED' && selectedBooking.status !== 'DECLINED' && (
                <button
                  onClick={() => handleStatusChange(selectedBooking.id, selectedBooking.status === 'PENDING' ? 'DECLINED' : 'CANCELLED')}
                  disabled={actionLoading}
                  className="w-full py-3 bg-white border border-rose-200 text-rose-700 font-semibold text-xs rounded-xl hover:bg-rose-50 shadow-xs transition-colors"
                >
                  {selectedBooking.status === 'PENDING' ? 'Decline Request' : 'Cancel Reservation'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Blocked Date Detail Modal */}
      {selectedBlock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-modal">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Blocked Date Interval</h3>
              <button onClick={() => setSelectedBlock(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="text-xs space-y-2 text-slate-600">
              <p><strong>Reason:</strong> {selectedBlock.reason || 'Manual Block'}</p>
              <p><strong>Dates:</strong> {formatDate(selectedBlock.startDate)} &rarr; {formatDate(selectedBlock.endDate)}</p>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => setSelectedBlock(null)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50"
              >
                Close
              </button>
              <button
                onClick={() => handleDeleteBlock(selectedBlock.id)}
                disabled={actionLoading}
                className="px-3.5 py-2 text-xs font-semibold bg-rose-600 text-white rounded-xl hover:bg-rose-700 shadow-xs"
              >
                Unblock Dates
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Block Dates Modal */}
      {isBlockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-modal animate-in fade-in-0 zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">Inventory Lock</span>
                <h3 className="text-base font-bold text-slate-900">Block Room Dates</h3>
              </div>
              <button onClick={() => setIsBlockModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreateBlock} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">Select Suite</label>
                <select
                  required
                  value={blockFormData.roomId}
                  onChange={e => setBlockFormData({ ...blockFormData, roomId: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                >
                  <option value="">Select Room...</option>
                  {allRooms.map(r => (
                    <option key={r.id} value={r.id}>{r.propertyName} - {r.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={blockFormData.startDate}
                    onChange={e => setBlockFormData({ ...blockFormData, startDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={blockFormData.endDate}
                    onChange={e => setBlockFormData({ ...blockFormData, endDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">Reason for Blocking</label>
                <input
                  type="text"
                  required
                  value={blockFormData.reason}
                  onChange={e => setBlockFormData({ ...blockFormData, reason: e.target.value })}
                  placeholder="e.g. Scheduled Painting, External OTA Booking"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full py-3 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 shadow-sm transition-all"
                >
                  {actionLoading ? 'Saving Block...' : 'Block Selected Dates'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
