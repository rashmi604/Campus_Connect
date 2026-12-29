import { Link } from 'react-router-dom';
import { Home, Menu } from 'lucide-react';
import { NotificationBell } from '../notifications/NotificationBell';
import { getInitials } from '../../utils/studentValidation';

export function DashboardHeader({
  title,
  subtitle = '',
  user,
  onOpenMobileSidebar,
}) {
  const initials = getInitials(user?.fullName);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open dashboard menu"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 lg:hidden"
        >
          <Menu className="h-4.5 w-4.5" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold tracking-[-0.025em] text-navy-900">
            {title}
          </h1>
          {subtitle && (
            <p className="hidden truncate text-xs text-slate-500 sm:block">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <NotificationBell />
        <Link
          to="/"
          className="hidden h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-navy-900 sm:inline-flex"
        >
          <Home className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Home</span>
        </Link>

        <Link
          to={user?.role === 'student' ? '/profile' : '/account'}
          aria-label={user?.role === 'student' ? 'Go to My Profile' : 'Go to My Account'}
          className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white py-1 pr-3 pl-1 transition-colors hover:border-indigo-200 hover:bg-indigo-50/40"
        >
          {user?.profileImage ? (
            <img
              src={user.profileImage}
              alt={user.fullName || 'Student avatar'}
              className="h-7 w-7 rounded-lg object-cover"
            />
          ) : (
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-900 via-indigo-600 to-violet-600 text-[11px] font-bold text-white">
              {initials}
            </span>
          )}
          <span className="hidden max-w-[140px] truncate text-xs font-semibold text-navy-900 sm:block">
            {user?.fullName || 'Student'}
          </span>
        </Link>
      </div>
    </header>
  );
}
