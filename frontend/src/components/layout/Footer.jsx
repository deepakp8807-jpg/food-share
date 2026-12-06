import { Link } from 'react-router-dom';
import { Leaf, Mail, MapPin, Phone } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Leaf className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold text-slate-900">
                Food<span className="text-emerald-600">Share</span>
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Bridging surplus food from restaurants, caterers, and households
              with local communities to build a hunger-free, zero-waste future.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/foods" className="transition-colors hover:text-emerald-600">
                  Browse Available Food
                </Link>
              </li>
              <li>
                <Link to="/add-food" className="transition-colors hover:text-emerald-600">
                  Donate Surplus Food
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="transition-colors hover:text-emerald-600">
                  Impact Dashboard
                </Link>
              </li>
              <li>
                <Link to="/profile" className="transition-colors hover:text-emerald-600">
                  Donor Profile
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
              Get Started
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/register" className="transition-colors hover:text-emerald-600">
                  Create Donor Account
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition-colors hover:text-emerald-600">
                  Member Sign In
                </Link>
              </li>
              <li>
                <a href="#how-it-works" className="transition-colors hover:text-emerald-600">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#awareness" className="transition-colors hover:text-emerald-600">
                  Food Waste Awareness
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
              Contact Hub
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-emerald-600" />
                <span>support@foodshare.org</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-emerald-600" />
                <span>+91 80 4123 9876</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>100 Feet Road, Indiranagar, Bengaluru</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} FoodShare — Food Waste Management Project.</p>
          <p className="font-medium text-emerald-700">
            Every meal saved helps nourish a neighbor and protect our planet.
          </p>
        </div>
      </div>
    </footer>
  );
}
