import { useEffect, useRef, useState } from 'react';
import { CHAMBER_THEME } from './diorama/chamberConfig';
import type { DioramaMountInstance } from './diorama/diorama.cjs';

interface CouncilChamberHeroProps {
  title: string;
  subtitle: string;
}

/**
 * Isolated Hero module seam: lazily loads and mounts the Chair's-POV council diorama
 * backdrop so non-home routes never download or execute diorama code.
 */
export function CouncilChamberHero({ title, subtitle }: CouncilChamberHeroProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [inspecting, setInspecting] = useState(false);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    let cancelled = false;
    let instance: DioramaMountInstance | null = null;

    void Promise.all([
      import('./diorama/diorama.cjs'),
      import('./diorama/gmuncChamberPov')
    ])
      .then(([dioramaMod, chamberMod]) => {
        if (cancelled || !stageRef.current) return;
        const Diorama = dioramaMod.default;
        const figure = chamberMod.registerGmuncChamber(Diorama);
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        instance = Diorama.mount(figure, {
          el: stageRef.current,
          theme: { ...CHAMBER_THEME },
          reduced
        });
      })
      .catch((err) => {
        console.error('Failed to mount GMUNC Council Chamber diorama:', err);
      });

    return () => {
      cancelled = true;
      instance?.destroy();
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
      className="relative flex h-[430px] w-full items-center justify-center overflow-hidden bg-[#edf1f7] md:h-[clamp(460px,63vh,560px)]"
    >
      <div className="relative z-[2] mx-auto w-full max-w-[1220px] pt-[56px] md:translate-y-4 md:pt-0">
        <div ref={stageRef} id="heroDioramaStage" className="aspect-[3/2] w-full" />
      </div>

      {/* Floating Editorial Title — de-carded over soft radial scrim, fades when inspecting delegates */}
      <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-5 md:top-4">
        <div
          id="heroTitleCard"
          className={`relative max-w-[820px] px-10 py-3.5 text-center transition-[transform,opacity] duration-300 ${
            inspecting ? '-translate-y-1.5 opacity-15' : 'opacity-100'
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_74%_68%_at_50%_48%,rgba(255,255,255,0.9)_0%,rgba(237,241,247,0.62)_48%,rgba(237,241,247,0)_78%)]"
          />
          <h1 className="m-0 font-serif text-[clamp(28px,3.6vw,48px)] leading-[1.04] font-medium tracking-[-0.02em] text-ink">
            {title}
          </h1>
          <p className="mt-1.5 pl-[0.26em] text-[clamp(11px,1.05vw,14px)] font-semibold tracking-[0.26em] text-navy uppercase">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Seamless vertical color morph into Administration white */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-24 bg-gradient-to-b from-transparent via-[#f6f8fb]/80 to-white"
      />
    </section>
  );
}
