import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Flag,
  HandHeart,
  Mail,
  MapPin,
  Package,
  Phone,
  Save,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  Trash2,
  User,
  X,
} from 'lucide-react';
import PublicLayout from '../components/layout/PublicLayout';
import StatusBadge from '../components/ui/StatusBadge';
import ExpiryCountdown from '../components/ui/ExpiryCountdown';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import FormInput from '../components/ui/FormInput';

const FoodMapView = lazy(() => import('../components/ui/FoodMapView'));
import foodService from '../api/foodService';
import requestService from '../api/requestService';
import { getApiErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useFood } from '../context/FoodContext';
import { FOOD_CATEGORIES } from '../data/mockData';
import {
  getExpiryCountdown,
  normalizeFood,
  toDateInputValue,
  toDateTimeLocalValue,
} from '../utils/formatters';

const REPORT_REASONS = [
  'Unsafe Food',
  'Expired',
  'Inappropriate Content',
  'Misleading Details',
  'Other',
];

export default function FoodDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { updateFoodListing, deleteFoodListing } = useFood();

  const [food, setFood] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Receiver request state
  const [quantityRequested, setQuantityRequested] = useState('1');
  const [requestMessage, setRequestMessage] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [existingRequest, setExistingRequest] = useState(null);
  const [requestLoading, setRequestLoading] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  // Donor edit / delete state
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Safety report modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Unsafe Food');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const coordsParams =
        user?.coordinates?.latitude && user?.coordinates?.longitude
          ? { lat: user.coordinates.latitude, lng: user.coordinates.longitude }
          : {};
      const data = await foodService.getFoodById(id, coordsParams);
      const normalized = normalizeFood(data.food);
      setFood(normalized);

      if (isAuthenticated && user?.role === 'Receiver') {
        try {
          const reqData = await requestService.getMyRequests();
          const match = (reqData?.requests || []).find(
            (r) =>
              (r.food?._id || r.food) === normalized.id &&
              ['Pending', 'Accepted'].includes(r.status)
          );
          setExistingRequest(match || null);
        } catch {
          setExistingRequest(null);
        }
      } else {
        setExistingRequest(null);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load food details.'));
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated, user?.role, user?.coordinates]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const isOwner =
    Boolean(user && food) &&
    (food.donorId === user._id || user.role === 'Admin');

  const expiryInfo = getExpiryCountdown(food?.expiryDate);
  const isExpired = food?.status === 'Expired' || expiryInfo.isExpired;

  const canRequest =
    user?.role === 'Receiver' &&
    food &&
    !isExpired &&
    ['Available', 'Requested'].includes(food.status) &&
    food.rawQuantity > 0 &&
    !existingRequest;

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');

    if (isExpired) {
      setActionError('This food listing has expired and cannot be requested.');
      return;
    }

    const qty = Number(quantityRequested);
    if (!qty || qty < 1) {
      setActionError('Please enter a requested quantity of at least 1.');
      return;
    }
    if (qty > food.rawQuantity) {
      setActionError(
        `Requested quantity cannot exceed available quantity (${food.rawQuantity} ${food.unit}).`
      );
      return;
    }

    setRequestLoading(true);
    try {
      const data = await requestService.createRequest({
        foodId: food.id,
        quantityRequested: qty,
        message: requestMessage.trim(),
        pickupTime: pickupTime.trim(),
      });
      setExistingRequest(data.request);
      setActionSuccess('Pickup request sent! Waiting for donor approval.');
      setRequestMessage('');
      setPickupTime('');
      await loadDetails();
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Could not submit food request.'));
    } finally {
      setRequestLoading(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!existingRequest) return;
    setActionError('');
    setActionSuccess('');
    setRequestLoading(true);
    try {
      await requestService.cancelRequest(existingRequest._id);
      setExistingRequest(null);
      setActionSuccess('Your pickup request was cancelled.');
      await loadDetails();
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Could not cancel request.'));
    } finally {
      setRequestLoading(false);
    }
  };

  const startEditing = () => {
    setEditForm({
      name: food.name,
      category: food.category,
      quantity: String(food.rawQuantity),
      unit: food.unit,
      preparedDate: toDateInputValue(food.preparedDate),
      expiryDate: toDateTimeLocalValue(food.expiryDate),
      pickupLocation: food.pickupAddress,
      description: food.description || '',
      imageFile: null,
    });
    setActionError('');
    setActionSuccess('');
    setIsEditing(true);
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');

    if (!editForm.name.trim() || !editForm.pickupLocation.trim() || Number(editForm.quantity) < 0) {
      setActionError('Please fill in valid food name, quantity, and pickup location.');
      return;
    }

    const payload = new FormData();
    payload.append('name', editForm.name.trim());
    payload.append('category', editForm.category);
    payload.append('quantity', String(Number(editForm.quantity)));
    payload.append('unit', editForm.unit.trim());
    payload.append('preparedDate', editForm.preparedDate);
    if (editForm.expiryDate) {
      payload.append('expiryDate', new Date(editForm.expiryDate).toISOString());
    }
    payload.append('pickupLocation', editForm.pickupLocation.trim());
    payload.append('description', editForm.description.trim());
    if (editForm.imageFile) {
      payload.append('image', editForm.imageFile);
    }

    setEditSaving(true);
    try {
      const updated = await updateFoodListing(food.id, payload);
      setFood(updated);
      setIsEditing(false);
      setActionSuccess('Food listing updated successfully.');
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Failed to update food listing.'));
    } finally {
      setEditSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    setActionError('');
    setDeleting(true);
    try {
      await deleteFoodListing(food.id);
      navigate('/foods', { replace: true });
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Failed to delete food listing.'));
      setDeleteDialogOpen(false);
      setDeleting(false);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setReporting(true);
    setActionError('');
    try {
      await foodService.reportFood(food.id, {
        reason: reportReason,
        details: reportDetails.trim(),
      });
      setReportOpen(false);
      setReportDetails('');
      setActionSuccess('Thank you. Your food safety report was sent to administrators.');
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Could not submit report.'));
      setReportOpen(false);
    } finally {
      setReporting(false);
    }
  };

  if (loading) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-6xl px-4 py-16 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" />
          <p className="mt-3 text-sm font-medium text-slate-500">
            Loading food listing details...
          </p>
        </div>
      </PublicLayout>
    );
  }

  if (error || !food) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            Food Listing Not Found
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {error ||
              'The donation you are looking for may have been removed or collected.'}
          </p>
          <Link
            to="/foods"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Food Listings
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const categories = FOOD_CATEGORIES.filter((cat) => cat !== 'All');
  const hasMapCoords =
    food.coordinates?.latitude !== null &&
    food.coordinates?.latitude !== undefined &&
    food.coordinates?.longitude !== null &&
    food.coordinates?.longitude !== undefined;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/foods"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition-colors hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Food Listings
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            {isAuthenticated && !isOwner && (
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                <Flag className="h-3.5 w-3.5" />
                Report Unsafe / Issue
              </button>
            )}

            {isOwner && !isEditing && (
              <>
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Listing
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteDialogOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </>
            )}
          </div>
        </div>

        {actionSuccess && (
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 animate-fade-up">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <p className="font-medium">{actionSuccess}</p>
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <p>{actionError}</p>
          </div>
        )}

        {isEditing && editForm ? (
          <form
            onSubmit={handleEditSave}
            className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-xl font-bold text-slate-900">
                Edit Food Listing
              </h2>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <FormInput
                id="edit-name"
                label="Food Name"
                required
                value={editForm.name}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, name: e.target.value }))
                }
              />
              <FormInput
                id="edit-category"
                label="Category"
                as="select"
                value={editForm.category}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, category: e.target.value }))
                }
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </FormInput>
              <FormInput
                id="edit-quantity"
                label="Quantity"
                type="number"
                min="0"
                required
                value={editForm.quantity}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, quantity: e.target.value }))
                }
              />
              <FormInput
                id="edit-unit"
                label="Unit"
                required
                value={editForm.unit}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, unit: e.target.value }))
                }
              />
              <FormInput
                id="edit-prep"
                label="Preparation Date"
                type="date"
                value={editForm.preparedDate}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    preparedDate: e.target.value,
                  }))
                }
              />
              <FormInput
                id="edit-expiry"
                label="Expiry Date / Time"
                type="datetime-local"
                value={editForm.expiryDate}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    expiryDate: e.target.value,
                  }))
                }
              />
            </div>

            <div className="mt-5 space-y-5">
              <FormInput
                id="edit-location"
                label="Pickup Location"
                required
                value={editForm.pickupLocation}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    pickupLocation: e.target.value,
                  }))
                }
              />
              <FormInput
                id="edit-description"
                label="Description"
                as="textarea"
                rows={3}
                value={editForm.description}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
              />
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Replace Food Image (Optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      imageFile: e.target.files?.[0] || null,
                    }))
                  }
                  className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-emerald-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-emerald-700 hover:file:bg-emerald-100"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {editSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-6 grid gap-8 lg:grid-cols-5">
            {/* Left: Food Image, Description, Safety & Map */}
            <div className="space-y-6 lg:col-span-3">
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                <div className="relative h-72 w-full bg-emerald-50 sm:h-96">
                  <img
                    src={food.image}
                    alt={food.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute left-4 top-4">
                    <span className="rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-bold text-emerald-800 shadow-sm">
                      {food.category}
                    </span>
                  </div>
                  <div className="absolute right-4 top-4">
                    <StatusBadge status={food.status} />
                  </div>
                </div>

                <div className="p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>Posted {food.postedAgo}</span>
                    <ExpiryCountdown
                      expiryDate={food.expiryDate}
                      status={food.status}
                    />
                  </div>

                  <h1 className="mt-2.5 text-2xl font-bold text-slate-900 sm:text-3xl">
                    {food.name}
                  </h1>

                  <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                    {food.description ||
                      'Fresh surplus food listing ready for community pickup.'}
                  </p>
                </div>
              </div>

              {/* Food Condition & Safety Information */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <Thermometer className="h-5 w-5 text-emerald-600" />
                  <h2 className="text-lg font-bold text-slate-900">
                    Food Safety & Condition Details
                  </h2>
                </div>

                <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Storage Condition
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-800">
                      {food.storageCondition}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Packaging
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-800">
                      {food.packagingType}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Declared Allergens
                    </dt>
                    <dd className="mt-1 font-semibold text-slate-800">
                      {food.allergens}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Safety Notes
                    </dt>
                    <dd className="mt-1 font-medium text-slate-700">
                      {food.safetyNotes || 'Standard hygiene handling'}
                    </dd>
                  </div>
                </dl>

                {/* Mandatory Disclaimer */}
                <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <p>
                    <strong>Food Safety Notice:</strong> Listings are provided by
                    donors and are not certified or guaranteed as safe merely by
                    appearing on FoodShare. Always verify temperature, smell,
                    packaging seal, expiry window, and allergens prior to
                    distribution or consumption.
                  </p>
                </div>
              </div>

              {hasMapCoords && (
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="mb-3 text-lg font-bold text-slate-900">
                    Pickup Location Map
                  </h2>
                  <Suspense
                    fallback={
                      <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
                    }
                  >
                    <FoodMapView foods={[food]} heightClass="h-64" />
                  </Suspense>
                </div>
              )}
            </div>

            {/* Right: Pickup Info, Donor Contact & Request CTA */}
            <div className="space-y-6 lg:col-span-2">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">
                  Pickup & Food Information
                </h2>

                <dl className="mt-5 space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <Package className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Available Quantity
                      </dt>
                      <dd className="font-semibold text-slate-800">
                        {food.quantity}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Expiry Date / Time
                      </dt>
                      <dd className="font-semibold text-slate-800">
                        {food.expiryTime}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Preparation Date
                      </dt>
                      <dd className="font-semibold text-slate-800">
                        {food.preparedDateFormatted}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Pickup Location
                      </dt>
                      <dd className="font-semibold text-slate-800">
                        {food.pickupAddress}
                      </dd>
                      {food.distanceKm !== null && (
                        <p className="mt-0.5 text-xs font-semibold text-sky-700">
                          Approx. {food.distanceKm} km from you
                        </p>
                      )}
                    </div>
                  </div>
                </dl>

                {/* Request Food Section */}
                <div className="mt-6 border-t border-slate-100 pt-5">
                  {isExpired ? (
                    <div className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-700">
                      <AlertTriangle className="h-4 w-4" />
                      Food Expired — Requests Disabled
                    </div>
                  ) : !isAuthenticated ? (
                    <Link
                      to="/login"
                      state={{ from: `/foods/${food.id}` }}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
                    >
                      <HandHeart className="h-4 w-4" />
                      Login as Receiver to Request Food
                    </Link>
                  ) : user?.role !== 'Receiver' ? (
                    <div className="rounded-xl bg-slate-50 p-3.5 text-center text-xs font-medium text-slate-600">
                      {isOwner
                        ? 'You own this listing. Manage incoming requests in your Dashboard.'
                        : 'Only Receiver accounts can submit food pickup requests.'}
                    </div>
                  ) : existingRequest ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
                        <div>
                          <p className="text-xs font-bold text-emerald-900">
                            Your Request ({existingRequest.quantityRequested} {food.unit})
                          </p>
                          <p className="mt-0.5 text-[11px] text-emerald-700">
                            Check Dashboard for pickup updates
                          </p>
                        </div>
                        <StatusBadge status={existingRequest.status} />
                      </div>
                      <button
                        type="button"
                        onClick={handleCancelRequest}
                        disabled={requestLoading}
                        className="w-full rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                      >
                        {requestLoading ? 'Cancelling...' : 'Cancel My Request'}
                      </button>
                    </div>
                  ) : canRequest ? (
                    <form onSubmit={handleRequestSubmit} className="space-y-3">
                      <FormInput
                        id="req-qty"
                        label={`Quantity Needed (Max ${food.rawQuantity} ${food.unit})`}
                        type="number"
                        min="1"
                        max={food.rawQuantity}
                        required
                        value={quantityRequested}
                        onChange={(e) => setQuantityRequested(e.target.value)}
                      />
                      <FormInput
                        id="req-pickup"
                        label="Preferred Pickup Time (Optional)"
                        value={pickupTime}
                        onChange={(e) => setPickupTime(e.target.value)}
                        placeholder="e.g., Today, 6:30 PM"
                      />
                      <FormInput
                        id="req-msg"
                        label="Message to Donor (Optional)"
                        as="textarea"
                        rows={2}
                        value={requestMessage}
                        onChange={(e) => setRequestMessage(e.target.value)}
                        placeholder="NGO / Shelter details or pickup notes..."
                      />
                      <button
                        type="submit"
                        disabled={requestLoading}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-700 disabled:opacity-60"
                      >
                        <HandHeart className="h-4 w-4" />
                        {requestLoading ? 'Submitting Request...' : 'Request Food'}
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-slate-200 px-5 py-3.5 text-sm font-semibold text-slate-500"
                    >
                      <HandHeart className="h-4 w-4" />
                      {food.status === 'Collected'
                        ? 'Food Already Collected'
                        : `Currently ${food.status}`}
                    </button>
                  )}

                  <p className="mt-2.5 flex items-center justify-center gap-1.5 text-xs text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    Inspect food freshness upon collection
                  </p>
                </div>
              </div>

              {/* Contact Information Card */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">
                  Donor Contact Information
                </h2>

                <div className="mt-4 space-y-3.5 text-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                      <User className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{food.donorName}</p>
                      <p className="text-xs text-slate-500">
                        {food.donorOrganization}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-slate-700">
                    <Phone className="h-4 w-4 text-emerald-600" />
                    <span>{food.donorPhone}</span>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-slate-700">
                    <Mail className="h-4 w-4 text-emerald-600" />
                    <span className="truncate">{food.donorEmail}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteDialogOpen}
        title="Delete Food Listing"
        message={`Are you sure you want to permanently delete "${food.name}"? Pending requests on this listing will also be removed.`}
        confirmLabel="Yes, Delete Listing"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialogOpen(false)}
      />

      {/* Safety Report Modal */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl animate-fade-up"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                Report Food Listing
              </h3>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <FormInput
                id="report-reason"
                label="Reason"
                as="select"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </FormInput>

              <FormInput
                id="report-details"
                label="Additional Details"
                as="textarea"
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Describe the food safety concern or inappropriate content..."
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reporting}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {reporting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}
    </PublicLayout>
  );
}
