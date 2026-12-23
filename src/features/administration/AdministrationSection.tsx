import { Link } from 'react-router-dom';
import { BrandCrestImg } from '../../components/ui/BrandCrestImg';
import type { CabinetProfile } from '../../types/domain';

interface AdministrationSectionProps {
  profile: CabinetProfile;
}

function formatTenureLabel(label: string): string {
  return label.replace(/\bADMINISTRATION\b/g, 'Administration');
}

/**
 * Current Cabinet Spotlight on Home (Option B):
 * Keeps the landing page focused on the active administration and its own tenure values,
 * while the full Past Cabinets Archive lives on `/about#cabinets`.
 */
export function AdministrationSection({ profile }: AdministrationSectionProps) {
  const hasPastCabinets = (profile.pastCabinets?.length ?? 0) > 0;
  const displayTenure = formatTenureLabel(profile.tenureLabel);

  return (
    <section id="administration" className="py-16 md:py-20">
      <div className="page-container">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <figure className="m-0">
            <div className="aspect-[4/3] overflow-hidden rounded-[8px] border border-navy/12 bg-white/75 shadow-[0_14px_34px_-22px_rgba(20,35,74,0.2)]">
              {profile.groupPhotoUrl === '/images/cabinet-2026-2027.jpg' ? (
                <picture>
                  <source
                    type="image/webp"
                    srcSet="/images/cabinet-2026-2027-800w.webp 800w, /images/cabinet-2026-2027.webp 1600w"
                    sizes="(min-width: 1024px) 52vw, 94vw"
                  />
                  <img
                    src={profile.groupPhotoUrl}
                    alt={`GMUNC ITB ${displayTenure} Portrait`}
                    width={1600}
                    height={1067}
                    decoding="async"
                    fetchPriority="high"
                    className="h-full w-full object-cover object-[center_22%]"
                  />
                </picture>
              ) : profile.groupPhotoUrl ? (
                <img
                  src={profile.groupPhotoUrl}
                  alt={`GMUNC ITB ${displayTenure} Portrait`}
                  width={1600}
                  height={1067}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-[center_22%]"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#f8f7f3] via-[#f2f4f8] to-[#e6ebf2] px-6 text-center">
                  <BrandCrestImg
                    alt={`GMUNC ITB ${displayTenure} Crest`}
                    size="lg"
                    className="h-24 w-24 object-contain opacity-85 md:h-28 md:w-28"
                  />
                  <p className="mt-4 mb-0 text-xs font-medium text-navy tabular-nums">
                    {displayTenure}
                  </p>
                </div>
              )}
            </div>
            <figcaption className="mt-3 flex items-center justify-between text-xs text-ink-muted tabular-nums">
              <span>{displayTenure}</span>
              <span>Current Cabinet &middot; GMUNC ITB</span>
            </figcaption>
          </figure>

          <div>
            <p className="m-0 mb-2 text-xs font-medium text-navy tabular-nums">
              {displayTenure}
            </p>
            <h2 className="mt-0 mb-4 font-serif text-[34px] leading-[1.08] font-medium text-ink md:text-[44px] md:tracking-[-0.015em]">
              {profile.headline}
            </h2>
            <p className="m-0 max-w-[58ch] text-[15px] leading-relaxed text-ink-muted">
              {profile.summary}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-navy/12 pt-6">
              {hasPastCabinets && (
                <Link
                  to="/about#cabinets"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-navy transition-colors hover:text-navy-hover hover:underline"
                >
                  <span>Browse past cabinets</span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              )}
              <Link
                to="/about"
                className="inline-flex items-center gap-2 text-sm font-medium text-ink-muted transition-colors hover:text-navy hover:underline"
              >
                <span>Club story, crest &amp; jacket</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </div>

        {profile.pillars.length > 0 && (
          <div className="mt-12 border-t border-navy/12 pt-8">
            <p className="m-0 mb-4 text-xs font-medium text-navy tabular-nums">
              {displayTenure} &middot; Core commitments &amp; values
            </p>
            <div className="grid grid-cols-1 divide-y divide-navy/12 border-y border-navy/12 md:grid-cols-3 md:divide-x md:divide-y-0">
              {profile.pillars.map((pillar) => (
                <div key={pillar.number} className="py-5 md:px-6 md:first:pl-0 md:last:pr-0">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-xs font-semibold text-navy/70 tabular-nums">
                      {pillar.number}
                    </span>
                    <h3 className="m-0 font-serif text-[22px] leading-snug font-medium text-ink">
                      {pillar.title}
                    </h3>
                  </div>
                  <p className="mt-2 mb-0 text-sm leading-relaxed text-ink-muted">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
