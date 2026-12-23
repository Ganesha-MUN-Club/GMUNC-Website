import * as THREE from 'three';
import { seeded, type MaterialFactory } from './textures';

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 16);
const ballGeo = new THREE.IcosahedronGeometry(1, 1);
const coneGeo = new THREE.ConeGeometry(1, 1, 8);
const UP = new THREE.Vector3(0, 1, 0);

interface PartOpts {
  rx?: number;
  ry?: number;
  rz?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

function part(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  sx: number,
  sy: number,
  sz: number,
  px: number,
  py: number,
  pz: number,
  parent: THREE.Object3D,
  opts: PartOpts = {}
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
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

function addTubeEdge(
  mat: THREE.Material,
  r: number,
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
  const m = new THREE.Mesh(cylGeo, mat);
  m.scale.set(r, len, r);
  m.position.copy(mid);
  m.quaternion.setFromUnitVectors(UP, diff.normalize());
  m.castShadow = true;
  parent.add(m);
}

function createWireframeHyperCube(mat: THREE.Material, size: number, tubeR: number): THREE.Group {
  const g = new THREE.Group();
  const h = size * 0.5;
  const hi = size * 0.27;
  const outer: [number, number, number][] = [
    [-h, -h, -h], [h, -h, -h], [h, h, -h], [-h, h, -h],
    [-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]
  ];
  const inner: [number, number, number][] = [
    [-hi, -hi, -hi], [hi, -hi, -hi], [hi, hi, -hi], [-hi, hi, -hi],
    [-hi, -hi, hi], [hi, -hi, hi], [hi, hi, hi], [-hi, hi, hi]
  ];
  const edges: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7]
  ];
  for (const [a, b] of edges) {
    addTubeEdge(mat, tubeR, outer[a], outer[b], g);
    addTubeEdge(mat, tubeR * 0.72, inner[a], inner[b], g);
  }
  for (let i = 0; i < 8; i++) {
    addTubeEdge(mat, tubeR * 0.62, outer[i], inner[i], g);
  }
  return g;
}

export function addThreeCubesMonument(
  mats: MaterialFactory,
  x: number,
  z: number,
  scale: number,
  yaw: number,
  parent: THREE.Object3D
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  g.scale.setScalar(scale);

  const batuMat = mats.batuKali(61);
  const rimMat = mats.mottled('#B9B5AC', 21, 0.08, 2);
  const grassMat = mats.mottled('#588242', 24, 0.12, 3);
  const blackGranite = mats.flat('#17191E', { roughness: 0.35, metalness: 0.18 });
  const steelMat = mats.flat('#D8E0E8', { roughness: 0.24, metalness: 0.82 });
  const leafMat = mats.flat('#3E6B33', { roughness: 0.90 });

  part(cylGeo, batuMat, 1.55, 0.44, 1.55, 0, 0.22, 0, g);
  part(cylGeo, rimMat, 1.62, 0.08, 1.62, 0, 0.46, 0, g);
  part(cylGeo, grassMat, 1.44, 0.04, 1.44, 0, 0.465, 0, g, { castShadow: false });

  const finGroup = new THREE.Group();
  finGroup.position.set(0, 0.42, 0);
  g.add(finGroup);

  part(boxGeo, blackGranite, 0.56, 1.15, 0.46, -0.34, 0.48, 0, finGroup, { rz: -0.38 });
  part(boxGeo, blackGranite, 0.58, 1.48, 0.48, 0.02, 0.66, 0, finGroup, { rz: -0.38 });
  part(boxGeo, blackGranite, 0.62, 1.82, 0.50, 0.40, 0.86, 0, finGroup, { rz: -0.38 });

  const cubeSpecs: { pos: [number, number, number]; size: number }[] = [
    { pos: [-0.52, 1.38, 0], size: 0.68 },
    { pos: [-0.02, 1.68, 0], size: 0.78 },
    { pos: [0.54, 2.02, 0], size: 0.88 }
  ];
  for (const cs of cubeSpecs) {
    const cube = createWireframeHyperCube(steelMat, cs.size, 0.036);
    cube.position.set(...cs.pos);
    cube.rotation.set(0.18, 0.36, -0.38);
    finGroup.add(cube);
  }

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    part(coneGeo, leafMat, 0.14, 0.45, 0.14, Math.cos(a) * 0.92, 0.68, Math.sin(a) * 0.92, g, { rz: i % 2 ? 0.18 : -0.18, castShadow: false });
  }
  part(boxGeo, mats.flat('#30343C', { roughness: 0.7 }), 0.48, 0.16, 0.34, -1.25, 0.50, 0.65, g, { rx: 0.35, ry: 0.5 });

  parent.add(g);
}

