export default function StatusBadge({ status, size = 'default' }) {
  const normalized = (status || '').toUpperCase();

  const isSmall = size === 'sm';
  const paddingClass = isSmall ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  switch (normalized) {
    case 'CONFIRMED':
      return (
        <span className={`inline-flex items-center gap-1.5 ${paddingClass} font-medium rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 shadow-xs`}>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Confirmed</span>
        </span>
      );
    case 'PENDING':
      return (
        <span className={`inline-flex items-center gap-1.5 ${paddingClass} font-medium rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 shadow-xs`}>
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          <span>Pending</span>
        </span>
      );
    case 'DECLINED':
      return (
        <span className={`inline-flex items-center gap-1.5 ${paddingClass} font-medium rounded-full bg-rose-50 text-rose-800 border border-rose-200/80 shadow-xs`}>
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
          <span>Declined</span>
        </span>
      );
    case 'CANCELLED':
      return (
        <span className={`inline-flex items-center gap-1.5 ${paddingClass} font-medium rounded-full bg-rose-50 text-rose-800 border border-rose-200/80 shadow-xs`}>
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
          <span>Cancelled</span>
        </span>
      );
    case 'BLOCKED':
      return (
        <span className={`inline-flex items-center gap-1.5 ${paddingClass} font-medium rounded-full bg-slate-100 text-slate-700 border border-slate-200 shadow-xs`}>
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
          <span>Blocked</span>
        </span>
      );
    default:
      return (
        <span className={`inline-flex items-center gap-1.5 ${paddingClass} font-medium rounded-full bg-slate-100 text-slate-700 border border-slate-200 shadow-xs`}>
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
          <span>{status}</span>
        </span>
      );
  }
}
