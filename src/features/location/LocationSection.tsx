import { Link } from 'react-router-dom';
import type { SiteSettings } from '../../types/domain';

interface LocationSectionProps {
  settings: SiteSettings;
}

/**
 * Location & Campus Presence.
 * Per PRD abbreviation rule, this is the sole section spelling out the full university name.
 */
export function LocationSection({ settings }: LocationSectionProps) {
  return (
    <section id="location" className="py-16 md:py-20">
      <div className="page-container grid grid-cols-1 items-stretch gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div className="flex flex-col justify-center">
          <h2 className="mt-0 mb-4 font-serif text-[36px] leading-[1.08] font-medium text-ink md:text-[42px] md:tracking-[-0.015em]">
            {settings.universityFullName}
            <br />
            {settings.locationName}
          </h2>
          <p className="mb-6 max-w-[52ch] text-[15px] leading-relaxed text-ink-muted">
            {settings.locationAddress}
          </p>

          <dl className="mb-8 space-y-4 border-l-2 border-navy/20 pl-4 text-sm">
            <div className="flex flex-col justify-between gap-0.5 sm:flex-row sm:items-center">
              <dt className="text-xs font-semibold text-ink sm:text-sm">Secretariat</dt>
              <dd className="m-0 text-ink-muted">{settings.secretariatLabel}</dd>
            </div>
            <div className="flex flex-col justify-between gap-0.5 sm:flex-row sm:items-center">
              <dt className="text-xs font-semibold text-ink sm:text-sm">Partnerships (B2O)</dt>
              <dd className="m-0">
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="font-medium text-navy transition-colors hover:text-navy-hover hover:underline"
                >
                  {settings.contactEmail}
                </a>
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={settings.locationMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-hover"
            >
              Open in Google Maps &rarr;
            </a>
            <Link
              to="/contact"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] border border-navy/20 bg-white/85 px-5 text-sm font-semibold text-ink transition-colors hover:border-navy hover:text-navy"
            >
              Partner with GMUNC
            </Link>
            <Link
              to="/about#faq"
              className="px-2 text-sm font-medium text-ink-muted underline-offset-4 transition-colors hover:text-navy hover:underline"
            >
              Joining at OHU ITB? Read FAQ &rarr;
            </Link>
          </div>
        </div>

        <div className="relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-[8px] border border-navy/15 bg-white/90">
          <div className="relative aspect-[4/3] w-full flex-1 overflow-hidden bg-surface">
            <picture>
              <source
                type="image/webp"
                srcSet="/images/itb-ganesha-aerial-800w.webp 800w, /images/itb-ganesha-aerial.webp 1400w"
                sizes="(min-width: 1024px) 52vw, 94vw"
              />
              <img
                src="/images/itb-ganesha-aerial.jpg"
                alt="Aerial view of Institut Teknologi Bandung Ganesha Campus showing Labtek Kembar and the central campus boulevard"
                width={1400}
                height={1050}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-center"
              />
            </picture>

            <div className="pointer-events-none absolute bottom-3 left-3">
              <span className="inline-block rounded-[4px] border border-navy/20 bg-white/92 px-2.5 py-1 text-[11px] font-semibold text-navy shadow-xs backdrop-blur-[2px]">
                GMUNC &middot; {settings.locationName}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-navy/12 bg-white/95 px-5 py-4 text-[13px]">
            <span className="text-ink-muted">
              <strong className="font-semibold text-ink">Campus Secretariat:</strong> Bi-weekly
              council training
            </span>
            <span className="font-semibold text-navy tabular-nums">
              {settings.locationCoordinates}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
