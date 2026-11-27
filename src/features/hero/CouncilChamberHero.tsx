import { useEffect, useRef, useState } from 'react';
import Diorama, { type DioramaMountInstance } from './diorama/diorama.cjs';
import { registerGmuncChamber } from './diorama/gmuncChamberPov';

interface CouncilChamberHeroProps {
  title: string;
  subtitle: string;
}

/**
 * Isolated Hero module seam: mounts the Chair's-POV council diorama backdrop
 * with hover-translucent editorial typography floating over a soft radial scrim.
 */
export function CouncilChamberHero({ title, subtitle }: CouncilChamberHeroProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [inspecting, setInspecting] = useState(false);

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

    return () => {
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
      className="relative flex h-[430px] w-full items-center justify-center overflow-hidden border-b border-border bg-[#f1f3f7] md:h-[clamp(460px,63vh,560px)]"
    >
      <div className="relative z-[2] mx-auto w-full max-w-[1220px] pt-[56px] md:translate-y-4 md:pt-0">
        <div ref={stageRef} id="heroDioramaStage" className="aspect-[3/2] w-full" />
      </div>

      {/* Floating Editorial Title — de-carded over soft radial scrim, fades when inspecting delegates */}
      <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-5 md:top-4">
        <div
          id="heroTitleCard"
          className={`relative max-w-[820px] px-10 py-3.5 text-center transition duration-300 ${
            inspecting ? '-translate-y-1.5 opacity-15' : 'opacity-100'
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_74%_68%_at_50%_48%,rgba(255,255,255,0.88)_0%,rgba(241,243,247,0.62)_48%,rgba(241,243,247,0)_78%)]"
          />
          <h1 className="m-0 font-serif text-[clamp(24px,3.2vw,42px)] leading-[1.08] font-medium tracking-[-0.02em] text-ink">
            {title}
          </h1>
          <p className="mt-1 pl-[0.28em] text-[clamp(12px,1.15vw,15px)] font-bold tracking-[0.28em] text-navy uppercase">
            {subtitle}
          </p>
        </div>
      </div>
    </section>
  );
}
