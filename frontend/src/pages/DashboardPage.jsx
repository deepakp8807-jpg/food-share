import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Leaf,
  Package,
  PlusCircle,
  Shield,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import StatCard from '../components/ui/StatCard';
import StatusBadge from '../components/ui/StatusBadge';
import AnalyticsCharts from '../components/ui/AnalyticsCharts';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import dashboardService from '../api/dashboardService';
import foodService from '../api/foodService';
import requestService from '../api/requestService';
import { getApiErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import {
  formatRelativeTime,
  normalizeFood,
} from '../utils/formatters';

const ACTIVITY_STYLE = {
  added: 'bg-emerald-100 text-emerald-700',
  requested: 'bg-sky-100 text-sky-700',
  accepted: 'bg-emerald-100 text-emerald-700',
  reserved: 'bg-amber-100 text-amber-700',
  collected: 'bg-slate-200 text-slate-700',
  completed: 'bg-slate-200 text-slate-700',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-slate-100 text-slate-600',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { fetchNotifications } = useNotifications();

  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [recentActivities, setRecentActivities] = useState([]);
  const [donorFoods, setDonorFoods] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionBanner, setActionBanner] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyRequestId, setBusyRequestId] = useState('');
  const [cancelTargetId, setCancelTargetId] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!user || user.role === 'Admin') return;
    setLoading(true);
    setError('');
    try {
      const [statsRes, analyticsRes] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getAnalytics(),
      ]);
      setStats(statsRes.stats || {});
      setRecentActivities(statsRes.recentActivities || []);
      setAnalytics(analyticsRes.analytics || null);

      if (user.role === 'Donor') {
        const [foodsRes, reqRes] = await Promise.all([
          foodService.getFoods({ donor: user._id, status: 'All', limit: 6 }),
          requestService.getReceivedRequests(),
        ]);
        setDonorFoods((foodsRes.foods || []).map(normalizeFood));
        setRequests(reqRes.requests || []);
      } else if (user.role === 'Receiver') {
        const [reqRes, foodsRes] = await Promise.all([
          requestService.getMyRequests(),
          foodService.getFoods({ status: 'Available', limit: 5 }),
        ]);
        setRequests(reqRes.requests || []);
        setDonorFoods((foodsRes.foods || []).map(normalizeFood));
      } else if (user.role === 'Admin') {
        const foodsRes = await foodService.getFoods({ status: 'All', limit: 6 });
        setDonorFoods((foodsRes.foods || []).map(normalizeFood));
        setRequests([]);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRequestStatus = async (requestId, nextStatus) => {
    setBusyRequestId(requestId);
    setActionError('');
    setActionBanner('');
    try {
      await requestService.updateRequestStatus(requestId, nextStatus);
      setActionBanner(`Request marked as ${nextStatus}.`);
      await Promise.all([loadDashboard(), fetchNotifications()]);
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Failed to update request status.'));
    } finally {
      setBusyRequestId('');
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTargetId) return;
    setBusyRequestId(cancelTargetId);
    setActionError('');
    setActionBanner('');
    try {
      await requestService.cancelRequest(cancelTargetId);
      setActionBanner('Request cancelled successfully.');
      setCancelTargetId('');
      await Promise.all([loadDashboard(), fetchNotifications()]);
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Failed to cancel request.'));
      setCancelTargetId('');
    } finally {
      setBusyRequestId('');
    }
  };

  const renderStatCards = () => {
    if (!stats) return null;

    if (user?.role === 'Donor') {
      return (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Food Donations"
            value={stats.totalDonations ?? 0}
            subtitle="Listings created by you"
            icon={Package}
          />
          <StatCard
            title="Available Food"
            value={stats.availableFood ?? 0}
            subtitle="Ready for immediate pickup"
            trend="Live"
            icon={Utensils}
            accentClass="bg-emerald-100 text-emerald-700"
          />
          <StatCard
            title="Completed Donations"
            value={stats.completedDonations ?? 0}
            subtitle="Collected by receivers"
            trend="Verified"
            icon={CheckCircle2}
            accentClass="bg-slate-100 text-slate-700"
          />
          <StatCard
            title="Pending Requests"
            value={stats.pendingRequests ?? 0}
            subtitle="Awaiting your review"
            icon={Clock}
            accentClass="bg-amber-100 text-amber-700"
          />
        </div>
      );
    }

    if (user?.role === 'Receiver') {
      return (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Requests"
            value={stats.totalRequests ?? 0}
            subtitle="Pickup requests submitted"
            icon={Package}
          />
          <StatCard
            title="Accepted Requests"
            value={stats.acceptedRequests ?? 0}
            subtitle="Ready for pickup"
            trend="Approved"
            icon={CheckCircle2}
            accentClass="bg-emerald-100 text-emerald-700"
          />
          <StatCard
            title="Collected Food"
            value={stats.collectedFood ?? 0}
            subtitle="Completed pickups"
            icon={Leaf}
            accentClass="bg-slate-100 text-slate-700"
          />
          <StatCard
            title="Pending Requests"
            value={stats.pendingRequests ?? 0}
            subtitle="Waiting for donor response"
            icon={Clock}
            accentClass="bg-amber-100 text-amber-700"
          />
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-emerald-900">
            <Shield className="h-5 w-5 text-emerald-700" />
            <span>Administrator Controls Available</span>
          </div>
          <Link
            to="/admin"
            className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Open Admin Management →
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            title="Total Users"
            value={stats.totalUsers ?? 0}
            subtitle="Registered members"
            icon={Users}
          />
          <StatCard
            title="Total Donors"
            value={stats.totalDonors ?? 0}
            subtitle="Food contributors"
            icon={Utensils}
            accentClass="bg-emerald-100 text-emerald-700"
          />
          <StatCard
            title="Total Receivers"
            value={stats.totalReceivers ?? 0}
            subtitle="NGOs & volunteers"
            icon={Users}
            accentClass="bg-sky-100 text-sky-700"
          />
          <StatCard
            title="Total Food Listings"
            value={stats.totalFoodListings ?? 0}
            subtitle="All food entries"
            icon={Package}
          />
          <StatCard
            title="Completed Donations"
            value={stats.totalCompletedDonations ?? 0}
            subtitle="Successfully collected"
            icon={CheckCircle2}
            accentClass="bg-slate-100 text-slate-700"
          />
        </div>
      </div>
    );
  };

  if (user?.role === 'Admin') {
    return <Navigate to="/admin" replace />;
  }

  return (
    <DashboardLayout
      title="Dashboard"
      subtitle={`Welcome back, ${user?.name || 'Member'} — ${user?.role} overview & analytics`}
    >
      {actionBanner && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{actionBanner}</span>
        </div>
      )}

      {(error || actionError) && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{error || actionError}</span>
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : (
        <>
          {renderStatCards()}

          {/* Donor / Receiver Request Management Section */}
          {(user?.role === 'Donor' || user?.role === 'Receiver') && (
            <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {user.role === 'Donor'
                      ? 'Received Food Requests'
                      : 'My Food Requests'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {user.role === 'Donor'
                      ? 'Review incoming pickup requests and confirm collection'
                      : 'Track approval and collection status for your requested meals'}
                  </p>
                </div>
                <Link
                  to="/history"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Full History
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {requests.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8 text-center text-sm text-slate-500">
                  {user.role === 'Donor'
                    ? 'No food requests received yet.'
                    : 'You have not requested any food listings yet.'}
                </div>
              ) : (
                <div className="mt-5 divide-y divide-slate-100">
                  {requests.slice(0, 6).map((reqItem) => {
                    const foodObj = reqItem.food;
                    const counterparty =
                      user.role === 'Donor' ? reqItem.receiver : reqItem.donor;
                    const busy = busyRequestId === reqItem._id;

                    return (
                      <div
                        key={reqItem._id}
                        className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/foods/${foodObj?._id || ''}`}
                              className="text-sm font-bold text-slate-900 hover:text-emerald-700"
                            >
                              {foodObj?.name || 'Food Listing'}
                            </Link>
                            <StatusBadge status={reqItem.status} />
                          </div>
                          <p className="text-xs text-slate-600">
                            Requested:{' '}
                            <strong>
                              {reqItem.quantityRequested} {foodObj?.unit || 'units'}
                            </strong>{' '}
                            • {user.role === 'Donor' ? 'Receiver' : 'Donor'}:{' '}
                            {counterparty?.name || 'Member'}
                            {counterparty?.organization
                              ? ` (${counterparty.organization})`
                              : ''}
                            {counterparty?.phone ? ` • ${counterparty.phone}` : ''}
                          </p>
                          {(reqItem.pickupTime || reqItem.message) && (
                            <p className="text-xs text-slate-500">
                              {reqItem.pickupTime ? `Pickup: ${reqItem.pickupTime}` : ''}
                              {reqItem.pickupTime && reqItem.message ? ' — ' : ''}
                              {reqItem.message}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {user.role === 'Donor' && reqItem.status === 'Pending' && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleRequestStatus(reqItem._id, 'Accepted')
                                }
                                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Accept
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleRequestStatus(reqItem._id, 'Rejected')
                                }
                                className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                              >
                                <X className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </>
                          )}

                          {user.role === 'Donor' && reqItem.status === 'Accepted' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleRequestStatus(reqItem._id, 'Collected')
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Mark Collected
                            </button>
                          )}

                          {user.role === 'Receiver' &&
                            ['Pending', 'Accepted'].includes(reqItem.status) && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setCancelTargetId(reqItem._id)}
                                className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                              >
                                Cancel
                              </button>
                            )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Reports & Analytics Charts */}
          {analytics && (
            <section className="mt-8 space-y-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-emerald-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  Reports & Analytics
                </h2>
              </div>
              <AnalyticsCharts analytics={analytics} />
            </section>
          )}

          {/* Main Dashboard Grid */}
          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {/* Listings Snapshot */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {user?.role === 'Donor'
                      ? 'Your Food Listings'
                      : 'Available Food Listings'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {user?.role === 'Donor'
                      ? 'Manage your posted surplus food donations'
                      : 'Live surplus food entries from local donors'}
                  </p>
                </div>
                <Link
                  to="/foods"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Browse all
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {donorFoods.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center text-sm text-slate-500">
                  No food listings found yet.
                </div>
              ) : (
                <div className="mt-5 divide-y divide-slate-100">
                  {donorFoods.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 py-3.5 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:rounded-xl sm:px-2"
                    >
                      <div className="flex items-center gap-3.5">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 object-cover"
                        />
                        <div>
                          <Link
                            to={`/foods/${item.id}`}
                            className="text-sm font-bold text-slate-900 hover:text-emerald-700"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {item.quantity} • {item.location}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="h-3.5 w-3.5 text-emerald-600" />
                          {item.expiryTime}
                        </span>
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Recent Activities Feed */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  Recent Activities
                </h2>
                <Activity className="h-5 w-5 text-emerald-600" />
              </div>

              {recentActivities.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                  No recent activity recorded yet.
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {recentActivities.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5"
                    >
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          ACTIVITY_STYLE[activity.type] || ACTIVITY_STYLE.added
                        }`}
                      >
                        <Leaf className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-800">
                          {activity.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {activity.subtitle}
                        </p>
                        <p className="mt-1.5 text-[11px] font-medium text-emerald-700">
                          {formatRelativeTime(activity.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {user?.role === 'Donor' && (
                <div className="mt-6 border-t border-slate-100 pt-4">
                  <Link
                    to="/add-food"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                  >
                    <PlusCircle className="h-4 w-4" />
                    Add New Donation
                  </Link>
                </div>
              )}
            </section>
          </div>
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelTargetId)}
        title="Cancel Food Request"
        message="Are you sure you want to cancel this pickup request?"
        confirmLabel="Yes, Cancel Request"
        loading={Boolean(busyRequestId)}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTargetId('')}
      />
    </DashboardLayout>
  );
}
