import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  MapPin,
  Printer,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { BrandMark } from '../../components/common/BrandMark';
import { Button } from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import {
  AttendanceStatusBadge,
  RegistrationStatusBadge,
} from '../../components/events/EventStatusBadge';
import { getTicketRequest, reissueTicketRequest } from '../../services/eventService';
import { formatEventDateTime } from '../../utils/eventConstants';

export function EventTicketPage() {
  const { registrationId } = useParams();
  const [ticket, setTicket] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isReissuing, setIsReissuing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const renderQr = useCallback(async (ticketCode) => {
    try {
      const dataUrl = await QRCode.toDataURL(ticketCode, {
        width: 240,
        margin: 1,
        color: { dark: '#0f172a', light: '#ffffff' },
      });
      setQrDataUrl(dataUrl);
    } catch {
      setQrDataUrl('');
    }
  }, []);

  const loadTicket = useCallback(async (signal) => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getTicketRequest(registrationId, signal);
      if (signal?.aborted) return;
      setTicket(data.ticket);
      await renderQr(data.ticket.ticketCode);
    } catch (err) {
      if (err.code === 'CANCELLED' || signal?.aborted) return;
      setError(err.message || 'Unable to load your event ticket.');
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [registrationId, renderQr]);

  useEffect(() => {
    const controller = new AbortController();
    loadTicket(controller.signal);
    return () => controller.abort();
  }, [loadTicket]);

  const handleReissue = async () => {
    setIsReissuing(true);
    setError('');
    setFeedback('');
    try {
      const data = await reissueTicketRequest(registrationId);
      setTicket(data.ticket);
      await renderQr(data.ticket.ticketCode);
      setFeedback('A fresh ticket QR has been issued. Your previous QR code is now invalid.');
    } catch (err) {
      setError(err.message || 'Unable to reissue ticket.');
    } finally {
      setIsReissuing(false);
    }
  };

  const handleCopyCode = async () => {
    if (!ticket?.ticketCode || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(ticket.ticketCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission denial silently.
    }
  };

  return (
    <DashboardLayout
      title="Digital Event Ticket"
      subtitle="Present this QR code at the venue check-in desk"
    >
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/my-events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to My Events</span>
        </Link>

        {ticket && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" iconLeft={Printer} onClick={() => window.print()}>
              Print Ticket
            </Button>
            {ticket.attendanceStatus !== 'Checked In' &&
              ticket.event?.status !== 'Cancelled' &&
              ticket.event?.status !== 'Completed' && (
                <Button
                  variant="outline"
                  size="sm"
                  iconLeft={RefreshCw}
                  disabled={isReissuing}
                  onClick={handleReissue}
                >
                  {isReissuing ? 'Reissuing...' : 'Reissue QR'}
                </Button>
              )}
          </div>
        )}
      </div>

      {feedback && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {isLoading ? (
        <LoadingState label="Generating your digital ticket..." />
      ) : error && !ticket ? (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold">Could not load ticket</h2>
              <p className="mt-1 text-xs">{error}</p>
            </div>
          </div>
        </div>
      ) : (
        ticket && (
          <article className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[var(--shadow-window)]">
            <div className="surface-gradient-brand relative px-6 py-6 text-white sm:px-8">
              <div className="bg-grid-dark mask-radial-fade pointer-events-none absolute inset-0" aria-hidden="true" />
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                <BrandMark inverted size="sm" />
                <div className="flex items-center gap-2">
                  <RegistrationStatusBadge status={ticket.registrationStatus} />
                  <AttendanceStatusBadge status={ticket.attendanceStatus} />
                </div>
              </div>
              <div className="relative z-10 mt-5">
                <p className="text-xs font-medium tracking-wider text-indigo-200 uppercase">
                  {ticket.event?.category} · {ticket.event?.eventMode}
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.025em]">
                  {ticket.event?.title}
                </h2>
              </div>
            </div>

            <div className="grid gap-6 p-6 sm:grid-cols-12 sm:p-8">
              <div className="space-y-4 sm:col-span-7">
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Attendee
                  </p>
                  <p className="mt-0.5 text-base font-bold text-navy-900">{ticket.studentName}</p>
                  {ticket.studentCollege && (
                    <p className="text-xs text-slate-500">{ticket.studentCollege}</p>
                  )}
                </div>

                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Registration Number
                  </p>
                  <p className="mt-0.5 font-[var(--font-mono)] text-sm font-semibold text-indigo-700">
                    {ticket.registrationNumber}
                  </p>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                    <span>{formatEventDateTime(ticket.event?.startDate)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
                    <span>{ticket.event?.venue || ticket.event?.eventMode}</span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                      Manual Check-In Code
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:text-indigo-900"
                    >
                      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p
                    data-testid="ticket-code-value"
                    className="mt-1 break-all font-[var(--font-mono)] text-xs font-medium text-navy-900"
                  >
                    {ticket.ticketCode}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center sm:col-span-5">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR ticket code for ${ticket.registrationNumber}`}
                    className="h-48 w-48 rounded-xl bg-white p-2 shadow-xs ring-1 ring-slate-200"
                  />
                ) : (
                  <div className="flex h-48 w-48 items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-500">
                    QR Preview Ready
                  </div>
                )}
                <p className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Opaque credential · Zero PII encoded</span>
                </p>
              </div>
            </div>

            {error && (
              <div role="alert" className="mx-6 mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 sm:mx-8">
                {error}
              </div>
            )}
          </article>
        )
      )}
    </DashboardLayout>
  );
}
