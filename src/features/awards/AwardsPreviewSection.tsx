import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Award } from '../../types/domain';
import { AwardCertificateCard } from './AwardCertificateCard';

interface AwardsPreviewSectionProps {
  awards: Award[];
  loading?: boolean;
}

/**
 * Vertically compact, continuously left-shifting carousel synced directly from `/awards`.
 * Ordered newest-first at the left so older achievements steadily scroll into view.
 */
export function AwardsPreviewSection({ awards, loading = false }: AwardsPreviewSectionProps) {
  const repeatCount = awards.length > 0 && awards.length < 5 ? Math.ceil(5 / awards.length) : 1;
  const loopUnit =
    repeatCount === 1
      ? awards
      : Array.from({ length: repeatCount }, () => awards).flat();
  const durationSeconds = Math.max(26, loopUnit.length * 6.5);
  const trackStyle = { '--marquee-duration': `${durationSeconds}s` } as CSSProperties;

  return (
    <section id="awards" className="band-morph-awards py-12 md:py-16">
      <div className="mx-auto mb-6 flex max-w-[1220px] flex-wrap items-baseline justify-between gap-3 px-6">
        <h2 className="m-0 font-serif text-[32px] leading-tight font-medium tracking-[-0.015em] text-ink md:text-[38px]">
          Delegation Honours
        </h2>

        <Link
          to="/awards"
          className="text-sm font-semibold text-navy transition-colors hover:text-navy-hover hover:underline"
        >
          View All &rarr;
        </Link>
      </div>

      {loading && awards.length === 0 ? (
        <div
          aria-busy="true"
          aria-label="Loading delegation awards"
          className="mx-auto max-w-[1220px] px-6"
        >
          <div className="flex gap-4 overflow-hidden">
            {[0, 1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="min-h-[204px] w-[232px] shrink-0 animate-pulse border border-navy/10 bg-white/60 sm:min-h-[240px] sm:w-[268px]"
              />
            ))}
          </div>
        </div>
      ) : awards.length === 0 ? (
        <div className="mx-auto max-w-[1220px] px-6">
          <div className="border-t border-b border-navy/12 py-8 text-center text-sm text-ink-muted">
            No awards recorded yet.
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
                  className="flex w-[232px] shrink-0 sm:w-[268px]"
                >
                  <AwardCertificateCard award={award} variant="carousel" />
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
                  className="flex w-[232px] shrink-0 sm:w-[268px]"
                >
                  <AwardCertificateCard award={award} variant="carousel" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
