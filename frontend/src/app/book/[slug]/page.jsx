"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  Calendar as CalendarIcon,
  Users,
  ArrowRight,
  Check,
  ExternalLink,
  Images,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  MapPin,
  X,
  ShieldCheck,
  Coffee,
  Wifi,
  ChevronRight,
} from "lucide-react";
import { formatCurrency, formatDate, getImageUrl } from "../../../lib/utils";
import GalleryModal from "../../../components/GalleryModal";
import DarlyLogo from "../../../components/DarlyLogo";

export default function PublicBookingEnginePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params.slug;

  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);

  const [property, setProperty] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [nights, setNights] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [galleryState, setGalleryState] = useState({
    isOpen: false,
    images: [],
    title: "",
  });

  const [selectedRoomForBooking, setSelectedRoomForBooking] = useState(null);
  const [guestFormData, setGuestFormData] = useState({
    guestName: "",
    guestEmail: "",
    guestPhone: "",
    guestNotes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [confirmedReservation, setConfirmedReservation] = useState(null);

  useEffect(() => {
    const qCheckIn = searchParams.get("checkIn");
    const qCheckOut = searchParams.get("checkOut");
    const qAdults = searchParams.get("adults");
    const qChildren = searchParams.get("children");

    if (qCheckIn && qCheckOut) {
      setCheckIn(qCheckIn);
      setCheckOut(qCheckOut);
    } else {
      const d1 = new Date();
      d1.setDate(d1.getDate() + 1);
      const d2 = new Date();
      d2.setDate(d2.getDate() + 4);

      setCheckIn(d1.toISOString().slice(0, 10));
      setCheckOut(d2.toISOString().slice(0, 10));
    }

    if (qAdults) setAdults(Number(qAdults) || 2);
    if (qChildren) setChildren(Number(qChildren) || 0);
  }, [searchParams]);

  const fetchAvailability = async () => {
    if (!slug) return;
    try {
      setLoading(true);
      setError("");
      const baseUrl =
        process.env.NEXT_PUBLIC_API_URL || "https://darly-api.onrender.com";
      const q = new URLSearchParams({
        adults: String(adults),
        children: String(children),
        ...(checkIn && { checkIn }),
        ...(checkOut && { checkOut }),
      });

      const res = await fetch(
        `${baseUrl}/api/rooms/public/availability/${slug}?${q.toString()}`
      );
      if (!res.ok) {
        throw new Error("Failed to load property availability");
      }
      const data = await res.json();
      setProperty(data.property);
      setRooms(data.rooms || []);
      setNights(data.nights || 1);
    } catch (err) {
      setError(err.message || "Error fetching availability");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (checkIn && checkOut) {
      fetchAvailability();
    }
  }, [slug, checkIn, checkOut, adults, children]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchAvailability();
  };

  const openGallery = (room) => {
    const allImages = [
      room.coverImage,
      ...(Array.isArray(room.galleryImages) ? room.galleryImages : []),
    ].filter(Boolean);

    setGalleryState({
      isOpen: true,
      images: allImages,
      title: `${room.name} — Photo Gallery`,
    });
  };

  const handleReservationSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRoomForBooking || !property) return;

    try {
      setSubmitting(true);
      const baseUrl =
        process.env.NEXT_PUBLIC_API_URL || "https://darly-api.onrender.com";
      const payload = {
        propertyId: property.id,
        roomId: selectedRoomForBooking.id,
        guestName: guestFormData.guestName,
        guestEmail: guestFormData.guestEmail,
        guestPhone: guestFormData.guestPhone,
        guestNotes: guestFormData.guestNotes,
        checkIn,
        checkOut,
        adults,
        children,
      };

      const res = await fetch(`${baseUrl}/api/reservations/public`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to submit reservation");
      }

      setConfirmedReservation(data.reservation);
      setSelectedRoomForBooking(null);
    } catch (err) {
      alert(`Booking Error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !property) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-400 text-xs">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="font-medium text-slate-600">
            Connecting to {slug} reservation engine...
          </p>
        </div>
      </div>
    );
  }

  if (error && !property) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full p-8 border border-slate-200 bg-white text-center rounded-2xl shadow-card space-y-4">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">
            Property Not Found
          </h2>
          <p className="text-xs text-slate-500">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/60 pb-24">
      {/* Property Glass Topbar */}
      <header className="glass-header sticky top-0 z-30 border-b border-slate-200/70 transition-all">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-xs tracking-wider shadow-xs">
              {property?.name?.slice(0, 2).toUpperCase() || "PH"}
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block leading-none">
                {property?.type}
              </span>
              <h1 className="text-base font-bold tracking-tight text-slate-900 leading-tight">
                {property?.name}
              </h1>
            </div>
            {property?.city && (
              <span className="text-xs text-slate-400 hidden sm:inline-flex items-center gap-1 ml-2">
                &bull; <MapPin className="w-3 h-3 text-slate-400" />{" "}
                {property.city}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {property?.websiteUrl && (
              <a
                href={property.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 shadow-xs inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Official Website</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Property Hero Section */}
      <section className="bg-white border-b border-slate-200/80 py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start justify-between gap-8">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Direct Best Rate Guaranteed</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              {property?.name}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
              {property?.description ||
                "Select your arrival and departure dates below to browse real-time available suites and reserve directly with immediate confirmation."}
            </p>
          </div>

          <div className="text-xs text-slate-600 space-y-2 bg-slate-50/80 p-5 border border-slate-200/70 rounded-2xl shrink-0 shadow-xs">
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>
                Check-in from{" "}
                <strong>{property?.checkInTime || "15:00"}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>
                Check-out until{" "}
                <strong>{property?.checkOutTime || "11:00"}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2 pt-1 border-t border-slate-200/60">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                Direct Property Contact:{" "}
                <strong>{property?.contactEmail}</strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Modern Floating Search Bar */}
      <div className="max-w-6xl mx-auto px-6 -mt-6 relative z-20">
        <form
          onSubmit={handleSearch}
          className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-[0_12px_36px_rgba(15,23,42,0.08)]"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5">
                Check-in Date
              </label>
              <input
                type="date"
                required
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 bg-white"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5">
                Check-out Date
              </label>
              <input
                type="date"
                required
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 bg-white"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5">
                Adults
              </label>
              <select
                value={adults}
                onChange={(e) => setAdults(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 bg-white"
              >
                {[1, 2, 3, 4, 5, 6].map((num) => (
                  <option key={num} value={num}>
                    {num} Adult{num > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5">
                Children
              </label>
              <select
                value={children}
                onChange={(e) => setChildren(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 bg-white"
              >
                {[0, 1, 2, 3, 4].map((num) => (
                  <option key={num} value={num}>
                    {num} Children
                  </option>
                ))}
              </select>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-slate-900 text-white font-semibold text-xs rounded-xl hover:bg-slate-800 shadow-sm transition-all hover:scale-[1.02] disabled:opacity-50"
              >
                {loading ? "Checking..." : "Check Availability"}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Main Room Cards Area */}
      <main className="max-w-6xl mx-auto px-6 mt-10 space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Available Room Suites ({rooms.filter((r) => r.isAvailable).length}{" "}
              available)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Stay:{" "}
              <strong>
                {formatDate(checkIn)} &rarr; {formatDate(checkOut)}
              </strong>{" "}
              ({nights} night{nights > 1 ? "s" : ""})
            </p>
          </div>
        </div>

        {/* Room Suites List */}
        <div className="space-y-6">
          {rooms.map((room) => {
            const isSoldOut = !room.isAvailable;
            const amenitiesList = Array.isArray(room.amenities)
              ? room.amenities
              : [];

            return (
              <div
                key={room.id}
                className={`border rounded-2xl bg-white overflow-hidden shadow-card transition-all duration-200 ${
                  isSoldOut
                    ? "opacity-70 border-slate-200/60 bg-slate-50/40"
                    : "border-slate-200/80 hover:shadow-card-hover"
                }`}
              >
                <div className="grid grid-cols-1 md:grid-cols-12">
                  {/* Suite Image Thumbnail */}
                  <div className="md:col-span-5 relative aspect-[16/10] md:aspect-auto bg-slate-100 overflow-hidden border-b md:border-b-0 md:border-r border-slate-100 group">
                    <img
                      src={getImageUrl(room.coverImage)}
                      alt={room.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    />
                    <button
                      type="button"
                      onClick={() => openGallery(room)}
                      className="absolute bottom-3.5 left-3.5 bg-white/95 backdrop-blur-md text-slate-900 text-xs px-3 py-1.5 font-bold rounded-xl border border-slate-200/60 hover:bg-white inline-flex items-center gap-1.5 shadow-sm transition-all"
                    >
                      <Images className="w-3.5 h-3.5 text-slate-600" />
                      <span>
                        Photos ({1 + (room.galleryImages?.length || 0)})
                      </span>
                    </button>
                  </div>

                  {/* Suite Information */}
                  <div className="md:col-span-7 p-6 md:p-8 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
                          {room.roomType}
                        </span>
                        {isSoldOut ? (
                          <span className="text-xs px-2.5 py-1 font-semibold bg-rose-50 text-rose-800 border border-rose-200/80 rounded-full">
                            {room.reason || "Sold Out for Selected Dates"}
                          </span>
                        ) : (
                          <span className="text-xs px-2.5 py-1 font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80 rounded-full flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            <span>Available ({room.availableUnits} left)</span>
                          </span>
                        )}
                      </div>

                      <h4 className="text-2xl font-bold text-slate-900 mb-2">
                        {room.name}
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed mb-4">
                        {room.description ||
                          "Spacious artisan room with curated furnishings and peaceful atmosphere."}
                      </p>

                      {/* Specs */}
                      <div className="flex flex-wrap gap-2 text-xs text-slate-500 mb-4 pb-4 border-b border-slate-100">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-medium">
                          {room.maxAdults} Adults
                        </span>
                        {room.maxChildren > 0 && (
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-medium">
                            {room.maxChildren} Children
                          </span>
                        )}
                        {room.sizeSqm && (
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-medium">
                            {room.sizeSqm} m²
                          </span>
                        )}
                        {room.bedConfig && (
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-medium">
                            {room.bedConfig}
                          </span>
                        )}
                        {room.minStayNights > 1 && (
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-medium">
                            Min {room.minStayNights} nights
                          </span>
                        )}
                      </div>

                      {/* Amenities Pills */}
                      {amenitiesList.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-6">
                          {amenitiesList.map((amenity, idx) => (
                            <span
                              key={idx}
                              className="text-[11px] px-2.5 py-0.5 bg-slate-100 text-slate-700 rounded-md border border-slate-200/60 font-medium"
                            >
                              {amenity}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Pricing & Reservation CTA */}
                    <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="text-xs text-slate-400 font-medium">
                          {formatCurrency(
                            room.basePricePerNight,
                            property?.currency
                          )}{" "}
                          / night
                        </div>
                        <div className="text-2xl font-extrabold text-slate-900 tracking-tight">
                          {formatCurrency(
                            room.calculatedTotalPrice,
                            property?.currency
                          )}
                          <span className="text-xs font-normal text-slate-500 ml-1.5">
                            for {nights} night{nights > 1 ? "s" : ""} (taxes
                            included)
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => setSelectedRoomForBooking(room)}
                        disabled={isSoldOut}
                        className={`px-7 py-3 font-semibold text-xs rounded-xl inline-flex items-center justify-center gap-2 shadow-sm transition-all ${
                          isSoldOut
                            ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                            : "bg-slate-900 text-white hover:bg-slate-800 hover:scale-[1.02]"
                        }`}
                      >
                        <span>{isSoldOut ? "Sold Out" : "Reserve Suite"}</span>
                        {!isSoldOut && <ArrowRight className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Powered by Darly Brand Footer */}
      <footer className="mt-16 text-center text-xs text-slate-400 flex items-center justify-center gap-1.5 select-none">
        <span>Powered by</span>
        <DarlyLogo iconOnly className="scale-75" />
        <span className="font-bold text-slate-700 tracking-tight">Darly</span>
      </footer>

      {/* Reservation Form Drawer / Modal */}
      {selectedRoomForBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col max-h-[92vh] shadow-modal animate-in fade-in-0 zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-white">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">
                  Direct Booking
                </span>
                <h3 className="text-lg font-bold text-slate-900">
                  {selectedRoomForBooking.name}
                </h3>
              </div>
              <button
                onClick={() => setSelectedRoomForBooking(null)}
                className="p-1.5 text-slate-400 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 bg-slate-50/80 border-b border-slate-100 text-xs text-slate-700 flex justify-between items-center">
              <div>
                <div>
                  Stay:{" "}
                  <strong>
                    {formatDate(checkIn)} &rarr; {formatDate(checkOut)}
                  </strong>{" "}
                  ({nights} nights)
                </div>
                <div className="text-slate-500 mt-0.5">
                  Guests:{" "}
                  <strong>
                    {adults} Adults{" "}
                    {children > 0 ? `, ${children} Children` : ""}
                  </strong>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-slate-400 uppercase font-bold">
                  Estimated Total
                </div>
                <div className="text-xl font-extrabold text-slate-900">
                  {formatCurrency(
                    selectedRoomForBooking.calculatedTotalPrice,
                    property?.currency
                  )}
                </div>
              </div>
            </div>

            <form
              onSubmit={handleReservationSubmit}
              className="p-6 overflow-y-auto space-y-4 text-xs"
            >
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Primary Guest Full Name{" "}
                  <span className="font-extrabold text-slate-900">
                    (Required)
                  </span>
                </label>
                <input
                  type="text"
                  required
                  value={guestFormData.guestName}
                  onChange={(e) =>
                    setGuestFormData({
                      ...guestFormData,
                      guestName: e.target.value,
                    })
                  }
                  placeholder="e.g. Eleanor Vance"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Email Address for Official Confirmation{" "}
                  <span className="font-extrabold text-slate-900">
                    (Required)
                  </span>
                </label>
                <input
                  type="email"
                  required
                  value={guestFormData.guestEmail}
                  onChange={(e) =>
                    setGuestFormData({
                      ...guestFormData,
                      guestEmail: e.target.value,
                    })
                  }
                  placeholder="eleanor@example.com"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  value={guestFormData.guestPhone}
                  onChange={(e) =>
                    setGuestFormData({
                      ...guestFormData,
                      guestPhone: e.target.value,
                    })
                  }
                  placeholder="+44 7700 900000"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Special Requests / Arrival Time (Optional)
                </label>
                <textarea
                  rows={3}
                  value={guestFormData.guestNotes}
                  onChange={(e) =>
                    setGuestFormData({
                      ...guestFormData,
                      guestNotes: e.target.value,
                    })
                  }
                  placeholder="Dietary preferences, anticipated arrival time, airport transfer inquiries..."
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-slate-900 text-white font-semibold text-xs rounded-xl hover:bg-slate-800 shadow-sm transition-all hover:scale-[1.01] disabled:opacity-50"
                >
                  {submitting
                    ? "Submitting Request..."
                    : "Confirm Reservation Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Screen Modal */}
      {confirmedReservation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white border border-slate-200/80 rounded-2xl p-8 space-y-6 text-center shadow-modal animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto border border-emerald-200 shadow-xs">
              <Check className="w-7 h-7" />
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-700 block">
                Booking Request Submitted
              </span>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">
                Thank You, {confirmedReservation.guestName}!
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Your reservation request has been securely dispatched to the
                management team of <strong>{property?.name}</strong>.
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/70 text-left text-xs space-y-2.5 font-mono">
              <div className="flex justify-between border-b border-slate-200/60 pb-2">
                <span className="text-slate-400">Booking Ref:</span>
                <span className="font-bold text-slate-900">
                  {confirmedReservation.bookingRef}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Status:</span>
                <span className="text-amber-800 font-semibold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  PENDING REVIEW
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Stay Dates:</span>
                <span className="text-slate-800">
                  {formatDate(confirmedReservation.checkIn)} &rarr;{" "}
                  {formatDate(confirmedReservation.checkOut)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total Price:</span>
                <span className="font-bold text-slate-900">
                  {formatCurrency(
                    confirmedReservation.totalPrice,
                    property?.currency
                  )}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              An acknowledgment email has been sent to{" "}
              <strong>{confirmedReservation.guestEmail}</strong>. Our staff will
              review your booking and provide an official confirmation shortly.
            </p>

            <button
              onClick={() => {
                setConfirmedReservation(null);
                fetchAvailability();
              }}
              className="w-full py-3 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 shadow-sm transition-all"
            >
              Done &amp; Return
            </button>
          </div>
        </div>
      )}

      {/* Photo Gallery Modal */}
      <GalleryModal
        isOpen={galleryState.isOpen}
        onClose={() =>
          setGalleryState({ isOpen: false, images: [], title: "" })
        }
        images={galleryState.images}
        title={galleryState.title}
      />
    </div>
  );
}
