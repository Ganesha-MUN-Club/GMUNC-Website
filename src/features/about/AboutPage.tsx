import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';

const CREST_ELEMENTS = [
  {
    number: '01',
    title: 'Ganesha',
    description:
      'Symbolizes intellectual scholarship, clarity of judgment, and our institutional roots at ITB.'
  },
  {
    number: '02',
    title: 'UN Azimuthal World Map',
    description:
      'Represents multilateralism, cross-border perspective, and disciplined engagement with global affairs.'
  },
  {
    number: '03',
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
      <section className="border-b border-border bg-white py-14 md:py-20">
        <div className="mx-auto max-w-[1220px] px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <h1 className="m-0 font-serif text-[36px] leading-[1.08] font-medium tracking-[-0.02em] text-ink md:text-[52px]">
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

            <div className="border-t border-border pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <dl className="m-0 divide-y divide-border border-y border-border text-sm">
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-xs font-semibold tracking-[0.08em] text-ink-muted uppercase">
                    Short Forms
                  </dt>
                  <dd className="m-0 font-medium text-ink">GMUNC &middot; Ganesha MUN</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-xs font-semibold tracking-[0.08em] text-ink-muted uppercase">
                    Institution
                  </dt>
                  <dd className="m-0 font-medium text-ink">ITB Ganesha Campus</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-xs font-semibold tracking-[0.08em] text-ink-muted uppercase">
                    Membership
                  </dt>
                  <dd className="m-0 font-medium text-ink">All ITB Faculties</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* 2. History & Core Identity (Three Pillars) */}
      <section className="border-b border-border bg-surface py-14 md:py-20">
        <div className="mx-auto grid max-w-[1220px] grid-cols-1 gap-12 px-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="m-0 font-serif text-[30px] leading-[1.14] font-medium text-ink md:text-[38px]">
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

          <div className="divide-y divide-border border-y border-border">
            {administration.pillars.map((pillar) => (
              <div
                key={pillar.number}
                className="grid grid-cols-[44px_1fr] items-baseline gap-4 py-5 md:grid-cols-[56px_160px_1fr]"
              >
                <span className="font-sans text-xs font-bold tracking-[0.1em] text-navy tabular-nums">
                  {pillar.number}
                </span>
                <h3 className="m-0 font-serif text-[21px] font-medium text-ink">{pillar.title}</h3>
                <p className="col-start-2 m-0 text-sm leading-[1.65] text-ink-muted md:col-start-3">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. The Official Crest */}
      <section className="border-b border-border bg-white py-14 md:py-20">
        <div className="mx-auto grid max-w-[1220px] grid-cols-1 items-center gap-12 px-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="flex items-center justify-center border-y border-border bg-surface px-8 py-12 md:py-16">
            <img
              src="/brand/gmunc-logo.png"
              alt="Official GMUNC ITB Monochrome Crest"
              className="h-44 w-44 object-contain md:h-56 md:w-56"
            />
          </div>

          <div>
            <h2 className="m-0 font-serif text-[30px] leading-[1.14] font-medium text-ink md:text-[38px]">
              The Official Crest
            </h2>
            <p className="mt-3.5 mb-6 max-w-[58ch] text-[15px] leading-[1.7] text-ink-muted">
              Rendered in timeless monochrome linework, the GMUNC seal pairs the heritage of ITB
              with the classic emblem of international multilateral diplomacy.
            </p>

            <div className="divide-y divide-border border-y border-border">
              {CREST_ELEMENTS.map((item) => (
                <div
                  key={item.number}
                  className="grid grid-cols-[44px_1fr] items-baseline gap-4 py-4 md:grid-cols-[52px_210px_1fr]"
                >
                  <span className="text-xs font-bold tracking-[0.1em] text-navy tabular-nums">
                    {item.number}
                  </span>
                  <h3 className="m-0 text-[15px] font-semibold text-ink">{item.title}</h3>
                  <p className="col-start-2 m-0 text-sm leading-[1.6] text-ink-muted md:col-start-3">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. The GMUNC Half-Zip Jacket & 2026/2027 Cabinet */}
      <section className="border-b border-border bg-surface py-14 md:py-20">
        <div className="mx-auto max-w-[1220px] space-y-14 px-6">
          {/* Half-Zip Jacket Showcase */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[0.85fr_1.15fr]">
            <div className="flex items-center justify-center border-y border-border bg-white px-6 py-8">
              <img
                src="/images/gmunc-halfzip.png"
                alt="GMUNC ITB Midnight Navy Half-Zip Jacket with Warm Cream Collar and Left-Chest Crest"
                className="max-h-[360px] w-auto object-contain"
              />
            </div>

            <div>
              <h2 className="m-0 font-serif text-[30px] leading-[1.14] font-medium text-ink md:text-[38px]">
                The GMUNC Half-Zip Jacket
              </h2>
              <p className="mt-3.5 mb-6 max-w-[58ch] text-[15px] leading-[1.7] text-ink-muted">
                The club&apos;s signature delegation uniform pairs restrained tailoring with subtle
                institutional insignia, uniting ITB delegates across training rooms and conference
                floors.
              </p>

              <dl className="m-0 divide-y divide-border border-y border-border text-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <dt className="font-semibold text-ink">Outer Shell</dt>
                  <dd className="m-0 flex items-center gap-2.5 text-ink-muted">
                    <span
                      aria-hidden="true"
                      className="inline-block h-3.5 w-3.5 border border-border bg-navy"
                    />
                    Midnight Navy (<span className="font-mono text-xs tabular-nums">#14234A</span>)
                  </dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <dt className="font-semibold text-ink">Interior Collar</dt>
                  <dd className="m-0 flex items-center gap-2.5 text-ink-muted">
                    <span
                      aria-hidden="true"
                      className="inline-block h-3.5 w-3.5 border border-border bg-cream"
                    />
                    Warm Cream (<span className="font-mono text-xs tabular-nums">#F4F1EA</span>)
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
          <div className="grid grid-cols-1 items-center gap-10 border-t border-border pt-14 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="m-0 text-xs font-bold tracking-[0.12em] text-navy uppercase tabular-nums">
                {administration.tenureLabel}
              </p>
              <h2 className="mt-2.5 mb-3.5 font-serif text-[28px] leading-[1.16] font-medium text-ink md:text-[34px]">
                {administration.headline}
              </h2>
              <p className="m-0 max-w-[54ch] text-[15px] leading-[1.7] text-ink-muted">
                {administration.summary}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-5 border-t border-border pt-5 text-sm">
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

            <div className="aspect-[4/3] overflow-hidden border border-border bg-white">
              <img
                src={administration.groupPhotoUrl}
                alt={`GMUNC ITB ${administration.tenureLabel} Cabinet Portrait`}
                className="h-full w-full object-cover object-[center_22%]"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
