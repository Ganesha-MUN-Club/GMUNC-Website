import { Link } from 'react-router-dom';

/**
 * Institutional Identity & Proof Strip on Home:
 * Grounds first-time visitors (ITB students & B2O partners) immediately below the 3D Hero.
 */
export function ClubIdentityStrip() {
  return (
    <section aria-label="About GMUNC ITB Overview" className="py-12 md:py-16">
      <div className="page-container">
        <div className="flex flex-col justify-between gap-6 border-t border-navy/12 pt-8 lg:flex-row lg:items-end">
          <div className="max-w-[66ch]">
            <p className="m-0 text-xs font-medium text-navy tabular-nums">
              Est. 2011 &middot; Student-run UKM at ITB
            </p>
            <p className="mt-3 mb-0 font-serif text-[24px] leading-[1.32] font-medium text-ink md:text-[30px]">
              ITB&apos;s official Model United Nations and diplomacy society — welcoming freshmen,
              sophomores, and older cohorts across all ITB campuses through our semester-long
              Bridging orientation with zero prior experience required.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm">
            <Link
              to="/about"
              className="font-semibold text-navy underline-offset-4 transition-colors hover:text-navy-hover hover:underline"
            >
              Our story &amp; training &rarr;
            </Link>
            <Link
              to="/about#faq"
              className="font-medium text-ink-muted underline-offset-4 transition-colors hover:text-navy hover:underline"
            >
              Joining at OHU ITB (FAQ)
            </Link>
          </div>
        </div>

        {/* 4-Metric Institutional Proof Bar (Option B: zero inner horizontal lines on mobile) */}
        <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-navy/18 pt-6 sm:grid-cols-4 sm:gap-x-0 sm:gap-y-0 sm:divide-x sm:divide-navy/10">
          <div className="sm:px-6 sm:first:pl-0">
            <dt className="text-xs font-medium text-ink-muted">Established</dt>
            <dd className="mt-1 mb-0 font-serif text-2xl font-medium text-ink tabular-nums">
              2011
            </dd>
          </div>
          <div className="sm:px-6">
            <dt className="text-xs font-medium text-ink-muted">Training cadence</dt>
            <dd className="mt-1 mb-0 font-serif text-2xl font-medium text-ink">
              Bi-weekly prep
            </dd>
          </div>
          <div className="sm:px-6">
            <dt className="text-xs font-medium text-ink-muted">Campuses</dt>
            <dd className="mt-1 mb-0 font-serif text-2xl font-medium text-ink">
              All ITB campuses
            </dd>
          </div>
          <div className="sm:px-6 sm:last:pr-0">
            <dt className="text-xs font-medium text-ink-muted">Open to</dt>
            <dd className="mt-1 mb-0 font-serif text-2xl font-medium text-ink">
              Freshmen to seniors
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
