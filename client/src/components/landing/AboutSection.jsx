import { GraduationCap, Megaphone, ShieldCheck } from 'lucide-react';
import { Container } from '../common/Container';
import { SectionHeading } from '../common/SectionHeading';
import { PLANNED_ROLES } from '../../utils/constants';

const ICON_MAP = {
  GraduationCap,
  Megaphone,
  ShieldCheck,
};

export function AboutSection({ statusSlot = null }) {
  return (
    <section id="about" className="border-t border-slate-200/80 bg-slate-50/60 py-20 sm:py-24">
      <Container>
        <div
          className={
            statusSlot ? 'grid gap-12 lg:grid-cols-12 lg:items-start' : 'mx-auto max-w-4xl'
          }
        >
          <div className={statusSlot ? 'lg:col-span-6' : ''}>
            <SectionHeading
              align={statusSlot ? 'left' : 'center'}
              eyebrow="About CampusConnect"
              title="Designed to grow cleanly across every campus role"
              description="College announcements often scatter across messaging groups, spreadsheets, and notice boards. CampusConnect aims to bring students, organizers, and administrators together on a single, scalable MERN foundation."
            />

            <div
              className={
                statusSlot
                  ? 'mt-8 grid gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3'
                  : 'mt-10 grid gap-5 sm:grid-cols-3'
              }
            >
              {PLANNED_ROLES.map((role) => {
                const Icon = ICON_MAP[role.icon];
                return (
                  <div
                    key={role.name}
                    className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-subtle)]"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100">
                      {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
                    </div>
                    <h3 className="mt-4 text-sm font-bold text-navy-900">{role.name}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{role.summary}</p>
                    <p className="mt-3 text-[11px] font-medium text-indigo-600">Planned module</p>
                  </div>
                );
              })}
            </div>
          </div>

          {statusSlot && (
            <div id="system-status" className="lg:col-span-6">
              {statusSlot}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
