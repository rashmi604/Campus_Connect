import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  GraduationCap,
  Info,
  LogOut,
  Mail,
  Shield,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Container } from '../components/common/Container';
import { useAuth } from '../hooks/useAuth';

const ROLE_TONES = {
  student: 'brand',
  organizer: 'violet',
  admin: 'warning',
};

export function AccountPage() {
  const { user, logout, logoutAll } = useAuth();
  const navigate = useNavigate();
  const [actionLoading, setActionLoading] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogout = async () => {
    setActionLoading('single');
    setErrorMessage('');
    try {
      await logout();
      navigate('/');
    } catch {
      setErrorMessage('Could not sign out cleanly. Please try again.');
    } finally {
      setActionLoading('');
    }
  };

  const handleLogoutAll = async () => {
    setActionLoading('all');
    setErrorMessage('');
    try {
      await logoutAll();
      navigate('/login');
    } catch {
      setErrorMessage('Could not revoke all sessions. Please try again.');
    } finally {
      setActionLoading('');
    }
  };

  const initials = (user?.fullName || 'CC')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <section className="relative overflow-hidden bg-slate-50/70 py-14 sm:py-20">
      <div
        className="bg-grid-subtle mask-radial-fade pointer-events-none absolute inset-0"
        aria-hidden="true"
      />

      <Container size="narrow" className="relative z-10">
        <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[var(--shadow-window)]">
          <div className="surface-gradient-brand relative px-6 py-8 text-white sm:px-9">
            <div className="bg-grid-dark mask-radial-fade pointer-events-none absolute inset-0" aria-hidden="true" />
            <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 font-[var(--font-display)] text-lg font-bold text-white ring-1 ring-inset ring-white/25">
                  {initials}
                </div>
                <div>
                  <h1 className="text-2xl font-bold tracking-[-0.03em] text-white">
                    {user?.fullName || 'CampusConnect User'}
                  </h1>
                  <p className="mt-0.5 text-sm text-indigo-100/85">{user?.email}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="dark" className="capitalize">
                  {user?.role || 'student'} Role
                </Badge>
                <Badge
                  tone={user?.accountStatus === 'active' ? 'success' : 'danger'}
                  className="capitalize"
                >
                  {user?.accountStatus || 'active'}
                </Badge>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-9">
            {errorMessage && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                {errorMessage}
              </div>
            )}

            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Mail className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                  <span>Email Address</span>
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-navy-900 break-all">
                  {user?.email || '—'}
                </dd>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Building2 className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                  <span>College / University</span>
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-navy-900">
                  {user?.college || '—'}
                </dd>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <BookOpen className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                  <span>Course / Program</span>
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-navy-900">
                  {user?.course || '—'}
                </dd>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <GraduationCap className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                  <span>Year of Study</span>
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-navy-900">
                  {user?.yearOfStudy || '—'}
                </dd>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Shield className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                  <span>Account Role</span>
                </dt>
                <dd className="mt-1.5">
                  <Badge tone={ROLE_TONES[user?.role] || 'brand'} className="capitalize">
                    {user?.role || 'student'}
                  </Badge>
                </dd>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <UserCheck className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                  <span>Account Status</span>
                </dt>
                <dd className="mt-1.5">
                  <Badge
                    tone={user?.accountStatus === 'active' ? 'success' : 'danger'}
                    className="capitalize"
                  >
                    {user?.accountStatus || 'active'}
                  </Badge>
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-xs leading-relaxed text-indigo-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
              <p>
                <strong>Module 2 Account View:</strong> Your session is protected with an
                in-memory access token and rotating HTTP-only refresh cookie. Full Student,
                Organizer, and Admin dashboards arrive in upcoming modules.
              </p>
            </div>

            <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <Button
                variant="secondary"
                iconLeft={ShieldAlert}
                onClick={handleLogoutAll}
                disabled={Boolean(actionLoading)}
              >
                {actionLoading === 'all' ? 'Revoking sessions...' : 'Sign out all sessions'}
              </Button>

              <Button
                variant="primary"
                iconLeft={LogOut}
                onClick={handleLogout}
                disabled={Boolean(actionLoading)}
              >
                {actionLoading === 'single' ? 'Signing out...' : 'Logout'}
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
