import type * as THREE from 'three';
import type { CouncilPersonRig } from './actors';

export interface AnimatedDelegate {
  person: CouncilPersonRig;
  desk: { micLedMat: THREE.MeshStandardMaterial };
  x: number;
  z: number;
  row: number;
  seed: number;
}

export interface SimulatableWorld {
  delegates: AnimatedDelegate[];
  chairs: CouncilPersonRig[];
  flags: THREE.Group[];
}

function hash01(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(t: number): number {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
}

export function tickCouncilWorld(world: SimulatableWorld, t: number): void {
  const delegates = world.delegates;
  if (!delegates.length) return;

  const cycleDur = 4.6;
  const cycleIdx = Math.floor(t / cycleDur);
  const cyclePhase = (t % cycleDur) / cycleDur;
  const speakerIdx = Math.floor(hash01(cycleIdx * 3.17 + 9) * delegates.length);
  const speakerDel = delegates[speakerIdx];

  let gavelLift = 0;
  if (cyclePhase >= 0.05 && cyclePhase <= 0.25) {
    const p = (cyclePhase - 0.05) / 0.20;
    gavelLift = Math.abs(Math.sin(p * Math.PI * 2));
  }

  for (let i = 0; i < delegates.length; i++) {
    const d = delegates[i];
    const p = d.person;
    const isSpeaker = i === speakerIdx && cyclePhase > 0.14;

    let standAmt = 0;
    if (isSpeaker) {
      const enter = smoothstep((cyclePhase - 0.14) / 0.12);
      const exit = smoothstep((1.0 - cyclePhase) / 0.10);
      standAmt = Math.min(enter, exit);
    }

    let placardAmt = 0;
    if (!isSpeaker) {
      const slotDur = 3.1 + hash01(d.seed * 2.31) * 1.7;
      const offset = d.seed * 3.7;
      const lCyc = Math.floor((t + offset) / slotDur);
      const lU = ((t + offset) % slotDur) / slotDur;
      if (hash01(lCyc * 7.19 + d.seed * 13.7) > 0.56) {
        if (lU < 0.20) placardAmt = smoothstep(lU / 0.20);
        else if (lU < 0.78) placardAmt = 1.0;
        else placardAmt = smoothstep((1.0 - lU) / 0.22);
      }
    }

    if (
      placardAmt <= 0.3 &&
      !isSpeaker &&
      (i === (cycleIdx * 5 + 1) % delegates.length ||
        i === (cycleIdx * 5 + 4) % delegates.length ||
        i === (cycleIdx * 5 + 9) % delegates.length ||
        i === (cycleIdx * 5 + 13) % delegates.length)
    ) {
      placardAmt = 0.88 + 0.12 * Math.sin(t * 2.2 + i);
    }

    p.body.position.y = 0.50 + standAmt * 0.38;
    const legAngle = -1.52 * (1 - standAmt);
    p.leftLeg.rotation.x = legAngle;
    p.rightLeg.rotation.x = legAngle;
    p.leftShin.rotation.x = -legAngle;
    p.rightShin.rotation.x = -legAngle;

    p.chest.rotation.x = standAmt * 0.12 + placardAmt * 0.07;
    const dx = speakerDel.x - d.x;
    p.head.rotation.y = isSpeaker ? Math.sin(t * 2.6) * 0.16 : clamp(dx * 0.04, -0.28, 0.28) * 0.75;
    p.head.rotation.x = isSpeaker ? -0.05 : 0.04;

    if (isSpeaker) {
      p.leftArm.rotation.x = -0.65 - Math.sin(t * 3.8) * 0.22;
      p.leftForearm.rotation.x = -0.55;
      p.leftArm.rotation.z = -0.15;
    } else {
      p.leftArm.rotation.x = -0.48 + Math.sin(t * 1.1 + d.seed) * 0.03;
      p.leftForearm.rotation.x = -0.78;
      p.leftArm.rotation.z = -0.05;
    }

    if (placardAmt > 0.02) {
      const sway = Math.sin(t * 2.4 + d.seed) * 0.05 * placardAmt;
      p.rightArm.rotation.x = -0.45 - placardAmt * 2.30 + sway;
      p.rightArm.rotation.z = 0.10 * placardAmt;
      p.rightForearm.rotation.x = -0.75 + placardAmt * 0.45;
      if (p.placardMesh) {
        p.placardMesh.rotation.set(Math.PI * 0.5 - placardAmt * 1.48, placardAmt * 0.28, sway);
        p.placardMesh.position.set(0.03, -0.10 - placardAmt * 0.08, 0.04);
      }
    } else {
      p.rightArm.rotation.x = isSpeaker ? -0.55 - Math.cos(t * 3.2) * 0.15 : -0.46;
      p.rightArm.rotation.z = 0.04;
      p.rightForearm.rotation.x = -0.78;
      if (p.placardMesh) {
        p.placardMesh.rotation.set(Math.PI * 0.5, 0, 0);
        p.placardMesh.position.set(0.03, -0.13, 0.04);
      }
    }

    d.desk.micLedMat.emissiveIntensity = standAmt > 0.25 ? 2.2 : 0.0;
  }

  const chairTurn = clamp(-speakerDel.x * 0.045, -0.32, 0.32);
  for (let c = 0; c < world.chairs.length; c++) {
    const ch = world.chairs[c];
    ch.chest.rotation.y = chairTurn * (c === 1 ? 0.75 : 0.45);
    ch.head.rotation.y = chairTurn * 0.55 + Math.sin(t * 0.8 + c) * 0.06;
    ch.leftArm.rotation.x = -0.62;
    ch.leftForearm.rotation.x = -0.82;
    if (c === 1) {
      ch.rightArm.rotation.x = -0.68 - gavelLift * 0.52;
      ch.rightForearm.rotation.x = -0.72 + gavelLift * 0.25;
    } else {
      ch.rightArm.rotation.x = -0.60 - Math.sin(t * 1.4 + c) * 0.04;
      ch.rightForearm.rotation.x = -0.80;
    }
  }

  for (let f = 0; f < world.flags.length; f++) {
    world.flags[f].rotation.y = Math.sin(t * 1.5 + f * 1.7) * 0.12;
  }
}
