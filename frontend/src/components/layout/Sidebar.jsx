import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  History,
  Home,
  LayoutDashboard,
  Leaf,
  LogOut,
  PlusCircle,
  Shield,
  User,
  Utensils,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const sidebarLinks = [
    ...(user?.role === 'Admin'
      ? [{ label: 'Admin Dashboard', to: '/admin', icon: Shield }]
      : [{ label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard }]),
    { label: 'Food Listings', to: '/foods', icon: Utensils },
    ...(user?.role === 'Donor'
      ? [{ label: 'Add Food', to: '/add-food', icon: PlusCircle }]
      : []),
    { label: 'History', to: '/history', icon: History },
    { label: 'Notifications', to: '/notifications', icon: Bell },
    { label: 'Profile', to: '/profile', icon: User },
  ];

  const handleLogout = () => {
    logout();
    onClose();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
      isActive
        ? 'bg-emerald-600 text-white shadow-sm font-semibold'
        : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
    }`;

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Leaf className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-slate-900">
              Food<span className="text-emerald-600">Share</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-5">
          <p className="mb-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          <nav className="space-y-1.5">
            {sidebarLinks.map(({ label, to, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onClose}
                className={navLinkClass}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <p className="mb-3 mt-8 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Quick Links
          </p>
          <nav className="space-y-1.5">
            <Link
              to="/"
              onClick={onClose}
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <Home className="h-4 w-4 shrink-0" />
              <span>Public Home</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Logout</span>
            </button>
          </nav>
        </div>

        <div className="border-t border-slate-100 p-4">
          <div className="rounded-2xl bg-emerald-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
              {user?.role || 'Member'} Portal
            </p>
            <p className="mt-1 text-xs leading-relaxed text-emerald-700">
              {user?.role === 'Donor'
                ? 'Share surplus food early so nearby volunteers can arrange timely pickups.'
                : user?.role === 'Admin'
                  ? 'Monitor platform safety, users, and food rescue operations.'
                  : 'Browse live surplus food listings and track your rescue requests.'}
            </p>
            <Link
              to={
                user?.role === 'Donor'
                  ? '/add-food'
                  : user?.role === 'Admin'
                    ? '/admin'
                    : '/foods'
              }
              onClick={onClose}
              className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              {user?.role === 'Donor'
                ? '+ Post Donation'
                : user?.role === 'Admin'
                  ? 'Open Admin Panel'
                  : 'Browse Food'}
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
