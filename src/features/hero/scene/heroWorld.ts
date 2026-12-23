import * as THREE from 'three';
import { createMaterialFactory, seeded, type MaterialFactory } from './textures';
import { createLabtekKembar } from './labtekModel';
import { createCouncilPerson, type CouncilPersonRig } from './actors';
import { createDelegateDesk, createPresidiumDais } from './furniture';
import {
  addNorfolkPine,
  addBandungShadeTree,
  addCampusLamp,
  addBatuKaliBollard,
  addCampusBench
} from './campusProps';
import {
  addThreeCubesMonument,
  addTuguSoekarno,
  addPatungGanesha,
  addFriendshipMonument,
  addItbStoneLogoPlinth,
  addPetreaPergola,
  addPetreaColumnCascade,
  addBougainvilleaBush
} from './itbMonuments';
import { optimizeStaticGroup } from './optimizeScene';
import type { AnimatedDelegate } from './simulation';

/**
 * Primary production layout: 'axis-boulevard' (Option B — Ganesha North–South Axis Boulevard).
 * Backup layout retained per request: 'heritage-ring' (Option A — ITB Heritage Trail Ring).
 */
export type HeroLayoutVariant = 'axis-boulevard' | 'heritage-ring';

export interface BuiltHeroWorld {
  scene: THREE.Scene;
  mats: MaterialFactory;
  delegates: AnimatedDelegate[];
  chairs: CouncilPersonRig[];
  flags: THREE.Group[];
  cameraConfig: {
    span: number;
    pos: [number, number, number];
    look: [number, number, number];
    drift: [number, number];
  };
}

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 12);
const MEDALLION_Z = 9.8;

const COUNTRY_CODES = [
  'IDN', 'JPN', 'FRA', 'GBR', 'USA', 'DEU',
  'BRA', 'IND', 'SGP', 'AUS', 'KOR', 'CAN',
  'NLD', 'CHE', 'SWE', 'ZAF', 'MEX', 'TUR'
];

function yawTowardMedallion(x: number, z: number, blend = 0.5): number {
  return Math.atan2(0 - x, MEDALLION_Z - z) * blend;
}

function addBox(
  mat: THREE.Material,
  sx: number,
  sy: number,
  sz: number,
  px: number,
  py: number,
  pz: number,
  parent: THREE.Object3D,
  opts: { rx?: number; ry?: number; rz?: number; castShadow?: boolean; receiveShadow?: boolean } = {}
): void {
  const m = new THREE.Mesh(boxGeo, mat);
  m.scale.set(sx, sy, sz);
  m.position.set(px, py, pz);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  m.castShadow = opts.castShadow ?? true;
  m.receiveShadow = opts.receiveShadow ?? true;
  parent.add(m);
}

function addFlag(
  mats: MaterialFactory,
  x: number,
  y: number,
  z: number,
  color: string,
  parent: THREE.Object3D,
  flagsList: THREE.Group[]
): void {
  const poleMat = mats.flat('#D0C8B8', { roughness: 0.4, metalness: 0.45 });
  const finialMat = mats.flat('#C9A24B', { roughness: 0.35, metalness: 0.55 });

  const pole = new THREE.Mesh(cylGeo, poleMat);
  pole.scale.set(0.025, 2.38, 0.025);
  pole.position.set(x, y + 1.19, z);
  pole.castShadow = true;
  parent.add(pole);

  const finial = new THREE.Mesh(new THREE.IcosahedronGeometry(0.055, 1), finialMat);
  finial.position.set(x, y + 2.40, z);
  parent.add(finial);

  const pivot = new THREE.Group();
  pivot.position.set(x, y + 2.12, z);
  parent.add(pivot);

  const cloth = new THREE.Mesh(boxGeo, mats.flat(color, { roughness: 0.85 }));
  cloth.scale.set(0.56, 0.36, 0.024);
  cloth.position.set(0.28, -0.04, 0);
  cloth.castShadow = true;
  pivot.add(cloth);
  flagsList.push(pivot);
}

