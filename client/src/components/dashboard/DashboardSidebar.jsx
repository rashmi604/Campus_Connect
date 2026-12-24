import { AnimatePresence, motion } from 'framer-motion';
import { Link, NavLink } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Briefcase,
  CalendarDays,
  CalendarPlus,
  Compass,
  Home,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Ticket,
  UserCircle2,
  X,
} from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { cn } from '../../utils/cn';

const STUDENT_LINKS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/events', label: 'Explore Events', icon: Compass },
  { to: '/my-events', label: 'My Events', icon: Ticket },
  { to: '/profile', label: 'My Profile', icon: UserCircle2 },
  { to: '/', label: 'Home', icon: Home, end: true },
];

const STUDENT_UPCOMING = [
  { id: 'internships', title: 'Internships', icon: Briefcase },
  { id: 'notifications', title: 'Notifications', icon: Bell },
];

const ORGANIZER_LINKS = [
  { to: '/organizer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/organizer/events', label: 'My Events', icon: CalendarDays, end: true },
  { to: '/organizer/events/create', label: 'Create Event', icon: CalendarPlus },
  { to: '/events', label: 'Public Feed', icon: Compass },
  { to: '/account', label: 'My Account', icon: UserCircle2 },
  { to: '/', label: 'Home', icon: Home, end: true },
];

const ORGANIZER_UPCOMING = [
  { id: 'announcements', title: 'Announcements', icon: Megaphone },
  { id: 'analytics', title: 'Admin Analytics', icon: BarChart3 },
];

function SidebarContent({
  role = 'student',
  onNavigate,
  onLogout,
  isLoggingOut,
  onClose = null,
}) {
  const isOrganizer = role === 'organizer' || role === 'admin';
  const links = isOrganizer ? ORGANIZER_LINKS : STUDENT_LINKS;
  const upcoming = isOrganizer ? ORGANIZER_UPCOMING : STUDENT_UPCOMING;
  const workspaceLabel = isOrganizer ? 'Organizer Workspace' : 'Student Workspace';

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
        <Link to="/" onClick={onNavigate} aria-label="CampusConnect Home" className="rounded-lg">
          <BrandMark size="sm" />
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy-900 lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        <p className="px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          {workspaceLabel}
        </p>
        <nav
          aria-label={isOrganizer ? 'Organizer sidebar navigation' : 'Student sidebar navigation'}
          className="mt-2.5 space-y-1"
        >
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 shadow-[inset_0_0_0_1px_rgba(99,102,241,0.16)]'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-navy-900',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-8 border-t border-slate-100 pt-5">
          <p className="px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Upcoming Modules
          </p>
          <ul className="mt-2.5 space-y-1" aria-label="Upcoming CampusConnect modules">
            {upcoming.map((mod) => {
              const Icon = mod.icon;
              return (
                <li
                  key={mod.id}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-slate-400"
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    {Icon && <Icon className="h-4 w-4 shrink-0 opacity-75" aria-hidden="true" />}
                    <span className="truncate">{mod.title}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                    Soon
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-100 p-3">
        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{isLoggingOut ? 'Signing out...' : 'Logout'}</span>
        </button>
      </div>
    </div>
  );
}

export function DashboardSidebar({
  role = 'student',
  mobileOpen,
  onCloseMobile,
  onLogout,
  isLoggingOut,
}) {
  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block">
        <SidebarContent
          role={role}
          onNavigate={() => {}}
          onLogout={onLogout}
          isLoggingOut={isLoggingOut}
        />
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard navigation"
          >
            <motion.button
              type="button"
              aria-label="Close navigation drawer"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-full w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-2xl"
            >
              <SidebarContent
                role={role}
                onNavigate={onCloseMobile}
                onLogout={onLogout}
                isLoggingOut={isLoggingOut}
                onClose={onCloseMobile}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
