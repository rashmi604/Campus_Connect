import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Pencil, Ticket } from 'lucide-react';

const ACTIONS = [
  {
    to: '/events',
    title: 'Explore Events',
    description: 'Browse live campus events, hackathons, and workshops.',
    icon: Compass,
    accent: 'bg-indigo-50 text-indigo-700 ring-indigo-100',
  },
  {
    to: '/my-events',
    title: 'My Events',
    description: 'Open confirmed QR tickets and manage registrations.',
    icon: Ticket,
    accent: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  },
  {
    to: '/profile?edit=true',
    title: 'Edit Profile',
    description: 'Update skills, interests, bio, or upload an avatar.',
    icon: Pencil,
    accent: 'bg-violet-50 text-violet-700 ring-violet-100',
  },
];

export function QuickActionCard() {
  return (
    <section
      aria-labelledby="quick-actions-heading"
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[var(--shadow-card)]"
    >
      <h2 id="quick-actions-heading" className="text-base font-bold tracking-[-0.02em] text-navy-900">
        Quick Actions
      </h2>
      <p className="mt-1 text-xs text-slate-500">Jump straight to active student tools.</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.to}
              to={action.to}
              className="group flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-white hover:shadow-[var(--shadow-subtle)]"
            >
              <div>
                <div
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ring-1 ring-inset ${action.accent}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-navy-900">{action.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{action.description}</p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
                <span>Open</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