function addWideCampusGround(
  mats: MaterialFactory,
  parent: THREE.Object3D,
  width: number,
  depth: number,
  seed: number
): void {
  const rng = seeded(seed);
  const pts: [number, number][] = [];
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i <= 24; i++) {
      const f = i / 24;
      const notch = rng() * Math.min(width, depth) * 0.032;
      if (side === 0) pts.push([-width / 2 + width * f, -depth / 2 + notch]);
      else if (side === 1) pts.push([width / 2 - notch, -depth / 2 + depth * f]);
      else if (side === 2) pts.push([width / 2 - width * f, depth / 2 - notch]);
      else pts.push([-width / 2 + notch, depth / 2 - depth * f]);
    }
  }
  const shape = new THREE.Shape(pts.map(([px, pz]) => new THREE.Vector2(px, -pz)));
  const topMesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), mats.stoneTiles('#DFDBD2', seed, 10));
  topMesh.rotation.x = -Math.PI / 2;
  topMesh.position.y = 0.0;
  topMesh.receiveShadow = true;
  parent.add(topMesh);

  const fleckGeo = new THREE.PlaneGeometry(1, 1);
  for (let i = 0; i < 160; i++) {
    const side = i % 4;
    const f = rng();
    const inset = (rng() - 0.42) * 0.68;
    const fx = side === 0 || side === 2 ? (f - 0.5) * width : (side === 1 ? 1 : -1) * (width / 2 - inset);
    const fz = side === 1 || side === 3 ? (f - 0.5) * depth : (side === 0 ? 1 : -1) * (depth / 2 - inset);
    const fm = new THREE.Mesh(fleckGeo, mats.flat('#DFDBD2', { roughness: 0.96 }));
    fm.rotation.x = -Math.PI / 2;
    fm.position.set(fx, 0.008, fz);
    fm.scale.set(0.10 + rng() * 0.25, 0.08 + rng() * 0.20, 1);
    fm.receiveShadow = true;
    parent.add(fm);
  }

  const grassCount = 440;
  const bladeGeo = new THREE.PlaneGeometry(1, 1);
  const grassMat = new THREE.MeshStandardMaterial({ color: '#6E8F4E', side: THREE.DoubleSide, roughness: 1 });
  mats.track(grassMat);
  const inst = new THREE.InstancedMesh(bladeGeo, grassMat, grassCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < grassCount; i++) {
    let gx = (rng() - 0.5) * (width - 0.6);
    let gz = (rng() - 0.5) * (depth - 0.6);
    if (Math.abs(gx) < width / 2 - 1.8 && Math.abs(gz) < depth / 2 - 1.8) {
      if (rng() < 0.5) gx = (width / 2 - 0.45 - rng() * 1.1) * (gx < 0 ? -1 : 1);
      else gz = (depth / 2 - 0.45 - rng() * 1.1) * (gz < 0 ? -1 : 1);
    }
    const gh = 0.07 + rng() * 0.14;
    dummy.position.set(gx, gh * 0.5, gz);
    dummy.rotation.y = rng() * Math.PI;
    dummy.scale.set(0.04 + rng() * 0.035, gh, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.24 + rng() * 0.04, 0.28 + rng() * 0.16, 0.30 + rng() * 0.14);
    inst.setColorAt(i, tint);
  }
  inst.receiveShadow = true;
  parent.add(inst);
}

function addCurbedLawn(
  mats: MaterialFactory,
  x: number,
  z: number,
  w: number,
  d: number,
  parent: THREE.Object3D,
  hedgeEdge: 'outerLeft' | 'outerRight' | null,
  seed: number
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  addBox(mats.flat('#C4C0B5', { roughness: 0.90 }), w + 0.20, 0.04, d + 0.20, 0, 0.020, 0, g, { castShadow: false });
  addBox(mats.mottled('#638748', seed, 0.10, 3), w, 0.056, d, 0, 0.032, 0, g, { castShadow: false });
  if (hedgeEdge === 'outerLeft') {
    addBox(mats.flat('#632E40', { roughness: 0.92 }), 0.22, 0.16, d * 0.82, -w * 0.42, 0.12, 0, g);
  } else if (hedgeEdge === 'outerRight') {
    addBox(mats.flat('#632E40', { roughness: 0.92 }), 0.22, 0.16, d * 0.82, w * 0.42, 0.12, 0, g);
  }
  parent.add(g);
}

