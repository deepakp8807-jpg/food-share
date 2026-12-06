import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookmarkPlus,
  Calendar,
  CheckCircle2,
  Clock,
  ImagePlus,
  MapPin,
  Navigation,
  Package,
  PlusCircle,
  ShieldCheck,
  Trash2,
  Utensils,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import FormInput from '../components/ui/FormInput';
import { FOOD_CATEGORIES } from '../data/mockData';

const FoodMapView = lazy(() => import('../components/ui/FoodMapView'));
import { useFood } from '../context/FoodContext';
import { useAuth } from '../context/AuthContext';
import userService from '../api/userService';
import { getApiErrorMessage } from '../api/axiosClient';
import { toDateInputValue } from '../utils/formatters';

const STORAGE_OPTIONS = [
  'Room Temperature',
  'Refrigerated (Below 4°C)',
  'Frozen',
  'Hot / Warm',
];

const createInitialForm = () => ({
  name: '',
  category: 'Cooked Meals',
  quantity: '',
  unit: 'Meal Boxes',
  preparedDate: toDateInputValue(),
  expiryDate: '',
  pickupLocation: '',
  latitude: '',
  longitude: '',
  storageCondition: 'Room Temperature',
  packagingType: 'Sealed Food-Grade Container',
  allergens: 'None declared',
  safetyNotes: '',
  description: '',
  imagePreview: '',
  imageName: '',
  imageFile: null,
});

