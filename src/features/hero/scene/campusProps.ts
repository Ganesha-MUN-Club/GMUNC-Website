import * as THREE from 'three';
import { seeded, type MaterialFactory } from './textures';

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
const coneGeo = new THREE.ConeGeometry(1, 1, 8);
const ballGeo = new THREE.IcosahedronGeometry(1, 1);

interface PartOpts {
  rx?: number;
  ry?: number;
  rz?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

function addPart(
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

export function addNorfolkPine(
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

  const trunkMat = mats.wood('#524032', seed);
  addPart(cylGeo, trunkMat, 0.11, 5.2, 0.11, 0, 2.6, 0, g);

  const pineGreens = [
    mats.flat('#2F4F32', { roughness: 0.94 }),
    mats.flat('#3B603C', { roughness: 0.94 }),
    mats.flat('#264229', { roughness: 0.94 })
  ];
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const rad = (1.05 - t * 0.82) * (0.94 + rng() * 0.12);
    const h = 0.72 - t * 0.22;
    const y = 1.45 + i * 0.56;
    addPart(coneGeo, pineGreens[i % 3], rad, h, rad, 0, y, 0, g, { ry: rng() * Math.PI });
  }
  parent.add(g);
}

export function addBandungShadeTree(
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

  const trunkMat = mats.wood('#5D493A', seed);
  addPart(cylGeo, trunkMat, 0.12, 1.35, 0.12, 0, 0.67, 0, g);
  addPart(cylGeo, trunkMat, 0.07, 0.75, 0.07, -0.18, 1.32, 0.08, g, { rz: 0.42 });
  addPart(cylGeo, trunkMat, 0.07, 0.72, 0.07, 0.20, 1.28, -0.08, g, { rz: -0.45 });

  const greens = [
    mats.flat('#476B40', { roughness: 0.94 }),
    mats.flat('#59804E', { roughness: 0.94 }),
    mats.flat('#3B5B35', { roughness: 0.94 }),
    mats.flat('#678B58', { roughness: 0.94 })
  ];
  for (let i = 0; i < 8; i++) {
    const r = 0.46 + rng() * 0.22;
    const a = (i / 8) * Math.PI * 2 + rng() * 0.45;
    const rad = i === 0 ? 0 : 0.34 + rng() * 0.28;
    addPart(
      ballGeo,
      greens[i % greens.length],
      r * 1.25,
      r * 0.78,
      r * 1.25,
      Math.cos(a) * rad,
      1.52 + (i === 0 ? 0.34 : rng() * 0.32),
      Math.sin(a) * rad,
      g
    );
  }
  parent.add(g);
}

export function addCampusLamp(
  mats: MaterialFactory,
  x: number,
  z: number,
  yaw: number,
  parent: THREE.Object3D
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;

  const poleMat = mats.flat('#8F98A3', { roughness: 0.42, metalness: 0.55 });
  const glowMat = mats.flat('#FFF7DF', { emissive: '#FFE5A3', emissiveIntensity: 0.55, roughness: 0.35 });
  addPart(cylGeo, mats.flat('#5E6166', { roughness: 0.85 }), 0.11, 0.22, 0.11, 0, 0.11, 0, g);
  addPart(cylGeo, poleMat, 0.045, 2.85, 0.045, 0, 1.55, 0, g);
  addPart(boxGeo, poleMat, 1.15, 0.045, 0.045, 0, 2.85, 0, g);
  for (const sx of [-0.55, 0.55]) {
    addPart(boxGeo, poleMat, 0.26, 0.06, 0.14, sx, 2.88, 0, g);
    addPart(boxGeo, glowMat, 0.20, 0.035, 0.10, sx, 2.84, 0, g, { castShadow: false });
  }
  parent.add(g);
}

export function addBatuKaliBollard(mats: MaterialFactory, x: number, z: number, parent: THREE.Object3D): void {
  addPart(cylGeo, mats.batuKali(61), 0.13, 0.42, 0.13, x, 0.21, z, parent);
  addPart(cylGeo, mats.flat('#D8D4CA', { roughness: 0.85 }), 0.145, 0.045, 0.145, x, 0.43, z, parent);
}

export function addCampusBench(
  mats: MaterialFactory,
  x: number,
  z: number,
  yaw: number,
  parent: THREE.Object3D
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;

  const stoneMat = mats.flat('#8E8C84', { roughness: 0.90 });
  const woodMat = mats.wood('#8A623F', 53);
  addPart(boxGeo, stoneMat, 0.12, 0.36, 0.42, -0.58, 0.18, 0, g);
  addPart(boxGeo, stoneMat, 0.12, 0.36, 0.42, 0.58, 0.18, 0, g);
  addPart(boxGeo, woodMat, 1.52, 0.06, 0.46, 0, 0.38, 0, g);
  addPart(boxGeo, woodMat, 1.52, 0.22, 0.05, 0, 0.56, -0.20, g, { rx: -0.18 });
  parent.add(g);
}
