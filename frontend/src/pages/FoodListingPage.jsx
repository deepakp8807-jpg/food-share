import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Filter,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Navigation,
  PlusCircle,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import PublicLayout from '../components/layout/PublicLayout';
import FoodCard from '../components/ui/FoodCard';
import { FOOD_CATEGORIES } from '../data/mockData';

const FoodMapView = lazy(() => import('../components/ui/FoodMapView'));
import { useFood } from '../context/FoodContext';
import { useAuth } from '../context/AuthContext';

const STATUS_FILTERS = [
  'All',
  'Available',
  'Requested',
  'Reserved',
  'Collected',
  'Expired',
];

const RADIUS_OPTIONS = [
  { label: 'Any distance', value: '' },
  { label: 'Within 5 km', value: '5' },
  { label: 'Within 10 km', value: '10' },
  { label: 'Within 25 km', value: '25' },
  { label: 'Within 50 km', value: '50' },
];

export default function FoodListingPage() {
  const { foods, foodsLoading, foodsError, fetchFoods } = useFood();
  const { user } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState(
    () => (user?.role === 'Receiver' ? user?.location || '' : '')
  );
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('Available');
  const [radiusKm, setRadiusKm] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map'
  const [userCoords, setUserCoords] = useState(() =>
    user?.coordinates?.latitude && user?.coordinates?.longitude
      ? user.coordinates
      : null
  );
  const [geoNotice, setGeoNotice] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFoods({
        search: searchQuery.trim() || undefined,
        location: locationFilter.trim() || undefined,
        category: selectedCategory !== 'All' ? selectedCategory : undefined,
        status: selectedStatus,
        lat: userCoords?.latitude,
        lng: userCoords?.longitude,
        radiusKm: userCoords && radiusKm ? radiusKm : undefined,
        sort: sortBy,
      });
    }, 250);

    return () => clearTimeout(timer);
  }, [
    fetchFoods,
    searchQuery,
    locationFilter,
    selectedCategory,
    selectedStatus,
    userCoords,
    radiusKm,
    sortBy,
  ]);

  const handleUseMyLocation = () => {
    setGeoNotice('');
    if (!navigator.geolocation) {
      setGeoNotice('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        });
        setSortBy('nearest');
        setGeoNotice('Showing food sorted by your current location.');
      },
      () => {
        setGeoNotice('Unable to retrieve GPS location. Please allow location access or search by area name.');
      }
    );
  };

  const clearFilters = () => {
    setSearchQuery('');
    setLocationFilter('');
    setSelectedCategory('All');
    setSelectedStatus('Available');
    setRadiusKm('');
    setSortBy('newest');
    setUserCoords(null);
    setGeoNotice('');
  };

  const hasActiveFilters =
    Boolean(searchQuery) ||
    Boolean(locationFilter) ||
    selectedCategory !== 'All' ||
    selectedStatus !== 'Available' ||
    Boolean(radiusKm) ||
    Boolean(userCoords);

  return (
    <PublicLayout>
      {/* Header Banner */}
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Location-Based Food Discovery
            </span>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              Available Food Donations
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Search surplus meals by area, distance radius, expiry window, or map view.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === 'map'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Map View
              </button>
            </div>

            {user?.role === 'Donor' && (
              <Link
                to="/add-food"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-700"
              >
                <PlusCircle className="h-4 w-4" />
                Donate Surplus Food
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Filters + Results */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="grid gap-3 lg:grid-cols-12">
            {/* Search Input */}
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search food, description, category..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Location Filter */}
            <div className="relative lg:col-span-3">
              <MapPin className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="Area or city..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-8 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
              {locationFilter && (
                <button
                  type="button"
                  onClick={() => setLocationFilter('')}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label="Clear location filter"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Near Me + Radius */}
            <div className="flex items-center gap-2 lg:col-span-3">
              <button
                type="button"
                onClick={handleUseMyLocation}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  userCoords
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300'
                }`}
              >
                <Navigation className="h-3.5 w-3.5" />
                Near Me
              </button>
              <select
                value={radiusKm}
                onChange={(e) => setRadiusKm(e.target.value)}
                disabled={!userCoords}
                aria-label="Distance filter"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700 disabled:opacity-50"
              >
                {RADIUS_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Status & Sort */}
            <div className="flex items-center gap-2 lg:col-span-2">
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-slate-500" />
              <select
                id="status-filter"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                aria-label="Status filter"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2.5 text-xs font-medium text-slate-700"
              >
                {STATUS_FILTERS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sort + Saved Locations quick selector */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                <Filter className="h-3.5 w-3.5" />
                Category:
              </span>
              {FOOD_CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                      active
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs font-semibold text-slate-500">
                Sort:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="newest">Newest First</option>
                <option value="expiring_soon">Expiring Soonest</option>
                {userCoords && <option value="nearest">Nearest Distance</option>}
              </select>
            </div>
          </div>

          {geoNotice && (
            <p className="mt-3 text-xs font-medium text-emerald-700">{geoNotice}</p>
          )}
        </div>

        {/* Error Banner */}
        {foodsError && (
          <div
            role="alert"
            className="mt-6 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            <span>{foodsError}</span>
          </div>
        )}

        {/* Results Count */}
        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-slate-600">
            Showing <span className="font-bold text-slate-900">{foods.length}</span>{' '}
            {foods.length === 1 ? 'listing' : 'listings'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Reset all filters
            </button>
          )}
        </div>

        {/* Map or Grid View */}
        {foodsLoading ? (
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : viewMode === 'map' ? (
          <div className="mt-5 space-y-3">
            <Suspense
              fallback={
                <div className="h-[480px] animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
              }
            >
              <FoodMapView
                foods={foods}
                userCoords={userCoords}
                heightClass="h-[480px]"
              />
            </Suspense>
            <p className="text-xs text-slate-500">
              Green pins show food donations with GPS coordinates; blue pin shows your location. Click any pin for details.
            </p>
          </div>
        ) : foods.length > 0 ? (
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {foods.map((food) => (
              <FoodCard key={food.id} food={food} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <p className="text-lg font-bold text-slate-800">
              No matching food listings found
            </p>
            <p className="mt-1.5 text-sm text-slate-500">
              Try adjusting your search keywords, location radius, or selecting another category.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Clear Filters
            </button>
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
