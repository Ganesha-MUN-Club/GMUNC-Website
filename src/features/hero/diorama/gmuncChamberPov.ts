import type {
  DioramaEngine,
  DioramaGroup,
  DioramaSpring,
  DioramaTickContext
} from './diorama.cjs';
import {
  CHAMBER_CAMERA,
  CHAMBER_FLAG_POSITIONS,
  CHAMBER_NAME,
  CHAMBER_THEME,
  CHAMBER_TIERS,
  CREST_CLIP_RADIUS,
  CREST_IMAGE_SIZE,
  CREST_WORLD_POS,
  DELEGATE_POINTER_RADIUS,
  DELEGATE_TAP_WAVE_DURATION_SEC
} from './chamberConfig';

interface DelegateRecord {
  arm: DioramaGroup;
  wx: number;
  wz: number;
  tier: number;
  idx: number;
  spring: DioramaSpring;
}

interface ChamberParts {
  hot: DioramaGroup[];
  tier1: DioramaGroup;
  tier2: DioramaGroup;
  tier3: DioramaGroup;
  flagL: { cloth: DioramaGroup };
  flagR: { cloth: DioramaGroup };
  delegations: DelegateRecord[];
  crestLayer: SVGGElement | null;
  waveUntil: number;
  waveTier: number;
  lastPress: number;
}

