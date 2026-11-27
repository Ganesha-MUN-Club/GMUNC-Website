import { Link } from 'react-router-dom';
import type { CabinetProfile } from '../../types/domain';

interface AdministrationSectionProps {
  profile: CabinetProfile;
}

export function AdministrationSection({ profile }: AdministrationSectionProps) {
  return (
    <section id="administration" className="border-b border-border bg-white py-14 md:py-20">
      <div className="mx-auto grid max-w-[1220px] grid-cols-1 items-start gap-10 px-6 lg:grid-cols-[1.12fr_0.88fr] lg:gap-14">
        <figure className="m-0">
          <div className="aspect-[4/3] overflow-hidden rounded-xl border border-border bg-surface-alt">
            <img
              src={profile.groupPhotoUrl}
              alt={`GMUNC ITB ${profile.tenureLabel} Portrait`}
              className="h-full w-full object-cover object-[center_22%]"
            />
          </div>
          <figcaption className="mt-3 flex items-center justify-between text-xs text-ink-muted tabular-nums">
            <span>{profile.tenureLabel}</span>
            <span>GMUNC ITB</span>
          </figcaption>
        </figure>

        <div>
          <h2 className="mt-0 mb-3.5 font-serif text-[32px] leading-[1.12] font-medium text-ink md:text-[38px]">
            {profile.headline}
          </h2>
          <p className="mb-7 max-w-[54ch] text-[15px] leading-relaxed text-ink-muted">
            {profile.summary}
          </p>

          <div className="divide-y divide-border border-t border-b border-border">
            {profile.pillars.map((pillar) => (
              <div key={pillar.number} className="grid grid-cols-[2rem_1fr] gap-4 py-4">
                <span className="pt-0.5 text-xs font-medium text-ink-muted tabular-nums">
                  {pillar.number}
                </span>
                <div>
                  <h3 className="m-0 text-[15px] font-semibold text-ink">{pillar.title}</h3>
                  <p className="mt-1 mb-0 text-sm leading-relaxed text-ink-muted">
                    {pillar.description}
                  </p>
                </div>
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
