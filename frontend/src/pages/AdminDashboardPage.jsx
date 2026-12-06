import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Flag,
  Package,
  Shield,
  Users,
  Utensils,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import StatCard from '../components/ui/StatCard';
import StatusBadge from '../components/ui/StatusBadge';
import AnalyticsCharts from '../components/ui/AnalyticsCharts';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import adminService from '../api/adminService';
import dashboardService from '../api/dashboardService';
import { getApiErrorMessage } from '../api/axiosClient';
import { formatDateTime } from '../utils/formatters';

const TABS = [
  { id: 'overview', label: 'Overview & Analytics' },
  { id: 'users', label: 'Users (Donors & Receivers)' },
  { id: 'foods', label: 'Food Listings' },
  { id: 'requests', label: 'Request Monitor' },
  { id: 'reports', label: 'Safety Reports' },
];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [foods, setFoods] = useState([]);
  const [requests, setRequests] = useState([]);
  const [reports, setReports] = useState([]);
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState('');

  const [userConfirm, setUserConfirm] = useState(null);
  const [foodConfirm, setFoodConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ovRes, anRes, usersRes, foodsRes, reqRes, repRes] =
        await Promise.all([
          adminService.getOverview(),
          dashboardService.getAnalytics(),
          adminService.getUsers(),
          adminService.getFoods(),
          adminService.getRequests(),
          adminService.getReports(),
        ]);

      setOverview(ovRes.overview || {});
      setAnalytics(anRes.analytics || null);
      setUsers(usersRes.users || []);
      setFoods(foodsRes.foods || []);
      setRequests(reqRes.requests || []);
      setReports(repRes.reports || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load admin management data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleToggleUser = async () => {
    if (!userConfirm) return;
    setBusy(true);
    setError('');
    setBanner('');
    try {
      const nextActive = !userConfirm.isActive;
      await adminService.toggleUserStatus(userConfirm._id, nextActive);
      setBanner(
        `${userConfirm.name} has been ${nextActive ? 'activated' : 'blocked'}.`
      );
      setUserConfirm(null);
      await loadAdminData();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update user status.'));
      setUserConfirm(null);
    } finally {
      setBusy(false);
    }
  };

  const handleModerateFood = async () => {
    if (!foodConfirm) return;
    setBusy(true);
    setError('');
    setBanner('');
    try {
      await adminService.moderateFood(foodConfirm._id, {
        status: 'Cancelled',
        isFlagged: true,
      });
      setBanner(`Listing "${foodConfirm.name}" has been deactivated.`);
      setFoodConfirm(null);
      await loadAdminData();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not moderate food listing.'));
      setFoodConfirm(null);
    } finally {
      setBusy(false);
    }
  };

  const handleResolveReport = async (reportId, status, removeFood = false) => {
    setBusy(true);
    setError('');
    setBanner('');
    try {
      await adminService.resolveReport(reportId, {
        status,
        removeFood,
        adminNotes: removeFood
          ? 'Food listing deactivated due to safety/policy report.'
          : `Report marked as ${status}.`,
      });
      setBanner(`Report marked as ${status}.`);
      await loadAdminData();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update report.'));
    } finally {
      setBusy(false);
    }
  };

  const filteredUsers =
    userRoleFilter === 'All'
      ? users
      : users.filter((u) => u.role === userRoleFilter);

  return (
    <DashboardLayout
      title="Admin Management Console"
      subtitle="Monitor users, food safety reports, active donations, and platform analytics"
    >
      {banner && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{banner}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Tab Bar */}
      <div className="mb-6 flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
            }`}
          >
            {tab.label}
            {tab.id === 'reports' && overview?.openReports > 0 && (
              <span className="ml-1.5 rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] text-white">
                {overview.openReports}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  title="Total Registered Users"
                  value={overview?.totalUsers ?? 0}
                  subtitle={`${overview?.totalDonors ?? 0} Donors • ${overview?.totalReceivers ?? 0} Receivers`}
                  icon={Users}
                />
                <StatCard
                  title="Food Listings"
                  value={overview?.totalFoods ?? 0}
                  subtitle={`${overview?.availableFoods ?? 0} currently available`}
                  icon={Utensils}
                  accentClass="bg-emerald-100 text-emerald-700"
                />
                <StatCard
                  title="Completed Donations"
                  value={overview?.completedDonations ?? 0}
                  subtitle={`${overview?.totalRequests ?? 0} total requests`}
                  icon={CheckCircle2}
                  accentClass="bg-slate-100 text-slate-700"
                />
                <StatCard
                  title="Open Safety Reports"
                  value={overview?.openReports ?? 0}
                  subtitle={`${overview?.blockedUsers ?? 0} blocked users`}
                  icon={Flag}
                  accentClass="bg-red-100 text-red-600"
                />
              </div>

              <AnalyticsCharts analytics={analytics} />
            </div>
          )}

          {activeTab === 'users' && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">
                  User Management ({filteredUsers.length})
                </h2>
                <div className="flex gap-2">
                  {['All', 'Donor', 'Receiver', 'Admin'].map((roleOpt) => (
                    <button
                      key={roleOpt}
                      type="button"
                      onClick={() => setUserRoleFilter(roleOpt)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                        userRoleFilter === roleOpt
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-emerald-50'
                      }`}
                    >
                      {roleOpt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                      <th className="pb-3 pr-4">User</th>
                      <th className="pb-3 pr-4">Role</th>
                      <th className="pb-3 pr-4">Organization / Area</th>
                      <th className="pb-3 pr-4">Status</th>
                      <th className="pb-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((u) => (
                      <tr key={u._id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4">
                          <p className="font-bold text-slate-900">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-slate-600">
                          {u.organization || '—'} {u.location ? `• ${u.location}` : ''}
                        </td>
                        <td className="py-3.5 pr-4">
                          <StatusBadge status={u.isActive ? 'Available' : 'Rejected'} />
                          <span className="ml-1.5 text-xs font-medium text-slate-600">
                            {u.isActive ? 'Active' : 'Blocked'}
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          {u.role !== 'Admin' && (
                            <button
                              type="button"
                              onClick={() => setUserConfirm(u)}
                              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                                u.isActive
                                  ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
                              }`}
                            >
                              {u.isActive ? (
                                <>
                                  <Ban className="h-3.5 w-3.5" />
                                  Block
                                </>
                              ) : (
                                <>
                                  <Shield className="h-3.5 w-3.5" />
                                  Activate
                                </>
                              )}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'foods' && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">
                Food Listing Management ({foods.length})
              </h2>
              <div className="mt-4 divide-y divide-slate-100">
                {foods.map((food) => (
                  <div
                    key={food._id}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/foods/${food._id}`}
                          className="text-sm font-bold text-slate-900 hover:text-emerald-700"
                        >
                          {food.name}
                        </Link>
                        <StatusBadge status={food.status} />
                        {food.isFlagged && (
                          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                            Flagged ({food.reportCount || 1})
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {food.quantity} {food.unit} • Donor: {food.donor?.name || 'Donor'} •{' '}
                        {food.pickupLocation}
                      </p>
                    </div>

                    {food.status !== 'Cancelled' && food.status !== 'Collected' && (
                      <button
                        type="button"
                        onClick={() => setFoodConfirm(food)}
                        className="self-start rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 sm:self-center"
                      >
                        Deactivate Listing
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'requests' && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">
                Platform Request Monitor ({requests.length})
              </h2>
              <div className="mt-4 divide-y divide-slate-100">
                {requests.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    No food requests found.
                  </p>
                ) : (
                  requests.map((r) => (
                    <div
                      key={r._id}
                      className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-emerald-600" />
                          <span className="text-sm font-bold text-slate-900">
                            {r.food?.name || 'Listing'}
                          </span>
                          <StatusBadge status={r.status} />
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {r.quantityRequested} {r.food?.unit || 'units'} • Receiver:{' '}
                          {r.receiver?.name} ↔ Donor: {r.donor?.name}
                        </p>
                      </div>
                      <span className="text-xs text-slate-400">
                        {formatDateTime(r.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {activeTab === 'reports' && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">
                Reported Unsafe / Inappropriate Listings ({reports.length})
              </h2>
              <div className="mt-4 divide-y divide-slate-100">
                {reports.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    No reports submitted.
                  </p>
                ) : (
                  reports.map((rep) => (
                    <div
                      key={rep._id}
                      className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/foods/${rep.food?._id || ''}`}
                            className="text-sm font-bold text-slate-900 hover:text-emerald-700"
                          >
                            {rep.food?.name || 'Food Listing'}
                          </Link>
                          <StatusBadge status={rep.status} />
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                            {rep.reason}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          Reported by {rep.reporter?.name || 'User'} ({rep.reporter?.email})
                        </p>
                        {rep.details && (
                          <p className="text-xs text-slate-500">{rep.details}</p>
                        )}
                      </div>

                      {rep.status === 'Open' && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleResolveReport(rep._id, 'Resolved', true)}
                            className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                          >
                            Remove Food & Resolve
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleResolveReport(rep._id, 'Dismissed', false)}
                            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                          >
                            Dismiss
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(userConfirm)}
        title={userConfirm?.isActive ? 'Block User Account' : 'Activate User Account'}
        message={
          userConfirm?.isActive
            ? `Blocking ${userConfirm?.name} will immediately prevent them from signing in or using the platform.`
            : `Restore platform access for ${userConfirm?.name}?`
        }
        confirmLabel={userConfirm?.isActive ? 'Block User' : 'Activate User'}
        variant={userConfirm?.isActive ? 'danger' : 'primary'}
        loading={busy}
        onConfirm={handleToggleUser}
        onCancel={() => setUserConfirm(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(foodConfirm)}
        title="Deactivate Food Listing"
        message={`Mark "${foodConfirm?.name}" as Cancelled so it is removed from active discovery?`}
        confirmLabel="Deactivate Listing"
        loading={busy}
        onConfirm={handleModerateFood}
        onCancel={() => setFoodConfirm(null)}
      />
    </DashboardLayout>
  );
}