export function addTuguSoekarno(
  mats: MaterialFactory,
  x: number,
  z: number,
  scale: number,
  yaw: number,
  parent: THREE.Object3D
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  g.scale.setScalar(scale);

  const plinthLow = mats.mottled('#C4C3BF', 31, 0.06, 2);
  const plinthTop = mats.mottled('#D4D5D3', 32, 0.05, 2);
  const marbleMat = mats.mottled('#DCDFE2', 33, 0.07, 2);
  const innerFrameMat = mats.mottled('#C5C9CE', 34, 0.06, 2);
  const tabletMat = mats.mottled('#9C9993', 35, 0.08, 2);
  const textLineMat = mats.flat('#6A6762', { roughness: 0.85 });

  part(cylGeo, plinthLow, 1.85, 0.08, 1.85, 0, 0.04, 0, g, { castShadow: false });
  part(cylGeo, plinthTop, 1.48, 0.14, 1.48, 0, 0.15, 0, g);

  const baseY = 0.22;
  part(boxGeo, marbleMat, 0.42, 2.38, 0.44, -0.66, baseY + 1.19, 0, g);
  part(boxGeo, marbleMat, 0.42, 2.38, 0.44, 0.66, baseY + 1.19, 0, g);
  part(boxGeo, marbleMat, 1.74, 0.38, 0.44, 0, baseY + 2.22, 0, g);
  part(boxGeo, innerFrameMat, 0.08, 1.98, 0.34, -0.42, baseY + 1.02, 0, g);
  part(boxGeo, innerFrameMat, 0.08, 1.98, 0.34, 0.42, baseY + 1.02, 0, g);
  part(boxGeo, innerFrameMat, 0.92, 0.08, 0.34, 0, baseY + 1.98, 0, g);

  part(boxGeo, marbleMat, 0.86, 0.44, 0.38, 0, baseY + 0.22, 0, g);
  part(boxGeo, innerFrameMat, 0.68, 1.18, 0.22, 0, baseY + 1.02, 0, g);
  part(boxGeo, tabletMat, 0.54, 1.02, 0.25, 0, baseY + 1.02, 0, g);
  for (let row = 0; row < 5; row++) {
    const ty = baseY + 1.32 - row * 0.14;
    const tw = row === 0 ? 0.34 : 0.40 - (row % 2) * 0.06;
    part(boxGeo, textLineMat, tw, 0.022, 0.27, 0, ty, 0, g, { castShadow: false });
  }

  parent.add(g);
}

