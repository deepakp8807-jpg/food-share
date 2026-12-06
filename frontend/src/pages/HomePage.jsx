import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Globe2,
  HandHeart,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
  Truck,
  Utensils,
} from 'lucide-react';
import PublicLayout from '../components/layout/PublicLayout';
import FoodCard from '../components/ui/FoodCard';
import {
  AwarenessIllustration,
  HeroIllustration,
} from '../components/illustrations/HeroIllustration';
import { useFood } from '../context/FoodContext';
import { getDashboardPath, useAuth } from '../context/AuthContext';

const AWARENESS_STATS = [
  {
    value: '1/3',
    label: 'of all food produced globally is lost or wasted each year',
  },
  {
    value: '8–10%',
    label: 'of global greenhouse emissions come from wasted food',
  },
  {
    value: '100%',
    label: 'of edible surplus can be redirected to local shelters safely',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'List Surplus Food',
    description:
      'Restaurants, caterers, grocers, and households share food details, quantity, expiry window, and pickup address in under a minute.',
    icon: ClipboardList,
  },
  {
    step: '02',
    title: 'Connect & Reserve',
    description:
      'Nearby NGOs, community kitchens, and verified volunteers browse live food listings by category or neighborhood and request a pickup.',
    icon: MapPin,
  },
  {
    step: '03',
    title: 'Pickup & Nourish',
    description:
      'Food is collected safely before expiration, distributed to people in need, and tracked in your impact dashboard.',
    icon: Truck,
  },
];

export default function HomePage() {
  const { foods, foodsLoading, foodsError, fetchFoods } = useFood();
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    fetchFoods({ status: 'Available', limit: 3 });
  }, [fetchFoods]);

  const featuredFoods = foods.filter((item) => item.status === 'Available').slice(0, 3);

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50/80 via-white to-slate-50 py-14 sm:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              Community Food Rescue Platform
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Share Surplus Food,{' '}
              <span className="text-emerald-600">Nourish Communities.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              FoodShare connects surplus edible food from events, bakeries,
              restaurants, and homes with local shelters and volunteers—turning
              potential waste into fresh meals for neighbors in need.
            </p>

            {/* Primary CTA Buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to={
                  isAuthenticated
                    ? user?.role === 'Donor'
                      ? '/add-food'
                      : getDashboardPath(user?.role)
                    : '/register'
                }
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition-all hover:-translate-y-0.5 hover:bg-emerald-700"
              >
                {isAuthenticated
                  ? user?.role === 'Donor'
                    ? 'Donate Surplus Food'
                    : user?.role === 'Admin'
                      ? 'Open Admin Dashboard'
                      : 'Open Dashboard'
                  : 'Donate Surplus Food'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/foods"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 transition-all hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800"
              >
                <Utensils className="h-4 w-4 text-emerald-600" />
                Explore Available Food
              </Link>
            </div>

            {/* Trust Highlights */}
            <div className="mt-8 flex flex-wrap items-center gap-6 text-sm font-medium text-slate-600">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Fast local pickups</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>Expiry-tracked listings</span>
              </div>
              <div className="flex items-center gap-2">
                <HandHeart className="h-4 w-4 text-emerald-600" />
                <span>Zero cost for NGOs</span>
              </div>
            </div>
          </div>

          <div className="animate-fade-up">
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* Food Waste Awareness Section */}
      <section id="awareness" className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="order-2 lg:order-1">
              <AwarenessIllustration />
            </div>

            <div className="order-1 lg:order-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <Globe2 className="h-4 w-4" />
                Food Waste Awareness
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Why Rescuing Surplus Food Matters Now
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Every day, fresh cooked meals, bakery goods, and farm produce go
                unused simply because there is no fast bridge between donors and
                recipients. Reducing food waste fights hunger while cutting
                landfill methane emissions.
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {AWARENESS_STATS.map((item) => (
                  <div
                    key={item.value}
                    className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4"
                  >
                    <p className="text-2xl font-extrabold text-emerald-700">
                      {item.value}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="bg-slate-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
              <Leaf className="h-3.5 w-3.5" />
              Simple Process
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              How FoodShare Works
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Three straightforward steps to turn excess food into meaningful
              community support.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map(({ step, title, description, icon: Icon }) => (
              <div
                key={step}
                className="group relative rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="text-3xl font-extrabold text-slate-200">
                    {step}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-bold text-slate-900">{title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Available Food Preview */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Live Listings
              </span>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Recently Shared Food Near You
              </h2>
            </div>
            <Link
              to="/foods"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
            >
              View all listings
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {foodsLoading ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
                />
              ))}
            </div>
          ) : foodsError ? (
            <div className="mt-8 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
              <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
              <span>{foodsError}</span>
            </div>
          ) : featuredFoods.length > 0 ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredFoods.map((food) => (
                <FoodCard key={food.id} food={food} />
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
              <p className="text-base font-bold text-slate-800">
                No available food listings yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Be the first donor to post surplus meals for your community.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Final Call to Action Banner */}
      <section className="bg-slate-50 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-emerald-700 px-6 py-12 text-center text-white shadow-xl sm:px-12">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to Reduce Food Waste Today?
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-base text-emerald-100">
              Join local restaurants, volunteers, and shelters already saving
              hundreds of nutritious meals every week.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              {!isAuthenticated && (
                <Link
                  to="/register"
                  className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-emerald-700 shadow-sm transition-all hover:bg-emerald-50"
                >
                  Create Free Account
                </Link>
              )}
              <Link
                to={isAuthenticated ? '/dashboard' : '/foods'}
                className="rounded-xl border border-emerald-400 bg-emerald-600/40 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-emerald-600"
              >
                {isAuthenticated ? 'Open Dashboard' : 'Browse Food Listings'}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
