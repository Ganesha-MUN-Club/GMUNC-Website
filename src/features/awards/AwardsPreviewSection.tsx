import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Award } from '../../types/domain';
import { AwardCertificateCard } from './AwardCertificateCard';

interface AwardsPreviewSectionProps {
  awards: Award[];
}

/**
 * Vertically compact, continuously left-shifting carousel displaying all database awards.
 * Ordered newest-first at the left so older achievements steadily scroll into view.
 */
export function AwardsPreviewSection({ awards }: AwardsPreviewSectionProps) {
  const repeatCount = awards.length > 0 && awards.length < 4 ? Math.ceil(4 / awards.length) : 1;
  const loopUnit =
    repeatCount === 1
      ? awards
      : Array.from({ length: repeatCount }, () => awards).flat();
  const durationSeconds = Math.max(26, loopUnit.length * 6.5);
  const trackStyle = { '--marquee-duration': `${durationSeconds}s` } as CSSProperties;

  return (
    <section id="awards" className="border-b border-border bg-surface py-7 md:py-9">
      <div className="mx-auto mb-4 flex max-w-[1220px] flex-wrap items-end justify-between gap-3 px-6">
        <div>
          <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.12em] text-navy uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-navy" />
            Conference Track Record
          </span>
          <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
            <h2 className="m-0 font-serif text-[26px] leading-tight font-medium text-ink md:text-[32px]">
              Delegation Honours
            </h2>
            <span className="rounded-full border border-border bg-white px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted tabular-nums">
              {awards.length} {awards.length === 1 ? 'record' : 'records'}
            </span>
          </div>
        </div>

        <Link
          to="/awards"
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-border bg-white px-3.5 text-xs font-semibold text-ink transition hover:border-navy hover:text-navy"
        >
          View All Certificates &rarr;
        </Link>
      </div>

      {awards.length === 0 ? (
        <div className="mx-auto max-w-[1220px] px-6">
          <div className="rounded-xl border border-border bg-white px-5 py-6 text-center text-sm text-ink-muted">
            No awards recorded yet. Sign in to the Admin Dashboard to add GMUNC delegation honours.
          </div>
        </div>
      ) : (
        <div
          className="awards-marquee-viewport mx-auto max-w-[1440px]"
          aria-label="GMUNC ITB award certificates carousel"
        >
          <div className="awards-marquee-track" style={trackStyle}>
            <div className="flex shrink-0 gap-4 pr-4" data-carousel-group="primary">
              {loopUnit.map((award, idx) => (
                <div
                  key={`primary-${award.id}-${idx}`}
                  className="w-[248px] shrink-0 sm:w-[270px]"
                >
                  <AwardCertificateCard award={award} compact />
                </div>
              ))}
            </div>

            <div
              className="flex shrink-0 gap-4 pr-4"
              aria-hidden="true"
              data-carousel-group="loop"
            >
              {loopUnit.map((award, idx) => (
                <div
                  key={`loop-${award.id}-${idx}`}
                  className="w-[248px] shrink-0 sm:w-[270px]"
                >
                  <AwardCertificateCard award={award} compact />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
