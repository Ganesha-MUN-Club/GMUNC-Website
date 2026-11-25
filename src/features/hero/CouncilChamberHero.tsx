import { useEffect, useRef, useState } from 'react';
import Diorama, { type DioramaMountInstance } from './diorama/diorama.cjs';
import { registerGmuncChamber } from './diorama/gmuncChamberPov';

interface CouncilChamberHeroProps {
  title: string;
  subtitle: string;
}

/**
 * Isolated Hero module seam: mounts the Chair's-POV council diorama backdrop
 * with hover-translucent opening copy and a scroll cue guiding visitors into Section 2.
 */
export function CouncilChamberHero({ title, subtitle }: CouncilChamberHeroProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [inspecting, setInspecting] = useState(false);
  const [readout, setReadout] = useState('chair pov · move cursor to raise placards');

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const figure = registerGmuncChamber(Diorama);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const instance: DioramaMountInstance = Diorama.mount(figure, {
      el,
      theme: { base: 'mono', accent: '#14234A', bg: '#f1f3f7', halo: 0.14 },
      reduced
    });

    const intervalId = window.setInterval(() => {
      if (instance.read) {
        setReadout((prev) => (prev === instance.read ? prev : instance.read));
      }
    }, 120);

    return () => {
      window.clearInterval(intervalId);
      instance.destroy();
    };
  }, []);

  return (
    <section
      id="top"
      aria-label="GMUNC Council Chamber Hero"
      onMouseMove={() => {
        if (!inspecting) setInspecting(true);
      }}
      onMouseLeave={() => setInspecting(false)}
      className="relative flex h-[430px] w-full items-center justify-center overflow-hidden border-b border-border bg-[#f1f3f7] md:h-[clamp(460px,63vh,560px)] md:items-end"
    >
      <div className="relative z-[2] mx-auto w-full max-w-[820px] pt-[88px] md:pt-[46px]">
        <div ref={stageRef} id="heroDioramaStage" className="aspect-[3/2] w-full" />
      </div>

      {/* Floating Opening Title — turns translucent when exploring delegates */}
      <div className="pointer-events-none absolute inset-x-0 top-[18px] z-10 flex justify-center px-5">
        <div
          id="heroTitleCard"
          className={`max-w-[760px] rounded-[18px] border border-white/90 bg-white/80 px-4 py-3 text-center shadow-[0_14px_36px_-14px_rgba(17,17,20,0.16),0_2px_8px_rgba(20,35,74,0.06)] backdrop-blur-md transition duration-300 md:px-8 md:py-3.5 ${
            inspecting ? '-translate-y-1.5 scale-[0.985] opacity-15' : 'opacity-100'
          }`}
        >
          <h1 className="m-0 font-serif text-[clamp(24px,3.2vw,42px)] leading-[1.08] font-medium tracking-[-0.02em] text-ink">
            {title}
          </h1>
          <p className="mt-1 pl-[0.28em] text-[clamp(13px,1.25vw,16px)] font-bold tracking-[0.28em] text-navy uppercase">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Bottom Readout HUD + Scroll Cue */}
      <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-15 mx-auto flex max-w-[1280px] items-center justify-between gap-3 px-3 md:bottom-3.5 md:px-6">
        <div className="pointer-events-auto hidden items-center gap-2 rounded-full bg-[#111114]/80 px-3.5 py-1.5 text-xs font-semibold text-white tabular-nums backdrop-blur-sm md:inline-flex">
          <span className="h-[7px] w-[7px] rounded-full bg-[#93c5fd]" />
          <span id="chairHud">{readout}</span>
        </div>

        <a
          href="#administration"
          className="pointer-events-auto mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-white/90 px-4 py-1.5 text-xs font-bold text-navy shadow-[0_6px_20px_rgba(17,17,20,0.08)] transition hover:translate-y-0.5 hover:border-navy md:mx-0"
        >
          Explore 2026/2027 &amp; Awards &darr;
        </a>
      </div>
    </section>
  );
}
