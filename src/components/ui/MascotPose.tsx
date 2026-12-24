export type MascotPoseName =
  | 'podium-speech'
  | 'wave-hello'
  | 'thumbs-up'
  | 'cheering'
  | 'delegate-placard'
  | 'passed-celebrate'
  | 'thinking'
  | 'chair-gavel'
  | 'coffee-break'
  | 'drafting-resolution'
  | 'working-paper';

const MASCOT_DIMS: Record<MascotPoseName, { w: number; h: number }> = {
  'podium-speech': { w: 311, h: 320 },
  'wave-hello': { w: 309, h: 320 },
  'thumbs-up': { w: 319, h: 320 },
  cheering: { w: 320, h: 310 },
  'delegate-placard': { w: 320, h: 299 },
  'passed-celebrate': { w: 320, h: 305 },
  thinking: { w: 281, h: 320 },
  'chair-gavel': { w: 320, h: 280 },
  'coffee-break': { w: 297, h: 320 },
  'drafting-resolution': { w: 320, h: 295 },
  'working-paper': { w: 320, h: 304 }
};

interface MascotPoseProps {
  pose: MascotPoseName;
  className?: string;
}

export function MascotPose({ pose, className = 'h-24 w-auto' }: MascotPoseProps) {
  const { w, h } = MASCOT_DIMS[pose];
  return (
    <img
      src={`/images/mascot/${pose}.webp`}
      alt=""
      aria-hidden="true"
      width={w}
      height={h}
      loading="lazy"
      decoding="async"
      className={`pointer-events-none select-none object-contain ${className}`}
    />
  );
}
