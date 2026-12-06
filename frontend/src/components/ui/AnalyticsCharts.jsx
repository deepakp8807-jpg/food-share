const CATEGORY_COLORS = [
  '#059669',
  '#10b981',
  '#0ea5e9',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
];

function BarChartCard({ title, subtitle, items, valueKey = 'quantity', secondaryKey = 'count' }) {
  const maxVal = Math.max(
    1,
    ...items.map((item) => Number(item[valueKey] || 0))
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">{title}</h3>
      <p className="text-xs text-slate-500">{subtitle}</p>

      {items.length === 0 ? (
        <div className="mt-6 rounded-xl bg-slate-50 py-10 text-center text-xs text-slate-400">
          No chart data available yet.
        </div>
      ) : (
        <div className="mt-6 flex h-44 items-end gap-2 sm:gap-3">
          {items.map((item) => {
            const val = Number(item[valueKey] || 0);
            const pct = Math.max(val > 0 ? 10 : 3, Math.round((val / maxVal) * 100));
            return (
              <div
                key={item.date || item.month || item.label}
                className="group flex flex-1 flex-col items-center gap-1.5"
              >
                <span className="text-[10px] font-bold text-slate-600 opacity-0 transition-opacity group-hover:opacity-100">
                  {val} ({item[secondaryKey] || 0})
                </span>
                <div className="flex h-32 w-full items-end rounded-t-lg bg-slate-50 px-1">
                  <div
                    style={{ height: `${pct}%` }}
                    title={`${item.label}: ${val} units (${item[secondaryKey] || 0} listings)`}
                    className={`w-full rounded-t-lg transition-all duration-300 ${
                      val > 0
                        ? 'bg-emerald-600 group-hover:bg-emerald-500'
                        : 'bg-slate-200'
                    }`}
                  />
                </div>
                <span className="truncate text-[10px] font-medium text-slate-500">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CategoryDonutCard({ items }) {
  const total = items.reduce((sum, item) => sum + Number(item.count || 0), 0);

  let cumulativePct = 0;
  const segments = items.map((item, idx) => {
    const pct = total > 0 ? (item.count / total) * 100 : 0;
    const start = cumulativePct;
    cumulativePct += pct;
    return {
      ...item,
      color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      pct: Math.round(pct),
      start,
      end: cumulativePct,
    };
  });

  const gradientStops = segments
    .map((seg) => `${seg.color} ${seg.start}% ${seg.end}%`)
    .join(', ');

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">
        Food Category Distribution
      </h3>
      <p className="text-xs text-slate-500">
        Breakdown of surplus listings across categories
      </p>

      {items.length === 0 ? (
        <div className="mt-6 rounded-xl bg-slate-50 py-10 text-center text-xs text-slate-400">
          No category data recorded yet.
        </div>
      ) : (
        <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
          <div
            className="relative flex h-36 w-36 shrink-0 items-center justify-center rounded-full"
            style={{
              background: gradientStops
                ? `conic-gradient(${gradientStops})`
                : '#e2e8f0',
            }}
          >
            <div className="flex h-22 w-22 flex-col items-center justify-center rounded-full bg-white shadow-inner">
              <span className="text-xl font-extrabold text-slate-900">{total}</span>
              <span className="text-[10px] font-medium text-slate-500">Listings</span>
            </div>
          </div>

          <div className="w-full flex-1 space-y-2">
            {segments.map((seg) => (
              <div key={seg.category} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="font-medium text-slate-700">{seg.category}</span>
                </div>
                <span className="font-bold text-slate-900">
                  {seg.count} ({seg.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function RequestBreakdownCard({ items, totalFoodSaved, completedRequestsCount }) {
  const maxCount = Math.max(1, ...items.map((item) => Number(item.count || 0)));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Completed Requests & Food Saved
          </h3>
          <p className="text-xs text-slate-500">
            Request lifecycle performance from MongoDB
          </p>
        </div>
        <div className="rounded-xl bg-emerald-50 px-3 py-1.5 text-right">
          <p className="text-lg font-extrabold text-emerald-700">
            {totalFoodSaved}
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
            Units Saved ({completedRequestsCount} collected)
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {items.map((item) => {
          const widthPct = Math.round((item.count / maxCount) * 100);
          return (
            <div key={item.status}>
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>{item.status}</span>
                <span>{item.count}</span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  style={{ width: `${widthPct}%` }}
                  className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AnalyticsCharts({ analytics }) {
  if (!analytics) return null;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <BarChartCard
        title="Daily Food Donations (Last 7 Days)"
        subtitle="Units donated per day (hover for count)"
        items={analytics.dailyDonations || []}
      />
      <BarChartCard
        title="Monthly Food Donations (Last 6 Months)"
        subtitle="Monthly rescue volume trend"
        items={analytics.monthlyDonations || []}
      />
      <CategoryDonutCard items={analytics.categoryDistribution || []} />
      <RequestBreakdownCard
        items={analytics.requestBreakdown || []}
        totalFoodSaved={analytics.totalFoodSaved || 0}
        completedRequestsCount={analytics.completedRequestsCount || 0}
      />
    </div>
  );
}
