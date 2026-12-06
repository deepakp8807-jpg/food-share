import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Utensils } from 'lucide-react';
import PublicLayout from '../components/layout/PublicLayout';

export default function NotFoundPage() {
  return (
    <PublicLayout>
      <section className="flex min-h-[calc(100vh-14rem)] items-center justify-center px-4 py-16">
        <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm animate-fade-up">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <Compass className="h-7 w-7" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-emerald-700">
            404 Error
          </p>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            Page Not Found
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            The page you requested does not exist or may have been moved.
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
            <Link
              to="/foods"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Utensils className="h-4 w-4 text-emerald-600" />
              Browse Food
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