export function addPatungGanesha(
  mats: MaterialFactory,
  x: number,
  z: number,
  scale: number,
  yaw: number,
  parent: THREE.Object3D
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  g.scale.setScalar(scale);

  const plinthMat = mats.mottled('#C8C3B6', 41, 0.07, 2);
  const lavaStone = mats.mottled('#6D6A64', 43, 0.15, 3);
  const lavaDark = mats.mottled('#585650', 44, 0.15, 3);

  part(boxGeo, plinthMat, 1.65, 0.14, 1.55, 0, 0.07, 0, g, { castShadow: false });
  part(boxGeo, plinthMat, 1.32, 0.72, 1.24, 0, 0.50, 0, g);
  part(boxGeo, plinthMat, 1.44, 0.10, 1.34, 0, 0.91, 0, g);

  const sy = 0.96;
  part(boxGeo, lavaDark, 0.62, 0.11, 0.86, -0.32, sy + 0.06, 0.04, g, { rz: -0.08 });
  part(boxGeo, lavaDark, 0.62, 0.11, 0.86, 0.32, sy + 0.06, 0.04, g, { rz: 0.08 });

  part(ballGeo, lavaStone, 0.48, 0.19, 0.32, -0.26, sy + 0.25, 0.10, g, { ry: 0.28 });
  part(ballGeo, lavaStone, 0.48, 0.19, 0.32, 0.26, sy + 0.25, 0.10, g, { ry: -0.28 });
  part(ballGeo, lavaDark, 0.08, 0.15, 0.09, -0.07, sy + 0.26, 0.32, g);
  part(ballGeo, lavaDark, 0.08, 0.15, 0.09, 0.07, sy + 0.26, 0.32, g);

  part(ballGeo, lavaStone, 0.44, 0.44, 0.36, 0, sy + 0.56, 0.0, g);
  part(ballGeo, lavaStone, 0.48, 0.28, 0.32, 0, sy + 0.78, -0.02, g);

  part(cylGeo, lavaStone, 0.11, 0.42, 0.11, -0.44, sy + 0.60, 0.10, g, { rz: -0.18, rx: 0.22 });
  part(ballGeo, lavaStone, 0.12, 0.13, 0.12, -0.45, sy + 0.44, 0.22, g);
  part(cylGeo, lavaStone, 0.11, 0.40, 0.11, 0.44, sy + 0.60, 0.10, g, { rz: 0.18, rx: 0.22 });
  part(cylGeo, lavaDark, 0.17, 0.12, 0.17, 0.34, sy + 0.46, 0.28, g);

  part(ballGeo, lavaDark, 0.15, 0.14, 0.14, -0.42, sy + 1.24, -0.12, g);
  part(ballGeo, lavaDark, 0.15, 0.14, 0.14, 0.42, sy + 1.24, -0.12, g);

  part(boxGeo, lavaDark, 0.36, 0.36, 0.10, -0.36, sy + 1.02, -0.04, g, { ry: 0.20, rz: 0.16 });
  part(boxGeo, lavaDark, 0.36, 0.36, 0.10, 0.36, sy + 1.02, -0.04, g, { ry: -0.20, rz: -0.16 });

  part(ballGeo, lavaStone, 0.27, 0.28, 0.27, 0, sy + 1.08, 0.06, g);
  part(ballGeo, lavaDark, 0.25, 0.19, 0.24, 0, sy + 1.24, 0.04, g);
  part(cylGeo, lavaDark, 0.04, 0.13, 0.04, -0.14, sy + 0.94, 0.24, g, { rx: 0.35 });
  part(cylGeo, lavaDark, 0.04, 0.12, 0.04, 0.14, sy + 0.94, 0.24, g, { rx: 0.35 });

  part(cylGeo, lavaStone, 0.09, 0.30, 0.09, 0.01, sy + 0.88, 0.25, g, { rx: 0.28, rz: 0.15 });
  part(cylGeo, lavaStone, 0.075, 0.30, 0.075, 0.12, sy + 0.66, 0.30, g, { rx: 0.18, rz: 0.72 });
  part(cylGeo, lavaStone, 0.065, 0.20, 0.065, 0.26, sy + 0.54, 0.29, g, { rz: 1.05 });

  parent.add(g);
}

export function addFriendshipMonument(
  mats: MaterialFactory,
  x: number,
  z: number,
  scale: number,
  yaw: number,
  parent: THREE.Object3D
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  g.scale.setScalar(scale);

  const curbMat = mats.flat('#C4C0B6', { roughness: 0.90 });
  const soilMat = mats.mottled('#584A3E', 51, 0.12, 2);
  const boulderMat = mats.mottled('#63605B', 52, 0.16, 2);
  const plaqueMat = mats.flat('#1F232A', { roughness: 0.68 });
  const textMat = mats.flat('#E8E4D8', { roughness: 0.75 });
  const bushMat = mats.flat('#4A7042', { roughness: 0.94 });

  part(cylGeo, curbMat, 0.98, 0.08, 0.98, 0, 0.04, 0, g, { castShadow: false });
  part(cylGeo, soilMat, 0.86, 0.09, 0.86, 0, 0.05, 0, g, { castShadow: false });
  part(ballGeo, boulderMat, 0.50, 0.44, 0.38, 0, 0.40, -0.04, g, { ry: 0.3, rz: 0.12 });
  part(ballGeo, boulderMat, 0.26, 0.22, 0.24, -0.36, 0.22, 0.12, g);
  part(boxGeo, plaqueMat, 0.46, 0.25, 0.04, 0, 0.44, 0.30, g, { rx: -0.26, castShadow: false });
  part(boxGeo, textMat, 0.32, 0.026, 0.015, 0, 0.48, 0.326, g, { rx: -0.26, castShadow: false });
  part(boxGeo, textMat, 0.26, 0.026, 0.015, 0, 0.41, 0.334, g, { rx: -0.26, castShadow: false });
  part(ballGeo, bushMat, 0.18, 0.14, 0.18, 0.44, 0.18, 0.16, g, { castShadow: false });
  part(ballGeo, bushMat, 0.16, 0.12, 0.16, -0.46, 0.16, -0.18, g, { castShadow: false });

  parent.add(g);
}

