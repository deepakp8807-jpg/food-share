import { memo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, Navigation, Package } from 'lucide-react';
import StatusBadge from './StatusBadge';
import ExpiryCountdown from './ExpiryCountdown';

const FoodCard = memo(function FoodCard({ food }) {
  const foodId = food.id || food._id;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-lg">
      <div className="relative h-48 w-full overflow-hidden bg-emerald-50">
        <img
          src={food.image}
          alt={food.name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3">
          <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-emerald-800 shadow-sm backdrop-blur">
            {food.category}
          </span>
        </div>
        <div className="absolute right-3 top-3">
          <StatusBadge status={food.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <ExpiryCountdown expiryDate={food.expiryDate} status={food.status} />
          {food.distanceKm !== null && food.distanceKm !== undefined && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
              <Navigation className="h-3 w-3" />
              {food.distanceKm} km
            </span>
          )}
        </div>

        <h3 className="mt-2.5 line-clamp-1 text-lg font-bold text-slate-900 transition-colors group-hover:text-emerald-700">
          {food.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-500">
          {food.description || 'Fresh surplus food donation available for local pickup.'}
        </p>

        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              <strong className="font-semibold text-slate-800">Quantity:</strong>{' '}
              {food.quantity}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="truncate">{food.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Best before: {food.expiryTime}</span>
          </div>
        </div>

        <div className="mt-5 pt-2">
          <Link
            to={`/foods/${foodId}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
          >
            View Details
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
});

export default FoodCard;
