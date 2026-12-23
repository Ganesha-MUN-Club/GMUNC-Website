import * as THREE from 'three';
import { seeded, type MaterialFactory } from './textures';

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 12);
const ballGeo = new THREE.IcosahedronGeometry(1, 1);
const UP = new THREE.Vector3(0, 1, 0);
const S = 0.0042;

interface MeshOpts {
  rx?: number;
  ry?: number;
  rz?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

function meshBox(
  mat: THREE.Material,
  sx: number,
  sy: number,
  sz: number,
  px: number,
  py: number,
  pz: number,
  parent: THREE.Object3D,
  opts: MeshOpts = {}
): THREE.Mesh {
  const m = new THREE.Mesh(boxGeo, mat);
  m.scale.set(sx, sy, sz);
  m.position.set(px, py, pz);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = opts.receiveShadow ?? true;
  parent.add(m);
  return m;
}

function meshCyl(
  mat: THREE.Material,
  r: number,
  h: number,
  px: number,
  py: number,
  pz: number,
  parent: THREE.Object3D,
  opts: MeshOpts = {}
): THREE.Mesh {
  const m = new THREE.Mesh(cylGeo, mat);
  m.scale.set(r, h, r);
  m.position.set(px, py, pz);
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = opts.receiveShadow ?? true;
  parent.add(m);
  return m;
}

function addStrut(
  mat: THREE.Material,
  thickness: number,
  pA: [number, number, number],
  pB: [number, number, number],
  parent: THREE.Object3D
): void {
  const a = new THREE.Vector3(...pA);
  const b = new THREE.Vector3(...pB);
  const diff = b.clone().sub(a);
  const len = diff.length();
  if (len < 1e-4) return;
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const m = new THREE.Mesh(boxGeo, mat);
  m.scale.set(thickness, len, thickness);
  m.position.copy(mid);
  m.quaternion.setFromUnitVectors(UP, diff.normalize());
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
}

function addCleanEaveTrim(
  fasciaMat: THREE.Material,
  soffitMat: THREE.Material,
  hwEave: number,
  zMin: number,
  zMax: number,
  yEave: number,
  parent: THREE.Object3D
): void {
  const wEave = hwEave * 2;
  const lEave = zMax - zMin;
  const zMid = (zMin + zMax) * 0.5;
  const t = 0.044;
  const h = 0.056;
  const fasciaY = yEave - h * 0.35;

  meshBox(soffitMat, Math.max(0.1, wEave - 0.14), 0.026, Math.max(0.1, lEave - 0.14), 0, yEave - 0.032, zMid, parent, {
    castShadow: false
  });
  meshBox(fasciaMat, wEave + t * 0.6, h, t, 0, fasciaY, zMax + t * 0.2, parent);
  meshBox(fasciaMat, wEave + t * 0.6, h, t, 0, fasciaY, zMin - t * 0.2, parent);
  const sideLen = Math.max(0.1, lEave - t * 0.6);
  meshBox(fasciaMat, t, h, sideLen, -hwEave - t * 0.2, fasciaY, zMid, parent);
  meshBox(fasciaMat, t, h, sideLen, hwEave + t * 0.2, fasciaY, zMid, parent);
}

function makeAsymFrustumGeo(
  hwBot: number,
  zBotMin: number,
  zBotMax: number,
  hwTop: number,
  zTopMin: number,
  zTopMax: number,
  yBot: number,
  yTop: number,
  sides = { front: true, back: true, left: true, right: true }
): THREE.BufferGeometry {
  const bfl: [number, number, number] = [-hwBot, yBot, zBotMax];
  const bfr: [number, number, number] = [hwBot, yBot, zBotMax];
  const bbr: [number, number, number] = [hwBot, yBot, zBotMin];
  const bbl: [number, number, number] = [-hwBot, yBot, zBotMin];
  const tfl: [number, number, number] = [-hwTop, yTop, zTopMax];
  const tfr: [number, number, number] = [hwTop, yTop, zTopMax];
  const tbr: [number, number, number] = [hwTop, yTop, zTopMin];
  const tbl: [number, number, number] = [-hwTop, yTop, zTopMin];

  const dy = yTop - yBot;
  const slopeSide = Math.hypot(hwBot - hwTop, dy);
  const slopeFront = Math.hypot(zBotMax - zTopMax, dy);
  const slopeBack = Math.hypot(zTopMin - zBotMin, dy);
  const uvScale = 0.65;

  const pos: number[] = [];
  const uvs: number[] = [];
  function pushQuad(
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    u0: number,
    u1: number,
    u2: number,
    u3: number,
    vLen: number
  ): void {
    pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
    uvs.push(
      u0 * uvScale, 0,
      u1 * uvScale, 0,
      u2 * uvScale, vLen * uvScale,
      u0 * uvScale, 0,
      u2 * uvScale, vLen * uvScale,
      u3 * uvScale, vLen * uvScale
    );
  }

  if (sides.front) pushQuad(bfl, bfr, tfr, tfl, -hwBot, hwBot, hwTop, -hwTop, slopeFront);
  if (sides.right) pushQuad(bfr, bbr, tbr, tfr, zBotMax, zBotMin, zTopMin, zTopMax, slopeSide);
  if (sides.back) pushQuad(bbr, bbl, tbl, tbr, hwBot, -hwBot, -hwTop, hwTop, slopeBack);
  if (sides.left) pushQuad(bbl, bfl, tfl, tbl, -zBotMin, -zBotMax, -zTopMax, -zTopMin, slopeSide);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

interface RoofTierOpts {
  hwEave: number;
  hlEave: number;
  yEave: number;
  hwWaist: number;
  hlWaist: number;
  yWaist: number;
  hwCrown: number;
  hlCrown: number;
  yCrown: number;
  hlRidge: number;
  yRidge: number;
  shingleSkirtMat: THREE.Material;
  shingleBodyMat: THREE.Material;
  pocketMat: THREE.Material;
  fasciaMat: THREE.Material;
  soffitMat: THREE.Material;
}

function createMainSpineRoof(mats: MaterialFactory, opts: RoofTierOpts): THREE.Group {
  const {
    hwEave, hlEave, yEave, hwWaist, hlWaist, yWaist,
    hwCrown, hlCrown, yCrown, hlRidge, yRidge,
    shingleSkirtMat, shingleBodyMat, pocketMat, fasciaMat, soffitMat
  } = opts;

  const g = new THREE.Group();
  const skirt = new THREE.Mesh(
    makeAsymFrustumGeo(hwEave, -hlEave, hlEave, hwWaist, -hlWaist, hlWaist, yEave, yWaist),
    shingleSkirtMat
  );
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  g.add(skirt);

  addCleanEaveTrim(fasciaMat, soffitMat, hwEave, -hlEave, hlEave, yEave, g);

  const body = new THREE.Mesh(
    makeAsymFrustumGeo(hwWaist, -hlWaist, hlWaist, hwCrown, -hlCrown, hlCrown, yWaist, yCrown),
    shingleBodyMat
  );
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const fl: [number, number, number] = [-hwCrown, yCrown, hlCrown];
  const fr: [number, number, number] = [hwCrown, yCrown, hlCrown];
  const br: [number, number, number] = [hwCrown, yCrown, -hlCrown];
  const bl: [number, number, number] = [-hwCrown, yCrown, -hlCrown];
  const rf: [number, number, number] = [0, yRidge, hlRidge];
  const rb: [number, number, number] = [0, yRidge, -hlRidge];

  const slopeCrown = Math.hypot(hwCrown, yRidge - yCrown);
  const uvScale = 0.65;
  const crownPos = [
    ...fr, ...br, ...rb, ...fr, ...rb, ...rf,
    ...bl, ...fl, ...rf, ...bl, ...rf, ...rb
  ];
  const crownUvs = [
    hlCrown * uvScale, 0, -hlCrown * uvScale, 0, -hlRidge * uvScale, slopeCrown * uvScale,
    hlCrown * uvScale, 0, -hlRidge * uvScale, slopeCrown * uvScale, hlRidge * uvScale, slopeCrown * uvScale,
    -hlCrown * uvScale, 0, hlCrown * uvScale, 0, hlRidge * uvScale, slopeCrown * uvScale,
    -hlCrown * uvScale, 0, hlRidge * uvScale, slopeCrown * uvScale, -hlRidge * uvScale, slopeCrown * uvScale
  ];
  const crownGeo = new THREE.BufferGeometry();
  crownGeo.setAttribute('position', new THREE.Float32BufferAttribute(crownPos, 3));
  crownGeo.setAttribute('uv', new THREE.Float32BufferAttribute(crownUvs, 2));
  crownGeo.computeVertexNormals();
  const crownMesh = new THREE.Mesh(crownGeo, shingleBodyMat);
  crownMesh.castShadow = true;
  crownMesh.receiveShadow = true;
  g.add(crownMesh);

  const tipInsetY = yRidge - 0.035;
  const pocketPos = [
    ...fl, ...fr, 0, tipInsetY, hlCrown,
    ...fl, 0, tipInsetY, hlCrown, ...rf,
    ...fr, ...rf, 0, tipInsetY, hlCrown,
    ...br, ...bl, 0, tipInsetY, -hlCrown,
    ...br, 0, tipInsetY, -hlCrown, ...rb,
    ...bl, ...rb, 0, tipInsetY, -hlCrown
  ];
  const pocketGeo = new THREE.BufferGeometry();
  pocketGeo.setAttribute('position', new THREE.Float32BufferAttribute(pocketPos, 3));
  pocketGeo.computeVertexNormals();
  const pocketMesh = new THREE.Mesh(pocketGeo, pocketMat);
  pocketMesh.castShadow = true;
  pocketMesh.receiveShadow = true;
  g.add(pocketMesh);

  const ridgeMat = mats.flat('#3B342F', { roughness: 0.78 });
  addStrut(ridgeMat, 0.052, rb, rf, g);
  addStrut(ridgeMat, 0.038, fl, rf, g);
  addStrut(ridgeMat, 0.038, fr, rf, g);
  addStrut(ridgeMat, 0.038, bl, rb, g);
  addStrut(ridgeMat, 0.038, br, rb, g);

  return g;
}

function createEndPavilionRoof(
  mats: MaterialFactory,
  opts: RoofTierOpts & { dir: 1 | -1; zInner: number; zFasciaInner: number }
): THREE.Group {
  const {
    dir, zInner, zFasciaInner,
    hwEave, hlEave, yEave, hwWaist, hlWaist, yWaist,
    hwCrown, hlCrown, yCrown, hlRidge, yRidge,
    shingleSkirtMat, shingleBodyMat, pocketMat, fasciaMat, soffitMat
  } = opts;

  const g = new THREE.Group();
  const zEaveMin = dir > 0 ? zInner : -hlEave;
  const zEaveMax = dir > 0 ? hlEave : -zInner;
  const zWaistMin = dir > 0 ? zInner : -hlWaist;
  const zWaistMax = dir > 0 ? hlWaist : -zInner;
  const zCrownMin = dir > 0 ? zInner : -hlCrown;
  const zCrownMax = dir > 0 ? hlCrown : -zInner;
  const sides = { front: dir > 0, back: dir < 0, left: true, right: true };

  const skirt = new THREE.Mesh(
    makeAsymFrustumGeo(hwEave, zEaveMin, zEaveMax, hwWaist, zWaistMin, zWaistMax, yEave, yWaist, sides),
    shingleSkirtMat
  );
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  g.add(skirt);

  const zFMin = dir > 0 ? zFasciaInner : -hlEave;
  const zFMax = dir > 0 ? hlEave : -zFasciaInner;
  addCleanEaveTrim(fasciaMat, soffitMat, hwEave, zFMin, zFMax, yEave, g);

  const body = new THREE.Mesh(
    makeAsymFrustumGeo(hwWaist, zWaistMin, zWaistMax, hwCrown, zCrownMin, zCrownMax, yWaist, yCrown, sides),
    shingleBodyMat
  );
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const zOutC = dir * hlCrown;
  const zInC = dir * zInner;
  const zOutR = dir * hlRidge;

  const oL: [number, number, number] = [-hwCrown, yCrown, zOutC];
  const oR: [number, number, number] = [hwCrown, yCrown, zOutC];
  const iL: [number, number, number] = [-hwCrown, yCrown, zInC];
  const iR: [number, number, number] = [hwCrown, yCrown, zInC];
  const rOut: [number, number, number] = [0, yRidge, zOutR];
  const rIn: [number, number, number] = [0, yRidge, zInC];

  const slopeCrown = Math.hypot(hwCrown, yRidge - yCrown);
  const uvScale = 0.65;
  const crownPos = dir > 0
    ? [...oR, ...iR, ...rIn, ...oR, ...rIn, ...rOut, ...iL, ...oL, ...rOut, ...iL, ...rOut, ...rIn]
    : [...iR, ...oR, ...rOut, ...iR, ...rOut, ...rIn, ...oL, ...iL, ...rIn, ...oL, ...rIn, ...rOut];
  const crownUvs = [
    hlCrown * uvScale, 0, zInner * uvScale, 0, zInner * uvScale, slopeCrown * uvScale,
    hlCrown * uvScale, 0, zInner * uvScale, slopeCrown * uvScale, hlRidge * uvScale, slopeCrown * uvScale,
    -zInner * uvScale, 0, -hlCrown * uvScale, 0, -hlRidge * uvScale, slopeCrown * uvScale,
    -zInner * uvScale, 0, -hlRidge * uvScale, slopeCrown * uvScale, -zInner * uvScale, slopeCrown * uvScale
  ];
  const crownGeo = new THREE.BufferGeometry();
  crownGeo.setAttribute('position', new THREE.Float32BufferAttribute(crownPos, 3));
  crownGeo.setAttribute('uv', new THREE.Float32BufferAttribute(crownUvs, 2));
  crownGeo.computeVertexNormals();
  const crownMesh = new THREE.Mesh(crownGeo, shingleBodyMat);
  crownMesh.castShadow = true;
  crownMesh.receiveShadow = true;
  g.add(crownMesh);

  const tipInsetY = yRidge - 0.035;
  const pocketPos = dir > 0
    ? [...oL, ...oR, 0, tipInsetY, zOutC, ...oL, 0, tipInsetY, zOutC, ...rOut, ...oR, ...rOut, 0, tipInsetY, zOutC]
    : [...oR, ...oL, 0, tipInsetY, zOutC, ...oR, 0, tipInsetY, zOutC, ...rOut, ...oL, ...rOut, 0, tipInsetY, zOutC];
  const pocketGeo = new THREE.BufferGeometry();
  pocketGeo.setAttribute('position', new THREE.Float32BufferAttribute(pocketPos, 3));
  pocketGeo.computeVertexNormals();
  const pocketMesh = new THREE.Mesh(pocketGeo, pocketMat);
  pocketMesh.castShadow = true;
  pocketMesh.receiveShadow = true;
  g.add(pocketMesh);

  const ridgeMat = mats.flat('#3B342F', { roughness: 0.78 });
  addStrut(ridgeMat, 0.050, rIn, rOut, g);
  addStrut(ridgeMat, 0.036, oL, rOut, g);
  addStrut(ridgeMat, 0.036, oR, rOut, g);

  return g;
}

function addEaveVBracket(
  mat: THREE.Material,
  colX: number,
  colZ: number,
  outX: number,
  outZ: number,
  yBot: number,
  yTop: number,
  parent: THREE.Object3D
): void {
  const base: [number, number, number] = [colX, yBot, colZ];
  const spread = 0.125;
  const tipL: [number, number, number] = [colX + outX + (outZ !== 0 ? -spread : 0), yTop, colZ + outZ + (outX !== 0 ? -spread : 0)];
  const tipR: [number, number, number] = [colX + outX + (outZ !== 0 ? spread : 0), yTop, colZ + outZ + (outX !== 0 ? spread : 0)];
  addStrut(mat, 0.026, base, tipL, parent);
  addStrut(mat, 0.026, base, tipR, parent);
}

function addColumnVines(
  mats: MaterialFactory,
  x: number,
  z: number,
  yTop: number,
  yBot: number,
  seed: number,
  parent: THREE.Object3D,
  withBlooms = false
): void {
  const rng = seeded(seed);
  const greens = [
    mats.flat('#3B6134', { roughness: 0.94 }),
    mats.flat('#4B7440', { roughness: 0.94 }),
    mats.flat('#2F4F29', { roughness: 0.94 })
  ];
  const bloomMat = mats.flat('#B84B7A', { roughness: 0.90 });
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const isBloom = withBlooms && i % 4 === 2;
    const m = new THREE.Mesh(ballGeo, isBloom ? bloomMat : greens[i % 3]);
    const r = (isBloom ? 0.048 : 0.066 + rng() * 0.038) * (1.12 - t * 0.30);
    m.scale.set(r, r * 1.22, r);
    const ang = rng() * Math.PI * 2;
    const rad = 0.12 + rng() * 0.032;
    m.position.set(x + Math.cos(ang) * rad, yTop - t * (yTop - yBot), z + Math.sin(ang) * rad);
    m.castShadow = false;
    m.receiveShadow = true;
    parent.add(m);
  }
}

function addGriddedWindowBay(
  glassMat: THREE.Material,
  mullionMat: THREE.Material,
  opts: { axis: 'x' | 'z'; glassPos: number; span: number; centerAlong: number; yMid: number; h: number; subPanes?: number },
  parent: THREE.Object3D
): void {
  const { axis, glassPos, span, centerAlong, yMid, h, subPanes = 3 } = opts;
  const sgn = Math.sign(glassPos);
  const mullPos = glassPos + sgn * 0.020;

  if (axis === 'x') {
    meshBox(glassMat, 0.016, h, span, glassPos, yMid, centerAlong, parent, { castShadow: false });
    meshBox(mullionMat, 0.018, 0.020, span, mullPos, yMid + h * 0.18, centerAlong, parent, { castShadow: false });
    meshBox(mullionMat, 0.018, 0.018, span, mullPos, yMid - h * 0.20, centerAlong, parent, { castShadow: false });
    for (let i = 1; i < subPanes; i++) {
      const f = -0.5 + i / subPanes;
      meshBox(mullionMat, 0.018, h, 0.018, mullPos, yMid, centerAlong + f * span, parent, { castShadow: false });
    }
  } else {
    meshBox(glassMat, span, h, 0.016, centerAlong, yMid, glassPos, parent, { castShadow: false });
    meshBox(mullionMat, span, 0.020, 0.018, centerAlong, yMid + h * 0.18, mullPos, parent, { castShadow: false });
    meshBox(mullionMat, span, 0.018, 0.018, centerAlong, yMid - h * 0.20, mullPos, parent, { castShadow: false });
    for (let i = 1; i < subPanes; i++) {
      const f = -0.5 + i / subPanes;
      meshBox(mullionMat, 0.018, h, 0.018, centerAlong + f * span, yMid, mullPos, parent, { castShadow: false });
    }
  }
}

export interface LabtekOptions {
  x?: number;
  y?: number;
  z?: number;
  yaw?: number;
  scale?: number;
  baysLong?: number;
  withVines?: boolean;
}

export function createLabtekKembar(mats: MaterialFactory, opts: LabtekOptions = {}): THREE.Group {
  const { x = 0, y = 0, z = 0, yaw = 0, scale = 1, baysLong = 12, withVines = true } = opts;

  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  g.scale.setScalar(scale);

  const clampedBays = Math.max(6, Math.min(12, baysLong));
  const dL = (12 - clampedBays) * 175;

  const hwCore = 432 * S;
  const hlCore = (2040 - dL) * S;
  const hwCol = 446 * S;
  const hlCol = (2032 - dL) * S;
  const hwF3Eave = 492 * S;
  const hlF3Eave = (2100 - dL) * S;

  const yBase = 0.08;
  const yF2 = 139 * S;
  const yF3 = 276 * S;
  const yF3Eave = 389 * S;
  const yF4 = 413 * S;
  const yF4Top = 548 * S;

  const whiteMat = mats.flat('#F3F3F0', { roughness: 0.88 });
  const offWhiteMat = mats.flat('#E7E5DF', { roughness: 0.90 });
  const interiorWallMat = mats.flat('#DDDAD2', { roughness: 0.92 });
  const stairwellRecessMat = mats.flat('#8F8C84', { roughness: 0.95 });
  const soffitMat = mats.flat('#EFECE5', { roughness: 0.90 });
  const batuMat = mats.batuKali(61);
  const maroonMat = mats.flat('#7E2E2B', { roughness: 0.65, metalness: 0.15 });
  const glassMat = mats.flat('#263848', { roughness: 0.24, metalness: 0.28 });
  const lowerGlassMat = mats.flat('#22313F', { roughness: 0.28, metalness: 0.24 });
  const mullionMat = mats.flat('#2B3038', { roughness: 0.68 });
  const railMat = mats.flat('#47423E', { roughness: 0.72 });
  const woodDoorMat = mats.flat('#6E4B32', { roughness: 0.80 });
  const acUnitMat = mats.flat('#DCDCD6', { roughness: 0.78 });
  const shingleSkirt = mats.shingle('#6E6157', 89);
  const shingleBody = mats.shingle('#61554C', 97);
  const pocketMat = mats.flat('#1C2026', { roughness: 0.96, side: THREE.DoubleSide });

  const xCols = [-hwCol, -hwCol * 0.34, hwCol * 0.34, hwCol];
  const zCols: number[] = [];
  for (let i = 0; i <= clampedBays; i++) {
    zCols.push(-hlCol + (i / clampedBays) * (hlCol * 2));
  }
  const midBayIdx = Math.floor(clampedBays / 2);

  meshBox(mats.mottled('#6D6A63', 44, 0.12, 3), hwCol * 2 + 0.34, yBase, hlCol * 2 + 0.34, 0, yBase * 0.5, 0, g);

  const colH = yF3 - yBase - 0.04;
  const colY = yBase + 0.02 + colH * 0.5;
  for (let xi = 0; xi < xCols.length; xi++) {
    for (const cz of [zCols[0], zCols[zCols.length - 1]]) {
      meshCyl(batuMat, 0.135, colH, xCols[xi], colY, cz, g);
      meshBox(offWhiteMat, 0.34, 0.075, 0.34, xCols[xi], yF3 - 0.04, cz, g);
      meshBox(offWhiteMat, 0.32, 0.05, 0.32, xCols[xi], yBase + 0.025, cz, g);
      meshBox(offWhiteMat, 0.33, 0.095, 0.33, xCols[xi], yF2, cz, g);
      if (withVines && cz > 0) {
        addColumnVines(mats, xCols[xi], cz, yF3 - 0.07, yF2 - 0.18, 10 + xi * 7, g, xi % 2 === 0);
      }
    }
  }
  for (let zi = 1; zi < zCols.length - 1; zi++) {
    for (const cx of [xCols[0], xCols[xCols.length - 1]]) {
      meshCyl(batuMat, 0.135, colH, cx, colY, zCols[zi], g);
      meshBox(offWhiteMat, 0.34, 0.075, 0.34, cx, yF3 - 0.04, zCols[zi], g);
      meshBox(offWhiteMat, 0.32, 0.05, 0.32, cx, yBase + 0.025, zCols[zi], g);
      meshBox(offWhiteMat, 0.33, 0.095, 0.33, cx, yF2, zCols[zi], g);
      if (withVines && zi % 2 === 1) {
        addColumnVines(mats, cx, zCols[zi], yF3 - 0.07, yF2 - 0.12, 40 + zi * 5 + (cx > 0 ? 3 : 0), g, zi % 4 === 1);
      }
    }
  }

  const hwInner = hwCore - 0.36;
  const hlInner = hlCore - 0.40;
  meshBox(interiorWallMat, hwInner * 2, yF3 - yBase - 0.02, hlInner * 2, 0, yBase + (yF3 - yBase - 0.02) * 0.5, 0, g);

  const f1WinY = yBase + (yF2 - yBase) * 0.54;
  const f2WinY = yF2 + (yF3 - yF2) * 0.54;
  for (let zi = 0; zi < clampedBays; zi++) {
    const zMid = (zCols[zi] + zCols[zi + 1]) * 0.5;
    const baySpan = (zCols[zi + 1] - zCols[zi]) * 0.72;
    if (zi === midBayIdx) {
      for (const sx of [-1, 1]) {
        meshBox(stairwellRecessMat, 0.025, yF3 - yBase - 0.06, baySpan * 1.08, sx * (hwInner + 0.015), colY, zMid, g, { castShadow: false });
        addStrut(offWhiteMat, 0.055, [sx * (hwInner + 0.05), yBase + 0.06, zMid - baySpan * 0.35], [sx * (hwInner + 0.05), yF2, zMid + baySpan * 0.35], g);
        addStrut(offWhiteMat, 0.055, [sx * (hwInner + 0.05), yF2, zMid + baySpan * 0.35], [sx * (hwInner + 0.05), yF3 - 0.06, zMid - baySpan * 0.35], g);
      }
    } else {
      for (const sx of [-1, 1]) {
        addGriddedWindowBay(lowerGlassMat, mullionMat, { axis: 'x', glassPos: sx * (hwInner + 0.018), centerAlong: zMid, span: baySpan, yMid: f1WinY, h: 0.24, subPanes: 3 }, g);
        addGriddedWindowBay(lowerGlassMat, mullionMat, { axis: 'x', glassPos: sx * (hwInner + 0.018), centerAlong: zMid, span: baySpan, yMid: f2WinY, h: 0.24, subPanes: 3 }, g);
        if (zi % 3 === 0) {
          meshBox(woodDoorMat, 0.032, 0.34, 0.16, sx * (hwInner + 0.024), yBase + 0.17, zCols[zi] + 0.18, g, { castShadow: false });
        }
      }
    }
  }
  for (const sz of [-1, 1]) {
    for (let xi = 0; xi < 3; xi++) {
      const xMid = (xCols[xi] + xCols[xi + 1]) * 0.5;
      const xSpan = (xCols[xi + 1] - xCols[xi]) * 0.66;
      addGriddedWindowBay(lowerGlassMat, mullionMat, { axis: 'z', glassPos: sz * (hlInner + 0.018), centerAlong: xMid, span: xSpan, yMid: f1WinY, h: 0.24, subPanes: 2 }, g);
      addGriddedWindowBay(lowerGlassMat, mullionMat, { axis: 'z', glassPos: sz * (hlInner + 0.018), centerAlong: xMid, span: xSpan, yMid: f2WinY, h: 0.24, subPanes: 2 }, g);
    }
  }

  meshBox(whiteMat, hwCol * 2 + 0.18, 0.075, hlCol * 2 + 0.18, 0, yF2, 0, g);
  const railTopY = yF2 + 0.21;
  const railMidY = yF2 + 0.11;
  meshBox(railMat, hwCol * 2 + 0.16, 0.024, 0.024, 0, railTopY, hlCol + 0.08, g, { castShadow: false });
  meshBox(railMat, hwCol * 2 + 0.16, 0.024, 0.024, 0, railTopY, -hlCol - 0.08, g, { castShadow: false });
  meshBox(railMat, 0.024, 0.024, hlCol * 2 + 0.11, -hwCol - 0.08, railTopY, 0, g, { castShadow: false });
  meshBox(railMat, 0.024, 0.024, hlCol * 2 + 0.11, hwCol + 0.08, railTopY, 0, g, { castShadow: false });
  meshBox(offWhiteMat, hwCol * 2 + 0.16, 0.018, 0.018, 0, railMidY, hlCol + 0.08, g, { castShadow: false });
  meshBox(offWhiteMat, hwCol * 2 + 0.16, 0.018, 0.018, 0, railMidY, -hlCol - 0.08, g, { castShadow: false });
  meshBox(offWhiteMat, 0.018, 0.018, hlCol * 2 + 0.11, -hwCol - 0.08, railMidY, 0, g, { castShadow: false });
  meshBox(offWhiteMat, 0.018, 0.018, hlCol * 2 + 0.11, hwCol + 0.08, railMidY, 0, g, { castShadow: false });
  for (let zi = 0; zi < clampedBays; zi++) {
    const zMid = (zCols[zi] + zCols[zi + 1]) * 0.5;
    meshBox(offWhiteMat, 0.022, 0.18, 0.022, -hwCol - 0.08, yF2 + 0.11, zMid, g, { castShadow: false });
    meshBox(offWhiteMat, 0.022, 0.18, 0.022, hwCol + 0.08, yF2 + 0.11, zMid, g, { castShadow: false });
  }
  for (let xi = 0; xi < 3; xi++) {
    const xMid = (xCols[xi] + xCols[xi + 1]) * 0.5;
    meshBox(offWhiteMat, 0.022, 0.18, 0.022, xMid, yF2 + 0.11, hlCol + 0.08, g, { castShadow: false });
    meshBox(offWhiteMat, 0.022, 0.18, 0.022, xMid, yF2 + 0.11, -hlCol - 0.08, g, { castShadow: false });
  }

  const f3SpandrelH = 0.21;
  const f3WinH = 0.33;
  const f3WinMidY = yF3 + f3SpandrelH + f3WinH * 0.5;
  meshBox(whiteMat, hwCore * 2 + 0.05, f3SpandrelH, hlCore * 2 + 0.05, 0, yF3 + f3SpandrelH * 0.5, 0, g);
  meshBox(offWhiteMat, hwCore * 2 - 0.28, f3WinH + 0.02, hlCore * 2 - 0.28, 0, f3WinMidY, 0, g);

  for (let zi = 0; zi < clampedBays; zi++) {
    const zMid = (zCols[zi] + zCols[zi + 1]) * 0.5;
    const baySpan = (zCols[zi + 1] - zCols[zi]) - 0.12;
    for (const sx of [-1, 1]) {
      if (zi === midBayIdx) {
        meshBox(whiteMat, 0.08, f3WinH + 0.02, baySpan * 0.44, sx * (hwCore - 0.005), f3WinMidY, zMid, g);
        addGriddedWindowBay(glassMat, mullionMat, { axis: 'x', glassPos: sx * (hwCore - 0.052), centerAlong: zMid, span: baySpan, yMid: f3WinMidY, h: f3WinH, subPanes: 2 }, g);
      } else {
        addGriddedWindowBay(glassMat, mullionMat, { axis: 'x', glassPos: sx * (hwCore - 0.052), centerAlong: zMid, span: baySpan, yMid: f3WinMidY, h: f3WinH, subPanes: 3 }, g);
        if (zi % 3 === 1) {
          meshBox(acUnitMat, 0.08, 0.10, 0.14, sx * (hwCore + 0.065), yF3 + 0.10, zMid, g, { castShadow: false });
        }
      }
    }
  }
  for (const sz of [-1, 1]) {
    for (let xi = 0; xi < 3; xi++) {
      const xA = Math.max(-hwCore, Math.min(hwCore, xCols[xi]));
      const xB = Math.max(-hwCore, Math.min(hwCore, xCols[xi + 1]));
      const xMid = (xA + xB) * 0.5;
      const xSpan = (xB - xA) - 0.12;
      addGriddedWindowBay(glassMat, mullionMat, { axis: 'z', glassPos: sz * (hlCore - 0.052), centerAlong: xMid, span: xSpan, yMid: f3WinMidY, h: f3WinH, subPanes: 3 }, g);
    }
  }
  for (const cx of [-hwCore, -hwCol * 0.34, hwCol * 0.34, hwCore]) {
    meshBox(whiteMat, 0.105, f3WinH + 0.02, 0.105, cx, f3WinMidY, -hlCore, g);
    meshBox(whiteMat, 0.105, f3WinH + 0.02, 0.105, cx, f3WinMidY, hlCore, g);
  }
  for (let zi = 1; zi < zCols.length - 1; zi++) {
    meshBox(whiteMat, 0.105, f3WinH + 0.02, 0.105, -hwCore, f3WinMidY, zCols[zi], g);
    meshBox(whiteMat, 0.105, f3WinH + 0.02, 0.105, hwCore, f3WinMidY, zCols[zi], g);
  }

  const f3Out = hwF3Eave - hwCore - 0.03;
  for (const cx of [-hwCore * 0.88, -hwCol * 0.34, hwCol * 0.34, hwCore * 0.88]) {
    addEaveVBracket(maroonMat, cx, -hlCore - 0.02, 0, -f3Out, yF3 + 0.14, yF3Eave - 0.03, g);
    addEaveVBracket(maroonMat, cx, hlCore + 0.02, 0, f3Out, yF3 + 0.14, yF3Eave - 0.03, g);
  }
  for (const cz of zCols) {
    addEaveVBracket(maroonMat, -hwCore - 0.02, cz, -f3Out, 0, yF3 + 0.14, yF3Eave - 0.03, g);
    addEaveVBracket(maroonMat, hwCore + 0.02, cz, f3Out, 0, yF3 + 0.14, yF3Eave - 0.03, g);
  }

  const yF3SkirtTop = 475.5 * S;
  const hwF3Top = 276 * S;
  const hlF3Top = (1884 - dL) * S;
  const f3Skirt = new THREE.Mesh(
    makeAsymFrustumGeo(hwF3Eave, -hlF3Eave, hlF3Eave, hwF3Top, -hlF3Top, hlF3Top, yF3Eave, yF3SkirtTop),
    shingleSkirt
  );
  f3Skirt.castShadow = true;
  f3Skirt.receiveShadow = true;
  g.add(f3Skirt);
  addCleanEaveTrim(maroonMat, soffitMat, hwF3Eave, -hlF3Eave, hlF3Eave, yF3Eave, g);

  const hlF4Main = (1880 - dL) * S;
  const f4H = yF4Top - yF4;
  const f4SpandrelH = 0.15;
  const f4WinH = 0.29;
  const f4WinMidY = yF4 + f4SpandrelH + f4WinH * 0.5;
  const yP1Eave = 526 * S;

  meshBox(whiteMat, hwCore * 2, f4SpandrelH, hlF4Main * 2, 0, yF4 + f4SpandrelH * 0.5, 0, g);
  meshBox(offWhiteMat, hwCore * 2 - 0.28, f4WinH + 0.04, hlF4Main * 2 - 0.28, 0, f4WinMidY, 0, g);
  meshBox(whiteMat, hwCore * 2, 0.075, hlF4Main * 2, 0, yF4Top - 0.038, 0, g);

  const f4Bays = Math.max(5, clampedBays - 1);
  const f4ZList: number[] = [];
  for (let i = 0; i <= f4Bays; i++) {
    f4ZList.push(-hlF4Main * 0.96 + (i / f4Bays) * (hlF4Main * 1.92));
  }
  for (let i = 0; i < f4Bays; i++) {
    const zMid = (f4ZList[i] + f4ZList[i + 1]) * 0.5;
    const baySpan = (f4ZList[i + 1] - f4ZList[i]) - 0.11;
    for (const sx of [-1, 1]) {
      addGriddedWindowBay(glassMat, mullionMat, { axis: 'x', glassPos: sx * (hwCore - 0.052), centerAlong: zMid, span: baySpan, yMid: f4WinMidY, h: f4WinH, subPanes: 3 }, g);
    }
  }
  for (const fz of f4ZList) {
    meshBox(whiteMat, 0.095, f4H * 0.70, 0.095, -hwCore, f4WinMidY, fz, g);
    meshBox(whiteMat, 0.095, f4H * 0.70, 0.095, hwCore, f4WinMidY, fz, g);
    addEaveVBracket(maroonMat, -hwCore - 0.02, fz, -f3Out, 0, yF4 + 0.11, yP1Eave - 0.03, g);
    addEaveVBracket(maroonMat, hwCore + 0.02, fz, f3Out, 0, yF4 + 0.11, yP1Eave - 0.03, g);
  }

  const hwDormer = 208 * S;
  const hlDormer = (2015 - dL) * S;
  const dormerLen = hlDormer - hlF4Main;
  const yDormerTop = 483 * S;
  const dormerH = yDormerTop - yF4;
  const dormerWinY = yF4 + 0.16;
  const yP2Eave = 485 * S;
  const p2OutZ = (2100 - 2015) * S - 0.025;

  for (const sz of [-1, 1]) {
    const zCenter = sz * (hlF4Main + dormerLen * 0.5);
    meshBox(whiteMat, hwDormer * 2, dormerH, dormerLen, 0, yF4 + dormerH * 0.5, zCenter, g);
    addGriddedWindowBay(glassMat, mullionMat, { axis: 'z', glassPos: sz * (hlDormer + 0.014), centerAlong: -hwDormer * 0.48, span: hwDormer * 0.76, yMid: dormerWinY, h: 0.19, subPanes: 2 }, g);
    addGriddedWindowBay(glassMat, mullionMat, { axis: 'z', glassPos: sz * (hlDormer + 0.014), centerAlong: hwDormer * 0.48, span: hwDormer * 0.76, yMid: dormerWinY, h: 0.19, subPanes: 2 }, g);
    meshBox(whiteMat, 0.085, dormerH, 0.06, 0, yF4 + dormerH * 0.5, sz * (hlDormer + 0.012), g);
    for (const cx of [-hwDormer * 0.84, 0, hwDormer * 0.84]) {
      addEaveVBracket(maroonMat, cx, sz * (hlDormer + 0.02), 0, sz * p2OutZ, yF4 + 0.06, yP2Eave - 0.03, g);
    }
  }

  const zPeak2Inner = (1585 - dL) * S;
  const zPeak2FasciaInner = (1884 - dL) * S;
  for (const dir of [1, -1] as const) {
    g.add(createEndPavilionRoof(mats, {
      dir,
      zInner: zPeak2Inner,
      zFasciaInner: zPeak2FasciaInner,
      hwEave: 264 * S,
      hlEave: (2100 - dL) * S,
      yEave: 485 * S,
      hwWaist: 133.5 * S,
      hlWaist: (1969 - dL) * S,
      yWaist: 537.5 * S,
      hwCrown: 48 * S,
      hlCrown: (1884 - dL) * S,
      yCrown: 718 * S,
      hlRidge: (1969 - dL) * S,
      yRidge: 777.5 * S,
      shingleSkirtMat: shingleSkirt,
      shingleBodyMat: shingleBody,
      pocketMat,
      fasciaMat: maroonMat,
      soffitMat
    }));
  }

  g.add(createMainSpineRoof(mats, {
    hwEave: 492 * S,
    hlEave: (1944 - dL) * S,
    yEave: 526 * S,
    hwWaist: 129.5 * S,
    hlWaist: (1581 - dL) * S,
    yWaist: 671 * S,
    hwCrown: 48 * S,
    hlCrown: (1495 - dL) * S,
    yCrown: 852 * S,
    hlRidge: (1581 - dL) * S,
    yRidge: 911 * S,
    shingleSkirtMat: shingleSkirt,
    shingleBodyMat: shingleBody,
    pocketMat,
    fasciaMat: maroonMat,
    soffitMat
  }));

  return g;
}
