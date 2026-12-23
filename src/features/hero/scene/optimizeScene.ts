import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

interface GeometryBucket {
  mat: THREE.Material;
  castShadow: boolean;
  receiveShadow: boolean;
  geos: THREE.BufferGeometry[];
}

export function optimizeStaticGroup(staticRoot: THREE.Group): { beforeCount: number; afterCount: number } {
  staticRoot.updateMatrixWorld(true);

  const buckets = new Map<string, GeometryBucket>();
  const toRemove: THREE.Mesh[] = [];
  let beforeCount = 0;

  staticRoot.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || obj instanceof THREE.InstancedMesh) return;
    if (Array.isArray(obj.material)) return;
    beforeCount++;

    const mat = obj.material;
    const key = `${mat.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}`;

    let geo = obj.geometry.clone();
    if (geo.index) geo = geo.toNonIndexed();
    geo.applyMatrix4(obj.matrixWorld);

    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (!geo.attributes.uv) {
      const count = geo.attributes.position.count;
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    for (const attr of Object.keys(geo.attributes)) {
      if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') {
        geo.deleteAttribute(attr);
      }
    }

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { mat, castShadow: obj.castShadow, receiveShadow: obj.receiveShadow, geos: [] };
      buckets.set(key, bucket);
    }
    bucket.geos.push(geo);
    toRemove.push(obj);
  });

  for (const m of toRemove) {
    m.parent?.remove(m);
  }

  const mergedGroup = new THREE.Group();
  mergedGroup.name = 'OptimizedStaticBatch';
  let afterCount = 0;

  for (const bucket of buckets.values()) {
    const merged = mergeGeometries(bucket.geos, false);
    for (const g of bucket.geos) g.dispose();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, bucket.mat);
    mesh.castShadow = bucket.castShadow;
    mesh.receiveShadow = bucket.receiveShadow;
    mergedGroup.add(mesh);
    afterCount++;
  }

  staticRoot.add(mergedGroup);
  return { beforeCount, afterCount };
}
