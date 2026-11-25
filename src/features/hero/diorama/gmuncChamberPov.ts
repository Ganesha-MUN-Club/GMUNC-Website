import type { DioramaEngine, DioramaGroup, DioramaSpring } from './diorama.cjs';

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
  waveUntil: number;
  waveTier: number;
  lastPress: number;
}

const CHAMBER_NAME = 'gmunc-chamber-pov';

/**
 * Registers the Chair's-POV 3-tier GMUNC council chamber diorama once on the engine.
 */
export function registerGmuncChamber(Diorama: DioramaEngine) {
  const existing = Diorama.figures.find((fig) => fig.name === CHAMBER_NAME);
  if (existing) {
    return existing;
  }

  return Diorama.figure<ChamberParts>({
    name: CHAMBER_NAME,
    size: 'hero',
    theme: { base: 'mono', accent: '#14234A', bg: '#f1f3f7', halo: 0.14 },
    title: 'GMUNC Council Chamber',
    means: 'Chair POV across three ascending tiers of GMUNC delegates in navy half-zips.',
    hint: 'Move cursor over any section to raise adjacent placards; tap tier to wave.',
    camera: { az: 16, el: 27, pad: 1.24 },
    tilt: 2.2,
    still: 2.0,
    build(o) {
      const D = o.D;
      const pal = o.pal;
      const hot: DioramaGroup[] = [];
      const NAVY = pal.accent;
      const CREAM = pal.paper;

      D.slab(22, 14, pal.ground, 0, 0, 0, null, { h: 0.72, r: 1.6, side: pal.base });
      D.box(18.0, 0.03, 10.6, pal.cloud, 0, 0.015, 0.0, null, { shadow: false });
      D.box(2.0, 0.04, 10.2, pal.paper, 0, 0.025, 0.1, null, { shadow: false });

      const riser2 = D.group(0, 0, 0);
      riser2.userData.terrain = true;
      D.slab(16.6, 3.0, pal.cloud, 0, 0.28, -0.25, riser2, { h: 0.56, r: 0.9, side: pal.base });

      const riser3 = D.group(0, 0, 0);
      riser3.userData.terrain = true;
      D.slab(18.2, 3.2, pal.cloud, 0, 0.56, -3.1, riser3, { h: 1.12, r: 0.9, side: pal.base });

      const wall = D.group(0, 0, -5.6);
      D.box(18.4, 4.6, 0.34, pal.paper, 0, 2.3, 0, wall);
      D.box(18.6, 0.22, 0.44, pal.cloud, 0, 4.68, 0, wall);
      for (let rx = -8.0; rx <= 8.0; rx += 1.35) {
        if (Math.abs(rx) < 2.1) continue;
        D.box(0.14, 3.8, 0.08, pal.cloud, rx, 2.2, 0.2, wall, { shadow: false });
      }

      const emblem = D.group(0, 3.15, 0.22, wall);
      D.cyl(0.86, 0.86, 0.06, NAVY, 0, 0, 0, emblem, 20).rotation.x = Math.PI / 2;
      D.cyl(0.72, 0.72, 0.07, CREAM, 0, 0, 0.01, emblem, 20).rotation.x = Math.PI / 2;
      D.torus(0.54, 0.04, NAVY, 0, 0, 0.05, emblem);
      D.box(0.06, 1.04, 0.04, NAVY, 0, 0, 0.04, emblem, { shadow: false });
      D.box(1.04, 0.06, 0.04, NAVY, 0, 0, 0.04, emblem, { shadow: false });

      const flagL = D.props.flag(-7.8, -4.8, null, { h: 4.3, color: NAVY });
      const flagR = D.props.flag(7.8, -4.8, null, { h: 4.3, color: pal.steel });

      D.box(13.6, 0.44, 0.62, pal.ink, 0, 0.22, 5.55, null);
      D.box(13.8, 0.08, 0.7, NAVY, 0, 0.46, 5.55, null);
      D.cyl(0.16, 0.18, 0.06, pal.wood, 3.2, 0.53, 5.55, null, 12);
      D.box(0.06, 0.06, 0.34, pal.wood, 2.95, 0.54, 5.55, null).rotation.y = 0.5;
      [-3.4, 3.4].forEach((lx) => {
        D.cyl(0.08, 0.1, 0.06, pal.ink, lx, 0.52, 5.55, null, 8);
        D.box(0.24, 0.08, 0.12, pal.lampGlow, lx, 0.68, 5.55, null, {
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
      const tier1 = D.group(0, 0.0, 0);
      tier1.name = 'front tier';
      const tier2 = D.group(0, 0.56, 0);
      tier2.name = 'tier';
      const tier3 = D.group(0, 1.12, 0);
      tier3.name = 'back tier';
      hot.push(tier1, tier2, tier3);

      function addTierSeats(
        xs: number[],
        baseZ: number,
        curveDip: number,
        group: DioramaGroup,
        tierIdx: number
      ) {
        xs.forEach((dx, i) => {
          const norm = dx / 7.5;
          const dz = baseZ + norm * norm * curveDip;
          const yaw = Math.atan2(-dx, 7.2 - dz);
          const unit = D.group(dx, 0, dz, group);
          unit.rotation.y = yaw;

          D.box(1.48, 0.68, 0.6, pal.paper, 0, 0.34, 0.24, unit);
          D.box(1.54, 0.07, 0.66, pal.slate, 0, 0.7, 0.24, unit);
          D.box(1.26, 0.42, 0.05, pal.cloud, 0, 0.36, 0.55, unit, { shadow: false });
          D.box(0.48, 0.14, 0.05, NAVY, 0, 0.48, 0.58, unit, { shadow: false });
          D.box(0.34, 0.03, 0.22, CREAM, -0.24, 0.75, 0.22, unit, { shadow: false });
          D.cyl(0.018, 0.024, 0.2, pal.ink, 0.18, 0.82, 0.34, unit, 6);

          const arm = makeUniformDelegate(0, 0, -0.46, 0, unit);
          arm.rotation.z = 0.12;
          delegations.push({
            arm,
            wx: dx,
            wz: dz,
            tier: tierIdx,
            idx: i,
            spring: D.spring(135, 17)
          });
        });
      }

      addTierSeats([-4.6, -2.3, 0, 2.3, 4.6], 2.55, 0.65, tier1, 1);
      addTierSeats([-6.3, -4.2, -2.1, 0, 2.1, 4.2, 6.3], -0.25, 0.75, tier2, 2);
      addTierSeats([-7.6, -5.7, -3.8, -1.9, 0, 1.9, 3.8, 5.7, 7.6], -3.1, 0.8, tier3, 3);

      [-9.4, 9.4].forEach((gx) => {
        D.box(0.14, 0.7, 6.4, pal.cloud, gx, 0.35, 0.2, null);
        D.box(0.2, 0.08, 6.5, pal.steel, gx, 0.72, 0.2, null);
      });
      [
        [-8.8, 4.6],
        [8.8, 4.6]
      ].forEach((pt) => {
        const pot = D.group(pt[0], 0, pt[1]);
        D.cyl(0.36, 0.28, 0.52, pal.steel, 0, 0.26, 0, pot, 12);
        D.props.bush(0, 0, pot, { r: 0.42, color: pal.slate, light: pal.mist }).position.y = 0.48;
      });

      return {
        hot,
        tier1,
        tier2,
        tier3,
        flagL,
        flagR,
        delegations,
        waveUntil: -1,
        waveTier: 0,
        lastPress: -1
      };
    },
    tick(ctx) {
      const D = ctx.D;
      const p = ctx.parts;
      const t = ctx.t;

      p.flagL.cloth.rotation.y = 0.08 * D.wave(t, 3.4);
      p.flagR.cloth.rotation.y = 0.07 * D.wave(t, 4.1, 0.4);

      if (ctx.pressed && ctx.pressedAt !== p.lastPress) {
        p.lastPress = ctx.pressedAt;
        p.waveUntil = t + 2.6;
        p.waveTier = ctx.pressed === p.tier1 ? 1 : ctx.pressed === p.tier3 ? 3 : 2;
      }

      const pw = ctx.pointer.inside ? ctx.pointer.world : null;
      const tapActive = t < p.waveUntil;
      const radius = 5.4;
      let raised = 0;

      p.delegations.forEach((d) => {
        let target = 0;
        if (pw) {
          const dx = d.wx - pw.x;
          const dz = d.wz - pw.z;
          const dist = Math.sqrt(dx * dx + dz * dz);
          if (dist < radius) {
            target = D.smooth(1 - dist / radius);
          }
        } else if (tapActive && d.tier === p.waveTier) {
          target = 0.95;
        }
        d.spring.t = target;
        d.spring.step(ctx.dt);
        const lift = D.clamp(d.spring.x, 0, 1.05);
        if (lift > 0.35) raised++;
        d.arm.rotation.z = 0.12 + 2.48 * lift;
      });

      ctx.read =
        raised > 0
          ? `chamber · ${raised} adjacent placards raised`
          : 'chair pov · move cursor to raise placards';
    }
  });
}