export default function AddFoodPage() {
  const { createFoodListing } = useFood();
  const { user, updateAuthUser } = useAuth();
  const [formData, setFormData] = useState(createInitialForm);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdItem, setCreatedItem] = useState(null);
  const [saveLocationLabel, setSaveLocationLabel] = useState('');
  const [saveLocationChecked, setSaveLocationChecked] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);

  const categories = FOOD_CATEGORIES.filter((cat) => cat !== 'All');
  const savedLocations = user?.savedLocations || [];

  const validate = () => {
    const nextErrors = {};
    const now = new Date();
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    if (!formData.name.trim()) {
      nextErrors.name = 'Food name is required.';
    }
    if (!formData.category) {
      nextErrors.category = 'Please select a food category.';
    }
    if (!formData.quantity || Number(formData.quantity) <= 0) {
      nextErrors.quantity = 'Enter a positive numeric quantity (e.g., 20).';
    }
    if (!formData.unit.trim()) {
      nextErrors.unit = 'Unit is required (e.g., Meal Boxes, kg, Packs).';
    }
    if (!formData.preparedDate) {
      nextErrors.preparedDate = 'Preparation date is required.';
    } else if (new Date(formData.preparedDate) > todayEnd) {
      nextErrors.preparedDate = 'Preparation date cannot be in the future.';
    }
    if (!formData.expiryDate) {
      nextErrors.expiryDate = 'Expiry date/time is required.';
    } else {
      const expiry = new Date(formData.expiryDate);
      if (expiry <= now) {
        nextErrors.expiryDate =
          'Cannot list expired food. Expiry date/time must be in the future.';
      } else if (
        formData.preparedDate &&
        expiry <= new Date(formData.preparedDate)
      ) {
        nextErrors.expiryDate = 'Expiry date must be later than preparation date.';
      }
    }
    if (!formData.pickupLocation.trim()) {
      nextErrors.pickupLocation = 'Pickup location is required.';
    }
    return nextErrors;
  };

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (apiError) setApiError('');
  };

  const handleApplySavedLocation = (e) => {
    const locId = e.target.value;
    const found = savedLocations.find((l) => l._id === locId);
    if (!found) return;
    setFormData((prev) => ({
      ...prev,
      pickupLocation: found.address,
      latitude:
        found.latitude !== null && found.latitude !== undefined
          ? String(found.latitude)
          : '',
      longitude:
        found.longitude !== null && found.longitude !== undefined
          ? String(found.longitude)
          : '',
    }));
  };

  const handleUseCurrentGPS = () => {
    if (!navigator.geolocation) {
      setApiError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData((prev) => ({
          ...prev,
          latitude: String(Number(pos.coords.latitude.toFixed(6))),
          longitude: String(Number(pos.coords.longitude.toFixed(6))),
        }));
      },
      () => {
        setApiError('Could not access GPS location. You can pin on the map instead.');
      }
    );
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({
        ...prev,
        image: 'Please select a valid image file (PNG, JPG, WEBP, GIF).',
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        image: 'Image size must be 5 MB or less.',
      }));
      return;
    }

    setErrors((prev) => ({ ...prev, image: '' }));
    const reader = new FileReader();
    reader.onload = () => {
      setFormData((prev) => ({
        ...prev,
        imagePreview: typeof reader.result === 'string' ? reader.result : '',
        imageName: file.name,
        imageFile: file,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setFormData((prev) => ({
      ...prev,
      imagePreview: '',
      imageName: '',
      imageFile: null,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    setApiError('');

    if (Object.keys(validationErrors).length > 0) return;

    const payload = new FormData();
    payload.append('name', formData.name.trim());
    payload.append('category', formData.category);
    payload.append('quantity', String(Number(formData.quantity)));
    payload.append('unit', formData.unit.trim());
    payload.append('preparedDate', formData.preparedDate);
    payload.append('expiryDate', new Date(formData.expiryDate).toISOString());
    payload.append('pickupLocation', formData.pickupLocation.trim());
    if (formData.latitude && formData.longitude) {
      payload.append('latitude', formData.latitude);
      payload.append('longitude', formData.longitude);
    }
    payload.append('storageCondition', formData.storageCondition);
    payload.append('packagingType', formData.packagingType.trim());
    payload.append('allergens', formData.allergens.trim());
    payload.append('safetyNotes', formData.safetyNotes.trim());
    payload.append('description', formData.description.trim());
    if (formData.imageFile) {
      payload.append('image', formData.imageFile);
    }

    setSubmitting(true);
    try {
      const added = await createFoodListing(payload);

      if (saveLocationChecked && saveLocationLabel.trim()) {
        try {
          const locRes = await userService.addSavedLocation({
            label: saveLocationLabel.trim(),
            address: formData.pickupLocation.trim(),
            latitude: formData.latitude || null,
            longitude: formData.longitude || null,
          });
          if (locRes?.user) updateAuthUser(locRes.user);
        } catch {
          // Non-blocking save location failure
        }
      }

      setCreatedItem(added);
      setFormData(createInitialForm());
      setSaveLocationChecked(false);
      setSaveLocationLabel('');
    } catch (error) {
      setApiError(
        getApiErrorMessage(error, 'Failed to submit food donation. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCoords =
    formData.latitude && formData.longitude
      ? {
          latitude: Number(formData.latitude),
          longitude: Number(formData.longitude),
        }
      : null;

  return (
    <DashboardLayout
      title="Add Food Donation"
      subtitle="Share surplus meals with pickup location coordinates and food safety details"
    >
      <div className="mx-auto max-w-3xl">
        {createdItem && (
          <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900 sm:flex-row sm:items-center animate-fade-up">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="text-sm font-bold">
                  &ldquo;{createdItem.name}&rdquo; published to Food Listings!
                </p>
                <p className="mt-0.5 text-xs text-emerald-700">
                  Saved in database and visible to nearby receivers.
                </p>
              </div>
            </div>
            <Link
              to={`/foods/${createdItem.id}`}
              className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              View Listing
            </Link>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <p>{apiError}</p>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="border-b border-slate-100 pb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Donation & Safety Details
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Provide accurate preparation, expiry, storage condition, and allergen details.
            </p>
          </div>

          <div className="mt-6 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <FormInput
                id="food-name"
                label="Food Name"
                required
                icon={Utensils}
                value={formData.name}
                onChange={handleChange('name')}
                placeholder="e.g., Fresh Vegetable Pulao"
                error={errors.name}
              />

              <FormInput
                id="food-category"
                label="Food Category"
                required
                as="select"
                value={formData.category}
                onChange={handleChange('category')}
                error={errors.category}
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </FormInput>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <FormInput
                id="food-quantity"
                label="Quantity (Number)"
                type="number"
                min="1"
                required
                icon={Package}
                value={formData.quantity}
                onChange={handleChange('quantity')}
                placeholder="e.g., 20"
                error={errors.quantity}
              />

              <FormInput
                id="food-unit"
                label="Unit"
                required
                value={formData.unit}
                onChange={handleChange('unit')}
                placeholder="e.g., Meal Boxes, kg, Packs"
                error={errors.unit}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <FormInput
                id="prepared-date"
                label="Preparation Date"
                type="date"
                required
                icon={Calendar}
                value={formData.preparedDate}
                onChange={handleChange('preparedDate')}
                error={errors.preparedDate}
              />

              <FormInput
                id="expiry-datetime"
                label="Expiry Date / Time"
                type="datetime-local"
                required
                icon={Clock}
                value={formData.expiryDate}
                onChange={handleChange('expiryDate')}
                error={errors.expiryDate}
              />
            </div>

            {/* Pickup Location + Saved Locations */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Pickup Location & Map Coordinates
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleUseCurrentGPS}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-300"
                  >
                    <Navigation className="h-3.5 w-3.5 text-emerald-600" />
                    Use GPS
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMapPicker((p) => !p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-300"
                  >
                    <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                    {showMapPicker ? 'Hide Map Picker' : 'Pin on Map'}
                  </button>
                </div>
              </div>

              {savedLocations.length > 0 && (
                <div>
                  <select
                    onChange={handleApplySavedLocation}
                    defaultValue=""
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    <option value="">Select a saved pickup location...</option>
                    {savedLocations.map((loc) => (
                      <option key={loc._id} value={loc._id}>
                        {loc.label} — {loc.address}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <FormInput
                id="pickup-address"
                label="Pickup Address"
                required
                icon={MapPin}
                value={formData.pickupLocation}
                onChange={handleChange('pickupLocation')}
                placeholder="Street, Landmark, Area, City"
                error={errors.pickupLocation}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <FormInput
                  id="pickup-lat"
                  label="Latitude (Optional for distance/map)"
                  type="number"
                  step="any"
                  value={formData.latitude}
                  onChange={handleChange('latitude')}
                  placeholder="e.g., 12.9716"
                />
                <FormInput
                  id="pickup-lng"
                  label="Longitude (Optional for distance/map)"
                  type="number"
                  step="any"
                  value={formData.longitude}
                  onChange={handleChange('longitude')}
                  placeholder="e.g., 77.5946"
                />
              </div>

              {showMapPicker && (
                <div className="space-y-1.5">
                  <Suspense
                    fallback={
                      <div className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
                    }
                  >
                    <FoodMapView
                      selectedCoords={selectedCoords}
                      onSelectLocation={({ latitude, longitude }) =>
                        setFormData((prev) => ({
                          ...prev,
                          latitude: String(latitude),
                          longitude: String(longitude),
                        }))
                      }
                      heightClass="h-60"
                    />
                  </Suspense>
                  <p className="text-[11px] text-slate-500">
                    Click anywhere on the map to set the pickup coordinates.
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={saveLocationChecked}
                    onChange={(e) => setSaveLocationChecked(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <BookmarkPlus className="h-3.5 w-3.5 text-emerald-600" />
                  Save this pickup location for future listings
                </label>
                {saveLocationChecked && (
                  <input
                    type="text"
                    value={saveLocationLabel}
                    onChange={(e) => setSaveLocationLabel(e.target.value)}
                    placeholder="Label (e.g., Main Kitchen)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 sm:flex-1"
                  />
                )}
              </div>
            </div>

            {/* Food Condition & Safety Details */}
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-800">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Food Safety & Condition Details
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  id="storage-condition"
                  label="Storage Condition"
                  as="select"
                  value={formData.storageCondition}
                  onChange={handleChange('storageCondition')}
                >
                  {STORAGE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </FormInput>

                <FormInput
                  id="packaging-type"
                  label="Packaging Type"
                  value={formData.packagingType}
                  onChange={handleChange('packagingType')}
                  placeholder="e.g., Sealed Food-Grade Container"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  id="allergens"
                  label="Allergens / Dietary Info"
                  value={formData.allergens}
                  onChange={handleChange('allergens')}
                  placeholder="e.g., Contains dairy, nut-free"
                />

                <FormInput
                  id="safety-notes"
                  label="Handling Notes (Optional)"
                  value={formData.safetyNotes}
                  onChange={handleChange('safetyNotes')}
                  placeholder="e.g., Keep refrigerated below 4°C"
                />
              </div>
            </div>

            <FormInput
              id="food-description"
              label="Notes / Description (Optional)"
              as="textarea"
              rows={3}
              value={formData.description}
              onChange={handleChange('description')}
              placeholder="Meal contents, serving details, or preferred pickup instructions..."
            />

            {/* Food Image Upload UI */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Food Image Upload
              </label>

              {formData.imagePreview ? (
                <div className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3">
                  <img
                    src={formData.imagePreview}
                    alt="Uploaded food preview"
                    className="h-48 w-full rounded-xl object-cover"
                  />
                  <div className="mt-3 flex items-center justify-between gap-2 px-1">
                    <span className="truncate text-xs font-medium text-slate-600">
                      {formData.imageName}
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <label
                  htmlFor="food-image-upload"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center transition-colors hover:border-emerald-400 hover:bg-emerald-50/40"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                    <ImagePlus className="h-6 w-6" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    Click to upload a food photo
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    PNG, JPG, WEBP or GIF up to 5 MB (stored in Cloudinary)
                  </p>
                  <input
                    id="food-image-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="sr-only"
                  />
                </label>
              )}
              {errors.image && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.image}
                </p>
              )}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-6">
            <Link
              to="/foods"
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
            >
              <PlusCircle className="h-4 w-4" />
              {submitting ? 'Submitting...' : 'Submit Food Donation'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