function addHeroCouncilCenterpiece(
  mats: MaterialFactory,
  staticParent: THREE.Object3D,
  dynamicParent: THREE.Object3D,
  originZ: number
): { delegates: AnimatedDelegate[]; chairs: CouncilPersonRig[]; flags: THREE.Group[] } {
  const scale = 0.88;
  const discR = 6.9 * (scale / 0.84);

  const floorDisc = new THREE.Mesh(new THREE.CylinderGeometry(discR, discR + 0.08, 0.04, 44), mats.mottled('#F2EFE8', 21, 0.04, 3));
  floorDisc.position.set(0, 0.042, originZ);
  floorDisc.receiveShadow = true;
  staticParent.add(floorDisc);

  const navyRing = new THREE.Mesh(new THREE.RingGeometry(discR - 0.24, discR + 0.02, 44), mats.flat('#14234A', { roughness: 0.85 }));
  navyRing.rotation.x = -Math.PI / 2;
  navyRing.position.set(0, 0.066, originZ);
  staticParent.add(navyRing);

  const staticCouncil = new THREE.Group();
  staticCouncil.position.set(0, 0.064, originZ);
  staticCouncil.scale.setScalar(scale);
  staticParent.add(staticCouncil);

  const dynamicCouncil = new THREE.Group();
  dynamicCouncil.position.set(0, 0.064, originZ);
  dynamicCouncil.scale.setScalar(scale);
  dynamicParent.add(dynamicCouncil);

  const daisZ = 4.4;
  const delegates: AnimatedDelegate[] = [];
  const chairs: CouncilPersonRig[] = [];
  const flags: THREE.Group[] = [];

  staticCouncil.add(createPresidiumDais(mats, {
    x: 0,
    y: 0,
    z: daisZ,
    width: 5.8,
    platformColor: '#E3DFD5',
    deskFrontColor: '#F1EEE6',
    deskTopColor: '#CBB89D',
    accentColor: '#C5A059',
    includePodium: true
  }));

  const chairXs = [-1.45, 0, 1.45];
  for (let c = 0; c < 3; c++) {
    const ch = createCouncilPerson(mats, {
      role: c === 1 ? 'center-chair' : 'chair',
      x: chairXs[c],
      y: 0.42,
      z: daisZ + 0.35,
      yaw: Math.PI,
      seed: 20 + c * 3,
      blazerColor: c === 1 ? '#1C2536' : '#2A3344',
      chairColor: '#252C38'
    });
    dynamicCouncil.add(ch.root);
    chairs.push(ch);
  }

  const flagColors = ['#14234A', '#3A6EA5', '#9E2A2B', '#2E6F40', '#C5A059', '#14234A'];
  for (let f = 0; f < 3; f++) {
    addFlag(mats, -3.55 - f * 0.55, 0, daisZ - 0.35 - f * 0.25, flagColors[f], dynamicCouncil, flags);
    addFlag(mats, 3.55 + f * 0.55, 0, daisZ - 0.35 - f * 0.25, flagColors[f + 3], dynamicCouncil, flags);
  }

  const rows = [
    { radius: 3.4, count: 5, y: 0.0 },
    { radius: 5.0, count: 6, y: 0.16 },
    { radius: 6.6, count: 7, y: 0.32 }
  ];
  const arcSpan = Math.PI * 0.68;
  let delIdx = 0;

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    if (row.y > 0.01) {
      const stepMat = mats.mottled('#D8D3C8', 30 + r * 7, 0.06, 3);
      const segs = row.count + 2;
      for (let s = 0; s < segs; s++) {
        const a = -arcSpan * 0.52 + (s / (segs - 1)) * (arcSpan * 1.04);
        const sx = Math.sin(a) * row.radius;
        const sz = daisZ - Math.cos(a) * row.radius;
        addBox(stepMat, 1.92, row.y, 1.52, sx, row.y * 0.5, sz, staticCouncil, { ry: -a, castShadow: false });
      }
    }
    for (let j = 0; j < row.count; j++) {
      const u = row.count === 1 ? 0.5 : j / (row.count - 1);
      const ang = -arcSpan * 0.5 + u * arcSpan;
      const dx = Math.sin(ang) * row.radius;
      const dz = daisZ - Math.cos(ang) * row.radius;
      const yawToDais = Math.atan2(-dx, daisZ - dz);

      const desk = createDelegateDesk(mats, {
        x: dx,
        y: row.y,
        z: dz,
        yaw: yawToDais,
        width: 1.44,
        frontColor: '#2B4A78',
        topColor: '#D4B68C',
        trimColor: '#252E3E',
        hasLamp: r === 0,
        seed: 1 + delIdx
      });
      dynamicCouncil.add(desk.group);

      const seatDist = 0.58;
      const px = dx - Math.sin(yawToDais) * seatDist;
      const pz = dz - Math.cos(yawToDais) * seatDist;
      const person = createCouncilPerson(mats, {
        role: 'delegate',
        x: px,
        y: row.y,
        z: pz,
        yaw: yawToDais,
        seed: 1 + delIdx * 7,
        chairColor: '#2B3445',
        countryCode: COUNTRY_CODES[delIdx % COUNTRY_CODES.length]
      });
      dynamicCouncil.add(person.root);

      delegates.push({ person, desk, x: px, z: pz, row: r, seed: 1 + delIdx * 5 });
      delIdx++;
    }
  }

  return { delegates, chairs, flags };
}

