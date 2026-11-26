'use client';

import { X } from 'lucide-react';
import { getImageUrl } from '../lib/utils';

export default function GalleryModal({ isOpen, onClose, images, title }) {
  if (!isOpen || !images || images.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm transition-opacity">
      <div className="relative w-full max-w-4xl bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col max-h-[90vh] shadow-modal animate-in fade-in-0 zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-white">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">Suite Photo Gallery</span>
            <h3 className="text-base font-bold text-slate-900">{title || 'Photo Gallery'}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Images Grid */}
        <div className="p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {images.map((imgUrl, idx) => (
              <div key={idx} className="relative aspect-[16/10] bg-slate-100 rounded-xl border border-slate-200/80 overflow-hidden shadow-xs group">
                <img
                  src={getImageUrl(imgUrl)}
                  alt={`Room Image ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
