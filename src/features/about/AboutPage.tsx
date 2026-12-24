import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { BrandCrestImg } from '../../components/ui/BrandCrestImg';
import { MascotPose } from '../../components/ui/MascotPose';
import { NavyCornerTicks } from '../../components/ui/NavyCornerTicks';
import { useSiteContent } from '../../context/SiteContentContext';
import { DEFAULT_FAQS } from '../../lib/defaultContent';
import { MemberJourneySection } from './MemberJourneySection';

interface CrestElement {
  code: string;
  title: string;
  leadIn: string;
  description: string;
  pinPosition: { top: string; left: string };
}

const CREST_ELEMENTS: CrestElement[] = [
  {
    code: '01',
    title: 'Ganesha',
    leadIn: 'ITB scholarly heritage.',
    description:
      'Symbolizes intellectual scholarship, clarity of judgment, and our institutional roots at ITB.',
    pinPosition: { top: '54%', left: '50%' }
  },
  {
    code: '02',
    title: 'UN Azimuthal World Map',
    leadIn: 'Global multilateral lens.',
    description:
      'Represents multilateralism, cross-border perspective, and disciplined engagement with global affairs.',
    pinPosition: { top: '21%', left: '50%' }
  },
  {
    code: '03',
    title: 'Olive Laurels',
    leadIn: 'Principled diplomacy.',
    description:
      'Stands for diplomatic consensus, peaceful resolution, and principled representation across circuits.',
    pinPosition: { top: '73%', left: '18%' }
  }
];

const FLAGSHIP_CIRCUITS = [
  'Harvard WorldMUN',
  'Singapore MUN (SMUN)',
  'JMUN',
  'JOINMUN',
  'IMUN',
  'NTUMUN'
];

function formatTenureLabel(label: string): string {
  return label.replace(/\bADMINISTRATION\b/g, 'Administration');
}

