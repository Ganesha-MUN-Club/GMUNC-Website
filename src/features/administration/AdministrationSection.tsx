import { Link } from 'react-router-dom';
import type { CabinetProfile } from '../../types/domain';

interface AdministrationSectionProps {
  profile: CabinetProfile;
}

export function AdministrationSection({ profile }: AdministrationSectionProps) {
  return (
    <section id="administration" className="band-morph-admin py-16 md:py-24">
      <div className="mx-auto grid max-w-[1220px] grid-cols-1 items-start gap-10 px-6 lg:grid-cols-[1.12fr_0.88fr] lg:gap-14">
        <figure className="m-0">
          <div className="aspect-[4/3] overflow-hidden rounded-[8px] border border-navy/12 bg-surface-alt shadow-[0_14px_34px_-22px_rgba(20,35,74,0.2)]">
            {profile.groupPhotoUrl === '/images/cabinet-2026-2027.jpg' ? (
              <picture>
                <source
                  type="image/webp"
                  srcSet="/images/cabinet-2026-2027-800w.webp 800w, /images/cabinet-2026-2027.webp 1600w"
                  sizes="(min-width: 1024px) 640px, 94vw"
                />
                <img
                  src={profile.groupPhotoUrl}
                  alt={`GMUNC ITB ${profile.tenureLabel} Portrait`}
                  width={1600}
                  height={1067}
                  decoding="async"
                  fetchPriority="high"
                  className="h-full w-full object-cover object-[center_22%]"
                />
              </picture>
            ) : (
              <img
                src={profile.groupPhotoUrl}
                alt={`GMUNC ITB ${profile.tenureLabel} Portrait`}
                width={1600}
                height={1067}
                decoding="async"
                className="h-full w-full object-cover object-[center_22%]"
              />
            )}
          </div>
          <figcaption className="mt-3 flex items-center justify-between text-xs text-ink-muted tabular-nums">
            <span>{profile.tenureLabel}</span>
            <span>GMUNC ITB</span>
          </figcaption>
        </figure>

        <div>
          <h2 className="mt-0 mb-3.5 font-serif text-[36px] leading-[1.08] font-medium tracking-[-0.015em] text-ink md:text-[44px]">
            {profile.headline}
          </h2>
          <p className="mb-7 max-w-[54ch] text-[15px] leading-relaxed text-ink-muted">
            {profile.summary}
          </p>

          <div className="divide-y divide-navy/12 border-t border-b border-navy/12">
            {profile.pillars.map((pillar) => (
              <div key={pillar.number} className="py-4">
                <h3 className="m-0 font-serif text-[21px] leading-snug font-medium text-ink">
                  {pillar.title}
                </h3>
                <p className="mt-1 mb-0 text-sm leading-relaxed text-ink-muted">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <Link
              to="/about"
              className="inline-flex items-center gap-2 text-sm font-semibold text-navy transition-colors hover:text-navy-hover hover:underline"
            >
              <span>Read Club Story, Crest &amp; Jacket</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
