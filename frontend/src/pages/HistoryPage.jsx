import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  Package,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import StatCard from '../components/ui/StatCard';
import StatusBadge from '../components/ui/StatusBadge';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import dashboardService from '../api/dashboardService';
import foodService from '../api/foodService';
import { getApiErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/formatters';

export default function HistoryPage() {
  const { user } = useAuth();
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await dashboardService.getHistory();
      setHistory(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load history.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleCancelDonation = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await foodService.updateFood(cancelTarget._id, { status: 'Cancelled' });
      setCancelTarget(null);
      await loadHistory();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to cancel donation.'));
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  const summary = history?.summary || {};

  return (
    <DashboardLayout
      title="Food Donation & Request History"
      subtitle="Track completed donations, collected meals, and past activity"
    >
      {error && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : user?.role === 'Donor' ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Total Donations"
              value={summary.totalDonations ?? 0}
              subtitle="All listed items"
              icon={Package}
            />
            <StatCard
              title="Total Quantity Donated"
              value={summary.totalQuantityDonated ?? 0}
              subtitle="Combined initial units"
              icon={Package}
              accentClass="bg-emerald-100 text-emerald-700"
            />
            <StatCard
              title="Completed Donations"
              value={summary.completedDonations ?? 0}
              subtitle="Successfully collected"
              icon={CheckCircle2}
              accentClass="bg-emerald-50 text-emerald-600"
            />
            <StatCard
              title="Cancelled / Expired"
              value={summary.cancelledDonations ?? 0}
              subtitle="Closed without collection"
              icon={Ban}
              accentClass="bg-slate-100 text-slate-600"
            />
          </div>

          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Donation History ({history?.donations?.length || 0})
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              {(history?.donations || []).length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No donations posted yet.
                </p>
              ) : (
                history.donations.map((food) => (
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
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {food.initialQuantity ?? food.quantity} {food.unit} •{' '}
                        {food.category} • {food.pickupLocation}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Listed {formatDateTime(food.createdAt)} • Expires{' '}
                        {formatDateTime(food.expiryDate)}
                      </p>
                    </div>

                    {['Available', 'Requested'].includes(food.status) && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(food)}
                        className="self-start rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 sm:self-center"
                      >
                        Cancel Donation
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Total Requests"
              value={summary.totalRequests ?? summary.totalDonations ?? 0}
              subtitle="All submissions"
              icon={Package}
            />
            <StatCard
              title="Collected Food"
              value={summary.collectedCount ?? summary.completedDonations ?? 0}
              subtitle="Completed rescues"
              icon={CheckCircle2}
              accentClass="bg-emerald-100 text-emerald-700"
            />
            <StatCard
              title="Pending Requests"
              value={summary.pendingCount ?? 0}
              subtitle="Awaiting donor decision"
              icon={Clock}
              accentClass="bg-amber-100 text-amber-700"
            />
            <StatCard
              title="Total Units Collected"
              value={summary.totalCollectedUnits ?? 0}
              subtitle="Food saved from waste"
              icon={CheckCircle2}
              accentClass="bg-emerald-50 text-emerald-600"
            />
          </div>

          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              {user?.role === 'Receiver'
                ? 'Request & Collected Food History'
                : 'Platform Request History'}
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              {(history?.requests || []).length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No requests found yet.
                </p>
              ) : (
                history.requests.map((reqItem) => (
                  <div
                    key={reqItem._id}
                    className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/foods/${reqItem.food?._id || ''}`}
                          className="text-sm font-bold text-slate-900 hover:text-emerald-700"
                        >
                          {reqItem.food?.name || 'Food Listing'}
                        </Link>
                        <StatusBadge status={reqItem.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Quantity: {reqItem.quantityRequested}{' '}
                        {reqItem.food?.unit || 'units'} • Donor:{' '}
                        {reqItem.donor?.organization || reqItem.donor?.name || 'Donor'}
                      </p>
                    </div>
                    <span className="text-xs text-slate-400">
                      {formatDateTime(reqItem.updatedAt || reqItem.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel Food Donation"
        message={`Are you sure you want to mark "${cancelTarget?.name}" as Cancelled? Receivers will no longer be able to request it.`}
        confirmLabel="Yes, Cancel Donation"
        loading={cancelling}
        onConfirm={handleCancelDonation}
        onCancel={() => setCancelTarget(null)}
      />
    </DashboardLayout>
  );
}
