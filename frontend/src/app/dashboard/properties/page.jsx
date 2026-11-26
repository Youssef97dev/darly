'use client';

import { useEffect, useState } from 'react';
import { 
  Building2, 
  Bed, 
  Plus, 
  Trash2, 
  Edit3, 
  ExternalLink, 
  Upload, 
  Image as ImageIcon,
  Check,
  X,
  AlertCircle,
  MapPin,
  Clock,
  Sparkles
} from 'lucide-react';
import { apiFetch } from '../../../lib/api';
import { formatCurrency, getImageUrl } from '../../../lib/utils';

export default function PropertiesManagerPage() {
  const [properties, setProperties] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roomsLoading, setRoomsLoading] = useState(false);

  // Property Modal State
  const [isPropertyModalOpen, setIsPropertyModalOpen] = useState(false);
  const [propertyFormData, setPropertyFormData] = useState({
    name: '',
    slug: '',
    type: 'RIAD',
    contactEmail: '',
    phone: '',
    websiteUrl: '',
    address: '',
    city: '',
    currency: 'EUR',
    description: '',
    checkInTime: '15:00',
    checkOutTime: '11:00',
    coverImage: ''
  });

  // Room Modal State
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [roomFormData, setRoomFormData] = useState({
    name: '',
    roomType: 'Suite',
    basePricePerNight: '',
    maxAdults: 2,
    coverImage: '',
    maxChildren: 0,
    description: '',
    sizeSqm: '',
    bedConfig: '',
    amenities: 'Wi-Fi, Air Conditioning, Breakfast Included',
    galleryImages: [],
    minStayNights: 1,
    quantity: 1,
    isActive: true
  });

  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [error, setError] = useState('');

  const loadProperties = async () => {
    try {
      setLoading(true);
      const data = await apiFetch('/api/properties');
      setProperties(data);
      if (data.length > 0 && !selectedProperty) {
        setSelectedProperty(data[0]);
      } else if (selectedProperty) {
        const updated = data.find(p => p.id === selectedProperty.id);
        if (updated) setSelectedProperty(updated);
      }
    } catch (err) {
      setError(err.message || 'Failed to load properties');
    } finally {
      setLoading(false);
    }
  };

  const loadRooms = async (propId) => {
    if (!propId) return;
    try {
      setRoomsLoading(true);
      const data = await apiFetch(`/api/rooms/property/${propId}`);
      setRooms(data);
    } catch (err) {
      setError(err.message || 'Failed to load rooms');
    } finally {
      setRoomsLoading(false);
    }
  };

  useEffect(() => {
    loadProperties();
  }, []);

  useEffect(() => {
    if (selectedProperty) {
      loadRooms(selectedProperty.id);
    }
  }, [selectedProperty?.id]);

  const handleCoverUpload = async (e, folder = 'rooms') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    try {
      setUploadingCover(true);
      const res = await apiFetch(`/api/upload/single?folder=${folder}`, {
        method: 'POST',
        body: formData,
        isFormData: true
      });
      if (folder === 'properties') {
        setPropertyFormData(prev => ({ ...prev, coverImage: res.url }));
      } else {
        setRoomFormData(prev => ({ ...prev, coverImage: res.url }));
      }
    } catch (err) {
      alert(`Image upload failed: ${err.message}`);
    } finally {
      setUploadingCover(false);
    }
  };

  const handleGalleryUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('images', files[i]);
    }

    try {
      setUploadingGallery(true);
      const res = await apiFetch('/api/upload/multiple?folder=rooms', {
        method: 'POST',
        body: formData,
        isFormData: true
      });
      setRoomFormData(prev => ({
        ...prev,
        galleryImages: [...prev.galleryImages, ...res.urls]
      }));
    } catch (err) {
      alert(`Gallery upload failed: ${err.message}`);
    } finally {
      setUploadingGallery(false);
    }
  };

  const handlePropertySubmit = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/properties', {
        method: 'POST',
        body: propertyFormData
      });
      setIsPropertyModalOpen(false);
      setPropertyFormData({
        name: '',
        slug: '',
        type: 'RIAD',
        contactEmail: '',
        phone: '',
        websiteUrl: '',
        address: '',
        city: '',
        currency: 'EUR',
        description: '',
        checkInTime: '15:00',
        checkOutTime: '11:00',
        coverImage: ''
      });
      await loadProperties();
    } catch (err) {
      alert(err.message || 'Failed to create property');
    }
  };

  const handleRoomSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProperty) return;

    try {
      const amenitiesArray = typeof roomFormData.amenities === 'string'
        ? roomFormData.amenities.split(',').map(s => s.trim()).filter(Boolean)
        : roomFormData.amenities;

      const payload = {
        ...roomFormData,
        amenities: amenitiesArray
      };

      if (editingRoomId) {
        await apiFetch(`/api/rooms/${editingRoomId}`, {
          method: 'PUT',
          body: payload
        });
      } else {
        await apiFetch(`/api/rooms/property/${selectedProperty.id}`, {
          method: 'POST',
          body: payload
        });
      }

      setIsRoomModalOpen(false);
      setEditingRoomId(null);
      setRoomFormData({
        name: '',
        roomType: 'Suite',
        basePricePerNight: '',
        maxAdults: 2,
        coverImage: '',
        maxChildren: 0,
        description: '',
        sizeSqm: '',
        bedConfig: '',
        amenities: 'Wi-Fi, Air Conditioning, Breakfast Included',
        galleryImages: [],
        minStayNights: 1,
        quantity: 1,
        isActive: true
      });
      await loadRooms(selectedProperty.id);
    } catch (err) {
      alert(err.message || 'Failed to save room');
    }
  };

  const handleEditRoom = (room) => {
    setEditingRoomId(room.id);
    setRoomFormData({
      name: room.name,
      roomType: room.roomType,
      basePricePerNight: room.basePricePerNight,
      maxAdults: room.maxAdults,
      coverImage: room.coverImage,
      maxChildren: room.maxChildren || 0,
      description: room.description || '',
      sizeSqm: room.sizeSqm || '',
      bedConfig: room.bedConfig || '',
      amenities: Array.isArray(room.amenities) ? room.amenities.join(', ') : '',
      galleryImages: Array.isArray(room.galleryImages) ? room.galleryImages : [],
      minStayNights: room.minStayNights || 1,
      quantity: room.quantity || 1,
      isActive: room.isActive
    });
    setIsRoomModalOpen(true);
  };

  const handleDeleteRoom = async (roomId) => {
    if (!confirm('Are you sure you want to delete this room? This action also cleans up stored media.')) return;
    try {
      await apiFetch(`/api/rooms/${roomId}`, { method: 'DELETE' });
      await loadRooms(selectedProperty.id);
    } catch (err) {
      alert(err.message || 'Failed to delete room');
    }
  };

  const handleDeleteProperty = async (propId) => {
    if (!confirm('Are you sure you want to delete this property and all associated suites?')) return;
    try {
      await apiFetch(`/api/properties/${propId}`, { method: 'DELETE' });
      setSelectedProperty(null);
      await loadProperties();
    } catch (err) {
      alert(err.message || 'Failed to delete property');
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200/80">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
            Portfolio Management
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Properties &amp; Room Suites</h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure hospitality locations, room rates, specs, and gallery assets
          </p>
        </div>
        <button
          onClick={() => setIsPropertyModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-slate-900 text-white rounded-xl hover:bg-slate-800 shadow-sm transition-all hover:scale-[1.02]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Property</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Property Tabs (Pills) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {properties.map((prop) => (
          <button
            key={prop.id}
            onClick={() => setSelectedProperty(prop)}
            className={`px-4 py-2.5 text-xs font-semibold rounded-xl whitespace-nowrap transition-all duration-150 flex items-center gap-2.5 border ${
              selectedProperty?.id === prop.id
                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Building2 className={`w-3.5 h-3.5 ${selectedProperty?.id === prop.id ? 'text-white' : 'text-slate-400'}`} />
            <span>{prop.name}</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
              selectedProperty?.id === prop.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
            }`}>
              {prop._count?.rooms || 0}
            </span>
          </button>
        ))}
      </div>

      {selectedProperty && (
        <div className="space-y-8">
          {/* Active Property Card */}
          <div className="p-6 bg-white border border-slate-200/80 rounded-2xl shadow-card flex flex-col md:flex-row justify-between gap-6">
            <div className="flex gap-5 items-start">
              {selectedProperty.coverImage ? (
                <div className="w-28 h-28 bg-slate-100 rounded-xl overflow-hidden border border-slate-200/70 shrink-0 shadow-xs">
                  <img
                    src={getImageUrl(selectedProperty.coverImage)}
                    alt={selectedProperty.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : null}
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {selectedProperty.type}
                  </span>
                  {selectedProperty.city && (
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {selectedProperty.city}
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-bold text-slate-900">{selectedProperty.name}</h2>
                <p className="text-xs text-slate-500 max-w-2xl mt-1 leading-relaxed">
                  {selectedProperty.description || 'No description provided.'}
                </p>

                <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-slate-500">
                  <span>Contact: <strong className="text-slate-700">{selectedProperty.contactEmail}</strong></span>
                  <span>&bull;</span>
                  <span>Currency: <strong className="text-slate-700">{selectedProperty.currency}</strong></span>
                  <span>&bull;</span>
                  <span>Check-in: <strong className="text-slate-700">{selectedProperty.checkInTime}</strong> / Check-out: <strong className="text-slate-700">{selectedProperty.checkOutTime}</strong></span>
                </div>
              </div>
            </div>

            <div className="flex md:flex-col items-end justify-between gap-3 shrink-0">
              <a
                href={`/book/${selectedProperty.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 shadow-xs transition-colors"
              >
                <span>Live Booking Page</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </a>
              <button
                onClick={() => handleDeleteProperty(selectedProperty.id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Property</span>
              </button>
            </div>
          </div>

          {/* Rooms Inventory Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Room Suites Inventory</h3>
                <p className="text-xs text-slate-500">Suites and rooms configured for {selectedProperty.name}</p>
              </div>
              <button
                onClick={() => {
                  setEditingRoomId(null);
                  setRoomFormData({
                    name: '',
                    roomType: 'Suite',
                    basePricePerNight: '',
                    maxAdults: 2,
                    coverImage: '',
                    maxChildren: 0,
                    description: '',
                    sizeSqm: '',
                    bedConfig: '',
                    amenities: 'Wi-Fi, Air Conditioning, Breakfast Included',
                    galleryImages: [],
                    minStayNights: 1,
                    quantity: 1,
                    isActive: true
                  });
                  setIsRoomModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-xl hover:bg-slate-800 shadow-sm transition-all hover:scale-[1.02]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Room Suite</span>
              </button>
            </div>

            {roomsLoading ? (
              <div className="p-8 text-center text-xs text-slate-400">Loading suites...</div>
            ) : rooms.length === 0 ? (
              <div className="p-12 border border-slate-200/80 rounded-2xl bg-white text-center text-xs text-slate-400">
                No rooms added yet. Click &quot;Add Room Suite&quot; to configure your first suite.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {rooms.map((room) => (
                  <div key={room.id} className="border border-slate-200/80 rounded-2xl overflow-hidden bg-white shadow-card hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between group">
                    <div>
                      {/* Image container with subtle zoom */}
                      <div className="aspect-[16/10] bg-slate-100 overflow-hidden relative">
                        {room.coverImage ? (
                          <img
                            src={getImageUrl(room.coverImage)}
                            alt={room.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-300">
                            <ImageIcon className="w-8 h-8" />
                          </div>
                        )}
                        <div className="absolute top-3 right-3">
                          <span className="bg-white/95 backdrop-blur-md text-slate-900 text-xs px-2.5 py-1 font-bold rounded-full border border-slate-200/60 shadow-xs">
                            {formatCurrency(room.basePricePerNight, selectedProperty.currency)}/nt
                          </span>
                        </div>
                      </div>

                      <div className="p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                            {room.roomType}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">
                            Qty: <strong className="text-slate-800">{room.quantity}</strong>
                          </span>
                        </div>

                        <h4 className="text-base font-bold text-slate-900 leading-snug">{room.name}</h4>
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                          {room.description || 'No description added.'}
                        </p>

                        <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 text-[11px] text-slate-500">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 font-medium">
                            {room.maxAdults} Adults
                          </span>
                          {room.maxChildren > 0 && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 font-medium">
                              {room.maxChildren} Children
                            </span>
                          )}
                          {room.sizeSqm && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 font-medium">
                              {room.sizeSqm} m²
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 font-medium">
                            Min {room.minStayNights}n
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
                      <button
                        onClick={() => handleEditRoom(room)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-slate-400" />
                        <span>Edit Suite</span>
                      </button>
                      <button
                        onClick={() => handleDeleteRoom(room.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-800 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Property Modal */}
      {isPropertyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col max-h-[90vh] shadow-modal animate-in fade-in-0 zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">Portfolio Creation</span>
                <h3 className="text-base font-bold text-slate-900">Add New Property</h3>
              </div>
              <button onClick={() => setIsPropertyModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-900 rounded-xl hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePropertySubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Property Name <span className="font-extrabold text-slate-900">(Required)</span>
                </label>
                <input
                  type="text"
                  required
                  value={propertyFormData.name}
                  onChange={e => setPropertyFormData({ ...propertyFormData, name: e.target.value })}
                  placeholder="e.g. Pure House Marrakech"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Property Type <span className="font-extrabold text-slate-900">(Required)</span>
                  </label>
                  <select
                    value={propertyFormData.type}
                    onChange={e => setPropertyFormData({ ...propertyFormData, type: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                  >
                    <option value="RIAD">RIAD</option>
                    <option value="FARMHOUSE">FARMHOUSE</option>
                    <option value="HOTEL_RURAL">HOTEL_RURAL</option>
                    <option value="HOTEL">HOTEL</option>
                    <option value="VILLA">VILLA</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Currency <span className="font-extrabold text-slate-900">(Required)</span>
                  </label>
                  <select
                    value={propertyFormData.currency}
                    onChange={e => setPropertyFormData({ ...propertyFormData, currency: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                  >
                    <option value="EUR">EUR (€)</option>
                    <option value="MAD">MAD (Dirhams)</option>
                    <option value="USD">USD ($)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Contact Email <span className="font-extrabold text-slate-900">(Required)</span>
                </label>
                <input
                  type="email"
                  required
                  value={propertyFormData.contactEmail}
                  onChange={e => setPropertyFormData({ ...propertyFormData, contactEmail: e.target.value })}
                  placeholder="reservations@purehouse.com"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 font-medium mb-1">Slug (Optional)</label>
                  <input
                    type="text"
                    value={propertyFormData.slug}
                    onChange={e => setPropertyFormData({ ...propertyFormData, slug: e.target.value })}
                    placeholder="pure-house-marrakech"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-medium mb-1">City / Region (Optional)</label>
                  <input
                    type="text"
                    value={propertyFormData.city}
                    onChange={e => setPropertyFormData({ ...propertyFormData, city: e.target.value })}
                    placeholder="Marrakech"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-medium mb-1">Description (Optional)</label>
                <textarea
                  rows={3}
                  value={propertyFormData.description}
                  onChange={e => setPropertyFormData({ ...propertyFormData, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  placeholder="Describe property architecture, ambiance, and location..."
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 shadow-sm transition-all"
                >
                  Create Property
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Room Modal */}
      {isRoomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col max-h-[90vh] shadow-modal animate-in fade-in-0 zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">Suite Configuration</span>
                <h3 className="text-base font-bold text-slate-900">{editingRoomId ? 'Edit Room Suite' : 'Add New Room Suite'}</h3>
              </div>
              <button onClick={() => setIsRoomModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-900 rounded-xl hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRoomSubmit} className="p-6 overflow-y-auto space-y-6 text-xs">
              <div className="space-y-4 pb-4 border-b border-slate-100">
                <h4 className="text-[11px] uppercase tracking-wider font-bold text-slate-800">1. Required Information</h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Room Suite Name <span className="font-extrabold text-slate-900">(Required)</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={roomFormData.name}
                      onChange={e => setRoomFormData({ ...roomFormData, name: e.target.value })}
                      placeholder="e.g. Atlas Grand Suite"
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Room Type <span className="font-extrabold text-slate-900">(Required)</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={roomFormData.roomType}
                      onChange={e => setRoomFormData({ ...roomFormData, roomType: e.target.value })}
                      placeholder="Suite, Double Room, Pavilion"
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Base Price Per Night <span className="font-extrabold text-slate-900">(Required)</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={roomFormData.basePricePerNight}
                      onChange={e => setRoomFormData({ ...roomFormData, basePricePerNight: e.target.value })}
                      placeholder="280.00"
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Max Adults <span className="font-extrabold text-slate-900">(Required)</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={roomFormData.maxAdults}
                      onChange={e => setRoomFormData({ ...roomFormData, maxAdults: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                    />
                  </div>
                </div>

                {/* Cover Image */}
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Cover Image <span className="font-extrabold text-slate-900">(Required)</span>
                  </label>
                  <div className="flex items-center gap-4">
                    {roomFormData.coverImage && (
                      <div className="w-16 h-16 bg-slate-100 border border-slate-200 rounded-xl overflow-hidden shrink-0 shadow-xs">
                        <img
                          src={getImageUrl(roomFormData.coverImage)}
                          alt="Cover"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 cursor-pointer shadow-xs transition-colors">
                      <Upload className="w-3.5 h-3.5 text-slate-500" />
                      <span>{uploadingCover ? 'Optimizing image...' : 'Upload Cover Photo (JPG, PNG, WebP)'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={e => handleCoverUpload(e, 'rooms')}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    required
                    value={roomFormData.coverImage}
                    onChange={e => setRoomFormData({ ...roomFormData, coverImage: e.target.value })}
                    placeholder="/uploads/rooms/... or image URL"
                    className="w-full mt-2 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-mono text-slate-600"
                  />
                </div>
              </div>

              {/* Optional Section */}
              <div className="space-y-4">
                <h4 className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">2. Optional Fields</h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-slate-500 font-medium mb-1">Max Children (Optional)</label>
                    <input
                      type="number"
                      min="0"
                      value={roomFormData.maxChildren}
                      onChange={e => setRoomFormData({ ...roomFormData, maxChildren: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 font-medium mb-1">Size in m² (Optional)</label>
                    <input
                      type="number"
                      value={roomFormData.sizeSqm}
                      onChange={e => setRoomFormData({ ...roomFormData, sizeSqm: e.target.value })}
                      placeholder="e.g. 55"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 font-medium mb-1">Bed Type (Optional)</label>
                    <input
                      type="text"
                      value={roomFormData.bedConfig}
                      onChange={e => setRoomFormData({ ...roomFormData, bedConfig: e.target.value })}
                      placeholder="1 King Bed"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-500 font-medium mb-1">Min Stay Nights (Default 1)</label>
                    <input
                      type="number"
                      min="1"
                      value={roomFormData.minStayNights}
                      onChange={e => setRoomFormData({ ...roomFormData, minStayNights: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 font-medium mb-1">Room Quantity (Default 1)</label>
                    <input
                      type="number"
                      min="1"
                      value={roomFormData.quantity}
                      onChange={e => setRoomFormData({ ...roomFormData, quantity: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-500 font-medium mb-1">Description (Optional)</label>
                  <textarea
                    rows={2}
                    value={roomFormData.description}
                    onChange={e => setRoomFormData({ ...roomFormData, description: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                    placeholder="Private terrace, garden views, fireplace..."
                  />
                </div>

                <div>
                  <label className="block text-slate-500 font-medium mb-1">Amenities (Comma separated)</label>
                  <input
                    type="text"
                    value={roomFormData.amenities}
                    onChange={e => setRoomFormData({ ...roomFormData, amenities: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                    placeholder="Wi-Fi, Air Conditioning, Breakfast Included, Fireplace"
                  />
                </div>

                {/* Gallery Upload */}
                <div>
                  <label className="block text-slate-500 font-medium mb-1">Gallery Images (Optional)</label>
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 cursor-pointer shadow-xs transition-colors">
                    <Upload className="w-3.5 h-3.5 text-slate-500" />
                    <span>{uploadingGallery ? 'Uploading images...' : 'Add Gallery Photos'}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={handleGalleryUpload}
                    />
                  </label>
                  {roomFormData.galleryImages?.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {roomFormData.galleryImages.map((img, idx) => (
                        <div key={idx} className="relative w-14 h-14 bg-slate-100 border border-slate-200 rounded-xl overflow-hidden group">
                          <img src={getImageUrl(img)} alt="Gallery" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => {
                              setRoomFormData({
                                ...roomFormData,
                                galleryImages: roomFormData.galleryImages.filter((_, i) => i !== idx)
                              });
                            }}
                            className="absolute inset-0 bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <button
                  type="submit"
                  className="w-full py-3 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 shadow-sm transition-all"
                >
                  {editingRoomId ? 'Save Suite Changes' : 'Create Suite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
