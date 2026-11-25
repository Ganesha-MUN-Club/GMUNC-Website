import type { SiteSettings } from '../../types/domain';

interface LocationSectionProps {
  settings: SiteSettings;
}

/**
 * Section 4: Location & Campus Presence.
 * Per PRD abbreviation rule, this is the sole section spelling out the full university name.
 */
export function LocationSection({ settings }: LocationSectionProps) {
  return (
    <section id="location" className="border-b border-border bg-white py-[54px] md:py-[72px]">
      <div className="mx-auto grid max-w-[1220px] grid-cols-1 items-stretch gap-8 px-6 lg:grid-cols-[1fr_1.15fr]">
        <div className="flex flex-col justify-center">
          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-navy uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-navy" />
            Location &amp; Campus Presence
          </span>
          <h2 className="mt-2.5 mb-3.5 font-serif text-[32px] leading-[1.14] font-medium text-ink md:text-[36px]">
            {settings.universityFullName}
            <br />
            {settings.locationName}
          </h2>
          <p className="mb-5 text-ink-muted">{settings.locationAddress}</p>

          <div className="mb-6 grid grid-cols-1 gap-3 text-[13px] sm:grid-cols-2">
            <div className="rounded-[10px] border border-border bg-surface p-3">
              <strong className="block text-ink">Secretariat</strong>
              <span className="text-ink-muted">{settings.secretariatLabel}</span>
            </div>
            <div className="rounded-[10px] border border-border bg-surface p-3">
              <strong className="block text-ink">Partnerships (B2O)</strong>
              <span className="text-ink-muted">{settings.contactEmail}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={settings.locationMapUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-navy px-5 text-sm font-semibold text-white transition hover:bg-navy-hover"
            >
              Open in Google Maps &rarr;
            </a>
            <a
              href={`mailto:${settings.contactEmail}`}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-border bg-white px-5 text-sm font-semibold text-ink transition hover:border-navy hover:text-navy"
            >
              Partner With GMUNC
            </a>
          </div>
        </div>

        <div className="relative flex min-h-[270px] flex-col justify-end overflow-hidden rounded-2xl border border-border bg-surface p-6">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(to_right,rgba(17,17,20,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(17,17,20,0.05)_1px,transparent_1px)] bg-[size:32px_32px]"
          />

          <div className="absolute top-[42%] left-[52%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5">
            <div className="h-[18px] w-[18px] rounded-full border-[3px] border-white bg-navy shadow-[0_0_0_8px_rgba(20,35,74,0.16)]" />
            <span className="rounded-full bg-[#111114] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-white">
              GMUNC &middot; {settings.locationName}
            </span>
          </div>

          <div className="relative flex items-center justify-between gap-2 rounded-[10px] border border-border bg-white px-3.5 py-3 text-[13px]">
            <span>
              <strong>Campus Secretariat:</strong> Weekly Council Training
            </span>
            <span className="font-bold text-navy tabular-nums">{settings.locationCoordinates}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
