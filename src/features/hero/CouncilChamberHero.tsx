import { useEffect, useRef } from 'react';
import type { HeroLayoutVariant } from './scene/heroWorld';
import type { HeroDioramaHandle } from './scene/mountHeroDiorama';

interface CouncilChamberHeroProps {
  title: string;
  subtitle: string;
  /** Default: 'axis-boulevard' (Option B). Backup: 'heritage-ring' (Option A). */
  layout?: HeroLayoutVariant;
}

/**
 * Isolated Hero module seam: lazily loads and mounts the autonomous 3D WebGL
 * ITB Labtek Kembar × MUN Council diorama so non-home routes never download Three.js.
 */
export function CouncilChamberHero({
  title,
  subtitle,
  layout = 'axis-boulevard'
}: CouncilChamberHeroProps) {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    let cancelled = false;
    let handle: HeroDioramaHandle | null = null;

    void import('./scene/mountHeroDiorama')
      .then(({ mountHeroDiorama }) => {
        if (cancelled || !stageRef.current) return;
        handle = mountHeroDiorama(stageRef.current, layout);
      })
      .catch((err) => {
        console.error('Failed to mount GMUNC 3D Hero diorama:', err);
      });

    return () => {
      cancelled = true;
      handle?.destroy();
    };
  }, [layout]);

  return (
    <section
      id="top"
      aria-label="GMUNC ITB Council Chamber Hero"
      className="relative h-[340px] w-full overflow-hidden bg-[#f8f7f3] sm:h-[460px] md:h-[clamp(560px,74vh,720px)]"
    >
      {/* Full-bleed edge-to-edge autonomous 3D WebGL diorama canvas */}
      <div ref={stageRef} id="heroDioramaStage" className="h-full w-full" />

      {/* Seamless edge-dissolve gradients into ivory navbar above, page canvas below, and far flanks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[4] h-16 bg-gradient-to-b from-[#f8f7f3] via-[#f8f7f3]/70 to-transparent sm:h-24"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-16 bg-gradient-to-t from-[#f8f7f3] via-[#f8f7f3]/80 to-transparent sm:h-24 md:h-28"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-[4] w-8 bg-gradient-to-r from-[#f8f7f3] to-transparent sm:w-20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-[4] w-8 bg-gradient-to-l from-[#f8f7f3] to-transparent sm:w-20"
      />

      {/* Floating Editorial Title sitting in the clear sky zone above Labtek Kembar */}
      <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-4 sm:top-6">
        <div id="heroTitleCard" className="max-w-[820px] text-center">
          <h1 className="m-0 font-serif text-[clamp(24px,4.4vw,48px)] leading-[1.06] font-medium tracking-[-0.02em] text-ink">
            {title}
          </h1>
          <p className="mt-1.5 mb-0 text-xs font-semibold tracking-[0.08em] text-navy sm:mt-2 sm:text-[13px]">
            {subtitle}
          </p>
          <p className="mt-0.5 mb-0 text-xs font-medium text-ink-muted tabular-nums sm:mt-1">
            Est. 2011
          </p>
        </div>
      </div>
    </section>
  );
}
