import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  Calendar,
  Mail,
  Sparkles,
  MapPin,
} from "lucide-react";
import DarlyLogo from "../components/DarlyLogo";

export default function HomePage() {
  const demoProperties = [
    {
      name: "Pure House Marrakech",
      type: "Luxury Riad",
      location: "Medina, Marrakech",
      slug: "pure-house-marrakech",
      description:
        "An intimate sanctuary with authentic tadelakt finishes, cedar ceilings, and courtyard dipping pool.",
      image: "/uploads/properties/marrakech-cover.webp",
    },
    {
      name: "Pure Farmhouse",
      type: "Country Farmhouse",
      location: "Ourika Valley",
      slug: "pure-farmhouse",
      description:
        "Permaculture estate surrounded by hundred-year-old olive trees, organic gardens, and High Atlas views.",
      image: "/uploads/properties/farmhouse-cover.webp",
    },
    {
      name: "Pure House on the Lake",
      type: "Rural Boutique Hotel",
      location: "Lake Lalla Takerkoust, Agafay",
      slug: "pure-house-on-the-lake",
      description:
        "Shoreline retreat featuring waterfront chalets, infinity pool, kayak launch, and lakefront dining.",
      image: "/uploads/properties/lake-cover.webp",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50/60 selection:bg-slate-900 selection:text-white">
      {/* Glass Header */}
      <header className="glass-header border-b border-slate-200/70 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-18 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <DarlyLogo />
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-xs font-semibold text-slate-700 hover:text-slate-900 px-3.5 py-2 rounded-xl hover:bg-slate-100 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard"
              className="text-xs font-semibold bg-slate-900 text-white px-4 py-2.5 rounded-xl hover:bg-slate-800 shadow-sm transition-all hover:scale-[1.02]"
            >
              Manager Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 shadow-xs text-xs font-semibold text-slate-700">
            <Sparkles className="w-3.5 h-3.5 text-[#C85A32]" />
            <span>Modern Hotel Reservation Multi-Tenant Engine</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
            Direct guest reservations for riads, luxury villas &amp; country
            retreats.
          </h1>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            <strong>Darly</strong> is a unified hospitality platform to manage
            multi-property portfolios, prevent race-condition double bookings,
            trigger automated confirmation emails, and embed shareable booking
            engines anywhere.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 bg-slate-900 text-white px-6 py-3.5 text-xs font-semibold rounded-xl hover:bg-slate-800 shadow-sm transition-all hover:scale-[1.02]"
            >
              <span>Explore Manager Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#demo-properties"
              className="inline-flex items-center gap-2 bg-white text-slate-800 border border-slate-200/80 px-6 py-3.5 text-xs font-semibold rounded-xl hover:bg-slate-50 shadow-xs transition-colors"
            >
              <span>Browse Live Guest Engines</span>
            </a>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-8 bg-white border border-slate-200/80 rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-200 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/60 shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Double-Booking Engine
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Prisma transactions re-verify availability before database
              insertion to prevent race-condition booking overlaps across rooms.
            </p>
          </div>

          <div className="p-8 bg-white border border-slate-200/80 rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-200 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-200/60 shadow-xs">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Timeline Calendar
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Interactive monthly timeline grid showing room occupancy, guest
              details, and 1-click status transitions with manual date
              blockouts.
            </p>
          </div>

          <div className="p-8 bg-white border border-slate-200/80 rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-200 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200/60 shadow-xs">
              <Mail className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Automated Email Workflows
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Transactional guest receipt, manager alerts with direct decision
              links, confirmation notices, and cancellation updates.
            </p>
          </div>
        </div>
      </section>

      {/* Pre-Populated Demo Properties */}
      <section id="demo-properties" className="py-16 px-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 pb-4 border-b border-slate-200/80">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Live Showcase
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Demo Guest Booking Engines
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-2 md:mt-0">
            Click any property below to test real-time availability search &amp;
            guest booking flow.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {demoProperties.map((prop) => (
            <div
              key={prop.slug}
              className="border border-slate-200/80 rounded-2xl overflow-hidden bg-white shadow-card hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between group"
            >
              <div>
                <div className="aspect-[16/10] bg-slate-100 overflow-hidden relative">
                  <img
                    src={`https://darly-api.onrender.com${prop.image}`}
                    alt={prop.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="bg-white/95 backdrop-blur-md text-slate-900 text-[11px] px-3 py-1 font-bold rounded-full border border-slate-200/60 shadow-xs">
                      {prop.type}
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-2">
                  <div className="text-xs text-slate-400 font-semibold flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{prop.location}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 leading-snug">
                    {prop.name}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {prop.description}
                  </p>
                </div>
              </div>

              <div className="p-6 pt-0">
                <Link
                  href={`/book/${prop.slug}`}
                  className="w-full inline-flex items-center justify-center gap-2 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-xl hover:bg-slate-800 shadow-sm transition-all hover:scale-[1.01]"
                >
                  <span>Open Public Booking Engine</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 py-12 px-6 bg-white text-center">
        <div className="flex items-center justify-center mb-3">
          <DarlyLogo iconOnly className="scale-90" />
        </div>
        <p className="text-xs text-slate-400">
          Darly Hospitality OS &bull; Node.js, Express, PostgreSQL, Prisma &amp;
          Next.js 14
        </p>
      </footer>
    </div>
  );
}
