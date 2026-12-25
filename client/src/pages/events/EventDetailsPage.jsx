import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Pencil,
  QrCode,
  Ticket,
  UserCheck,
  Users,
  Video,
} from 'lucide-react';
import { Container } from '../../components/common/Container';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import {
  EventStatusBadge,
  RegistrationStatusBadge,
} from '../../components/events/EventStatusBadge';
import { useAuth } from '../../hooks/useAuth';
import {
  cancelRegistrationRequest,
  getEventDetailsRequest,
  registerForEventRequest,
} from '../../services/eventService';
import { formatEventDateTime, getCategoryGradient } from '../../utils/eventConstants';

export function EventDetailsPage() {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [details, setDetails] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionBusy, setActionBusy] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const loadDetails = useCallback(async (signal) => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getEventDetailsRequest(slug, signal);
      if (signal?.aborted) return;
      setDetails(data);
    } catch (err) {
      if (err.code === 'CANCELLED' || signal?.aborted) return;
      setError(err.message || 'Unable to load event details.');
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    const controller = new AbortController();
    loadDetails(controller.signal);
    return () => controller.abort();
  }, [loadDetails]);

  const handleRegister = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }

    setActionBusy('register');
    setActionError('');
    setActionSuccess('');

    try {
      const data = await registerForEventRequest(details.event.id);
      setActionSuccess('Registration confirmed! Your digital ticket is ready.');
      setDetails((prev) => ({
        ...prev,
        myRegistration: data.registration,
        event: {
          ...prev.event,
          registeredCount: prev.event.capacity - data.remainingSeats,
          remainingSeats: data.remainingSeats,
          isRegistrationOpen: data.remainingSeats > 0,
        },
      }));
      await loadDetails();
    } catch (err) {
      setActionError(err.message || 'Unable to complete registration.');
    } finally {
      setActionBusy('');
    }
  };

  const handleCancelRegistration = async () => {
    setActionBusy('cancel');
    setActionError('');
    setActionSuccess('');

    try {
      await cancelRegistrationRequest(details.event.id);
      setActionSuccess('Registration cancelled and seat released.');
      await loadDetails();
    } catch (err) {
      setActionError(err.message || 'Unable to cancel registration.');
    } finally {
      setActionBusy('');
    }
  };

  if (isLoading) {
    return (
      <section className="py-20">
        <Container size="default">
          <LoadingState label="Loading event details..." />
        </Container>
      </section>
    );
  }

  if (error || !details?.event) {
    return (
      <section className="py-20">
        <Container size="narrow" className="text-center">
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-10 text-rose-900">
            <h1 className="text-2xl font-bold">{error || 'Event not found'}</h1>
            <div className="mt-6">
              <Button to="/events" variant="secondary" iconLeft={ArrowLeft}>
                Back to Events
              </Button>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  const { event, isOwner, myRegistration } = details;
  const isStudent = user?.role === 'student';
  const isConfirmed = myRegistration?.registrationStatus === 'Confirmed';
  const canCancel =
    isConfirmed &&
    myRegistration?.attendanceStatus !== 'Checked In' &&
    new Date(event.startDate) > new Date() &&
    event.status !== 'Completed';

  return (
    <div className="bg-slate-50/60 pb-20">
      <div className="border-b border-slate-200/80 bg-white py-4">
        <Container>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Discover Events</span>
          </Link>
        </Container>
      </div>

      <Container className="mt-8">
        <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[var(--shadow-window)]">
          <div className="relative h-60 w-full sm:h-80">
            {event.bannerImage ? (
              <img
                src={event.bannerImage}
                alt={event.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className={`relative flex h-full w-full flex-col justify-end bg-gradient-to-br p-8 text-white ${getCategoryGradient(event.category)}`}
              >
                <div className="bg-grid-dark mask-radial-fade pointer-events-none absolute inset-0" aria-hidden="true" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
            <div className="absolute right-6 bottom-6 left-6 text-white sm:right-9 sm:bottom-8 sm:left-9">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="dark">{event.category}</Badge>
                <Badge tone="dark">{event.eventMode}</Badge>
                <EventStatusBadge status={event.status} />
              </div>
              <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.03em] sm:text-4xl">
                {event.title}
              </h1>
              {event.organizer && (
                <p className="mt-2 text-sm text-indigo-100/90">
                  Organized by <strong>{event.organizer.fullName}</strong>
                  {event.organizer.college ? ` · ${event.organizer.college}` : ''}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-8 p-6 sm:p-9 lg:grid-cols-12">
            <div className="space-y-8 lg:col-span-8">
              {event.status === 'Cancelled' && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-900"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
                  <div>
                    <p className="font-bold">This event has been cancelled</p>
                    <p className="mt-0.5 text-xs text-rose-800">
                      {event.cancelledReason ||
                        'New registrations are disabled. Historical registration records remain preserved.'}
                    </p>
                  </div>
                </div>
              )}

              <section>
                <h2 className="text-lg font-bold text-navy-900">About This Event</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 sm:text-[0.95rem]">
                  {event.description}
                </p>
              </section>

              <section className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    Eligibility
                  </p>
                  <p className="mt-1.5 text-sm text-navy-900">{event.eligibility}</p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    Requirements
                  </p>
                  <p className="mt-1.5 text-sm text-navy-900">
                    {event.requirements || 'Bring your valid college ID card and digital QR ticket.'}
                  </p>
                </div>
              </section>

              {event.onlineMeetingUrl && (
                <section className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4">
                  <p className="text-xs font-semibold text-indigo-900">Online Meeting Link</p>
                  <a
                    href={event.onlineMeetingUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 hover:underline break-all"
                  >
                    <span>{event.onlineMeetingUrl}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </section>
              )}

              {event.tags?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {event.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <aside className="space-y-4 lg:col-span-4">
              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-5 space-y-4">
                <div className="space-y-3 text-sm text-slate-700">
                  <div className="flex items-start gap-2.5">
                    <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-slate-400">Schedule</p>
                      <p className="font-semibold text-navy-900">
                        {formatEventDateTime(event.startDate)}
                      </p>
                      <p className="text-xs text-slate-500">
                        to {formatEventDateTime(event.endDate)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-slate-400">Registration Deadline</p>
                      <p className="font-semibold text-navy-900">
                        {formatEventDateTime(event.registrationDeadline)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    {event.eventMode === 'Online' ? (
                      <Video className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                    ) : (
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                    )}
                    <div>
                      <p className="text-xs font-medium text-slate-400">Venue &amp; Mode</p>
                      <p className="font-semibold text-navy-900">
                        {event.venue || event.eventMode}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                    <div className="w-full">
                      <p className="text-xs font-medium text-slate-400">Seat Availability</p>
                      <p className="font-semibold text-navy-900">
                        {event.remainingSeats} seat{event.remainingSeats === 1 ? '' : 's'} remaining
                      </p>
                      <p className="text-xs text-slate-500">
                        {event.registeredCount} of {event.capacity} registered
                      </p>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all duration-300"
                          style={{
                            width: `${Math.min(100, Math.round((event.registeredCount / Math.max(1, event.capacity)) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {actionSuccess && (
                  <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>{actionSuccess}</span>
                  </div>
                )}

                {actionError && (
                  <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                    <span>{actionError}</span>
                  </div>
                )}

                <div className="space-y-2.5 border-t border-slate-200/80 pt-4">
                  {isOwner ? (
                    <>
                      <Button
                        to={`/organizer/events/${event.id}/edit`}
                        className="w-full"
                        iconLeft={Pencil}
                      >
                        Manage Event
                      </Button>
                      <Button
                        to={`/organizer/events/${event.id}/attendance`}
                        variant="secondary"
                        className="w-full"
                        iconLeft={QrCode}
                      >
                        Open QR Scanner
                      </Button>
                    </>
                  ) : !isAuthenticated ? (
                    <Button
                      onClick={handleRegister}
                      className="w-full"
                      iconLeft={UserCheck}
                    >
                      Sign In to Register
                    </Button>
                  ) : isStudent ? (
                    isConfirmed ? (
                      <>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500">Status</span>
                          <RegistrationStatusBadge status={myRegistration.registrationStatus} />
                        </div>
                        <Button
                          to={`/my-events/${myRegistration.id}/ticket`}
                          className="w-full"
                          iconLeft={Ticket}
                        >
                          View Digital Ticket
                        </Button>
                        {canCancel && (
                          <Button
                            variant="outline"
                            className="w-full border-rose-200 text-rose-700 hover:bg-rose-50"
                            disabled={actionBusy === 'cancel'}
                            onClick={handleCancelRegistration}
                          >
                            {actionBusy === 'cancel' ? 'Cancelling...' : 'Cancel Registration'}
                          </Button>
                        )}
                      </>
                    ) : (
                      <Button
                        onClick={handleRegister}
                        disabled={!event.isRegistrationOpen || actionBusy === 'register'}
                        iconLeft={actionBusy === 'register' ? Loader2 : Ticket}
                        className={`w-full ${actionBusy === 'register' ? '[&_svg]:animate-spin' : ''}`}
                      >
                        {actionBusy === 'register'
                          ? 'Registering...'
                          : event.isRegistrationOpen
                            ? myRegistration?.registrationStatus === 'Cancelled'
                              ? 'Register Again'
                              : 'Register for Event'
                            : event.remainingSeats <= 0
                              ? 'Event Full'
                              : 'Registration Closed'}
                      </Button>
                    )
                  ) : (
                    <p className="rounded-xl bg-slate-100 p-3 text-center text-xs text-slate-600">
                      Only Student accounts can register for events.
                    </p>
                  )}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </Container>
    </div>
  );
}
