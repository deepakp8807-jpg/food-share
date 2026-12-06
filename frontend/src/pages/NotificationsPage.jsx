import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, Clock } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useNotifications } from '../context/NotificationContext';
import { formatDateTime } from '../utils/formatters';

export default function NotificationsPage() {
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } =
    useNotifications();
  const [filter, setFilter] = useState('all');

  const visible =
    filter === 'unread'
      ? notifications.filter((item) => !item.isRead)
      : notifications;

  return (
    <DashboardLayout
      title="Notification History"
      subtitle="Stay updated on food requests, approvals, collection reminders, and expiry alerts"
    >
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                filter === 'all'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-emerald-50'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                filter === 'unread'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-emerald-50'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              <CheckCheck className="h-4 w-4" />
              Mark All as Read
            </button>
          )}
        </div>

        <div className="mt-6 space-y-3">
          {loading && notifications.length === 0 ? (
            <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ) : visible.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <Bell className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-base font-bold text-slate-800">
                No notifications to display
              </p>
              <p className="mt-1 text-sm text-slate-500">
                You are all caught up!
              </p>
            </div>
          ) : (
            visible.map((item) => (
              <div
                key={item._id}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-5 shadow-sm transition-colors sm:flex-row sm:items-center ${
                  item.isRead
                    ? 'border-slate-200 bg-white'
                    : 'border-emerald-200 bg-emerald-50/40'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!item.isRead && (
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                    )}
                    <h3 className="text-sm font-bold text-slate-900">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-sm text-slate-600">{item.message}</p>
                  <p className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDateTime(item.createdAt)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {item.relatedFood && (
                    <Link
                      to={`/foods/${item.relatedFood}`}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-700"
                    >
                      View Food
                    </Link>
                  )}
                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => markAsRead(item._id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
