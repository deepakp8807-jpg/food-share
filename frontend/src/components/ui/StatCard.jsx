export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  accentClass = 'bg-emerald-50 text-emerald-600',
}) {
  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
        </div>
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${accentClass}`}
        >
          <Icon className="h-6 w-6" />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 text-xs">
        {subtitle && <span className="text-slate-500">{subtitle}</span>}
        {trend && (
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}