export function addItbStoneLogoPlinth(
  mats: MaterialFactory,
  x: number,
  z: number,
  scale: number,
  parent: THREE.Object3D
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  const stoneOuter = mats.mottled('#BDB9AF', 71, 0.08, 2);
  const stoneRim = mats.mottled('#9C988F', 72, 0.09, 2);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  function paintStoneBase(): void {
    if (!ctx) return;
    ctx.fillStyle = '#BCB8AE';
    ctx.fillRect(0, 0, 256, 256);
    const rng = seeded(1920);
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(38,36,32,0.11)';
      ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 3, 2 + rng() * 3);
    }
    ctx.strokeStyle = '#52504A';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(128, 128, 118, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#E3E0D6';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#605D57';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(128, 128, 102, 0, Math.PI * 2); ctx.stroke();
  }
  paintStoneBase();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const img = new Image();
  img.onload = () => {
    if (!ctx) return;
    const tmp = document.createElement('canvas');
    tmp.width = 200;
    tmp.height = 200;
    const tctx = tmp.getContext('2d');
    if (!tctx) return;
    tctx.drawImage(img, 0, 0, 200, 200);
    const srcData = tctx.getImageData(0, 0, 200, 200).data;

    const hiCanvas = document.createElement('canvas');
    hiCanvas.width = 200; hiCanvas.height = 200;
    const hiCtx = hiCanvas.getContext('2d');
    const dkCanvas = document.createElement('canvas');
    dkCanvas.width = 200; dkCanvas.height = 200;
    const dkCtx = dkCanvas.getContext('2d');
    if (!hiCtx || !dkCtx) return;

    const hiImg = hiCtx.createImageData(200, 200);
    const dkImg = dkCtx.createImageData(200, 200);

    for (let i = 0; i < srcData.length; i += 4) {
      const lum = (srcData[i] + srcData[i + 1] + srcData[i + 2]) / 3;
      const ink = Math.max(0, Math.min(255, Math.round((230 - lum) * 1.35)));
      hiImg.data[i] = 235;
      hiImg.data[i + 1] = 232;
      hiImg.data[i + 2] = 222;
      hiImg.data[i + 3] = Math.round(ink * 0.72);
      dkImg.data[i] = 56;
      dkImg.data[i + 1] = 54;
      dkImg.data[i + 2] = 50;
      dkImg.data[i + 3] = Math.round(ink * 0.95);
    }
    hiCtx.putImageData(hiImg, 0, 0);
    dkCtx.putImageData(dkImg, 0, 0);

    paintStoneBase();
    ctx.drawImage(hiCanvas, 36, 36, 188, 188);
    ctx.drawImage(dkCanvas, 34, 34, 188, 188);
    tex.needsUpdate = true;
  };
  img.src = '/brand/itb-emblem-mask.png';

  const carvedTopMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0.04 });
  mats.track(carvedTopMat, tex);

  part(cylGeo, stoneOuter, 1.42, 0.12, 1.42, 0, 0.06, 0, g, { castShadow: false });
  part(cylGeo, stoneRim, 1.16, 0.24, 1.16, 0, 0.22, 0, g);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.08, 0.06, 28), [stoneRim, carvedTopMat, stoneRim]);
  disc.position.set(0, 0.365, 0);
  disc.rotation.y = Math.PI * 0.5;
  disc.receiveShadow = true;
  g.add(disc);

  parent.add(g);
}

