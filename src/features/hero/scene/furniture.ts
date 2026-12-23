import * as THREE from 'three';
import type { MaterialFactory } from './textures';

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
const sphereGeo = new THREE.IcosahedronGeometry(1, 1);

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

export interface DelegateDeskOptions {
  x?: number;
  y?: number;
  z?: number;
  yaw?: number;
  width?: number;
  frontColor?: string;
  topColor?: string;
  trimColor?: string;
  hasLamp?: boolean;
  lampColor?: string;
  seed?: number;
}

export function createDelegateDesk(
  mats: MaterialFactory,
  opts: DelegateDeskOptions
): { group: THREE.Group; micLedMat: THREE.MeshStandardMaterial } {
  const {
    x = 0,
    y = 0,
    z = 0,
    yaw = 0,
    width = 1.48,
    frontColor = '#4A78B8',
    topColor = '#D5B282',
    trimColor = '#283244',
    hasLamp = false,
    lampColor = '#C9A24B',
    seed = 1
  } = opts;

  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;

  const frontMat = mats.flat(frontColor, { roughness: 0.85 });
  const topMat = mats.wood(topColor, 44);
  const trimMat = mats.flat(trimColor, { roughness: 0.7 });
  const whiteMat = mats.flat('#F8F7F3', { roughness: 0.7 });
  const navyMat = mats.flat('#14234A', { roughness: 0.75 });
  const binderMat = mats.flat(seed % 3 === 0 ? '#7E2E2B' : '#1A2D56', { roughness: 0.82 });
  const glassWaterMat = mats.flat('#CBE4F5', { roughness: 0.15, transparent: true, opacity: 0.72 });

  part(boxGeo, topMat, width, 0.065, 0.56, 0, 0.74, 0, g);
  part(boxGeo, frontMat, width - 0.04, 0.71, 0.06, 0, 0.355, 0.24, g);
  part(boxGeo, trimMat, 0.06, 0.71, 0.48, -width * 0.46, 0.355, 0, g);
  part(boxGeo, trimMat, 0.06, 0.71, 0.48, width * 0.46, 0.355, 0, g);

  part(boxGeo, whiteMat, 0.64, 0.145, 0.022, 0, 0.56, 0.285, g);
  part(boxGeo, navyMat, 0.52, 0.046, 0.012, 0, 0.56, 0.302, g, { castShadow: false });

  part(boxGeo, binderMat, 0.28, 0.024, 0.22, -0.32, 0.785, -0.04, g, { ry: 0.08, castShadow: false });
  part(boxGeo, whiteMat, 0.24, 0.014, 0.18, -0.02, 0.78, -0.06, g, { ry: -0.05, castShadow: false });

  if (seed % 2 === 0) {
    part(cylGeo, glassWaterMat, 0.036, 0.11, 0.036, 0.50, 0.825, 0.08, g, { castShadow: false });
  }
  if (seed % 3 === 1) {
    const lapMetal = mats.flat('#3B4250', { roughness: 0.45, metalness: 0.45 });
    const lapScr = mats.flat('#DCE8FA', { emissive: '#7FA6DC', emissiveIntensity: 0.35, roughness: 0.3 });
    part(boxGeo, lapMetal, 0.30, 0.014, 0.20, -0.34, 0.78, 0.02, g, { castShadow: false });
    part(boxGeo, lapMetal, 0.30, 0.19, 0.014, -0.34, 0.87, 0.11, g, { rx: -0.22, castShadow: false });
    part(boxGeo, lapScr, 0.26, 0.15, 0.010, -0.34, 0.87, 0.098, g, { rx: -0.22, castShadow: false });
  }

  const micStemMat = mats.flat('#222733', { roughness: 0.5, metalness: 0.4 });
  part(cylGeo, micStemMat, 0.04, 0.03, 0.04, 0.30, 0.785, -0.10, g);
  part(cylGeo, micStemMat, 0.012, 0.26, 0.012, 0.28, 0.91, -0.13, g, { rx: -0.35, rz: 0.15 });

  const micLedMat = new THREE.MeshStandardMaterial({
    color: '#2A303B',
    emissive: '#E0463A',
    emissiveIntensity: 0,
    roughness: 0.4
  });
  mats.track(micLedMat);
  const micTip = new THREE.Mesh(sphereGeo, micLedMat);
  micTip.scale.setScalar(0.028);
  micTip.position.set(0.25, 1.02, -0.18);
  g.add(micTip);

  if (hasLamp) {
    const brassMat = mats.flat(lampColor, { roughness: 0.35, metalness: 0.55 });
    const glowMat = mats.flat('#FFF5D6', { emissive: '#FFD98E', emissiveIntensity: 0.65, roughness: 0.4 });
    part(cylGeo, brassMat, 0.055, 0.03, 0.055, -0.48, 0.79, 0.10, g);
    part(cylGeo, brassMat, 0.014, 0.22, 0.014, -0.48, 0.90, 0.10, g);
    part(boxGeo, glowMat, 0.18, 0.05, 0.09, -0.48, 1.01, 0.07, g);
  }

  return { group: g, micLedMat };
}

