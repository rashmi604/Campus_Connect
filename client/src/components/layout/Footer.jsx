import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { Container } from '../common/Container';
import { FOOTER_LINKS, GITHUB_REPO_URL, TECH_STACK_TAGS } from '../../utils/constants';

export function Footer() {
  const location = useLocation();
  const isHomeRoute = location.pathname === '/';
  const resolveHref = (hash) => (isHomeRoute ? hash : `/${hash}`);
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200/80 bg-slate-50/70">
      <Container className="py-14 sm:py-16">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" aria-label="CampusConnect Home" className="inline-block rounded-lg">
              <BrandMark />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-600">
              A smart campus management platform being built with the MERN stack to centralize
              events, hackathons, workshops, and student opportunities.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {TECH_STACK_TAGS.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-navy-900 uppercase">
                Navigation
              </h3>
              <ul className="mt-4 space-y-2.5">
                {FOOTER_LINKS.navigation.map((item) => (
                  <li key={item.label}>
                    {item.to ? (
                      <Link
                        to={item.to}
                        className="text-sm text-slate-600 transition-colors hover:text-indigo-700"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <a
                        href={resolveHref(item.href)}
                        className="text-sm text-slate-600 transition-colors hover:text-indigo-700"
                      >
                        {item.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider text-navy-900 uppercase">
                Architecture
              </h3>
              <ul className="mt-4 space-y-2.5">
                {FOOTER_LINKS.foundation.map((item) => (
                  <li key={item.label}>
                    <a
                      href={resolveHref(item.href)}
                      className="text-sm text-slate-600 transition-colors hover:text-indigo-700"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="text-xs font-semibold tracking-wider text-navy-900 uppercase">
                Project
              </h3>
              <ul className="mt-4 space-y-2.5">
                <li>
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 text-sm text-slate-600 transition-colors hover:text-indigo-700"
                  >
                    <span>GitHub Repo</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <span className="text-sm text-slate-500">Module 1 · Foundation</span>
                </li>
                <li>
                  <span className="text-sm text-slate-500">MIT License</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {currentYear} CampusConnect. Full Stack MERN Portfolio Project.</p>
          <p>Module 1 establishes architecture, UI foundation, and API health connectivity.</p>
        </div>
      </Container>
    </footer>
  );
}
