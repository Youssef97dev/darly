"use client";

import { useEffect, useState } from "react";
import {
  Copy,
  Check,
  ExternalLink,
  Code2,
  Share2,
  Globe,
  Smartphone,
  Monitor,
} from "lucide-react";
import { apiFetch } from "../../../lib/api";

export default function ShareCenterPage() {
  const [properties, setProperties] = useState([]);
  const [selectedSlug, setSelectedSlug] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [previewMode, setPreviewMode] = useState("desktop");

  // Deep-link generator params
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [adults, setAdults] = useState("2");

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000";

  useEffect(() => {
    apiFetch("/api/properties")
      .then((data) => {
        setProperties(data);
        if (data.length > 0) setSelectedSlug(data[0].slug);
      })
      .catch(console.error);
  }, []);

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  };

  const selectedProperty = properties.find((p) => p.slug === selectedSlug);

  const baseUrl = `${origin}/book/${selectedSlug}`;
  const queryParams = new URLSearchParams();
  if (checkIn) queryParams.append("checkIn", checkIn);
  if (checkOut) queryParams.append("checkOut", checkOut);
  if (adults && adults !== "1") queryParams.append("adults", adults);

  const queryString = queryParams.toString();
  const directLink = queryString ? `${baseUrl}?${queryString}` : baseUrl;

  const htmlButtonSnippet = `<!-- Darly Luxury Booking CTA -->
<a href="${directLink}" 
   target="_blank" 
   rel="noopener noreferrer" 
   style="display:inline-block;padding:14px 28px;background-color:#0f172a;color:#ffffff;text-decoration:none;font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:14px;font-weight:600;border-radius:12px;letter-spacing:-0.01em;box-shadow:0 4px 12px rgba(15,23,42,0.15);">
  Book Your Stay at ${selectedProperty?.name || "Property"} &rarr;
</a>`;

  const iframeSnippet = `<!-- Seamless Responsive Reservation Engine Embed -->
<iframe 
  src="${directLink}" 
  width="100%" 
  height="800" 
  frameborder="0" 
  style="border:1px solid #e2e8f0;border-radius:16px;width:100%;min-height:800px;box-shadow:0 8px 30px rgba(0,0,0,0.06);" 
  allow="payment" 
  title="Reservation Engine">
</iframe>`;

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200/80">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
            Distribution &amp; Embeds
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Share &amp; Embed Center
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Distribute your direct booking engine to external travel blogs,
            social campaigns, and website embeds
          </p>
        </div>

        {/* Property Selector */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-500">
            Property:
          </label>
          <select
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="px-3.5 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white text-slate-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          >
            {properties.map((p) => (
              <option key={p.id} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Direct Booking Link Card */}
      <div className="p-6 border border-slate-200/80 rounded-2xl bg-white shadow-card space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">
              Shareable Direct Booking URL
            </span>
            <h2 className="text-base font-bold text-slate-900 mt-0.5">
              Direct Booking Link
            </h2>
          </div>
          <a
            href={directLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 shadow-xs transition-colors"
          >
            <span>Open in New Tab</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </a>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={directLink}
            className="w-full px-3.5 py-2.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
          />
          <button
            onClick={() => copyToClipboard(directLink, "direct")}
            className="px-5 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 shadow-sm transition-all inline-flex items-center gap-2 shrink-0"
          >
            {copiedKey === "direct" ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>{copiedKey === "direct" ? "Copied Link!" : "Copy Link"}</span>
          </button>
        </div>

        {/* Deep-linking Param Builder */}
        <div className="pt-4 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-900 block mb-2">
            URL Parameter Customizer (Deep-linking)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 font-medium mb-1">
                Check-in Date
              </label>
              <input
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-slate-50/50"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 font-medium mb-1">
                Check-out Date
              </label>
              <input
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-slate-50/50"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 font-medium mb-1">
                Adults
              </label>
              <input
                type="number"
                min="1"
                value={adults}
                onChange={(e) => setAdults(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-slate-50/50"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Embed Code Snippets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* HTML Button Snippet */}
        <div className="p-6 border border-slate-200/80 rounded-2xl bg-white shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">
                Website Button
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">
                Booking Button Snippet
              </h3>
            </div>
            <button
              onClick={() => copyToClipboard(htmlButtonSnippet, "btn")}
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 transition-colors"
            >
              {copiedKey === "btn" ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === "btn" ? "Copied" : "Copy HTML"}</span>
            </button>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Paste this button code into your official WordPress, Webflow, or
            Squarespace property website.
          </p>
          <pre className="p-4 bg-slate-900 text-slate-100 text-[11px] font-mono rounded-xl overflow-x-auto whitespace-pre-wrap leading-relaxed">
            {htmlButtonSnippet}
          </pre>
        </div>

        {/* Iframe Snippet */}
        <div className="p-6 border border-slate-200/80 rounded-2xl bg-white shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">
                Full Page Embed
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">
                Responsive Iframe Code
              </h3>
            </div>
            <button
              onClick={() => copyToClipboard(iframeSnippet, "iframe")}
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 transition-colors"
            >
              {copiedKey === "iframe" ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === "iframe" ? "Copied" : "Copy Iframe"}</span>
            </button>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Embed the full booking engine directly inside any custom page on
            your property domain.
          </p>
          <pre className="p-4 bg-slate-900 text-slate-100 text-[11px] font-mono rounded-xl overflow-x-auto whitespace-pre-wrap leading-relaxed">
            {iframeSnippet}
          </pre>
        </div>
      </div>

      {/* Live Preview Container with Device View Toggle */}
      <div className="border border-slate-200/80 rounded-2xl bg-white overflow-hidden shadow-card">
        <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Globe className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-bold text-slate-900">
              Live Engine Preview
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              /book/{selectedSlug}
            </span>
          </div>

          <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-0.5 shadow-xs">
            <button
              onClick={() => setPreviewMode("desktop")}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                previewMode === "desktop"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Desktop</span>
            </button>
            <button
              onClick={() => setPreviewMode("mobile")}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                previewMode === "mobile"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mobile</span>
            </button>
          </div>
        </div>

        <div className="p-6 bg-slate-100/70 flex justify-center">
          <div
            className={`bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-card transition-all duration-300 ${
              previewMode === "mobile"
                ? "w-[375px] h-[650px]"
                : "w-full h-[650px]"
            }`}
          >
            <iframe
              src={directLink}
              title="Booking Engine Preview"
              className="w-full h-full border-0"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