function addLabtekAndSurroundingTrees(mats: MaterialFactory, staticParent: THREE.Object3D, zPos: number): void {
  staticParent.add(createLabtekKembar(mats, {
    x: 0, y: 0.02, z: zPos, yaw: Math.PI * 0.5, scale: 1.12, baysLong: 12, withVines: true
  }));

  const frontZ = zPos + 2.22;
  [-8.2, -5.0, -1.8, 1.6, 4.8, 8.0].forEach((vx, idx) => {
    addPetreaColumnCascade(mats, vx, 1.46, frontZ, 1.02, 220 + idx * 13, staticParent);
  });

  const sideX = 12.6;
  addNorfolkPine(mats, -sideX - 2.2, zPos + 0.8, 1.00, 31, staticParent);
  addNorfolkPine(mats, -sideX - 0.6, zPos - 3.0, 0.90, 32, staticParent);
  addBandungShadeTree(mats, -sideX - 1.2, zPos + 3.6, 1.06, 33, staticParent);
  addBandungShadeTree(mats, -sideX + 2.2, zPos - 3.6, 0.98, 34, staticParent);

  addNorfolkPine(mats, sideX + 2.0, zPos + 0.4, 1.10, 35, staticParent);
  addNorfolkPine(mats, sideX + 0.2, zPos - 3.2, 0.94, 36, staticParent);
  addBandungShadeTree(mats, sideX + 1.2, zPos + 3.6, 1.04, 37, staticParent);
  addBandungShadeTree(mats, sideX - 2.2, zPos - 3.6, 0.98, 38, staticParent);
}