export function AboutPage() {
  const { administration, settings } = useSiteContent();
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [cabinetIdx, setCabinetIdx] = useState(0);
  const [activeCrestIdx, setActiveCrestIdx] = useState(0);
  const [failedCabinetPhotos, setFailedCabinetPhotos] = useState<Record<string, boolean>>({});
  const faqs = DEFAULT_FAQS;

  const cabinetSlides = useMemo(
    () => [
      {
        id: 'current',
        tenureLabel: formatTenureLabel(administration.tenureLabel),
        headline: administration.headline,
        summary: administration.summary,
        groupPhotoUrl: administration.groupPhotoUrl,
        pillars: administration.pillars,
        isCurrent: true
      },
      ...(administration.pastCabinets ?? []).map((item) => ({
        ...item,
        tenureLabel: formatTenureLabel(item.tenureLabel),
        pillars: item.pillars ?? [],
        isCurrent: false
      }))
    ],
    [administration]
  );

  const safeCabinetIdx = cabinetIdx < cabinetSlides.length ? cabinetIdx : 0;

  const faqSchemaJson = useMemo(() => {
    if (faqs.length === 0) return null;
    const entities = faqs.flatMap((item) => {
      const pair = [
        {
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer
          }
        }
      ];
      if (item.questionId && item.answerId) {
        pair.push({
          '@type': 'Question',
          name: item.questionId,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answerId
          }
        });
      }
      return pair;
    });
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: entities
    };
    return JSON.stringify(schema).replace(/</g, '\\u003c');
  }, [faqs]);

  return (
    <div className="text-ink">
      {faqSchemaJson && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: faqSchemaJson }}
        />
      )}

      {/* 1. Opening Institutional Statement */}
      <section className="relative overflow-hidden py-16 md:py-20">
        <img
          src="/brand/gmunc-alt-logo.webp"
          alt=""
          aria-hidden="true"
          width={320}
          height={273}
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute top-8 right-6 hidden h-48 w-auto opacity-[0.045] select-none lg:block"
        />
        <div className="page-container relative z-10">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <div className="mb-3 flex items-center gap-2.5">
                <span aria-hidden="true" className="block h-[2px] w-6 bg-navy" />
                <p className="m-0 text-xs font-semibold text-navy tabular-nums">
                  Est. 2011, ITB Ganesha Campus
                </p>
              </div>
              <h1 className="m-0 font-serif text-[40px] leading-[1.04] font-medium tracking-[-0.02em] text-ink md:text-[56px]">
                Ganesha Model United Nations Club ITB
              </h1>
              <p className="mt-5 mb-0 max-w-[62ch] text-base leading-[1.7] text-ink-muted md:text-[17px]">
                Known as <strong className="font-semibold text-ink">GMUNC</strong> or{' '}
                <strong className="font-semibold text-ink">Ganesha MUN</strong>, we are ITB&apos;s
                student-run Model United Nations and diplomacy club (UKM under KM ITB and Ditmawa
                ITB). Since 2011, we have trained students from engineering, science, art, and
                business faculties to research global policy, negotiate under pressure, and
                represent ITB at national and international MUN conferences.
              </p>
            </div>

            <div className="flex flex-col justify-between gap-6 lg:border-l-[3px] lg:border-navy lg:pl-8">
              <div className="hidden justify-end lg:flex">
                <MascotPose pose="delegate-placard" className="h-24 w-auto" />
              </div>
              <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-4 text-sm lg:grid-cols-1 lg:gap-y-3.5">
                <div className="flex flex-col gap-0.5 lg:flex-row lg:items-baseline lg:justify-between lg:gap-4">
                  <dt className="text-xs font-medium text-ink-muted">Founded</dt>
                  <dd className="m-0 font-medium text-ink tabular-nums">August 14, 2011</dd>
                </div>
                <div className="flex flex-col gap-0.5 lg:flex-row lg:items-baseline lg:justify-between lg:gap-4">
                  <dt className="text-xs font-medium text-ink-muted">Short forms</dt>
                  <dd className="m-0 font-medium text-ink">GMUNC, Ganesha MUN</dd>
                </div>
                <div className="flex flex-col gap-0.5 lg:flex-row lg:items-baseline lg:justify-between lg:gap-4">
                  <dt className="text-xs font-medium text-ink-muted">Campuses</dt>
                  <dd className="m-0 font-medium text-ink">All ITB campuses</dd>
                </div>
                <div className="flex flex-col gap-0.5 lg:flex-row lg:items-baseline lg:justify-between lg:gap-4">
                  <dt className="text-xs font-medium text-ink-muted">Open to</dt>
                  <dd className="m-0 font-medium text-ink">
                    Freshmen, sophomores &amp; older cohorts
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* 2. How We Train & Compete (4-Stage Architectural Timeline) */}
      <section className="py-14 md:py-20">
        <div className="page-container space-y-12 border-t border-navy/18 pt-12 md:pt-16">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end lg:gap-16">
            <div>
              <h2 className="m-0 font-serif text-[34px] leading-[1.08] font-medium text-ink md:text-[42px] md:tracking-[-0.015em]">
                How We Train &amp; Compete
              </h2>
              <p className="mt-4 mb-0 text-[15px] leading-[1.7] text-ink-muted">
                <strong className="font-semibold text-ink">Bridging before inauguration.</strong>{' '}
                Prospective members begin with Bridging, a semester-long orientation teaching MUN
                fundamentals, speech and research skills, organizational skills, and council
                simulations. Every registrant must pass Bridging to be inaugurated as an official
                GMUNC member, then continue into bi-weekly conference training.
              </p>
            </div>

            <p className="m-0 text-[15px] leading-[1.7] text-ink-muted">
              <strong className="font-semibold text-ink">From campus to global circuits.</strong>{' '}
              Our delegates represent ITB across national and international circuits including{' '}
              <strong className="font-medium text-ink">{FLAGSHIP_CIRCUITS.join(', ')}</strong>,
              alongside hosting our flagship conference{' '}
              <strong className="font-medium text-ink">ITBMUN</strong>, open across all faculties
              and cohorts.
            </p>
          </div>

          <MemberJourneySection />
        </div>
      </section>

      {/* 3. The Official Crest (Interactive Anatomy Callouts) */}
      <section className="py-14 md:py-20">
        <div className="page-container grid grid-cols-1 items-center gap-12 border-t border-navy/18 pt-12 md:pt-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div className="relative flex items-center justify-center rounded-[6px] border border-navy/18 bg-white px-8 py-12 md:py-16">
            <NavyCornerTicks />
            <div className="relative h-52 w-52 select-none md:h-60 md:w-60">
              <BrandCrestImg
                alt="Official GMUNC ITB Monochrome Crest"
                size="lg"
                className="h-full w-full object-contain"
              />
              {CREST_ELEMENTS.map((item, idx) => {
                const active = idx === activeCrestIdx;
                return (
                  <button
                    key={item.code}
                    type="button"
                    aria-label={`Inspect crest element ${item.code}: ${item.title}`}
                    aria-pressed={active}
                    onClick={() => setActiveCrestIdx(idx)}
                    onMouseEnter={() => setActiveCrestIdx(idx)}
                    onFocus={() => setActiveCrestIdx(idx)}
                    style={item.pinPosition}
                    className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-navy"
                  >
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] font-semibold tabular-nums transition-colors duration-150 ${
                        active
                          ? 'border border-navy bg-navy text-cream ring-3 ring-white'
                          : 'border border-navy/45 bg-white/95 text-navy hover:border-navy'
                      }`}
                    >
                      {item.code}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="m-0 font-serif text-[34px] leading-[1.08] font-medium text-ink md:text-[42px] md:tracking-[-0.015em]">
              The Official Crest
            </h2>
            <p className="mt-4 mb-6 max-w-[58ch] text-[15px] leading-[1.7] text-ink-muted">
              <strong className="font-semibold text-ink">ITB heritage meets UN diplomacy.</strong>{' '}
              Rendered in monochrome linework, the GMUNC seal pairs Ganesha with the classic emblem
              of international multilateralism. Select a marker to inspect each detail.
            </p>

            <div className="space-y-2">
              {CREST_ELEMENTS.map((item, idx) => {
                const active = idx === activeCrestIdx;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => setActiveCrestIdx(idx)}
                    onMouseEnter={() => setActiveCrestIdx(idx)}
                    onFocus={() => setActiveCrestIdx(idx)}
                    className={`grid w-full cursor-pointer grid-cols-1 items-baseline gap-1.5 border-l-[3px] py-3 pr-3 pl-4 text-left transition-colors duration-150 md:grid-cols-[220px_1fr] md:gap-6 ${
                      active
                        ? 'border-l-navy bg-white/90'
                        : 'border-l-navy/20 hover:border-l-navy/50 hover:bg-navy/[0.04]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-[15px] font-semibold text-ink">
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] bg-navy font-mono text-[11px] font-semibold text-cream tabular-nums">
                        {item.code}
                      </span>
                      <span>{item.title}</span>
                    </span>
                    <span className="text-sm leading-[1.6] text-ink-muted">
                      <strong className="font-semibold text-ink">{item.leadIn}</strong>{' '}
                      {item.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. The GMUNC Half-Zip Jacket, Executive Cabinets Archive & FAQ */}
      <section className="py-14 md:py-20">
        <div className="page-container space-y-16 border-t border-navy/18 pt-12 md:pt-16">
          {/* Half-Zip Jacket Showcase */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[0.85fr_1.15fr]">
            <div className="relative flex items-center justify-center rounded-[6px] border border-navy/18 bg-white px-6 py-8">
              <NavyCornerTicks />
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
              <div className="flex items-end justify-between gap-4">
                <h2 className="m-0 font-serif text-[32px] leading-[1.08] font-medium text-ink sm:text-[34px] md:text-[42px] md:tracking-[-0.015em]">
                  The GMUNC Half-Zip Jacket
                </h2>
                <MascotPose pose="thumbs-up" className="h-16 w-auto shrink-0 sm:h-20" />
              </div>
              <p className="mt-4 mb-6 max-w-[58ch] text-[15px] leading-[1.7] text-ink-muted">
                <strong className="font-semibold text-ink">Earned by passing Bridging.</strong>{' '}
                Worn exclusively by inaugurated members who have completed GMUNC&apos;s
                semester-long orientation, the midnight-navy half-zip marks our shared identity
                across ITB campuses and conference floors.
              </p>

              <dl className="m-0 space-y-4 border-l-[3px] border-navy pl-4 text-sm">
                <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <dt className="text-xs font-semibold text-ink sm:text-sm">Eligibility</dt>
                  <dd className="m-0 text-ink-muted">
                    Inaugurated members who have passed Bridging
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <dt className="text-xs font-semibold text-ink sm:text-sm">Outer &amp; collar</dt>
                  <dd className="m-0 flex items-center gap-2 text-ink-muted">
                    <span
                      aria-hidden="true"
                      className="inline-block h-3.5 w-3.5 rounded-[3px] border border-border bg-navy"
                    />
                    <span>Midnight Navy</span>
                    <span aria-hidden="true" className="text-ink-muted/50">
                      /
                    </span>
                    <span
                      aria-hidden="true"
                      className="inline-block h-3.5 w-3.5 rounded-[3px] border border-border bg-cream"
                    />
                    <span>Ivory Off-White</span>
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <dt className="text-xs font-semibold text-ink sm:text-sm">Insignia</dt>
                  <dd className="m-0 text-ink-muted">Embroidered left-chest GMUNC crest</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* 5. Executive Cabinets Archive (Option B — Per-Tenure Vision, Summary & Values) */}
          <div id="cabinets" className="scroll-mt-24 border-t border-navy/18 pt-14">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="m-0 text-xs font-medium text-navy">Leadership continuity</p>
                <h2 className="mt-2 mb-0 font-serif text-[32px] leading-[1.1] font-medium text-ink md:text-[38px]">
                  Executive Cabinets Archive
                </h2>
                <p className="mt-2 mb-0 max-w-[56ch] text-sm text-ink-muted">
                  Each cabinet tenure defines its own vision, mission, and core commitments for
                  GMUNC ITB.
                </p>
              </div>

              {cabinetSlides.length > 1 && (
                <div className="flex flex-wrap items-center gap-3">
                  <div
                    role="tablist"
                    aria-label="GMUNC ITB cabinet archive"
                    className="flex flex-wrap items-center gap-2"
                  >
                    {cabinetSlides.map((slide, idx) => {
                      const active = idx === safeCabinetIdx;
                      const years =
                        slide.tenureLabel.match(/\d{4}\s*\/\s*\d{4}/)?.[0]?.replace(/\s+/g, '') ||
                        slide.tenureLabel;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setCabinetIdx(idx)}
                          className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[6px] border px-3.5 text-xs font-semibold tabular-nums transition-colors ${
                            active
                              ? 'border-navy bg-navy text-white'
                              : 'border-navy/15 bg-white/75 text-ink-muted hover:border-navy hover:text-navy'
                          }`}
                        >
                          <span>{years}</span>
                          {slide.isCurrent && (
                            <span
                              className={`text-[10px] font-medium ${
                                active ? 'text-white/80' : 'text-navy/75'
                              }`}
                            >
                              Current
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-ink-muted tabular-nums">
                      {safeCabinetIdx + 1} / {cabinetSlides.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCabinetIdx(
                          (prev) => (prev - 1 + cabinetSlides.length) % cabinetSlides.length
                        )
                      }
                      aria-label="Previous cabinet"
                      className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[6px] border border-navy/18 bg-white/85 text-ink transition-colors hover:border-navy hover:text-navy"
                    >
                      <ChevronLeft className="h-4 w-4 stroke-[1.5]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCabinetIdx((prev) => (prev + 1) % cabinetSlides.length)}
                      aria-label="Next cabinet"
                      className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[6px] border border-navy/18 bg-white/85 text-ink transition-colors hover:border-navy hover:text-navy"
                    >
                      <ChevronRight className="h-4 w-4 stroke-[1.5]" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="overflow-hidden" aria-live="polite">
              <div
                className="flex transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                style={{ transform: `translate3d(-${safeCabinetIdx * 100}%, 0, 0)` }}
              >
                {cabinetSlides.map((slide, idx) => (
                  <div key={slide.id} aria-hidden={idx !== safeCabinetIdx} className="w-full shrink-0">
                    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
                      <div>
                        <p className="m-0 text-xs font-medium text-navy tabular-nums">
                          {slide.tenureLabel}
                        </p>
                        <h3 className="mt-2 mb-4 font-serif text-[28px] leading-[1.12] font-medium text-ink md:text-[34px]">
                          {slide.headline}
                        </h3>
                        <p className="m-0 max-w-[54ch] text-[15px] leading-[1.7] text-ink-muted">
                          {slide.summary}
                        </p>

                        <div className="mt-6 flex flex-wrap items-center gap-5 text-sm">
                          <Link
                            to="/awards"
                            tabIndex={idx === safeCabinetIdx ? undefined : -1}
                            className="inline-flex min-h-[44px] items-center font-semibold text-navy underline-offset-4 hover:underline"
                          >
                            Explore delegation honours &rarr;
                          </Link>
                          <Link
                            to="/contact"
                            tabIndex={idx === safeCabinetIdx ? undefined : -1}
                            className="inline-flex min-h-[44px] items-center font-medium text-ink-muted underline-offset-4 hover:text-navy hover:underline"
                          >
                            Contact cabinet
                          </Link>
                        </div>
                      </div>

                      <div className="aspect-[4/3] overflow-hidden rounded-[8px] border border-navy/12 bg-white">
                        {!failedCabinetPhotos[slide.id] &&
                        slide.groupPhotoUrl === '/images/cabinet-2026-2027.jpg' ? (
                          <picture>
                            <source
                              type="image/webp"
                              srcSet="/images/cabinet-2026-2027-800w.webp 800w, /images/cabinet-2026-2027.webp 1600w"
                              sizes="(min-width: 1024px) 52vw, 94vw"
                            />
                            <img
                              src={slide.groupPhotoUrl}
                              alt={`GMUNC ITB ${slide.tenureLabel} Cabinet Portrait`}
                              width={1600}
                              height={1067}
                              loading="lazy"
                              decoding="async"
                              onError={() =>
                                setFailedCabinetPhotos((prev) => ({ ...prev, [slide.id]: true }))
                              }
                              className="h-full w-full object-cover object-[center_22%]"
                            />
                          </picture>
                        ) : !failedCabinetPhotos[slide.id] && slide.groupPhotoUrl ? (
                          <img
                            src={slide.groupPhotoUrl}
                            alt={`GMUNC ITB ${slide.tenureLabel} Cabinet Portrait`}
                            width={1600}
                            height={1067}
                            loading="lazy"
                            decoding="async"
                            onError={() =>
                              setFailedCabinetPhotos((prev) => ({ ...prev, [slide.id]: true }))
                            }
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
                              className="h-11 w-auto object-contain opacity-75 select-none"
                            />
                            <p className="mt-3 mb-0 text-xs font-medium text-navy tabular-nums">
                              {slide.tenureLabel}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {slide.pillars.length > 0 && (
                      <div className="mt-10">
                        <span aria-hidden="true" className="mb-4 block h-px w-10 bg-navy/35" />
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-0 md:divide-x md:divide-navy/10">
                          {slide.pillars.map((pillar) => (
                            <div
                              key={pillar.number}
                              className="md:px-6 md:first:pl-0 md:last:pr-0"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] bg-navy font-mono text-[11px] font-semibold text-cream tabular-nums">
                                  {pillar.number}
                                </span>
                                <h4 className="m-0 font-serif text-[21px] leading-snug font-medium text-ink">
                                  {pillar.title}
                                </h4>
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
                ))}
              </div>
            </div>
          </div>

          {/* 6. Frequently Asked Questions */}
          {faqs.length > 0 && (
            <div
              id="faq"
              className="scroll-mt-24 grid grid-cols-1 gap-8 border-t border-navy/18 pt-14 lg:grid-cols-[0.8fr_1.2fr]"
            >
              <div className="flex flex-col justify-between gap-6">
                <div>
                  <span aria-hidden="true" className="mb-3 block h-[2px] w-8 bg-navy" />
                  <h2 className="m-0 font-serif text-[32px] leading-[1.1] font-medium text-ink md:text-[38px]">
                    Frequently Asked Questions
                  </h2>
                  <p className="mt-3 mb-0 max-w-[44ch] text-sm leading-relaxed text-ink-muted">
                    Common questions from ITB students exploring Model United Nations at OHU ITB and
                    external partners looking to sponsor delegations or ITBMUN.
                  </p>
                </div>
                <MascotPose
                  pose="thinking"
                  className="hidden h-32 w-auto self-start lg:block"
                />
              </div>

              <div className="divide-y divide-navy/12">
                {faqs.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div
                      key={faq.id}
                      className={isOpen ? 'border-l-[3px] border-l-navy pl-4' : 'pl-0'}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqId((prev) => (prev === faq.id ? null : faq.id))}
                        className="flex min-h-[52px] w-full cursor-pointer items-start justify-between gap-4 rounded-[4px] py-4 pr-2 text-left transition-colors hover:bg-navy/[0.04] hover:text-navy"
                      >
                        <span className="flex flex-col gap-1">
                          <span className="text-[15px] leading-snug font-semibold text-ink">
                            {faq.question}
                          </span>
                          {faq.questionId && (
                            <span
                              lang="id"
                              className="text-xs leading-snug font-normal text-ink/70"
                            >
                              {faq.questionId}
                            </span>
                          )}
                        </span>
                        <ChevronDown
                          aria-hidden="true"
                          className={`mt-1 h-4 w-4 shrink-0 stroke-[1.5] text-navy transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="space-y-2 pb-4">
                          <p className="m-0 text-sm leading-[1.68] text-ink-muted">{faq.answer}</p>
                          {faq.answerId && (
                            <p
                              lang="id"
                              className="m-0 text-[13px] leading-[1.65] text-ink-muted/85"
                            >
                              {faq.answerId}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 7. Dual-Audience Next Steps */}
          <div className="grid grid-cols-1 gap-10 border-t border-navy/18 pt-12 md:grid-cols-2 md:gap-0 md:divide-x md:divide-navy/10">
            <div className="md:pr-10">
              <p className="m-0 text-xs font-semibold text-navy">For ITB students</p>
              <h3 className="mt-2 mb-2 font-serif text-[26px] font-medium text-ink">
                Start with Zero Prior MUN Experience
              </h3>
              <p className="m-0 max-w-[46ch] text-sm leading-relaxed text-ink-muted">
                <strong className="font-semibold text-ink">
                  Register at OHU ITB, learn in Bridging.
                </strong>{' '}
                Follow our Instagram for open recruitment schedules, Bridging orientation
                timelines, and bi-weekly pre-conference training announcements.
              </p>
              <a
                href={settings.socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-navy underline-offset-4 hover:underline"
              >
                Follow @gmunc_itb &rarr;
              </a>
            </div>

            <div className="md:pl-10">
              <p className="m-0 text-xs font-semibold text-navy">For sponsors &amp; partners</p>
              <h3 className="mt-2 mb-2 font-serif text-[26px] font-medium text-ink">
                Sponsor Delegations or ITBMUN
              </h3>
              <p className="m-0 max-w-[46ch] text-sm leading-relaxed text-ink-muted">
                <strong className="font-semibold text-ink">
                  Support ITB delegates or ITBMUN.
                </strong>{' '}
                Partner with our cabinet to sponsor GMUNC delegations competing on national and
                international circuits, support our flagship conference ITBMUN, or host diplomatic
                workshops.
              </p>
              <Link
                to="/contact"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-navy underline-offset-4 hover:underline"
              >
                Contact &amp; partnerships &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
