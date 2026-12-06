import { Link } from 'react-router-dom';
import { BrandCrestImg } from '../../components/ui/BrandCrestImg';
import { useSiteContent } from '../../context/SiteContentContext';

const CREST_ELEMENTS = [
  {
    title: 'Ganesha',
    description:
      'Symbolizes intellectual scholarship, clarity of judgment, and our institutional roots at ITB.'
  },
  {
    title: 'UN Azimuthal World Map',
    description:
      'Represents multilateralism, cross-border perspective, and disciplined engagement with global affairs.'
  },
  {
    title: 'Olive Laurels',
    description:
      'Stands for diplomatic consensus, peaceful resolution, and principled representation across circuits.'
  }
];

export function AboutPage() {
  const { administration, settings } = useSiteContent();

  return (
    <div className="bg-white text-ink">
      {/* 1. Opening Institutional Statement */}
      <section className="bg-gradient-to-b from-white via-white to-[#f4f6f9] py-16 md:py-22">
        <div className="mx-auto max-w-[1220px] px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <h1 className="m-0 font-serif text-[40px] leading-[1.04] font-medium tracking-[-0.02em] text-ink md:text-[56px]">
                Ganesha Model United Nations Club ITB
              </h1>
              <p className="mt-5 mb-0 max-w-[62ch] text-base leading-[1.7] text-ink-muted md:text-[17px]">
                Known as <strong className="font-semibold text-ink">GMUNC</strong> or{' '}
                <strong className="font-semibold text-ink">Ganesha MUN</strong>, the society is a
                student-run international relations and diplomacy organization at ITB. It brings
                undergraduates across engineering, science, art, and business faculties into
                structured Model UN training and competitive national and international delegations.
              </p>
            </div>

            <div className="border-t border-navy/15 pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <dl className="m-0 divide-y divide-navy/12 border-y border-navy/12 text-sm">
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-xs font-semibold text-ink-muted">Short Forms</dt>
                  <dd className="m-0 font-medium text-ink">GMUNC &middot; Ganesha MUN</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-xs font-semibold text-ink-muted">Institution</dt>
                  <dd className="m-0 font-medium text-ink">ITB Ganesha Campus</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-xs font-semibold text-ink-muted">Membership</dt>
                  <dd className="m-0 font-medium text-ink">All ITB Faculties</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* 2. History & Core Identity (Three Pillars) */}
      <section className="bg-gradient-to-b from-[#f4f6f9] via-[#f6f7fa] to-white py-16 md:py-22">
        <div className="mx-auto grid max-w-[1220px] grid-cols-1 gap-12 px-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="m-0 font-serif text-[34px] leading-[1.08] font-medium tracking-[-0.015em] text-ink md:text-[42px]">
              History &amp; Core Identity
            </h2>
            <p className="mt-4 mb-0 text-[15px] leading-[1.7] text-ink-muted">
              Founded to give students in technical and creative disciplines a disciplined forum
              for global policy, GMUNC connects ITB undergraduates with weekly council simulations,
              diplomatic negotiation workshops, and mentorship from experienced chairs.
            </p>
            <p className="mt-4 mb-0 text-[15px] leading-[1.7] text-ink-muted">
              Across every annual tenure, our work rests on three institutional commitments built
              to outlast any single cabinet.
            </p>
          </div>

          <div className="divide-y divide-navy/12 border-y border-navy/12">
            {administration.pillars.map((pillar) => (
              <div
                key={pillar.number}
                className="grid grid-cols-1 items-baseline gap-2 py-5 md:grid-cols-[170px_1fr] md:gap-6"
              >
                <h3 className="m-0 font-serif text-[23px] font-medium text-ink">{pillar.title}</h3>
                <p className="m-0 text-sm leading-[1.65] text-ink-muted">{pillar.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. The Official Crest */}
      <section className="bg-gradient-to-b from-white via-white to-[#f8f7f3] py-16 md:py-22">
        <div className="mx-auto grid max-w-[1220px] grid-cols-1 items-center gap-12 px-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="flex items-center justify-center rounded-[8px] border border-navy/12 bg-surface/70 px-8 py-12 md:py-16">
            <BrandCrestImg
              alt="Official GMUNC ITB Monochrome Crest"
              size="lg"
              className="h-44 w-44 object-contain md:h-56 md:w-56"
            />
          </div>

          <div>
            <h2 className="m-0 font-serif text-[34px] leading-[1.08] font-medium tracking-[-0.015em] text-ink md:text-[42px]">
              The Official Crest
            </h2>
            <p className="mt-3.5 mb-6 max-w-[58ch] text-[15px] leading-[1.7] text-ink-muted">
              Rendered in timeless monochrome linework, the GMUNC seal pairs the heritage of ITB
              with the classic emblem of international multilateral diplomacy.
            </p>

            <div className="divide-y divide-navy/12 border-y border-navy/12">
              {CREST_ELEMENTS.map((item) => (
                <div
                  key={item.title}
                  className="grid grid-cols-1 items-baseline gap-2 py-4 md:grid-cols-[210px_1fr] md:gap-6"
                >
                  <h3 className="m-0 text-[15px] font-semibold text-ink">{item.title}</h3>
                  <p className="m-0 text-sm leading-[1.6] text-ink-muted">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. The GMUNC Half-Zip Jacket & 2026/2027 Cabinet */}
      <section className="bg-gradient-to-b from-[#f8f7f3] via-[#f4f6f9] to-[#e6ebf2] py-16 md:py-22">
        <div className="mx-auto max-w-[1220px] space-y-16 px-6">
          {/* Half-Zip Jacket Showcase */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[0.85fr_1.15fr]">
            <div className="flex items-center justify-center rounded-[8px] border border-navy/12 bg-white/90 px-6 py-8">
              <picture>
                <source type="image/webp" srcSet="/images/gmunc-halfzip.webp" />
                <img
                  src="/images/gmunc-halfzip.png"
                  alt="GMUNC ITB Midnight Navy Half-Zip Jacket with Ivory Off-White Collar and Left-Chest Crest"
                  width={507}
                  height={691}
                  loading="lazy"
                  decoding="async"
                  className="max-h-[360px] w-auto object-contain"
                />
              </picture>
            </div>

            <div>
              <h2 className="m-0 font-serif text-[34px] leading-[1.08] font-medium tracking-[-0.015em] text-ink md:text-[42px]">
                The GMUNC Half-Zip Jacket
              </h2>
              <p className="mt-3.5 mb-6 max-w-[58ch] text-[15px] leading-[1.7] text-ink-muted">
                The club&apos;s signature delegation uniform pairs restrained tailoring with subtle
                institutional insignia, uniting ITB delegates across training rooms and conference
                floors.
              </p>

              <dl className="m-0 divide-y divide-navy/12 border-y border-navy/12 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <dt className="font-semibold text-ink">Outer Shell</dt>
                  <dd className="m-0 flex items-center gap-2.5 text-ink-muted">
                    <span
                      aria-hidden="true"
                      className="inline-block h-3.5 w-3.5 rounded-[3px] border border-border bg-navy"
                    />
                    Midnight Navy (<span className="font-mono text-xs tabular-nums">#14234A</span>)
                  </dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <dt className="font-semibold text-ink">Interior Collar</dt>
                  <dd className="m-0 flex items-center gap-2.5 text-ink-muted">
                    <span
                      aria-hidden="true"
                      className="inline-block h-3.5 w-3.5 rounded-[3px] border border-border bg-cream"
                    />
                    Ivory Off-White (<span className="font-mono text-xs tabular-nums">#F8F7F3</span>)
                  </dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <dt className="font-semibold text-ink">Insignia</dt>
                  <dd className="m-0 text-ink-muted">Embroidered left-chest GMUNC crest</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Current Administration Portrait */}
          <div className="grid grid-cols-1 items-center gap-10 border-t border-navy/12 pt-14 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="m-0 text-xs font-medium text-navy tabular-nums">
                {administration.tenureLabel}
              </p>
              <h2 className="mt-2 mb-3.5 font-serif text-[32px] leading-[1.1] font-medium text-ink md:text-[38px]">
                {administration.headline}
              </h2>
              <p className="m-0 max-w-[54ch] text-[15px] leading-[1.7] text-ink-muted">
                {administration.summary}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-5 border-t border-navy/12 pt-5 text-sm">
                <Link
                  to="/awards"
                  className="font-semibold text-navy underline-offset-4 hover:underline"
                >
                  Explore Delegation Honours &rarr;
                </Link>
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="font-medium text-ink-muted underline-offset-4 hover:text-navy hover:underline"
                >
                  {settings.contactEmail}
                </a>
              </div>
            </div>

            <div className="aspect-[4/3] overflow-hidden rounded-[8px] border border-navy/12 bg-white">
              {administration.groupPhotoUrl === '/images/cabinet-2026-2027.jpg' ? (
                <picture>
                  <source
                    type="image/webp"
                    srcSet="/images/cabinet-2026-2027-800w.webp 800w, /images/cabinet-2026-2027.webp 1600w"
                    sizes="(min-width: 1024px) 640px, 94vw"
                  />
                  <img
                    src={administration.groupPhotoUrl}
                    alt={`GMUNC ITB ${administration.tenureLabel} Cabinet Portrait`}
                    width={1600}
                    height={1067}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-[center_22%]"
                  />
                </picture>
              ) : (
                <img
                  src={administration.groupPhotoUrl}
                  alt={`GMUNC ITB ${administration.tenureLabel} Cabinet Portrait`}
                  width={1600}
                  height={1067}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-[center_22%]"
                />
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
