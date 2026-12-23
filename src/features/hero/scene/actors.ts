import * as THREE from 'three';
import type { MaterialFactory } from './textures';

const SKIN_TONES = ['#D8AE8E', '#E4C2A6', '#C2916F', '#AE7B5B'];
const HAIR_TONES = ['#1E2028', '#3B2B22', '#262322', '#4D3829', '#191C24'];
const PANTS_TONES = ['#2B313D', '#353C49', '#252A34', '#4B4842'];

interface ActorGeos {
  torsoGeo: THREE.BufferGeometry;
  limbGeo: THREE.CylinderGeometry;
  shoeGeo: THREE.CapsuleGeometry;
  box: THREE.BoxGeometry;
  ball: THREE.IcosahedronGeometry;
  cyl: THREE.CylinderGeometry;
}

let sharedGeos: ActorGeos | null = null;
function getGeos(): ActorGeos {
  if (sharedGeos) return sharedGeos;

  const torsoGeo = new THREE.BoxGeometry(1, 1, 1);
  const pos = torsoGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setX(i, pos.getX(i) * (y > 0 ? 0.45 : 0.34));
    pos.setY(i, (y + 0.5) * 0.55 + 0.02);
    pos.setZ(i, pos.getZ(i) * (y > 0 ? 0.24 : 0.21));
  }
  torsoGeo.computeVertexNormals();

  const limbGeo = new THREE.CylinderGeometry(1, 0.84, 1, 8);
  const shoeGeo = new THREE.CapsuleGeometry(0.5, 1, 3, 8);
  shoeGeo.rotateX(Math.PI / 2);

  sharedGeos = {
    torsoGeo,
    limbGeo,
    shoeGeo,
    box: new THREE.BoxGeometry(1, 1, 1),
    ball: new THREE.IcosahedronGeometry(1, 1),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 10)
  };
  return sharedGeos;
}

function addMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  sx: number,
  sy: number,
  sz: number,
  px: number,
  py: number,
  pz: number,
  parent: THREE.Object3D
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(sx, sy, sz);
  m.position.set(px, py, pz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export interface CouncilPersonRig {
  root: THREE.Group;
  body: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  placardMesh: THREE.Group | null;
  countryCode: string;
}

export interface CouncilPersonOptions {
  role?: 'delegate' | 'chair' | 'center-chair';
  x?: number;
  y?: number;
  z?: number;
  yaw?: number;
  scale?: number;
  seed?: number;
  blazerColor?: string;
  chairColor?: string;
  countryCode?: string;
}

export function createCouncilPerson(mats: MaterialFactory, opts: CouncilPersonOptions): CouncilPersonRig {
  const {
    role = 'delegate',
    x = 0,
    y = 0,
    z = 0,
    yaw = 0,
    scale = 1,
    seed = 1,
    blazerColor = '#2B303A',
    chairColor = '#2C3442',
    countryCode = 'IDN'
  } = opts;

  const geos = getGeos();
  const root = new THREE.Group();
  root.position.set(x, y, z);
  root.rotation.y = yaw;
  root.scale.setScalar(scale);

  const skin = SKIN_TONES[seed % SKIN_TONES.length];
  const hair = HAIR_TONES[(seed * 3) % HAIR_TONES.length];
  const pants = PANTS_TONES[(seed * 5) % PANTS_TONES.length];

  const isDelegate = role === 'delegate';
  const topColor = isDelegate ? '#14234A' : blazerColor;
  const collarDark = isDelegate ? '#0C1733' : blazerColor;

  const skinMat = mats.flat(skin, { roughness: 0.85 });
  const hairMat = mats.flat(hair, { roughness: 0.92 });
  const topMat = mats.flat(topColor, { roughness: 0.86 });
  const pantsMat = mats.flat(pants, { roughness: 0.9 });
  const ivoryMat = mats.flat('#F8F7F3', { roughness: 0.82 });
  const silverMat = mats.flat('#D3DCE8', { roughness: 0.35, metalness: 0.55 });
  const shoeMat = mats.flat('#1D222B', { roughness: 0.75 });

  const chairMat = mats.flat(chairColor, { roughness: 0.82 });
  const frameMat = mats.flat('#3B4352', { roughness: 0.45, metalness: 0.45 });
  const chairGroup = new THREE.Group();
  root.add(chairGroup);
  addMesh(geos.cyl, frameMat, 0.045, 0.42, 0.045, 0, 0.21, -0.02, chairGroup);
  addMesh(geos.box, frameMat, 0.42, 0.035, 0.04, 0, 0.02, -0.02, chairGroup);
  addMesh(geos.box, frameMat, 0.04, 0.035, 0.42, 0, 0.02, -0.02, chairGroup);
  addMesh(geos.box, chairMat, 0.48, 0.07, 0.46, 0, 0.44, 0.0, chairGroup);
  const backH = isDelegate ? 0.46 : 0.64;
  addMesh(geos.box, frameMat, 0.05, 0.32, 0.04, 0, 0.56, -0.23, chairGroup);
  addMesh(geos.box, chairMat, 0.46, backH, 0.07, 0, 0.46 + backH * 0.5, -0.22, chairGroup);

  const body = new THREE.Group();
  body.position.set(0, 0.50, 0.02);
  root.add(body);

  const chest = new THREE.Group();
  body.add(chest);

  addMesh(geos.torsoGeo, topMat, 1, 1, 1, 0, 0, 0, chest);
  addMesh(geos.box, pantsMat, 0.34, 0.13, 0.23, 0, 0.01, 0, body);

  if (isDelegate) {
    const collarMat = mats.flat(collarDark, { roughness: 0.88 });
    addMesh(geos.cyl, collarMat, 0.11, 0.10, 0.11, 0, 0.60, 0.01, chest);
    addMesh(geos.box, ivoryMat, 0.135, 0.12, 0.04, 0, 0.56, 0.105, chest);
    addMesh(geos.box, ivoryMat, 0.085, 0.09, 0.04, 0, 0.49, 0.115, chest);
    addMesh(geos.box, silverMat, 0.018, 0.24, 0.018, 0, 0.42, 0.132, chest);
    addMesh(geos.box, silverMat, 0.032, 0.045, 0.022, 0, 0.31, 0.138, chest);
    addMesh(geos.cyl, ivoryMat, 0.032, 0.012, 0.032, 0.115, 0.39, 0.125, chest).rotation.x = Math.PI / 2;
  } else {
    addMesh(geos.box, ivoryMat, 0.12, 0.16, 0.04, 0, 0.51, 0.11, chest);
    addMesh(geos.box, mats.flat('#14234A', { roughness: 0.7 }), 0.045, 0.24, 0.02, 0, 0.42, 0.128, chest);
  }

  addMesh(geos.cyl, skinMat, 0.052, 0.15, 0.052, 0, 0.65, 0, chest);
  const head = new THREE.Group();
  head.position.set(0, 0.83, 0);
  chest.add(head);

  addMesh(geos.ball, skinMat, 0.13, 0.135, 0.12, 0, 0, 0, head);
  addMesh(geos.ball, hairMat, 0.138, 0.082, 0.135, 0, 0.065, -0.022, head);
  addMesh(geos.ball, hairMat, 0.125, 0.105, 0.08, 0, 0.01, -0.068, head);
  addMesh(geos.box, skinMat, 0.032, 0.042, 0.038, 0, -0.005, 0.115, head);
  const eyeMat = mats.flat('#262830', { roughness: 0.6 });
  for (const dx of [-0.046, 0.046]) {
    addMesh(geos.box, eyeMat, 0.016, 0.016, 0.012, dx, 0.022, 0.112, head);
  }

  function makeLimb(px: number, py: number, mat: THREE.Material, length: number, radius: number, container: THREE.Object3D): THREE.Group {
    const pivot = new THREE.Group();
    pivot.position.set(px, py, 0);
    container.add(pivot);
    addMesh(geos.limbGeo, mat, radius, length, radius, 0, -length * 0.5, 0, pivot);
    return pivot;
  }

  const leftArm = makeLimb(-0.26, 0.52, topMat, 0.28, 0.070, chest);
  const rightArm = makeLimb(0.26, 0.52, topMat, 0.28, 0.070, chest);
  const leftForearm = makeLimb(0, -0.28, topMat, 0.27, 0.056, leftArm);
  const rightForearm = makeLimb(0, -0.28, topMat, 0.27, 0.056, rightArm);

  const leftHand = new THREE.Group();
  leftHand.position.set(0, -0.27, 0);
  leftForearm.add(leftHand);
  addMesh(geos.box, skinMat, 0.072, 0.088, 0.052, 0, -0.025, 0, leftHand);

  const rightHand = new THREE.Group();
  rightHand.position.set(0, -0.27, 0);
  rightForearm.add(rightHand);
  addMesh(geos.box, skinMat, 0.072, 0.088, 0.052, 0, -0.025, 0, rightHand);

  const leftLeg = makeLimb(-0.125, 0.0, pantsMat, 0.42, 0.082, body);
  const rightLeg = makeLimb(0.125, 0.0, pantsMat, 0.42, 0.082, body);
  const leftShin = makeLimb(0, -0.42, pantsMat, 0.40, 0.064, leftLeg);
  const rightShin = makeLimb(0, -0.42, pantsMat, 0.40, 0.064, rightLeg);

  const leftFoot = new THREE.Group();
  leftFoot.position.set(0, -0.41, 0);
  leftShin.add(leftFoot);
  addMesh(geos.shoeGeo, shoeMat, 0.145, 0.085, 0.125, 0, 0, 0.05, leftFoot);

  const rightFoot = new THREE.Group();
  rightFoot.position.set(0, -0.41, 0);
  rightShin.add(rightFoot);
  addMesh(geos.shoeGeo, shoeMat, 0.145, 0.085, 0.125, 0, 0, 0.05, rightFoot);

  leftLeg.rotation.x = -1.52;
  rightLeg.rotation.x = -1.52;
  leftShin.rotation.x = 1.52;
  rightShin.rotation.x = 1.52;

  let placardMesh: THREE.Group | null = null;
  if (isDelegate) {
    placardMesh = new THREE.Group();
    const whiteMat = mats.flat('#FFFFFF', { roughness: 0.65 });
    const navyBarMat = mats.flat('#14234A', { roughness: 0.75 });
    addMesh(geos.box, whiteMat, 0.48, 0.29, 0.036, 0, 0, 0, placardMesh);
    addMesh(geos.box, navyBarMat, 0.38, 0.08, 0.042, 0, 0.02, 0, placardMesh);
    placardMesh.position.set(0.03, -0.13, 0.04);
    placardMesh.rotation.set(Math.PI * 0.5, 0, 0);
    rightHand.add(placardMesh);
  }

  if (role === 'center-chair') {
    const gavelGroup = new THREE.Group();
    const woodMat = mats.wood('#7A4B2A', 91);
    const brassMat = mats.flat('#C9A24B', { roughness: 0.35, metalness: 0.55 });
    addMesh(geos.cyl, woodMat, 0.018, 0.28, 0.018, 0, -0.10, 0.08, gavelGroup).rotation.x = Math.PI * 0.5;
    addMesh(geos.cyl, woodMat, 0.042, 0.14, 0.042, 0, -0.10, 0.22, gavelGroup).rotation.z = Math.PI * 0.5;
    addMesh(geos.cyl, brassMat, 0.044, 0.02, 0.044, 0, -0.10, 0.22, gavelGroup).rotation.z = Math.PI * 0.5;
    rightHand.add(gavelGroup);
  }

  return {
    root,
    body,
    chest,
    head,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    leftLeg,
    rightLeg,
    leftShin,
    rightShin,
    placardMesh,
    countryCode
  };
}
