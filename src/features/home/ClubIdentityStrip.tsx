import { Link } from 'react-router-dom';
import { MascotPose } from '../../components/ui/MascotPose';

/**
 * Institutional Identity & Proof Strip on Home:
 * Grounds first-time visitors (ITB students & B2O partners) immediately below the 3D Hero.
 */
export function ClubIdentityStrip() {
  return (
    <section aria-label="About GMUNC ITB Overview" className="pt-4 pb-10 sm:py-12 md:py-16">
      <div className="page-container">
        <div className="flex flex-col justify-between gap-6 border-t border-navy/18 pt-6 sm:pt-8 lg:flex-row lg:items-end">
          <div className="flex items-start gap-4 sm:gap-5">
            <MascotPose
              pose="wave-hello"
              className="mt-1 hidden h-20 w-auto shrink-0 sm:block md:h-24"
            />
            <div className="max-w-[66ch]">
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="block h-[2px] w-6 bg-navy" />
                <p className="m-0 text-xs font-semibold text-navy">
                  Model United Nations at ITB
                </p>
              </div>
              <p className="mt-3 mb-0 font-serif text-[21px] leading-[1.35] font-medium text-ink sm:text-[23px] md:text-[28px]">
                ITB&apos;s official Model United Nations and diplomacy club brings together students
                from engineering, science, art, and business, with no prior experience required.
                Members practice global policy research, public speaking, and negotiation under
                pressure to represent ITB on national and international MUN circuits.
              </p>
            </div>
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

        {/* 4-Metric Institutional Proof Bar */}
        <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-navy/18 pt-6 sm:mt-8 sm:grid-cols-4 sm:gap-x-6 sm:gap-y-0">
          <div className="border-l-[3px] border-navy pl-3.5">
            <dt className="text-xs font-medium text-ink-muted">Established</dt>
            <dd className="mt-1 mb-0 font-serif text-2xl font-medium text-ink tabular-nums">
              2011
            </dd>
          </div>
          <div className="border-l-[3px] border-navy pl-3.5">
            <dt className="text-xs font-medium text-ink-muted">Training cadence</dt>
            <dd className="mt-1 mb-0 font-serif text-2xl font-medium text-ink">
              Bi-weekly prep
            </dd>
          </div>
          <div className="border-l-[3px] border-navy pl-3.5">
            <dt className="text-xs font-medium text-ink-muted">Campuses</dt>
            <dd className="mt-1 mb-0 font-serif text-2xl font-medium text-ink">
              All ITB campuses
            </dd>
          </div>
          <div className="border-l-[3px] border-navy pl-3.5">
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
