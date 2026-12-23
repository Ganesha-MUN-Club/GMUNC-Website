import * as THREE from 'three';

export function seeded(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export interface FlatMaterialOptions {
  roughness?: number;
  metalness?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
  emissive?: string;
  emissiveIntensity?: number;
  flatShading?: boolean;
}

export interface MaterialFactory {
  flat: (color: string, opts?: FlatMaterialOptions) => THREE.MeshStandardMaterial;
  mottled: (color: string, seed?: number, variation?: number, repeat?: number) => THREE.MeshStandardMaterial;
  batuKali: (seed?: number) => THREE.MeshStandardMaterial;
  shingle: (color?: string, seed?: number) => THREE.MeshStandardMaterial;
  wood: (color?: string, seed?: number) => THREE.MeshStandardMaterial;
  stoneTiles: (color?: string, seed?: number, repeat?: number) => THREE.MeshStandardMaterial;
  track: (mat: THREE.Material, tex?: THREE.Texture) => void;
  dispose: () => void;
}

export function createMaterialFactory(): MaterialFactory {
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const extraMaterials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  function makeCanvasTex(
    size: number,
    drawFn: (ctx: CanvasRenderingContext2D, s: number) => void,
    repX = 1,
    repY = 1
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY);
    textures.push(tex);
    return tex;
  }

  function flat(color: string, opts: FlatMaterialOptions = {}): THREE.MeshStandardMaterial {
    const roughness = opts.roughness ?? 0.90;
    const metalness = opts.metalness ?? 0.04;
    const transparent = Boolean(opts.transparent);
    const opacity = opts.opacity ?? 1;
    const side = opts.side ?? THREE.FrontSide;
    const emissive = opts.emissive ?? '#000000';
    const emissiveIntensity = opts.emissiveIntensity ?? 0;
    const key = `flat:${color}:${roughness}:${metalness}:${opacity}:${side}:${emissive}:${emissiveIntensity}`;
    let mat = materials.get(key);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        transparent,
        opacity,
        side,
        emissive,
        emissiveIntensity,
        flatShading: opts.flatShading ?? true
      });
      materials.set(key, mat);
    }
    return mat;
  }

  function mottled(color: string, seed = 17, variation = 0.14, repeat = 3): THREE.MeshStandardMaterial {
    const key = `mottled:${color}:${seed}:${variation}:${repeat}`;
    let mat = materials.get(key);
    if (!mat) {
      const rng = seeded(seed);
      const base = new THREE.Color(color);
      const c = new THREE.Color();
      const tex = makeCanvasTex(
        128,
        (ctx, s) => {
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, s, s);
          for (let i = 0; i < 4200; i++) {
            c.copy(base).multiplyScalar(1 + (rng() - 0.5) * variation * 2);
            ctx.fillStyle = '#' + c.getHexString();
            ctx.fillRect(rng() * s, rng() * s, 1 + rng() * 2.5, 1 + rng() * 2.5);
          }
        },
        repeat,
        repeat
      );
      mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0.02 });
      materials.set(key, mat);
    }
    return mat;
  }

  function batuKali(seed = 61): THREE.MeshStandardMaterial {
    const key = `batukali:${seed}`;
    let mat = materials.get(key);
    if (!mat) {
      const rng = seeded(seed);
      const palette = ['#6A6760', '#5A5852', '#78746B', '#4F4D48', '#837E74'];
      const tex = makeCanvasTex(
        128,
        (ctx, s) => {
          ctx.fillStyle = '#4B4944';
          ctx.fillRect(0, 0, s, s);
          for (let i = 0; i < 240; i++) {
            ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
            ctx.beginPath();
            ctx.ellipse(rng() * s, rng() * s, 4 + rng() * 6, 3 + rng() * 5, rng() * Math.PI, 0, Math.PI * 2);
            ctx.fill();
          }
        },
        2,
        4
      );
      mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.96, metalness: 0.02 });
      materials.set(key, mat);
    }
    return mat;
  }

  function shingle(color = '#6B5E54', seed = 89): THREE.MeshStandardMaterial {
    const key = `shingle:${color}:${seed}`;
    let mat = materials.get(key);
    if (!mat) {
      const rng = seeded(seed);
      const base = new THREE.Color(color);
      const c = new THREE.Color();
      const tex = makeCanvasTex(
        128,
        (ctx, s) => {
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, s, s);
          for (let row = 0; row < 16; row++) {
            const y = row * 8;
            for (let col = 0; col < 16; col++) {
              const x = col * 8 + (row % 2) * 4;
              c.copy(base).multiplyScalar(0.89 + rng() * 0.22);
              ctx.fillStyle = '#' + c.getHexString();
              ctx.fillRect(x % s, y, 7, 7);
            }
            ctx.fillStyle = 'rgba(22,16,12,0.20)';
            ctx.fillRect(0, y + 7, s, 1);
          }
        },
        3,
        3
      );
      mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.04, flatShading: true });
      materials.set(key, mat);
    }
    return mat;
  }

  function wood(color = '#C6A172', seed = 51): THREE.MeshStandardMaterial {
    const key = `wood:${color}:${seed}`;
    let mat = materials.get(key);
    if (!mat) {
      const rng = seeded(seed);
      const base = new THREE.Color(color);
      const c = new THREE.Color();
      const tex = makeCanvasTex(
        128,
        (ctx, s) => {
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, s, s);
          for (let y = 0; y < s; y += 2) {
            c.copy(base).multiplyScalar(0.92 + rng() * 0.16);
            ctx.fillStyle = '#' + c.getHexString();
            ctx.fillRect(0, y, s, 2);
          }
          for (let i = 0; i < 24; i++) {
            ctx.fillStyle = 'rgba(38,24,12,0.12)';
            ctx.fillRect(0, Math.floor(rng() * s), s, 1);
          }
        },
        2,
        2
      );
      mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.04 });
      materials.set(key, mat);
    }
    return mat;
  }

  function stoneTiles(color = '#DDD8CE', seed = 63, repeat = 10): THREE.MeshStandardMaterial {
    const key = `stoneTiles:${color}:${seed}:${repeat}`;
    let mat = materials.get(key);
    if (!mat) {
      const rng = seeded(seed);
      const base = new THREE.Color(color);
      const c = new THREE.Color();
      const tex = makeCanvasTex(
        128,
        (ctx, s) => {
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, s, s);
          const step = 16;
          for (let row = 0; row < s / step; row++) {
            for (let col = 0; col < s / step; col++) {
              const ox = (row % 2) * (step * 0.5);
              c.copy(base).multiplyScalar(0.93 + rng() * 0.14);
              ctx.fillStyle = '#' + c.getHexString();
              ctx.fillRect((col * step + ox) % s, row * step, step - 1, step - 1);
            }
          }
          ctx.strokeStyle = 'rgba(72,68,60,0.16)';
          ctx.lineWidth = 1;
          for (let y = 0; y < s; y += step) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(s, y);
            ctx.stroke();
          }
        },
        repeat,
        repeat
      );
      mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0.02 });
      materials.set(key, mat);
    }
    return mat;
  }

  function track(mat: THREE.Material, tex?: THREE.Texture): void {
    extraMaterials.push(mat);
    if (tex) textures.push(tex);
  }

  function dispose(): void {
    for (const m of materials.values()) m.dispose();
    for (const m of extraMaterials) m.dispose();
    for (const t of textures) t.dispose();
  }

  return { flat, mottled, batuKali, shingle, wood, stoneTiles, track, dispose };
}
