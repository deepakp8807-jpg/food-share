import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Building2,
  Camera,
  CheckCircle2,
  Edit3,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Save,
  Trash2,
  User,
  X,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import FormInput from '../components/ui/FormInput';

const FoodMapView = lazy(() => import('../components/ui/FoodMapView'));
import userService from '../api/userService';
import dashboardService from '../api/dashboardService';
import { getApiErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/formatters';

export default function ProfilePage() {
  const { user, updateAuthUser } = useAuth();

  const [profile, setProfile] = useState(user);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState('');
  const [apiError, setApiError] = useState('');
  const [errors, setErrors] = useState({});
  const [draft, setDraft] = useState({
    name: '',
    organization: '',
    email: '',
    phone: '',
    location: '',
    bio: '',
    avatarUrl: '',
    avatarFile: null,
  });

  // Saved locations form
  const [locForm, setLocForm] = useState({
    label: '',
    address: '',
    latitude: '',
    longitude: '',
  });
  const [locSaving, setLocSaving] = useState(false);
  const [showLocMap, setShowLocMap] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const [profileRes, statsRes] = await Promise.all([
        userService.getProfile(),
        dashboardService.getStats(),
      ]);
      if (profileRes?.user) {
        setProfile(profileRes.user);
        updateAuthUser(profileRes.user);
      }
      setStats(statsRes?.stats || null);
    } catch (err) {
      setApiError(getApiErrorMessage(err, 'Failed to load profile data.'));
    } finally {
      setLoading(false);
    }
  }, [updateAuthUser]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const activeName = isEditing ? draft.name : profile?.name || 'User';
  const initials = activeName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const startEditing = () => {
    setDraft({
      name: profile?.name || '',
      organization: profile?.organization || '',
      email: profile?.email || '',
      phone: profile?.phone || '',
      location: profile?.location || '',
      bio: profile?.bio || '',
      avatarUrl: profile?.avatarUrl || '',
      avatarFile: null,
    });
    setErrors({});
    setApiError('');
    setSavedBanner('');
    setIsEditing(true);
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setApiError('Please select a valid image file for your avatar.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setApiError('Profile image must be 5 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({
          ...prev,
          avatarUrl: reader.result,
          avatarFile: file,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!draft.name.trim()) nextErrors.name = 'Full name is required.';
    if (!draft.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) {
      nextErrors.email = 'Valid email address is required.';
    }
    if (!draft.phone.trim()) nextErrors.phone = 'Phone number is required.';

    setErrors(nextErrors);
    setApiError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      let payload;
      if (draft.avatarFile) {
        payload = new FormData();
        payload.append('name', draft.name.trim());
        payload.append('organization', draft.organization.trim());
        payload.append('email', draft.email.trim());
        payload.append('phone', draft.phone.trim());
        payload.append('location', draft.location.trim());
        payload.append('bio', draft.bio.trim());
        payload.append('image', draft.avatarFile);
      } else {
        payload = {
          name: draft.name.trim(),
          organization: draft.organization.trim(),
          email: draft.email.trim(),
          phone: draft.phone.trim(),
          location: draft.location.trim(),
          bio: draft.bio.trim(),
        };
      }

      const res = await userService.updateProfile(payload);
      if (res?.user) {
        setProfile(res.user);
        updateAuthUser(res.user);
      }
      setIsEditing(false);
      setSavedBanner('Profile updated successfully.');
    } catch (err) {
      setApiError(getApiErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleField = (field) => (e) => {
    setDraft((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleUseGPSForSaved = () => {
    if (!navigator.geolocation) {
      setApiError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocForm((prev) => ({
          ...prev,
          latitude: String(Number(pos.coords.latitude.toFixed(6))),
          longitude: String(Number(pos.coords.longitude.toFixed(6))),
        }));
      },
      () => {
        setApiError('Unable to read GPS location.');
      }
    );
  };

  const handleAddLocation = async (e) => {
    e.preventDefault();
    setApiError('');
    setSavedBanner('');
    if (!locForm.label.trim() || !locForm.address.trim()) {
      setApiError('Please provide both a label and address to save a location.');
      return;
    }

    setLocSaving(true);
    try {
      const res = await userService.addSavedLocation({
        label: locForm.label.trim(),
        address: locForm.address.trim(),
        latitude: locForm.latitude || null,
        longitude: locForm.longitude || null,
      });
      if (res?.user) {
        setProfile(res.user);
        updateAuthUser(res.user);
      }
      setLocForm({ label: '', address: '', latitude: '', longitude: '' });
      setShowLocMap(false);
      setSavedBanner('Saved pickup location added.');
    } catch (err) {
      setApiError(getApiErrorMessage(err, 'Failed to save location.'));
    } finally {
      setLocSaving(false);
    }
  };

  const handleDeleteLocation = async (locationId) => {
    setApiError('');
    try {
      const res = await userService.removeSavedLocation(locationId);
      if (res?.user) {
        setProfile(res.user);
        updateAuthUser(res.user);
      }
      setSavedBanner('Saved location removed.');
    } catch (err) {
      setApiError(getApiErrorMessage(err, 'Failed to remove saved location.'));
    }
  };

  const renderImpactStrip = () => {
    if (!stats) return null;
    if (profile?.role === 'Donor') {
      return (
        <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-4 text-center sm:gap-4">
          <div>
            <p className="text-xl font-extrabold text-emerald-700 sm:text-2xl">
              {stats.totalDonations ?? 0}
            </p>
            <p className="text-xs font-medium text-slate-500">Total Donations</p>
          </div>
          <div className="border-x border-slate-200">
            <p className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              {stats.completedDonations ?? 0}
            </p>
            <p className="text-xs font-medium text-slate-500">Completed Pickups</p>
          </div>
          <div>
            <p className="text-xl font-extrabold text-emerald-700 sm:text-2xl">
              {stats.availableFood ?? 0}
            </p>
            <p className="text-xs font-medium text-slate-500">Active Listings</p>
          </div>
        </div>
      );
    }

    if (profile?.role === 'Receiver') {
      return (
        <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-4 text-center sm:gap-4">
          <div>
            <p className="text-xl font-extrabold text-emerald-700 sm:text-2xl">
              {stats.totalRequests ?? 0}
            </p>
            <p className="text-xs font-medium text-slate-500">Total Requests</p>
          </div>
          <div className="border-x border-slate-200">
            <p className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              {stats.acceptedRequests ?? 0}
            </p>
            <p className="text-xs font-medium text-slate-500">Accepted</p>
          </div>
          <div>
            <p className="text-xl font-extrabold text-emerald-700 sm:text-2xl">
              {stats.collectedFood ?? 0}
            </p>
            <p className="text-xs font-medium text-slate-500">Collected</p>
          </div>
        </div>
      );
    }

    return (
      <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-4 text-center sm:gap-4">
        <div>
          <p className="text-xl font-extrabold text-emerald-700 sm:text-2xl">
            {stats.totalUsers ?? 0}
          </p>
          <p className="text-xs font-medium text-slate-500">Total Users</p>
        </div>
        <div className="border-x border-slate-200">
          <p className="text-xl font-extrabold text-slate-900 sm:text-2xl">
            {stats.totalFoodListings ?? 0}
          </p>
          <p className="text-xs font-medium text-slate-500">Food Listings</p>
        </div>
        <div>
          <p className="text-xl font-extrabold text-emerald-700 sm:text-2xl">
            {stats.totalCompletedDonations ?? 0}
          </p>
          <p className="text-xs font-medium text-slate-500">Completed</p>
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout
      title="Profile"
      subtitle="Manage your profile, saved pickup locations, and impact summary"
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {savedBanner && (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800 animate-fade-up">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{savedBanner}</span>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            <span>{apiError}</span>
          </div>
        )}

        {loading && !profile ? (
          <div className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white" />
        ) : (
          <>
            {/* Profile Overview Card */}
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="h-28 bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500" />

              <div className="px-6 pb-8 sm:px-8">
                <div className="-mt-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div className="flex items-end gap-4">
                    <div className="relative">
                      {(isEditing ? draft.avatarUrl : profile?.avatarUrl) ? (
                        <img
                          src={isEditing ? draft.avatarUrl : profile?.avatarUrl}
                          alt={profile?.name}
                          className="h-24 w-24 rounded-2xl border-4 border-white object-cover shadow-md"
                        />
                      ) : (
                        <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white bg-emerald-700 text-2xl font-bold text-white shadow-md">
                          {initials}
                        </div>
                      )}

                      {isEditing && (
                        <label
                          htmlFor="avatar-upload"
                          className="absolute -bottom-2 -right-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-emerald-600 text-white shadow hover:bg-emerald-700"
                          title="Upload profile photo"
                        >
                          <Camera className="h-4 w-4" />
                          <input
                            id="avatar-upload"
                            type="file"
                            accept="image/*"
                            onChange={handleAvatarChange}
                            className="sr-only"
                          />
                        </label>
                      )}
                    </div>

                    <div className="pb-1">
                      <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                        {profile?.name}
                      </h2>
                      <p className="text-sm font-medium text-emerald-700">
                        {profile?.role}
                      </p>
                    </div>
                  </div>

                  {!isEditing && (
                    <button
                      type="button"
                      onClick={startEditing}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-600 px-4 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
                    >
                      <Edit3 className="h-4 w-4" />
                      Edit Profile
                    </button>
                  )}
                </div>

                {renderImpactStrip()}
              </div>
            </div>

            {/* User Details & Edit Form */}
            {isEditing ? (
              <form
                onSubmit={handleSave}
                noValidate
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <h3 className="text-lg font-bold text-slate-900">
                    Edit Profile Information
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label="Cancel editing"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <FormInput
                    id="profile-name"
                    label="Full Name"
                    required
                    icon={User}
                    value={draft.name}
                    onChange={handleField('name')}
                    error={errors.name}
                  />
                  <FormInput
                    id="profile-org"
                    label="Organization / Kitchen"
                    icon={Building2}
                    value={draft.organization}
                    onChange={handleField('organization')}
                  />
                  <FormInput
                    id="profile-email"
                    label="Email Address"
                    type="email"
                    required
                    icon={Mail}
                    value={draft.email}
                    onChange={handleField('email')}
                    error={errors.email}
                  />
                  <FormInput
                    id="profile-phone"
                    label="Phone Number"
                    required
                    icon={Phone}
                    value={draft.phone}
                    onChange={handleField('phone')}
                    error={errors.phone}
                  />
                  <FormInput
                    id="profile-location"
                    label="City / Area"
                    icon={MapPin}
                    value={draft.location}
                    onChange={handleField('location')}
                  />
                </div>

                <div className="mt-5">
                  <FormInput
                    id="profile-bio"
                    label="Bio"
                    as="textarea"
                    rows={3}
                    value={draft.bio}
                    onChange={handleField('bio')}
                  />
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
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="text-base font-bold text-slate-900">
                    User Details
                  </h3>
                  <dl className="mt-4 space-y-4 text-sm">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Organization
                      </dt>
                      <dd className="mt-1 font-medium text-slate-800">
                        {profile?.organization || 'Not specified'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Member Since
                      </dt>
                      <dd className="mt-1 font-medium text-slate-800">
                        {formatDate(profile?.createdAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        About
                      </dt>
                      <dd className="mt-1 leading-relaxed text-slate-600">
                        {profile?.bio || 'No bio added yet.'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="text-base font-bold text-slate-900">
                    Contact Information
                  </h3>
                  <div className="mt-4 space-y-3.5 text-sm">
                    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
                      <Mail className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="truncate font-medium text-slate-700">
                        {profile?.email}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
                      <Phone className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="font-medium text-slate-700">
                        {profile?.phone}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
                      <MapPin className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="font-medium text-slate-700">
                        {profile?.location || 'Location not set'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Saved Pickup / Discovery Locations */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Saved Pickup Locations
                  </h3>
                  <p className="text-xs text-slate-500">
                    Save frequent kitchen or shelter addresses for quick selection when donating food.
                  </p>
                </div>
              </div>

              {(profile?.savedLocations || []).length > 0 && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {profile.savedLocations.map((loc) => (
                    <div
                      key={loc._id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {loc.label}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {loc.address}
                        </p>
                        {loc.latitude && loc.longitude && (
                          <p className="mt-1 text-[11px] font-medium text-emerald-700">
                            GPS: {loc.latitude}, {loc.longitude}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteLocation(loc._id)}
                        className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                        aria-label={`Remove ${loc.label}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleAddLocation} className="mt-6 space-y-4 border-t border-slate-100 pt-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormInput
                    id="saved-loc-label"
                    label="Location Label"
                    value={locForm.label}
                    onChange={(e) =>
                      setLocForm((p) => ({ ...p, label: e.target.value }))
                    }
                    placeholder="e.g., Main Catering Kitchen"
                  />
                  <FormInput
                    id="saved-loc-address"
                    label="Full Address"
                    value={locForm.address}
                    onChange={(e) =>
                      setLocForm((p) => ({ ...p, address: e.target.value }))
                    }
                    placeholder="Street, Area, City"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUseGPSForSaved}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-300"
                  >
                    <Navigation className="h-3.5 w-3.5 text-emerald-600" />
                    Use Current GPS
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLocMap((p) => !p)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-300"
                  >
                    <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                    {showLocMap ? 'Hide Map Picker' : 'Pick on Map'}
                  </button>
                  {locForm.latitude && locForm.longitude && (
                    <span className="text-xs font-medium text-emerald-700">
                      Pinned: {locForm.latitude}, {locForm.longitude}
                    </span>
                  )}
                </div>

                {showLocMap && (
                  <Suspense
                    fallback={
                      <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
                    }
                  >
                    <FoodMapView
                      selectedCoords={
                        locForm.latitude && locForm.longitude
                          ? {
                              latitude: Number(locForm.latitude),
                              longitude: Number(locForm.longitude),
                            }
                          : null
                      }
                      onSelectLocation={({ latitude, longitude }) =>
                        setLocForm((p) => ({
                          ...p,
                          latitude: String(latitude),
                          longitude: String(longitude),
                        }))
                      }
                      heightClass="h-56"
                    />
                  </Suspense>
                )}

                <button
                  type="submit"
                  disabled={locSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <BookmarkPlus className="h-4 w-4" />
                  {locSaving ? 'Saving Location...' : 'Save Location'}
                </button>
              </form>
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