export function addPetreaPergola(
  mats: MaterialFactory,
  x: number,
  z: number,
  yaw: number,
  width: number,
  depth: number,
  seed: number,
  parent: THREE.Object3D
): void {
  const rng = seeded(seed);
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;

  const stoneMat = mats.batuKali(61);
  const woodMat = mats.wood('#5E422E', seed);
  const leafGreens = [
    mats.flat('#3B5E34', { roughness: 0.94 }),
    mats.flat('#4D7444', { roughness: 0.94 })
  ];
  const petreaPurples = [
    mats.flat('#7B64C4', { roughness: 0.88 }),
    mats.flat('#9680DC', { roughness: 0.88 }),
    mats.flat('#6149AD', { roughness: 0.88 })
  ];

  const h = 2.45;
  const hw = width * 0.5;
  const hd = depth * 0.5;

  for (const px of [-hw, hw]) {
    for (const pz of [-hd, hd]) {
      part(boxGeo, stoneMat, 0.28, 0.65, 0.28, px, 0.325, pz, g);
      part(boxGeo, woodMat, 0.16, h - 0.60, 0.16, px, 0.60 + (h - 0.60) * 0.5, pz, g);
    }
  }
  part(boxGeo, woodMat, width + 0.45, 0.14, 0.16, 0, h, -hd, g);
  part(boxGeo, woodMat, width + 0.45, 0.14, 0.16, 0, h, hd, g);
  const rafters = 6;
  for (let i = 0; i <= rafters; i++) {
    const rx = -hw + (i / rafters) * width;
    part(boxGeo, woodMat, 0.09, 0.10, depth + 0.55, rx, h + 0.10, 0, g);
  }

  for (let i = 0; i < 26; i++) {
    const vx = (rng() - 0.5) * (width + 0.35);
    const vz = (rng() - 0.5) * (depth + 0.35);
    const isFlower = i % 3 !== 0;
    const mat = isFlower ? petreaPurples[i % petreaPurples.length] : leafGreens[i % 2];
    const r = isFlower ? 0.16 + rng() * 0.11 : 0.20 + rng() * 0.10;
    part(ballGeo, mat, r * 1.15, r * (isFlower ? 1.35 : 0.85), r * 1.15, vx, h + 0.14 - (isFlower ? rng() * 0.34 : 0), vz, g, { castShadow: false });
  }
  for (const px of [-hw, hw]) {
    for (let k = 0; k < 5; k++) {
      const mat = k % 2 === 0 ? petreaPurples[k % 3] : leafGreens[0];
      part(ballGeo, mat, 0.14, 0.18, 0.14, px + (rng() - 0.5) * 0.14, 1.15 + k * 0.26, hd + 0.06, g, { castShadow: false });
    }
  }
  for (let p = 0; p < 14; p++) {
    const px = (rng() - 0.5) * (width + 0.8);
    const pz = (rng() - 0.5) * (depth + 1.0);
    part(boxGeo, petreaPurples[p % 3], 0.08 + rng() * 0.05, 0.012, 0.06 + rng() * 0.04, px, 0.045, pz, g, { ry: rng() * Math.PI, castShadow: false });
  }

  parent.add(g);
}

export function addPetreaColumnCascade(
  mats: MaterialFactory,
  x: number,
  yTop: number,
  z: number,
  height: number,
  seed: number,
  parent: THREE.Object3D
): void {
  const rng = seeded(seed);
  const purples = [
    mats.flat('#7B64C4', { roughness: 0.88 }),
    mats.flat('#9680DC', { roughness: 0.88 }),
    mats.flat('#6149AD', { roughness: 0.88 })
  ];
  const leafMat = mats.flat('#3B6134', { roughness: 0.94 });

  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    const isBlossom = i % 3 !== 2;
    const r = (isBlossom ? 0.12 + rng() * 0.055 : 0.13 + rng() * 0.045) * (1.12 - t * 0.34);
    const a = rng() * Math.PI * 2;
    const rad = 0.12 + rng() * 0.08;
    part(
      ballGeo,
      isBlossom ? purples[i % 3] : leafMat,
      r,
      r * 1.32,
      r,
      x + Math.cos(a) * rad,
      yTop - t * height,
      z + Math.sin(a) * rad,
      parent,
      { castShadow: false }
    );
  }
}

export function addBougainvilleaBush(
  mats: MaterialFactory,
  x: number,
  z: number,
  scale: number,
  seed: number,
  parent: THREE.Object3D
): void {
  const rng = seeded(seed);
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  const leafMat = mats.flat('#3D6436', { roughness: 0.94 });
  const pinks = [
    mats.flat('#D44582', { roughness: 0.88 }),
    mats.flat('#E5639B', { roughness: 0.88 }),
    mats.flat('#B5316A', { roughness: 0.88 })
  ];

  for (let i = 0; i < 11; i++) {
    const isFlower = i % 3 !== 2;
    const r = 0.22 + rng() * 0.16;
    const a = (i / 11) * Math.PI * 2 + rng() * 0.4;
    const rad = i < 2 ? 0.08 : 0.25 + rng() * 0.22;
    part(
      ballGeo,
      isFlower ? pinks[i % 3] : leafMat,
      r * 1.15,
      r * 0.92,
      r * 1.15,
      Math.cos(a) * rad,
      0.24 + rng() * 0.34,
      Math.sin(a) * rad,
      g,
      { castShadow: false }
    );
  }
  parent.add(g);
}