export function buildHeroWorld(
  variant: HeroLayoutVariant = 'axis-boulevard',
  shadowMapSize = 1536
): BuiltHeroWorld {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#F8F7F3');
  const mats = createMaterialFactory();

  scene.add(new THREE.HemisphereLight('#FAF8F2', '#8B97A8', 1.65));
  const sun = new THREE.DirectionalLight('#FFF3DC', 2.42);
  sun.position.set(16, 25, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 85 });
  scene.add(sun);

  const staticGroup = new THREE.Group();
  scene.add(staticGroup);

  addWideCampusGround(mats, staticGroup, 37.0, 24.5, variant === 'axis-boulevard' ? 22 : 11);
  addLabtekAndSurroundingTrees(mats, staticGroup, -5.8);

  const council = addHeroCouncilCenterpiece(mats, staticGroup, scene, variant === 'axis-boulevard' ? 2.1 : 2.3);

  if (variant === 'axis-boulevard') {
    // OPTION B (Primary): Ganesha North–South Axis Boulevard
    addBox(mats.mottled('#EDEAE2', 25, 0.04, 4), 4.8, 0.020, 15.0, 0, 0.014, 3.2, staticGroup, { castShadow: false });
    addBox(mats.flat('#B7B2A8', { roughness: 0.9 }), 0.14, 0.024, 15.0, -2.45, 0.016, 3.2, staticGroup, { castShadow: false });
    addBox(mats.flat('#B7B2A8', { roughness: 0.9 }), 0.14, 0.024, 15.0, 2.45, 0.016, 3.2, staticGroup, { castShadow: false });

    addCurbedLawn(mats, -11.8, 3.4, 5.4, 8.6, staticGroup, 'outerLeft', 24);
    addCurbedLawn(mats, 11.8, 3.4, 5.4, 8.6, staticGroup, 'outerRight', 28);

    addItbStoneLogoPlinth(mats, 0.0, MEDALLION_Z, 1.18, staticGroup);
    addTuguSoekarno(mats, -10.8, 1.0, 1.06, 0.0, staticGroup);
    addThreeCubesMonument(mats, -9.8, 6.8, 1.02, yawTowardMedallion(-9.8, 6.8, 0.50), staticGroup);
    addFriendshipMonument(mats, -13.0, 4.0, 0.94, yawTowardMedallion(-13.0, 4.0, 0.40), staticGroup);
    addCampusBench(mats, -13.2, 1.8, Math.PI * 0.5, staticGroup);
    addPatungGanesha(mats, 10.4, 2.2, 1.06, 0.0, staticGroup);
    addPetreaPergola(mats, 12.6, 7.8, -0.12, 3.4, 1.9, 202, staticGroup);

    addBougainvilleaBush(mats, -8.4, 9.0, 0.92, 311, staticGroup);
    addBougainvilleaBush(mats, 8.6, 9.0, 0.92, 315, staticGroup);
    addBougainvilleaBush(mats, -13.8, -0.2, 0.96, 319, staticGroup);
    addBougainvilleaBush(mats, 13.8, 0.4, 0.96, 321, staticGroup);
    addBougainvilleaBush(mats, 13.8, 4.4, 0.94, 325, staticGroup);

    addBandungShadeTree(mats, -14.8, 5.4, 1.02, 61, staticGroup);
    addBandungShadeTree(mats, 14.8, 5.0, 1.02, 67, staticGroup);

    addCampusLamp(mats, -8.6, -1.8, 0, staticGroup);
    addCampusLamp(mats, 8.6, -1.8, 0, staticGroup);
    for (const bx of [-6.4, -2.8, 2.8, 6.4]) {
      addBatuKaliBollard(mats, bx, -1.9, staticGroup);
    }
  } else {
    // OPTION A (Backup): ITB Heritage Trail Ring
    addCurbedLawn(mats, -12.0, 2.2, 4.8, 5.4, staticGroup, 'outerLeft', 14);
    addCurbedLawn(mats, 12.2, 3.6, 4.6, 5.2, staticGroup, 'outerRight', 19);

    addItbStoneLogoPlinth(mats, 0.0, MEDALLION_Z, 1.18, staticGroup);
    addPetreaPergola(mats, -12.6, 8.2, 0.14, 3.5, 1.9, 101, staticGroup);
    addThreeCubesMonument(mats, -9.2, 4.4, 1.05, yawTowardMedallion(-9.2, 4.4, 0.55), staticGroup);
    addFriendshipMonument(mats, -12.2, -0.6, 0.96, yawTowardMedallion(-12.2, -0.6, 0.40), staticGroup);
    addCampusBench(mats, -10.2, -1.2, 0.45, staticGroup);
    addTuguSoekarno(mats, 10.6, 0.2, 1.04, 0.0, staticGroup);
    addPatungGanesha(mats, 9.8, 6.4, 1.06, yawTowardMedallion(9.8, 6.4, 0.45), staticGroup);

    addBougainvilleaBush(mats, -14.0, 5.2, 0.98, 301, staticGroup);
    addBougainvilleaBush(mats, -7.8, 8.6, 0.90, 303, staticGroup);
    addBougainvilleaBush(mats, 13.8, 5.4, 0.98, 305, staticGroup);
    addBougainvilleaBush(mats, 7.6, 8.8, 0.90, 307, staticGroup);
    addBougainvilleaBush(mats, 13.8, 1.4, 0.94, 309, staticGroup);
    addBougainvilleaBush(mats, -14.2, 1.4, 0.94, 311, staticGroup);

    addBandungShadeTree(mats, -14.8, 3.0, 1.02, 41, staticGroup);
    addBandungShadeTree(mats, 14.8, 3.0, 1.02, 47, staticGroup);

    addCampusLamp(mats, -8.8, -2.0, 0, staticGroup);
    addCampusLamp(mats, 8.8, -2.0, 0, staticGroup);
    addCampusBench(mats, 11.4, 3.4, -Math.PI * 0.5, staticGroup);
    for (const bx of [-6.8, -3.4, 3.4, 6.8]) {
      addBatuKaliBollard(mats, bx, -2.0, staticGroup);
    }
  }

  optimizeStaticGroup(staticGroup);

  return {
    scene,
    mats,
    ...council,
    cameraConfig: {
      span: 20.6,
      pos: [14.6, 11.8, 18.4],
      look: [0.0, 1.8, 0.6],
      drift: [0.28, 0.09]
    }
  };
}
