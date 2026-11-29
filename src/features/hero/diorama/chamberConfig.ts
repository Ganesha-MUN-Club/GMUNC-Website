export interface TierLayoutSpec {
  id: 'tier1' | 'tier2' | 'tier3';
  name: string;
  elevationY: number;
  xs: readonly number[];
  baseZ: number;
  curveDip: number;
}

export const CHAMBER_NAME = 'gmunc-chamber-pov';

export const CHAMBER_THEME = {
  base: 'mono',
  accent: '#14234A',
  bg: '#f1f3f7',
  halo: 0.14
} as const;

export const CHAMBER_CAMERA = {
  az: 15,
  el: 25,
  pad: 0.84
} as const;

export const CREST_WORLD_POS: readonly [number, number, number] = [0, 3.08, -5.24];
export const CREST_CLIP_RADIUS = 0.76;
export const CREST_IMAGE_SIZE = 1.36;

export const CHAMBER_TIERS: readonly TierLayoutSpec[] = [
  {
    id: 'tier1',
    name: 'front tier',
    elevationY: 0.0,
    xs: [-4.6, -2.3, 0, 2.3, 4.6],
    baseZ: 2.55,
    curveDip: 0.65
  },
  {
    id: 'tier2',
    name: 'tier',
    elevationY: 0.56,
    xs: [-6.3, -4.2, -2.1, 0, 2.1, 4.2, 6.3],
    baseZ: -0.25,
    curveDip: 0.75
  },
  {
    id: 'tier3',
    name: 'back tier',
    elevationY: 1.12,
    xs: [-7.6, -5.7, -3.8, -1.9, 0, 1.9, 3.8, 5.7, 7.6],
    baseZ: -3.1,
    curveDip: 0.8
  }
] as const;

export const CHAMBER_FLAG_POSITIONS = {
  left: [-7.6, -4.65] as const,
  right: [7.6, -4.65] as const,
  height: 4.15
};

export const DELEGATE_POINTER_RADIUS = 5.4;
export const DELEGATE_TAP_WAVE_DURATION_SEC = 2.6;
