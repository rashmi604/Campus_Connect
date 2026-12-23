import { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Info, Layers, Tag } from 'lucide-react';
import { Container } from '../common/Container';
import { SectionHeading } from '../common/SectionHeading';
import { Badge } from '../common/Badge';
import { ILLUSTRATIVE_PREVIEW_ITEMS } from '../../utils/constants';
import { cn } from '../../utils/cn';

const FILTER_TABS = ['All', 'Hackathon', 'Workshop', 'Internship'];

export function PlatformPreviewSection() {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filteredItems =
    selectedCategory === 'All'
      ? ILLUSTRATIVE_PREVIEW_ITEMS
      : ILLUSTRATIVE_PREVIEW_ITEMS.filter((item) => item.category === selectedCategory);

  return (
    <section id="opportunities" className="bg-white py-20 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Platform Preview"
          title="Built for clarity across every campus opportunity"
          description="Preview how upcoming discovery views are structured to keep hackathons, workshops, competitions, and internships easy to scan."
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mt-12 overflow-hidden rounded-3xl border border-slate-200/90 bg-slate-50/60 shadow-[var(--shadow-window)]"
        >
          <div className="flex flex-col gap-4 border-b border-slate-200/80 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-navy-900">Opportunity Board Concept</h3>
                <p className="text-xs text-slate-500">Illustrative sample cards · Not live listings</p>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Filter illustrative opportunity categories"
              className="flex flex-wrap gap-1.5"
            >
              {FILTER_TABS.map((tab) => {
                const isSelected = selectedCategory === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedCategory(tab)}
                    className={cn(
                      'cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
                      isSelected
                        ? 'bg-navy-900 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-navy-900',
                    )}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-5 sm:p-7">
            <div className="grid gap-4 md:grid-cols-3">
              {filteredItems.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[var(--shadow-subtle)] transition-all duration-200 hover:border-indigo-200 hover:shadow-[var(--shadow-card)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={item.badgeTone} icon={Tag}>
                        {item.category}
                      </Badge>
                      <span className="text-[11px] font-medium text-slate-400">
                        {item.status}
                      </span>
                    </div>
                    <h4 className="mt-4 text-base font-bold tracking-[-0.015em] text-navy-900">
                      {item.title}
                    </h4>
                    <p className="mt-1.5 text-sm text-slate-500">{item.organizer}</p>
                  </div>

                  <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-3.5 text-xs font-medium text-slate-500">
                    <Calendar className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                    <span>{item.dateLabel}</span>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-xs leading-relaxed text-indigo-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
              <p>
                <strong>Module 1 Preview Note:</strong> These entries are illustrative placeholders
                demonstrating the planned interface layout. No fabricated metrics or live database
                records are shown here.
              </p>
            </div>
          </div>
        </motion.div>
      </Container>
    </section>
  );
}
