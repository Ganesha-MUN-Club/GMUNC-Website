import { useState } from 'react';
import { MascotPose } from '../../components/ui/MascotPose';

interface TimelineStage {
  step: string;
  phase: string;
  title: string;
  summary: string;
  details: string[];
}

const TIMELINE_STAGES: TimelineStage[] = [
  {
    step: '01',
    phase: 'Aug to Sep, OHU ITB',
    title: 'Open Registration',
    summary:
      'Register after OSKM ITB during Open House Unit across all campuses and undergraduate cohorts.',
    details: ['All ITB campuses', 'Freshmen to seniors', 'No prior MUN needed']
  },
  {
    step: '02',
    phase: '1 Semester, Required',
    title: 'Bridging Orientation',
    summary:
      'Complete GMUNC’s semester-long orientation curriculum and pass simulations required for membership.',
    details: ['MUN fundamentals', 'Speech & research', 'Organizational skills', 'Simulations']
  },
  {
    step: '03',
    phase: 'Post-Bridging',
    title: 'Inauguration & Bi-Weekly Prep',
    summary:
      'Pass Bridging to be inaugurated as an official member, earn the half-zip, and enter conference training.',
    details: ['Member inauguration', 'Half-zip jacket', 'Bi-weekly council prep']
  },
  {
    step: '04',
    phase: 'National & Global',
    title: 'Delegations & ITBMUN',
    summary:
      'Represent ITB across domestic and international MUN circuits or organize our flagship conference.',
    details: ['WorldMUN & SMUN', 'NTUMUN & JOINMUN', 'ITBMUN host']
  }
];

export function MemberJourneySection() {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <div className="pt-4">
      <span aria-hidden="true" className="mb-4 block h-[2px] w-10 bg-navy" />
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-end gap-3.5">
          <div>
            <p className="m-0 text-xs font-semibold text-navy">Member pathway</p>
            <h3 className="mt-1 mb-0 font-serif text-[26px] leading-snug font-medium text-ink md:text-[30px]">
              From Registration to Inauguration &amp; Delegations
            </h3>
          </div>
          <MascotPose pose="passed-celebrate" className="hidden h-16 w-auto shrink-0 sm:block" />
        </div>
        <span className="font-mono text-xs text-ink-muted tabular-nums">
          4 Stages, 1 Orientation Semester
        </span>
      </div>

      <ol
        aria-label="GMUNC ITB member journey timeline"
        className="relative m-0 list-none space-y-8 border-l border-navy/20 pl-7 lg:grid lg:grid-cols-4 lg:gap-8 lg:space-y-0 lg:border-l-0 lg:pl-0"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[22px] right-[12.5%] left-3.5 hidden h-px bg-navy/18 lg:block"
        />

        {TIMELINE_STAGES.map((stage, idx) => {
          const isActive = idx === activeStep;
          return (
            <li
              key={stage.step}
              onMouseEnter={() => setActiveStep(idx)}
              onFocus={() => setActiveStep(idx)}
              className="relative"
            >
              <button
                type="button"
                aria-label={`Stage ${stage.step}: ${stage.title}`}
                aria-pressed={isActive}
                onClick={() => setActiveStep(idx)}
                className="absolute -top-2 -left-[50.5px] inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-navy lg:static lg:mb-2 lg:-ml-2"
              >
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full border font-mono text-xs font-semibold tabular-nums transition-colors duration-150 ${
                    isActive
                      ? 'border-navy bg-navy text-cream'
                      : 'border-navy/35 bg-[#f8f7f3] text-navy hover:border-navy'
                  }`}
                >
                  {stage.step}
                </span>
              </button>

              <p className="m-0 text-xs font-medium text-navy tabular-nums">{stage.phase}</p>
              <h4 className="mt-1.5 mb-2 font-serif text-[22px] leading-snug font-medium text-ink">
                {stage.title}
              </h4>
              <p className="m-0 text-sm leading-relaxed text-ink-muted">{stage.summary}</p>

              <ul className="mt-3 flex list-none flex-wrap gap-1.5 p-0">
                {stage.details.map((detail) => (
                  <li
                    key={detail}
                    className="rounded-[4px] border border-navy/12 bg-white/75 px-2.5 py-1 text-xs text-ink"
                  >
                    {detail}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
