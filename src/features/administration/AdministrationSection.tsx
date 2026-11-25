import type { CabinetProfile } from '../../types/domain';

interface AdministrationSectionProps {
  profile: CabinetProfile;
}

export function AdministrationSection({ profile }: AdministrationSectionProps) {
  return (
    <section id="administration" className="border-b border-border bg-white py-[54px] md:py-[72px]">
      <div className="mx-auto grid max-w-[1220px] grid-cols-1 items-center gap-11 px-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-surface-alt">
          <img
            src={profile.groupPhotoUrl}
            alt={`GMUNC ITB ${profile.tenureLabel} Portrait`}
            className="h-full w-full object-cover object-[center_22%]"
          />
        </div>

        <div>
          <span className="inline-flex items-center rounded-full bg-navy px-3 py-1 text-xs font-bold tracking-[0.08em] text-cream tabular-nums">
            {profile.tenureLabel}
          </span>
          <h2 className="mt-3.5 mb-3.5 font-serif text-[32px] leading-[1.12] font-medium text-ink md:text-[38px]">
            {profile.headline}
          </h2>
          <p className="mb-5 text-ink-muted">{profile.summary}</p>

          <div className="flex flex-col gap-3">
            {profile.pillars.map((pillar) => (
              <div
                key={pillar.number}
                className="rounded-xl border border-border bg-white px-[18px] py-4"
              >
                <h3 className="m-0 mb-1 text-[15px] font-bold text-navy">
                  {pillar.number} &middot; {pillar.title}
                </h3>
                <p className="m-0 text-sm text-ink-muted">{pillar.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
