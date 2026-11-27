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
    <section id="location" className="border-b border-border bg-surface py-14 md:py-20">
      <div className="mx-auto grid max-w-[1220px] grid-cols-1 items-stretch gap-10 px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
        <div className="flex flex-col justify-center">
          <h2 className="mt-0 mb-4 font-serif text-[32px] leading-[1.14] font-medium text-ink md:text-[38px]">
            {settings.universityFullName}
            <br />
            {settings.locationName}
          </h2>
          <p className="mb-6 max-w-[52ch] text-[15px] leading-relaxed text-ink-muted">
            {settings.locationAddress}
          </p>

          <dl className="mb-7 divide-y divide-border border-t border-b border-border text-sm">
            <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
              <dt className="font-semibold text-ink">Secretariat</dt>
              <dd className="m-0 text-ink-muted">{settings.secretariatLabel}</dd>
            </div>
            <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
              <dt className="font-semibold text-ink">Partnerships (B2O)</dt>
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

          <div className="flex flex-wrap gap-3">
            <a
              href={settings.locationMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-hover"
            >
              Open in Google Maps &rarr;
            </a>
            <a
              href={`mailto:${settings.contactEmail}`}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border bg-white px-5 text-sm font-semibold text-ink transition-colors hover:border-navy hover:text-navy"
            >
              Partner With GMUNC
            </a>
          </div>
        </div>

        <div className="relative flex min-h-[296px] flex-col justify-between overflow-hidden rounded-xl border border-border bg-white">
          <div className="relative flex-1 overflow-hidden">
            <svg
              viewBox="0 0 600 320"
              preserveAspectRatio="xMidYMid slice"
              className="h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <pattern
                  id="ganesha-grid"
                  width="32"
                  height="32"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 32 0 L 0 0 0 32"
                    fill="none"
                    stroke="#ECECEF"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="600" height="320" fill="url(#ganesha-grid)" />
              {/* Architectural campus avenues and quadrangle blocks */}
              <line x1="0" y1="224" x2="600" y2="224" stroke="#D4D4D8" strokeWidth="1.5" />
              <line x1="308" y1="0" x2="308" y2="320" stroke="#D4D4D8" strokeWidth="1.5" />
              <rect
                x="188"
                y="88"
                width="240"
                height="112"
                fill="#F7F7F8"
                stroke="#D4D4D8"
                strokeWidth="1"
              />
              <rect
                x="232"
                y="112"
                width="152"
                height="64"
                fill="#FFFFFF"
                stroke="#E4E4E7"
                strokeWidth="1"
              />
              <circle cx="308" cy="144" r="64" fill="none" stroke="#E4E4E7" strokeWidth="1" />
              <circle cx="308" cy="144" r="6" fill="#14234A" />
              <circle cx="308" cy="144" r="14" fill="none" stroke="#14234A" strokeWidth="1.25" />
            </svg>

            <div className="pointer-events-none absolute top-[54%] left-[51.3%] -translate-x-1/2">
              <span className="inline-block rounded bg-[#111114] px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-white">
                GMUNC &middot; {settings.locationName}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-border bg-white px-5 py-3.5 text-[13px]">
            <span className="text-ink-muted">
              <strong className="font-semibold text-ink">Campus Secretariat:</strong> Weekly Council
              Training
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
