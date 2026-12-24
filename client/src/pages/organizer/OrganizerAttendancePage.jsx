import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  Keyboard,
  Loader2,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Button } from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import {
  checkInTicketRequest,
  getAttendanceStatsRequest,
} from '../../services/eventService';

export function OrganizerAttendancePage() {
  const { eventId } = useParams();
  const scannerRef = useRef(null);
  const lastScannedRef = useRef({ code: '', at: 0 });
  const scannerContainerId = 'cc-qr-scanner-region';

  const [eventInfo, setEventInfo] = useState(null);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [scanResult, setScanResult] = useState(null);

  const loadStats = useCallback(async (signal) => {
    setIsLoading(true);
    try {
      const data = await getAttendanceStatsRequest(eventId, signal);
      if (signal?.aborted) return;
      setEventInfo(data.event);
      setStats(data.stats);
    } catch (err) {
      if (err.code !== 'CANCELLED') {
        setScanResult({
          type: 'error',
          title: 'Could not load event',
          message: err.message || 'Unable to fetch attendance stats.',
        });
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    const controller = new AbortController();
    loadStats(controller.signal);
    return () => controller.abort();
  }, [loadStats]);

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    if (!instance) return;
    scannerRef.current = null;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {
      // Ignore camera teardown warnings safely.
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const processCheckIn = useCallback(
    async (rawCode) => {
      const code = (rawCode || '').trim();
      if (!code || code.length < 16) {
        setScanResult({
          type: 'error',
          title: 'Invalid ticket code',
          message: 'Enter or scan a valid CampusConnect ticket credential.',
        });
        return;
      }

      setIsCheckingIn(true);
      try {
        const data = await checkInTicketRequest(eventId, code);
        setStats(data.stats);
        setManualCode('');
        setScanResult({
          type: 'success',
          title: 'Checked In Successfully',
          message: `${data.attendee.student.fullName} (${data.attendee.registrationNumber}) has been marked present.`,
        });
      } catch (err) {
        const isDuplicate = err.status === 409;
        setScanResult({
          type: isDuplicate ? 'warning' : 'error',
          title: isDuplicate ? 'Already Checked In' : 'Check-In Rejected',
          message: err.message || 'Ticket validation failed.',
        });
      } finally {
        setIsCheckingIn(false);
      }
    },
    [eventId],
  );

  const startCamera = async () => {
    setCameraError('');
    setScanResult(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Camera access is unavailable on this browser or device. Use manual ticket entry below.',
      );
      return;
    }

    try {
      const scanner = new Html5Qrcode(scannerContainerId);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          const now = Date.now();
          if (
            decodedText === lastScannedRef.current.code &&
            now - lastScannedRef.current.at < 3000
          ) {
            return;
          }
          lastScannedRef.current = { code: decodedText, at: now };
          processCheckIn(decodedText);
        },
        () => {},
      );
      setCameraActive(true);
    } catch (err) {
      scannerRef.current = null;
      setCameraActive(false);
      setCameraError(
        err?.name === 'NotAllowedError' || /permission/i.test(err?.message || '')
          ? 'Camera permission was denied. Allow camera access in your browser settings or use manual code entry.'
          : 'Unable to start camera scanner on this device. Use manual ticket code entry below.',
      );
    }
  };

  return (
    <DashboardLayout
      title={eventInfo?.title ? `QR Check-In · ${eventInfo.title}` : 'QR Attendance Scanner'}
      subtitle="Validate digital event tickets securely against the server"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/organizer/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to My Events</span>
        </Link>

        <Button to={`/organizer/events/${eventId}/attendees`} variant="secondary" size="sm" iconLeft={Users}>
          View Attendee Report
        </Button>
      </div>

      {isLoading ? (
        <LoadingState label="Preparing attendance desk..." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-navy-900">Camera QR Scanner</h2>
                  <p className="text-xs text-slate-500">
                    Scan the student’s opaque QR ticket code.
                  </p>
                </div>
                {cameraActive ? (
                  <Button variant="outline" size="sm" iconLeft={CameraOff} onClick={stopCamera}>
                    Stop Camera
                  </Button>
                ) : (
                  <Button size="sm" iconLeft={Camera} onClick={startCamera}>
                    Start Camera
                  </Button>
                )}
              </div>

              <div className="mt-4 overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-950/5">
                <div id={scannerContainerId} className="min-h-[240px] w-full" />
                {!cameraActive && !cameraError && (
                  <p className="pb-4 text-center text-xs text-slate-500">
                    Click &ldquo;Start Camera&rdquo; to scan a QR ticket live.
                  </p>
                )}
              </div>

              {cameraError && (
                <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  <span>{cameraError}</span>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Keyboard className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                <h2 className="text-base font-bold text-navy-900">Manual Ticket Entry Fallback</h2>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  processCheckIn(manualCode);
                }}
                className="mt-4 flex flex-col gap-3 sm:flex-row"
              >
                <input
                  type="text"
                  aria-label="Manual ticket code"
                  placeholder="Paste ticket code (e.g. cct_...)"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 font-[var(--font-mono)] text-xs text-navy-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <Button
                  type="submit"
                  disabled={isCheckingIn}
                  iconLeft={isCheckingIn ? Loader2 : CheckCircle2}
                  className={isCheckingIn ? '[&_svg]:animate-spin' : ''}
                >
                  {isCheckingIn ? 'Checking...' : 'Validate & Check In'}
                </Button>
              </form>
            </section>
          </div>

          <div className="space-y-6 lg:col-span-5">
            {scanResult && (
              <div
                role={scanResult.type === 'success' ? 'status' : 'alert'}
                className={`rounded-2xl border p-5 ${
                  scanResult.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                    : scanResult.type === 'warning'
                      ? 'border-amber-200 bg-amber-50 text-amber-950'
                      : 'border-rose-200 bg-rose-50 text-rose-950'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {scanResult.type === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 opacity-80" aria-hidden="true" />
                  )}
                  <div>
                    <h3 className="text-sm font-bold">{scanResult.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed">{scanResult.message}</p>
                  </div>
                </div>
              </div>
            )}

            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]">
              <h2 className="text-base font-bold text-navy-900">Live Attendance Count</h2>
              <p className="mt-1 text-xs text-slate-500">Updated automatically after each check-in.</p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-emerald-50/70 p-4">
                  <p className="text-xs font-medium text-emerald-800">Checked In</p>
                  <p className="mt-1 font-[var(--font-display)] text-2xl font-bold text-emerald-950">
                    {stats?.checkedInCount ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50/70 p-4">
                  <p className="text-xs font-medium text-amber-800">Pending</p>
                  <p className="mt-1 font-[var(--font-display)] text-2xl font-bold text-amber-950">
                    {stats?.pendingAttendance ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">Confirmed</p>
                  <p className="mt-1 font-[var(--font-display)] text-2xl font-bold text-navy-900">
                    {stats?.confirmedRegistrations ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-indigo-50/70 p-4">
                  <p className="text-xs font-medium text-indigo-800">Attendance %</p>
                  <p className="mt-1 font-[var(--font-display)] text-2xl font-bold text-indigo-950">
                    {stats?.attendancePercentage ?? 0}%
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
