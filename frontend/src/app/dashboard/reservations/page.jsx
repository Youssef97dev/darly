"use client";

import { useEffect, useState } from "react";
import {
  Download,
  Plus,
  Search,
  Check,
  X,
  AlertCircle,
  PhoneCall,
  User,
  Calendar,
  DollarSign,
} from "lucide-react";
import { apiFetch, getAuthToken } from "../../../lib/api";
import { formatCurrency, formatDate } from "../../../lib/utils";
import StatusBadge from "../../../components/StatusBadge";

export default function ReservationsListPage() {
  const [reservations, setReservations] = useState([]);
  const [properties, setProperties] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // Manual Reservation Modal
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualFormData, setManualFormData] = useState({
    propertyId: "",
    roomId: "",
    guestName: "",
    guestEmail: "",
    guestPhone: "",
    guestNotes: "",
    checkIn: "",
    checkOut: "",
    adults: 2,
    children: 0,
    status: "CONFIRMED",
  });

  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const loadProperties = async () => {
    try {
      const data = await apiFetch("/api/properties");
      setProperties(data);
      if (data.length > 0 && !manualFormData.propertyId) {
        setManualFormData((prev) => ({ ...prev, propertyId: data[0].id }));
        loadRoomsForProperty(data[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadRoomsForProperty = async (propId) => {
    if (!propId) return;
    try {
      const data = await apiFetch(`/api/rooms/property/${propId}`);
      setRooms(data);
      if (data.length > 0) {
        setManualFormData((prev) => ({ ...prev, roomId: data[0].id }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadReservations = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedPropertyId) params.append("propertyId", selectedPropertyId);
      if (selectedStatus) params.append("status", selectedStatus);
      if (searchTerm) params.append("search", searchTerm);

      const data = await apiFetch(`/api/reservations?${params.toString()}`);
      setReservations(data);
    } catch (err) {
      setError(err.message || "Failed to load reservations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProperties();
  }, []);

  useEffect(() => {
    loadReservations();
  }, [selectedPropertyId, selectedStatus, searchTerm]);

  const handleStatusChange = async (resId, newStatus) => {
    try {
      setActionLoading(true);
      await apiFetch(`/api/reservations/${resId}/status`, {
        method: "PATCH",
        body: { status: newStatus },
      });
      await loadReservations();
    } catch (err) {
      alert(`Action failed: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCsv = () => {
    const token = getAuthToken();
    const baseUrl =
      process.env.NEXT_PUBLIC_API_URL || "https://darly-api.onrender.com";
    const params = new URLSearchParams();
    if (selectedPropertyId) params.append("propertyId", selectedPropertyId);
    if (selectedStatus) params.append("status", selectedStatus);

    fetch(`${baseUrl}/api/reservations/export/csv?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `reservations-${new Date()
          .toISOString()
          .slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      })
      .catch((err) => alert("Failed to export CSV: " + err.message));
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      await apiFetch("/api/reservations/manual", {
        method: "POST",
        body: manualFormData,
      });
      setIsManualModalOpen(false);
      setManualFormData({
        propertyId: properties[0]?.id || "",
        roomId: "",
        guestName: "",
        guestEmail: "",
        guestPhone: "",
        guestNotes: "",
        checkIn: "",
        checkOut: "",
        adults: 2,
        children: 0,
        status: "CONFIRMED",
      });
      await loadReservations();
    } catch (err) {
      alert(err.message || "Failed to create manual reservation");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200/80">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
            Direct Bookings Ledger
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Reservations
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Browse guest stays, issue status transitions, record manual phone
            bookings, and export ledger
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-700 shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setIsManualModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-xl hover:bg-slate-800 shadow-sm transition-all hover:scale-[1.02]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Manual Booking (Phone/WhatsApp)</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-white border border-slate-200/80 rounded-2xl shadow-card">
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search guest name, email, or ref..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition-all"
          />
        </div>

        {/* Property Filter */}
        <div>
          <select
            value={selectedPropertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
            className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition-all"
          >
            <option value="">All Properties</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition-all"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="DECLINED">DECLINED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </div>
      </div>

      {/* Reservations Table Card */}
      <div className="border border-slate-200/80 rounded-2xl bg-white overflow-hidden shadow-card">
        {loading ? (
          <div className="p-16 text-center text-xs text-slate-400">
            Loading reservations ledger...
          </div>
        ) : reservations.length === 0 ? (
          <div className="p-16 text-center text-xs text-slate-400">
            No reservations found matching your criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 uppercase tracking-wider text-[10px] font-bold text-slate-400">
                  <th className="py-3.5 px-5">Ref</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5">Property &amp; Suite</th>
                  <th className="py-3.5 px-5">Guest Info</th>
                  <th className="py-3.5 px-5">Dates</th>
                  <th className="py-3.5 px-5">Occupancy</th>
                  <th className="py-3.5 px-5">Total</th>
                  <th className="py-3.5 px-5">Source</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reservations.map((res) => (
                  <tr
                    key={res.id}
                    className="hover:bg-slate-50/50 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-mono font-bold text-slate-900">
                      {res.bookingRef}
                    </td>
                    <td className="py-3.5 px-5">
                      <StatusBadge status={res.status} size="sm" />
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-slate-900">
                        {res.property?.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {res.room?.name} ({res.room?.roomType})
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900">
                        {res.guestName}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {res.guestEmail}
                      </div>
                      {res.guestPhone && (
                        <div className="text-[10px] text-slate-400 font-mono">
                          {res.guestPhone}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap text-slate-700 font-medium">
                      {formatDate(res.checkIn)} &rarr;{" "}
                      {formatDate(res.checkOut)}
                    </td>
                    <td className="py-3.5 px-5 text-slate-500 font-medium">
                      {res.adults}A {res.children > 0 ? `${res.children}C` : ""}
                    </td>
                    <td className="py-3.5 px-5 font-bold text-slate-900 whitespace-nowrap">
                      {formatCurrency(
                        res.totalPrice,
                        res.property?.currency || "EUR"
                      )}
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono">
                        {res.source}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        {res.status === "PENDING" && (
                          <>
                            <button
                              onClick={() =>
                                handleStatusChange(res.id, "CONFIRMED")
                              }
                              disabled={actionLoading}
                              className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-semibold hover:bg-emerald-700 shadow-xs transition-colors"
                              title="Confirm booking"
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() =>
                                handleStatusChange(res.id, "DECLINED")
                              }
                              disabled={actionLoading}
                              className="px-2.5 py-1 bg-white text-rose-700 border border-rose-200 rounded-lg text-[11px] font-semibold hover:bg-rose-50 transition-colors"
                              title="Decline request"
                            >
                              Decline
                            </button>
                          </>
                        )}
                        {res.status === "CONFIRMED" && (
                          <button
                            onClick={() =>
                              handleStatusChange(res.id, "CANCELLED")
                            }
                            disabled={actionLoading}
                            className="px-2.5 py-1 bg-white text-slate-600 border border-slate-200 rounded-lg text-[11px] font-semibold hover:bg-slate-100 transition-colors"
                            title="Cancel booking"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manual Reservation Modal */}
      {isManualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col max-h-[90vh] shadow-modal animate-in fade-in-0 zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">
                  Direct Entry
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Add Manual Booking (Phone / WhatsApp)
                </h3>
              </div>
              <button onClick={() => setIsManualModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form
              onSubmit={handleManualSubmit}
              className="p-6 overflow-y-auto space-y-4 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Property
                  </label>
                  <select
                    required
                    value={manualFormData.propertyId}
                    onChange={(e) => {
                      setManualFormData({
                        ...manualFormData,
                        propertyId: e.target.value,
                      });
                      loadRoomsForProperty(e.target.value);
                    }}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white text-sm"
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Suite
                  </label>
                  <select
                    required
                    value={manualFormData.roomId}
                    onChange={(e) =>
                      setManualFormData({
                        ...manualFormData,
                        roomId: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white text-sm"
                  >
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.roomType})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Guest Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={manualFormData.guestName}
                    onChange={(e) =>
                      setManualFormData({
                        ...manualFormData,
                        guestName: e.target.value,
                      })
                    }
                    placeholder="Guest Name"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Guest Email
                  </label>
                  <input
                    type="email"
                    required
                    value={manualFormData.guestEmail}
                    onChange={(e) =>
                      setManualFormData({
                        ...manualFormData,
                        guestEmail: e.target.value,
                      })
                    }
                    placeholder="guest@example.com"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 font-medium mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={manualFormData.guestPhone}
                    onChange={(e) =>
                      setManualFormData({
                        ...manualFormData,
                        guestPhone: e.target.value,
                      })
                    }
                    placeholder="+212 600 000 000"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Initial Status
                  </label>
                  <select
                    value={manualFormData.status}
                    onChange={(e) =>
                      setManualFormData({
                        ...manualFormData,
                        status: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white text-sm"
                  >
                    <option value="CONFIRMED">CONFIRMED (Lock Dates)</option>
                    <option value="PENDING">PENDING</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Check-in Date
                  </label>
                  <input
                    type="date"
                    required
                    value={manualFormData.checkIn}
                    onChange={(e) =>
                      setManualFormData({
                        ...manualFormData,
                        checkIn: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Check-out Date
                  </label>
                  <input
                    type="date"
                    required
                    value={manualFormData.checkOut}
                    onChange={(e) =>
                      setManualFormData({
                        ...manualFormData,
                        checkOut: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Adults
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={manualFormData.adults}
                    onChange={(e) =>
                      setManualFormData({
                        ...manualFormData,
                        adults: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-slate-500 font-medium mb-1">
                    Children
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={manualFormData.children}
                    onChange={(e) =>
                      setManualFormData({
                        ...manualFormData,
                        children: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-medium mb-1">
                  Special Notes
                </label>
                <textarea
                  rows={2}
                  value={manualFormData.guestNotes}
                  onChange={(e) =>
                    setManualFormData({
                      ...manualFormData,
                      guestNotes: e.target.value,
                    })
                  }
                  placeholder="e.g. Deposit collected via WhatsApp bank transfer"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full py-3 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 shadow-sm transition-all"
                >
                  {actionLoading ? "Saving..." : "Create & Lock Reservation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
