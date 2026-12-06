const STATUS_STYLES = {
  Available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Requested: 'bg-sky-100 text-sky-800 border-sky-200',
  Reserved: 'bg-amber-100 text-amber-800 border-amber-200',
  Collected: 'bg-slate-200 text-slate-700 border-slate-300',
  Completed: 'bg-slate-200 text-slate-700 border-slate-300',
  Expired: 'bg-red-100 text-red-700 border-red-200',
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  Accepted: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Rejected: 'bg-red-100 text-red-700 border-red-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-300',
  Open: 'bg-red-100 text-red-700 border-red-200',
  Reviewed: 'bg-amber-100 text-amber-800 border-amber-200',
  Resolved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Dismissed: 'bg-slate-100 text-slate-600 border-slate-300',
};

const DOT_STYLES = {
  Available: 'bg-emerald-600',
  Requested: 'bg-sky-600',
  Reserved: 'bg-amber-500',
  Collected: 'bg-slate-500',
  Completed: 'bg-slate-500',
  Expired: 'bg-red-500',
  Pending: 'bg-amber-500',
  Accepted: 'bg-emerald-600',
  Rejected: 'bg-red-500',
  Cancelled: 'bg-slate-400',
  Open: 'bg-red-500',
  Reviewed: 'bg-amber-500',
  Resolved: 'bg-emerald-600',
  Dismissed: 'bg-slate-400',
};

export default function StatusBadge({ status }) {
  const pillStyle = STATUS_STYLES[status] || STATUS_STYLES.Available;
  const dotStyle = DOT_STYLES[status] || DOT_STYLES.Available;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${pillStyle}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} />
      {status}
    </span>
  );
}
