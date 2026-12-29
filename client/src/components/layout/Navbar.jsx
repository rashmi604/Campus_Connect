import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Bell, LayoutDashboard, LogOut, Menu, ShieldCheck, User, X } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { Button } from '../common/Button';
import { Container } from '../common/Container';
import { NotificationBell } from '../notifications/NotificationBell';
import { useAuth } from '../../hooks/useAuth';
import { NAV_ITEMS } from '../../utils/constants';
import { cn } from '../../utils/cn';

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const location = useLocation();
  const { isAuthenticated, isLoading, logout, user } = useAuth();
  const isHomeRoute = location.pathname === '/';
  const isStudent = user?.role === 'student';
  const isOrganizer = user?.role === 'organizer';
  const isAdmin = user?.role === 'admin';
  const accountHref = isAdmin
    ? '/admin/dashboard'
    : isOrganizer
      ? '/organizer/dashboard'
      : isStudent
        ? '/dashboard'
        : '/account';
  const accountLabel = isAdmin
    ? 'Admin Panel'
    : isOrganizer
      ? 'Organizer Hub'
      : isStudent
        ? 'Dashboard'
        : 'My Account';
  const AccountIcon = isAdmin ? ShieldCheck : isStudent || isOrganizer ? LayoutDashboard : User;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 16);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!isHomeRoute) {
      setActiveSection('');
      return undefined;
    }

    const sections = NAV_ITEMS.map((item) => document.getElementById(item.sectionId)).filter(
      Boolean,
    );
    if (!sections.length || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [isHomeRoute]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const resolveHref = (hash) => (isHomeRoute ? hash : `/${hash}`);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      setMobileOpen(false);
      await logout('/');
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full transition-all duration-300',
        isScrolled
          ? 'border-b border-slate-200/80 bg-white/85 backdrop-blur-xl shadow-[0_1px_12px_rgba(15,23,42,0.04)]'
          : 'border-b border-transparent bg-white/75 backdrop-blur-md',
      )}
    >
      <Container>
        <div className="flex h-[4.5rem] items-center justify-between gap-4">
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="rounded-lg py-1 focus-visible:outline-offset-4"
            aria-label="CampusConnect Home"
          >
            <BrandMark />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              if (item.to) {
                const isActive = location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.sectionId}
                    to={item.to}
                    className={cn(
                      'rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-navy-900',
                    )}
                  >
                    {item.label}
                  </Link>
                );
              }
              const isActive = isHomeRoute && activeSection === item.sectionId;
              return (
                <a
                  key={item.sectionId}
                  href={resolveHref(item.href)}
                  className={cn(
                    'rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-navy-900',
                  )}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            {isLoading ? (
              <div className="flex items-center gap-2" aria-hidden="true">
                <div className="h-9 w-16 animate-pulse rounded-lg bg-slate-100" />
                <div className="h-9 w-28 animate-pulse rounded-lg bg-slate-100" />
              </div>
            ) : isAuthenticated ? (
              <>
                <NotificationBell />
                <Button to={accountHref} variant="secondary" size="sm" iconLeft={AccountIcon}>
                  {accountLabel}
                </Button>
                <Button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  variant="ghost"
                  size="sm"
                  iconLeft={LogOut}
                >
                  {isLoggingOut ? 'Signing out...' : 'Logout'}
                </Button>
              </>
            ) : (
              <>
                <Button to="/login" variant="ghost" size="sm">
                  Login
                </Button>
                <Button to="/register" size="sm" iconRight={ArrowRight}>
                  Get Started
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 md:hidden"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </Container>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            id="mobile-navigation"
            aria-label="Mobile"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-slate-200/80 bg-white md:hidden"
          >
            <Container className="py-4">
              <div className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  if (item.to) {
                    const isActive = location.pathname.startsWith(item.to);
                    return (
                      <Link
                        key={item.sectionId}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          'rounded-xl px-4 py-2.5 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'text-slate-700 hover:bg-slate-100',
                        )}
                      >
                        {item.label}
                      </Link>
                    );
                  }
                  const isActive = isHomeRoute && activeSection === item.sectionId;
                  return (
                    <a
                      key={item.sectionId}
                      href={resolveHref(item.href)}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'rounded-xl px-4 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'text-slate-700 hover:bg-slate-100',
                      )}
                    >
                      {item.label}
                    </a>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
                {isLoading ? (
                  <div className="h-10 w-full animate-pulse rounded-xl bg-slate-100" aria-hidden="true" />
                ) : isAuthenticated ? (
                  <>
                    <Button
                      to="/notifications"
                      onClick={() => setMobileOpen(false)}
                      variant="ghost"
                      className="w-full"
                      iconLeft={Bell}
                    >
                      Notifications
                    </Button>
                    <Button
                      to={accountHref}
                      onClick={() => setMobileOpen(false)}
                      variant="secondary"
                      className="w-full"
                      iconLeft={AccountIcon}
                    >
                      {accountLabel}
                    </Button>
                    <Button
                      onClick={handleLogout}
                      disabled={isLoggingOut}
                      variant="ghost"
                      className="w-full"
                      iconLeft={LogOut}
                    >
                      {isLoggingOut ? 'Signing out...' : 'Logout'}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      variant="secondary"
                      className="w-full"
                    >
                      Login
                    </Button>
                    <Button
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="w-full"
                      iconRight={ArrowRight}
                    >
                      Get Started
                    </Button>
                  </>
                )}
              </div>
            </Container>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
