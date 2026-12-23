import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Database,
  RefreshCw,
  Server,
  WifiOff,
} from 'lucide-react';
import { useApiHealth } from '../../hooks/useApiHealth';
import { Badge } from './Badge';
import { Button } from './Button';
import { LoadingState } from './LoadingState';

const STATUS_META = {
  connected: {
    badgeTone: 'success',
    badgeLabel: 'All Systems Operational',
    heading: 'Backend & database connected',
    summary: 'React client reached Express /api/health and MongoDB reports an active connection.',
    icon: CheckCircle2,
    panelClass: 'border-emerald-200/80 bg-emerald-50/70 text-emerald-900',
    iconClass: 'text-emerald-600',
  },
  degraded: {
    badgeTone: 'warning',
    badgeLabel: 'API Online · DB Disconnected',
    heading: 'Express API is reachable',
    summary:
      'Frontend-backend integration succeeded. MongoDB is currently disconnected because MONGODB_URI is unset or unreachable.',
    icon: AlertCircle,
    panelClass: 'border-amber-200/80 bg-amber-50/70 text-amber-950',
    iconClass: 'text-amber-600',
  },
  unavailable: {
    badgeTone: 'danger',
    badgeLabel: 'API Unavailable',
    heading: 'Cannot reach backend server',
    summary:
      'Start the Express server on port 5000 (or check VITE_API_URL) and click Refresh to verify connectivity.',
    icon: WifiOff,
    panelClass: 'border-rose-200/80 bg-rose-50/70 text-rose-950',
    iconClass: 'text-rose-600',
  },
  error: {
    badgeTone: 'danger',
    badgeLabel: 'Connection Error',
    heading: 'Health check failed',
    summary: 'The API responded with an unexpected error while checking server status.',
    icon: AlertCircle,
    panelClass: 'border-rose-200/80 bg-rose-50/70 text-rose-950',
    iconClass: 'text-rose-600',
  },
};

export function SystemStatusCard() {
  const { status, data, error, lastChecked, refresh } = useApiHealth();
  const isLoading = status === 'loading';
  const meta = STATUS_META[status] || STATUS_META.error;
  const StatusIcon = meta.icon;

  const formattedTime = lastChecked
    ? lastChecked.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : 'Pending';

  const dbLabel = data?.database || (isLoading ? 'checking' : 'unknown');
  const serverLabel = data?.server || (isLoading ? 'checking' : 'unreachable');

  return (
    <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100">
            <Activity className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-bold tracking-[-0.02em] text-navy-900">
              Live API Health Check
            </h3>
            <p className="font-[var(--font-mono)] text-xs text-slate-500">GET /api/health</p>
          </div>
        </div>

        <Button
          onClick={refresh}
          disabled={isLoading}
          variant="secondary"
          size="sm"
          iconLeft={RefreshCw}
          className={isLoading ? '[&_svg]:animate-spin' : ''}
        >
          Refresh
        </Button>
      </div>

      <div className="mt-5">
        {isLoading ? (
          <LoadingState
            label="Checking Express API connectivity..."
            description="Calling GET /api/health via Axios"
          />
        ) : (
          <>
            <div className={`rounded-2xl border p-4 ${meta.panelClass}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold">
                  <StatusIcon className={`h-4 w-4 shrink-0 ${meta.iconClass}`} aria-hidden="true" />
                  <span>{meta.heading}</span>
                </span>
                <Badge tone={meta.badgeTone} className="shrink-0 text-[11px]">
                  {meta.badgeLabel}
                </Badge>
              </div>
              <p className="mt-2 text-xs leading-relaxed opacity-90">
                {status === 'error' && error ? error : meta.summary}
              </p>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <Server className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>API Server</span>
                </dt>
                <dd className="mt-1.5 text-sm font-semibold capitalize text-navy-900">
                  {serverLabel}
                </dd>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <Database className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>Database</span>
                </dt>
                <dd className="mt-1.5 text-sm font-semibold capitalize text-navy-900">
                  {dbLabel}
                </dd>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                <dt className="text-[11px] font-medium text-slate-500">Environment</dt>
                <dd className="mt-1.5 text-sm font-semibold capitalize text-navy-900">
                  {data?.environment || 'unknown'}
                </dd>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                <dt className="text-[11px] font-medium text-slate-500">Last Checked</dt>
                <dd className="mt-1.5 font-[var(--font-mono)] text-xs font-medium text-navy-900">
                  {formattedTime}
                </dd>
              </div>
            </dl>
          </>
        )}
      </div>
    </div>
  );
}
