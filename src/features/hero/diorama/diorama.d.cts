export interface DioramaPalette {
  accent: string;
  paper: string;
  ground: string;
  base: string;
  cloud: string;
  ink: string;
  steel: string;
  slate: string;
  mist: string;
  skin: string;
  wood: string;
  lampGlow: string;
  [key: string]: string;
}

export interface DioramaGroup {
  name: string;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  userData: Record<string, unknown>;
}

export interface DioramaSpring {
  x: number;
  v: number;
  t: number;
  step(dt: number): number;
  set(x: number): DioramaSpring;
}

export interface DioramaToolkit {
  pal: DioramaPalette;
  group(x?: number, y?: number, z?: number, parent?: DioramaGroup | null): DioramaGroup;
  box(
    w: number,
    h: number,
    d: number,
    c: string,
    x?: number,
    y?: number,
    z?: number,
    parent?: DioramaGroup | null,
    opts?: Record<string, unknown>
  ): DioramaGroup;
  cyl(
    rt: number,
    rb: number,
    h: number,
    c: string,
    x?: number,
    y?: number,
    z?: number,
    parent?: DioramaGroup | null,
    seg?: number
  ): DioramaGroup;
  ball(r: number, c: string, x?: number, y?: number, z?: number, parent?: DioramaGroup | null): DioramaGroup;
  dome(r: number, c: string, x?: number, y?: number, z?: number, parent?: DioramaGroup | null): DioramaGroup;
  slab(
    w: number,
    d: number,
    c: string,
    x?: number,
    y?: number,
    z?: number,
    parent?: DioramaGroup | null,
    opts?: Record<string, unknown>
  ): DioramaGroup;
  torus(r: number, tube: number, c: string, x?: number, y?: number, z?: number, parent?: DioramaGroup | null): DioramaGroup;
  props: {
    bush(x: number, z: number, parent?: DioramaGroup | null, opts?: Record<string, unknown>): DioramaGroup;
    flag(x: number, z: number, parent?: DioramaGroup | null, opts?: Record<string, unknown>): {
      group: DioramaGroup;
      pole: DioramaGroup;
      cloth: DioramaGroup;
    };
  };
  clamp(v: number, a: number, b: number): number;
  smooth(t: number): number;
  wave(t: number, period: number, offset?: number): number;
  spring(k?: number, c?: number): DioramaSpring;
}

export interface DioramaTickContext<TParts = Record<string, unknown>> {
  t: number;
  dt: number;
  D: DioramaToolkit;
  parts: TParts;
  pointer: {
    x: number;
    y: number;
    inside: boolean;
    down: boolean;
    world: { x: number; y: number; z: number } | null;
  };
  hover: DioramaGroup | null;
  pressed: DioramaGroup | null;
  pressedAt: number;
  active: DioramaGroup | null;
  read: string;
}

export interface DioramaFigureSpec<TParts = Record<string, unknown>> {
  name: string;
  size: 'hero' | 'card' | 'mini';
  theme?: string | Record<string, unknown>;
  title: string;
  means: string;
  hint?: string;
  camera?: { az?: number; el?: number; pad?: number };
  tilt?: number;
  still?: number;
  build: (o: { D: DioramaToolkit; pal: DioramaPalette }) => TParts;
  tick: (ctx: DioramaTickContext<TParts>) => void;
}

export interface DioramaMountInstance {
  read: string;
  hover: DioramaGroup | null;
  destroy(): void;
}

export interface DioramaEngine {
  figures: DioramaFigureSpec<unknown>[];
  figure<TParts>(spec: DioramaFigureSpec<TParts>): DioramaFigureSpec<unknown>;
  mount(
    fig: DioramaFigureSpec<unknown>,
    opts: {
      el: HTMLElement;
      theme?: string | Record<string, unknown>;
      reduced?: boolean;
      still?: number;
    }
  ): DioramaMountInstance;
}

declare const Diorama: DioramaEngine;
export default Diorama;
