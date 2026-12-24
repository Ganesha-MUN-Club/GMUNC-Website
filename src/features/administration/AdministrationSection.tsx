import { useState } from 'react';
import { Link } from 'react-router-dom';
import { NavyCornerTicks } from '../../components/ui/NavyCornerTicks';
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
  const [imgFailed, setImgFailed] = useState(false);
  const hasPastCabinets = (profile.pastCabinets?.length ?? 0) > 0;
  const displayTenure = formatTenureLabel(profile.tenureLabel);
  const showPhoto = Boolean(profile.groupPhotoUrl) && !imgFailed;

  return (
    <section id="administration" className="py-16 md:py-20">
      <div className="page-container">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <figure className="m-0">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[6px] border border-navy/18 bg-white shadow-[0_14px_34px_-22px_rgba(20,35,74,0.2)]">
              <NavyCornerTicks />
              {showPhoto && profile.groupPhotoUrl === '/images/cabinet-2026-2027.jpg' ? (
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
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover object-[center_22%]"
                  />
                </picture>
              ) : showPhoto ? (
                <img
                  src={profile.groupPhotoUrl}
                  alt={`GMUNC ITB ${displayTenure} Portrait`}
                  width={1600}
                  height={1067}
                  loading="lazy"
                  decoding="async"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover object-[center_22%]"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#f4f3ee] px-6 text-center">
                  <img
                    src="/brand/gmunc-alt-logo.webp"
                    alt=""
                    aria-hidden="true"
                    width={320}
                    height={273}
                    loading="lazy"
                    decoding="async"
                    className="h-12 w-auto object-contain opacity-75 select-none"
                  />
                  <p className="mt-3 mb-0 text-xs font-medium text-navy tabular-nums">
                    {displayTenure}
                  </p>
                </div>
              )}
            </div>
            <figcaption className="mt-3 flex items-center justify-between text-xs text-ink-muted">
              <span>Current Cabinet</span>
              <span>GMUNC ITB</span>
            </figcaption>
          </figure>

          <div>
            <div className="mb-3 flex items-center gap-2.5">
              <span aria-hidden="true" className="block h-[2px] w-6 bg-navy" />
              <p className="m-0 text-xs font-semibold text-navy tabular-nums">
                {displayTenure}
              </p>
            </div>
            <h2 className="mt-0 mb-4 font-serif text-[34px] leading-[1.08] font-medium text-ink md:text-[44px] md:tracking-[-0.015em]">
              {profile.headline}
            </h2>
            <p className="m-0 max-w-[58ch] text-[15px] leading-relaxed text-ink-muted">
              {profile.summary}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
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
          <div className="mt-12">
            <span aria-hidden="true" className="mb-4 block h-[2px] w-10 bg-navy" />
            <p className="m-0 mb-6 text-xs font-semibold text-navy">
              Core commitments &amp; values
            </p>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-0 md:divide-x md:divide-navy/15">
              {profile.pillars.map((pillar) => (
                <div key={pillar.number} className="md:px-6 md:first:pl-0 md:last:pr-0">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] bg-navy font-mono text-[11px] font-semibold text-cream tabular-nums">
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