interface DioramaRuntimeContext extends DioramaTickContext<ChamberParts> {
  id?: number;
  svg?: SVGSVGElement;
  cam?: {
    project: (x: number, y: number, z: number) => [number, number];
  };
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function createWallCrestLayer(svg: SVGSVGElement, mountId: number): SVGGElement {
  const existing = svg.querySelector<SVGGElement>('.gmunc-wall-crest');
  if (existing) {
    return existing;
  }

  const clipId = `gmunc-crest-clip-${mountId}`;
  const layer = document.createElementNS(SVG_NS, 'g');
  layer.setAttribute('class', 'gmunc-wall-crest');
  layer.setAttribute('pointer-events', 'none');

  const defs = document.createElementNS(SVG_NS, 'defs');
  const clipPath = document.createElementNS(SVG_NS, 'clipPath');
  clipPath.setAttribute('id', clipId);
  const clipCircle = document.createElementNS(SVG_NS, 'circle');
  clipCircle.setAttribute('cx', '0');
  clipCircle.setAttribute('cy', '0');
  clipCircle.setAttribute('r', String(CREST_CLIP_RADIUS));
  clipPath.appendChild(clipCircle);
  defs.appendChild(clipPath);
  layer.appendChild(defs);

  const crestImg = document.createElementNS(SVG_NS, 'image');
  crestImg.setAttribute('href', '/brand/gmunc-logo.png');
  const half = -CREST_IMAGE_SIZE / 2;
  crestImg.setAttribute('x', String(half));
  crestImg.setAttribute('y', String(half));
  crestImg.setAttribute('width', String(CREST_IMAGE_SIZE));
  crestImg.setAttribute('height', String(CREST_IMAGE_SIZE));
  crestImg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  crestImg.setAttribute('clip-path', `url(#${clipId})`);
  crestImg.setAttribute('opacity', '0.92');
  layer.appendChild(crestImg);

  svg.appendChild(layer);
  return layer;
}

/**
 * Registers the Chair's-POV 3-tier GMUNC council chamber diorama on the engine,
 * replacing any stale cached definition during Vite HMR so live edits reflect immediately.
 */
export function registerGmuncChamber(Diorama: DioramaEngine) {
  const existingIdx = Diorama.figures.findIndex((fig) => fig.name === CHAMBER_NAME);
  if (existingIdx !== -1) {
    Diorama.figures.splice(existingIdx, 1);
  }

  return Diorama.figure<ChamberParts>({
    name: CHAMBER_NAME,
    size: 'hero',
    theme: { ...CHAMBER_THEME },
    title: 'GMUNC Council Chamber',
    means: 'Chair POV across three ascending tiers of GMUNC delegates in navy half-zips.',
    camera: { ...CHAMBER_CAMERA },
    tilt: 2.2,
    still: 2.0,
    build(o) {
      const D = o.D;
      const pal = o.pal;
      const hot: DioramaGroup[] = [];
      const NAVY = pal.accent;
      const CREAM = pal.paper;

      // Primary floor slab and inner chamber carpet
      D.slab(22, 13.4, pal.ground, 0, 0, 0, null, { h: 0.72, r: 1.5, side: pal.base });
      D.box(18.0, 0.03, 10.2, pal.cloud, 0, 0.015, 0.0, null, { shadow: false });

      // Central aisle carpet with navy diplomatic runner and cream edge trim
      D.box(2.14, 0.04, 9.2, CREAM, 0, 0.022, 0.35, null, { shadow: false });
      D.box(1.86, 0.05, 9.15, NAVY, 0, 0.026, 0.35, null, { shadow: false });

      // Tier 2 and Tier 3 ascending chamber risers
      const riser2 = D.group(0, 0, 0);
      riser2.userData.terrain = true;
      D.slab(16.6, 3.0, pal.cloud, 0, 0.28, -0.25, riser2, { h: 0.56, r: 0.9, side: pal.base });

      const riser3 = D.group(0, 0, 0);
      riser3.userData.terrain = true;
      D.slab(18.2, 3.2, pal.cloud, 0, 0.56, -3.1, riser3, { h: 1.12, r: 0.9, side: pal.base });

      // Stepped central aisle stairs with navy runner connecting tiers
      const stepTreads12 = [
        { y: 0.14, z: 1.44 },
        { y: 0.28, z: 1.24 },
        { y: 0.42, z: 1.04 }
      ];
      stepTreads12.forEach(({ y, z }) => {
        D.box(2.1, 0.14, 0.22, pal.paper, 0, y * 0.5, z, null, { shadow: false });
        D.box(1.78, 0.03, 0.23, NAVY, 0, y + 0.015, z, null, { shadow: false });
      });
      D.box(1.78, 0.03, 2.35, NAVY, 0, 0.575, -0.25, riser2, { shadow: false });

      const stepTreads23 = [
        { y: 0.7, z: -1.36 },
        { y: 0.84, z: -1.56 },
        { y: 0.98, z: -1.76 }
      ];
      stepTreads23.forEach(({ y, z }) => {
        D.box(2.1, 0.14, 0.22, pal.paper, 0, y * 0.5, z, null, { shadow: false });
        D.box(1.78, 0.03, 0.23, NAVY, 0, y + 0.015, z, null, { shadow: false });
      });
      D.box(1.78, 0.03, 2.55, NAVY, 0, 1.135, -3.1, riser3, { shadow: false });

      // Back architectural wall, cornice, wainscot, and fluted pilasters
      const wall = D.group(0, 0, -5.55);
      D.box(18.4, 4.35, 0.34, pal.paper, 0, 2.175, 0, wall);
      D.box(18.6, 0.22, 0.44, pal.cloud, 0, 4.44, 0, wall);
      D.box(18.4, 0.88, 0.38, pal.cloud, 0, 0.44, 0.03, wall, { shadow: false });
      for (let rx = -8.0; rx <= 8.0; rx += 1.35) {
        if (Math.abs(rx) < 2.1) continue;
        D.box(0.14, 3.6, 0.08, pal.cloud, rx, 2.25, 0.2, wall, { shadow: false });
      }
      [-1.78, 1.78].forEach((px) => {
        D.box(0.2, 3.85, 0.12, pal.cloud, px, 2.35, 0.21, wall, { shadow: false });
        D.box(0.24, 0.16, 0.14, pal.steel, px, 4.26, 0.21, wall, { shadow: false });
      });

      // Multi-ring sculptural rear wall seal housing the official GMUNC crest
      const emblem = D.group(0, CREST_WORLD_POS[1], 0.22, wall);
      D.cyl(1.12, 1.12, 0.06, pal.steel, 0, 0, 0, emblem, 28).rotation.x = Math.PI / 2;
      D.cyl(1.02, 1.02, 0.07, NAVY, 0, 0, 0.015, emblem, 28).rotation.x = Math.PI / 2;
      D.cyl(0.86, 0.86, 0.08, CREAM, 0, 0, 0.03, emblem, 28).rotation.x = Math.PI / 2;
      D.torus(0.93, 0.036, NAVY, 0, 0, 0.07, emblem);
      D.torus(0.76, 0.018, pal.slate, 0, 0, 0.078, emblem);

      // Dual flanked diplomatic standards with plinth bases and finials
      const [flagLx, flagLz] = CHAMBER_FLAG_POSITIONS.left;
      const [flagRx, flagRz] = CHAMBER_FLAG_POSITIONS.right;
      const flagL = D.props.flag(flagLx, flagLz, null, {
        h: CHAMBER_FLAG_POSITIONS.height,
        color: NAVY
      });
      D.cyl(0.2, 0.26, 0.14, pal.ink, flagLx, 0.07, flagLz, null, 12);
      D.ball(0.075, pal.steel, flagLx, CHAMBER_FLAG_POSITIONS.height + 0.05, flagLz, null);

      const flagR = D.props.flag(flagRx, flagRz, null, {
        h: CHAMBER_FLAG_POSITIONS.height,
        color: pal.steel
      });
      D.cyl(0.2, 0.26, 0.14, pal.ink, flagRx, 0.07, flagRz, null, 12);
      D.ball(0.075, pal.steel, flagRx, CHAMBER_FLAG_POSITIONS.height + 0.05, flagRz, null);

      // Detailed Foreground Chair's Dais: desk, wooden gavel + sound block, dual monitors, podium mic, lamps
      D.box(13.6, 0.44, 0.64, pal.ink, 0, 0.22, 5.48, null);
      D.box(13.8, 0.08, 0.72, NAVY, 0, 0.46, 5.48, null);
      D.box(13.2, 0.22, 0.04, pal.steel, 0, 0.22, 5.15, null, { shadow: false });

      D.cyl(0.18, 0.21, 0.06, pal.wood, 3.15, 0.53, 5.48, null, 14);
      const gavelHead = D.cyl(0.05, 0.05, 0.15, pal.wood, 2.75, 0.54, 5.45, null, 10);
      gavelHead.rotation.z = Math.PI / 2;
      gavelHead.rotation.y = 0.45;
      D.box(0.32, 0.036, 0.036, pal.wood, 2.91, 0.53, 5.5, null).rotation.y = 0.45;

      [-1.75, 1.75].forEach((mx) => {
        D.box(0.24, 0.03, 0.16, pal.steel, mx, 0.515, 5.52, null, { shadow: false });
        D.box(0.06, 0.14, 0.05, pal.ink, mx, 0.59, 5.55, null);
        D.box(0.68, 0.36, 0.04, pal.ink, mx, 0.78, 5.54, null);
        D.box(0.62, 0.3, 0.02, pal.cobaltSoft, mx, 0.78, 5.515, null, {
          shadow: false,
          mat: { emissive: pal.cobaltSoft, emissiveIntensity: 0.28 }
        });
      });

      D.cyl(0.09, 0.11, 0.04, pal.ink, 0, 0.52, 5.42, null, 10);
      const podiumStem = D.cyl(0.015, 0.02, 0.26, pal.ink, 0, 0.65, 5.38, null, 6);
      podiumStem.rotation.x = 0.32;
      D.ball(0.03, pal.steel, 0, 0.76, 5.33, null);

      [-3.85, 3.85].forEach((lx) => {
        D.cyl(0.08, 0.1, 0.06, pal.ink, lx, 0.52, 5.48, null, 8);
        D.box(0.24, 0.08, 0.12, pal.lampGlow, lx, 0.68, 5.48, null, {
          mat: { emissive: pal.lampGlow, emissiveIntensity: 0.5 }
        });
      });

      function makeUniformDelegate(
        x: number,
        y: number,
        z: number,
        yaw: number,
        parent: DioramaGroup
      ): DioramaGroup {
        const g = D.group(x, y, z, parent);
        g.rotation.y = yaw;

        D.box(0.46, 0.08, 0.44, pal.steel, 0, 0.34, -0.04, g);
        D.cyl(0.04, 0.06, 0.32, pal.ink, 0, 0.16, -0.04, g, 8);
        D.box(0.44, 0.52, 0.08, pal.ink, 0, 0.62, -0.24, g);
        D.box(0.36, 0.22, 0.26, pal.ink, 0, 0.46, 0.04, g);

        const baseY = 0.52;
        const torso = D.box(0.46, 0.44, 0.26, NAVY, 0, baseY + 0.22, 0.02, g);
        D.box(0.32, 0.12, 0.15, CREAM, 0, baseY + 0.45, -0.01, g, { on: torso });
        D.box(0.12, 0.13, 0.16, CREAM, -0.1, baseY + 0.42, 0.07, g, { on: torso, shadow: false });
        D.box(0.12, 0.13, 0.16, CREAM, 0.1, baseY + 0.42, 0.07, g, { on: torso, shadow: false });
        D.box(0.03, 0.16, 0.03, pal.ink, 0, baseY + 0.32, 0.15, g, { on: torso, shadow: false });
        D.cyl(0.044, 0.044, 0.02, CREAM, 0.13, baseY + 0.27, 0.155, g, 10).rotation.x = Math.PI / 2;

        D.ball(0.14, pal.skin, 0, baseY + 0.59, 0.02, g);
        D.dome(0.145, pal.ink, 0, baseY + 0.61, 0.01, g);
        D.box(0.12, 0.32, 0.12, NAVY, -0.3, baseY + 0.2, 0.02, g);

        const armPivot = D.group(0.32, baseY + 0.36, 0.0, g);
        D.box(0.12, 0.32, 0.12, NAVY, 0, -0.14, 0, armPivot);
        D.ball(0.052, pal.skin, 0, -0.32, 0, armPivot);
        const card = D.box(0.3, 0.36, 0.04, CREAM, 0.02, -0.51, 0, armPivot);
        D.box(0.3, 0.07, 0.05, NAVY, 0.02, -0.38, 0, armPivot, { on: card, shadow: false });
        return armPivot;
      }

      const delegations: DelegateRecord[] = [];
      const tierGroups: Record<'tier1' | 'tier2' | 'tier3', DioramaGroup> = {
        tier1: D.group(0, CHAMBER_TIERS[0].elevationY, 0),
        tier2: D.group(0, CHAMBER_TIERS[1].elevationY, 0),
        tier3: D.group(0, CHAMBER_TIERS[2].elevationY, 0)
      };

      CHAMBER_TIERS.forEach((tierSpec, tierIdx) => {
        const group = tierGroups[tierSpec.id];
        group.name = tierSpec.name;
        hot.push(group);

        tierSpec.xs.forEach((dx, i) => {
          const norm = dx / 7.5;
          const dz = tierSpec.baseZ + norm * norm * tierSpec.curveDip;
          const yaw = Math.atan2(-dx, 7.2 - dz);
          const unit = D.group(dx, 0, dz, group);
          unit.rotation.y = yaw;

          D.box(1.48, 0.68, 0.6, pal.paper, 0, 0.34, 0.24, unit);
          D.box(1.54, 0.07, 0.66, pal.slate, 0, 0.7, 0.24, unit);
          D.box(1.26, 0.42, 0.05, pal.cloud, 0, 0.36, 0.55, unit, { shadow: false });
          D.box(0.56, 0.15, 0.05, NAVY, 0, 0.48, 0.58, unit, { shadow: false });
          D.box(0.46, 0.07, 0.02, CREAM, 0, 0.48, 0.605, unit, { shadow: false });

          D.box(0.34, 0.03, 0.22, CREAM, -0.32, 0.75, 0.22, unit, { shadow: false });
          D.box(0.05, 0.035, 0.22, NAVY, -0.47, 0.752, 0.22, unit, { shadow: false });

          D.cyl(0.042, 0.05, 0.025, pal.ink, 0.26, 0.745, 0.34, unit, 8);
          const micStem = D.cyl(0.012, 0.015, 0.22, pal.ink, 0.26, 0.84, 0.29, unit, 6);
          micStem.rotation.x = -0.36;
          D.ball(0.024, pal.steel, 0.26, 0.94, 0.25, unit);

          D.cyl(0.036, 0.052, 0.15, pal.sky, 0.52, 0.81, 0.18, unit, 10);
          D.cyl(0.026, 0.036, 0.04, pal.paper, 0.52, 0.9, 0.18, unit, 8);

          const arm = makeUniformDelegate(0, 0, -0.46, 0, unit);
          arm.rotation.z = 0.12;
          delegations.push({
            arm,
            wx: dx,
            wz: dz,
            tier: tierIdx + 1,
            idx: i,
            spring: D.spring(135, 17)
          });
        });
      });

      // Observer side balustrades with vertical balusters and stanchion posts
      [-9.35, 9.35].forEach((gx) => {
        D.box(0.22, 0.12, 6.6, pal.cloud, gx, 0.06, 0.2, null, { shadow: false });
        D.box(0.2, 0.08, 6.6, pal.steel, gx, 0.74, 0.2, null);
        for (let bz = -2.9; bz <= 3.3; bz += 1.03) {
          D.box(0.1, 0.6, 0.1, pal.cloud, gx, 0.4, bz, null, { shadow: false });
        }
        [-3.0, 3.4].forEach((pz) => {
          D.box(0.24, 0.82, 0.24, pal.steel, gx, 0.41, pz, null);
        });
      });

      [
        [-8.75, 4.55],
        [8.75, 4.55]
      ].forEach((pt) => {
        const pot = D.group(pt[0], 0, pt[1]);
        D.cyl(0.36, 0.28, 0.52, pal.steel, 0, 0.26, 0, pot, 12);
        D.props.bush(0, 0, pot, { r: 0.42, color: pal.slate, light: pal.mist }).position.y = 0.48;
      });

      return {
        hot,
        tier1: tierGroups.tier1,
        tier2: tierGroups.tier2,
        tier3: tierGroups.tier3,
        flagL,
        flagR,
        delegations,
        crestLayer: null,
        waveUntil: -1,
        waveTier: 0,
        lastPress: -1
      };
    },
    tick(ctx) {
      const D = ctx.D;
      const p = ctx.parts;
      const t = ctx.t;
      const runtime = ctx as DioramaRuntimeContext;

      if (runtime.svg && runtime.cam) {
        if (!p.crestLayer) {
          p.crestLayer = createWallCrestLayer(runtime.svg, runtime.id ?? 0);
        }
        const [cx, cy, cz] = CREST_WORLD_POS;
        const o0 = runtime.cam.project(cx, cy, cz);
        const ox = runtime.cam.project(cx + 1, cy, cz);
        const oy = runtime.cam.project(cx, cy - 1, cz);
        const matrix = [
          ox[0] - o0[0],
          ox[1] - o0[1],
          oy[0] - o0[0],
          oy[1] - o0[1],
          o0[0],
          o0[1]
        ].map((v) => Math.round(v * 1000) / 1000);
        p.crestLayer.setAttribute('transform', `matrix(${matrix.join(' ')})`);
      }

      p.flagL.cloth.rotation.y = 0.08 * D.wave(t, 3.4);
      p.flagR.cloth.rotation.y = 0.07 * D.wave(t, 4.1, 0.4);

      if (ctx.pressed && ctx.pressedAt !== p.lastPress) {
        p.lastPress = ctx.pressedAt;
        p.waveUntil = t + DELEGATE_TAP_WAVE_DURATION_SEC;
        p.waveTier = ctx.pressed === p.tier1 ? 1 : ctx.pressed === p.tier3 ? 3 : 2;
      }

      const pw = ctx.pointer.inside ? ctx.pointer.world : null;
      const tapActive = t < p.waveUntil;

      p.delegations.forEach((d) => {
        let target = 0;
        if (pw) {
          const dx = d.wx - pw.x;
          const dz = d.wz - pw.z;
          const dist = Math.sqrt(dx * dx + dz * dz);
          if (dist < DELEGATE_POINTER_RADIUS) {
            target = D.smooth(1 - dist / DELEGATE_POINTER_RADIUS);
          }
        } else if (tapActive && d.tier === p.waveTier) {
          target = 0.95;
        }
        d.spring.t = target;
        d.spring.step(ctx.dt);
        const lift = D.clamp(d.spring.x, 0, 1.05);
        d.arm.rotation.z = 0.12 + 2.48 * lift;
      });

      ctx.read = '';
    }
  });
}