export interface PresidiumDaisOptions {
  x?: number;
  y?: number;
  z?: number;
  yaw?: number;
  width?: number;
  platformColor?: string;
  deskFrontColor?: string;
  deskTopColor?: string;
  accentColor?: string;
  includePodium?: boolean;
}

export function createPresidiumDais(mats: MaterialFactory, opts: PresidiumDaisOptions): THREE.Group {
  const {
    x = 0,
    y = 0,
    z = 4.6,
    yaw = 0,
    width = 6.2,
    platformColor = '#DDD7CA',
    deskFrontColor = '#EDE9DF',
    deskTopColor = '#CBBFA9',
    accentColor = '#C9A24B',
    includePodium = true
  } = opts;

  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;

  const platMat = mats.mottled(platformColor, 55, 0.07, 3);
  const frontMat = mats.flat(deskFrontColor, { roughness: 0.84 });
  const topMat = mats.wood(deskTopColor, 71);
  const accentMat = mats.flat(accentColor, { roughness: 0.38, metalness: 0.48 });
  const navyBannerMat = mats.flat('#14234A', { roughness: 0.85 });
  const glassWaterMat = mats.flat('#CBE4F5', { roughness: 0.15, transparent: true, opacity: 0.72 });

  part(boxGeo, platMat, width + 1.2, 0.21, 3.0, 0, 0.105, 0, g);
  part(boxGeo, platMat, width, 0.21, 2.35, 0, 0.315, 0.05, g);

  const deskY = 0.42;
  part(boxGeo, frontMat, width - 0.5, 0.72, 0.10, 0, deskY + 0.36, -0.58, g);
  part(boxGeo, topMat, width - 0.35, 0.07, 0.72, 0, deskY + 0.75, -0.30, g);

  part(boxGeo, navyBannerMat, 1.15, 0.66, 0.025, 0, deskY + 0.37, -0.64, g);
  part(cylGeo, accentMat, 0.22, 0.03, 0.22, 0, deskY + 0.40, -0.665, g, { rx: Math.PI / 2 });

  const darkMetal = mats.flat('#222834', { roughness: 0.45, metalness: 0.4 });
  const screenMat = mats.flat('#DCE8FA', { emissive: '#89B0E8', emissiveIntensity: 0.45, roughness: 0.3 });
  for (const lx of [-1.45, 1.45]) {
    part(boxGeo, darkMetal, 0.38, 0.02, 0.26, lx, deskY + 0.795, -0.18, g);
    part(boxGeo, darkMetal, 0.38, 0.25, 0.018, lx, deskY + 0.915, -0.30, g, { rx: 0.22 });
    part(boxGeo, screenMat, 0.34, 0.21, 0.010, lx, deskY + 0.915, -0.285, g, { rx: 0.22 });
  }
  part(boxGeo, darkMetal, 0.28, 0.18, 0.02, -0.45, deskY + 0.87, -0.34, g, { rx: 0.35 });
  part(cylGeo, glassWaterMat, 0.06, 0.19, 0.06, 0.78, deskY + 0.88, -0.28, g, { castShadow: false });
  for (const gx of [-0.95, 0.98]) {
    part(cylGeo, glassWaterMat, 0.032, 0.10, 0.032, gx, deskY + 0.835, -0.22, g, { castShadow: false });
  }

  for (const mx of [-1.25, 0.0, 1.25]) {
    part(cylGeo, darkMetal, 0.035, 0.025, 0.035, mx + 0.22, deskY + 0.80, -0.35, g);
    part(cylGeo, darkMetal, 0.012, 0.24, 0.012, mx + 0.22, deskY + 0.91, -0.27, g, { rx: 0.4 });
  }

  const soundBlockMat = mats.wood('#683E22', 83);
  part(cylGeo, soundBlockMat, 0.11, 0.045, 0.11, 0.36, deskY + 0.808, -0.22, g);

  if (includePodium) {
    part(boxGeo, frontMat, 0.76, 1.08, 0.56, 0, 0.54, -1.75, g);
    part(boxGeo, navyBannerMat, 0.44, 0.72, 0.025, 0, 0.58, -2.04, g);
    part(boxGeo, topMat, 0.84, 0.07, 0.62, 0, 1.10, -1.75, g);
    part(cylGeo, accentMat, 0.13, 0.025, 0.13, 0, 0.68, -2.065, g, { rx: Math.PI / 2 });
    for (const pmx of [-0.14, 0.14]) {
      part(cylGeo, darkMetal, 0.010, 0.22, 0.010, pmx, 1.23, -1.62, g, { rx: 0.32 });
    }
  }

  return g;
}
