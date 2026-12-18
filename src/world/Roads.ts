import * as THREE from 'three';
import { groundHeightAt } from './Terrain';

export interface RoadSystem {
  curve: THREE.CatmullRomCurve3;
  samples: THREE.Vector3[];
  isNearRoad: (x: number, z: number, threshold?: number) => boolean;
  dispose: () => void;
}

// Main scenic winter highway connecting Spawn + 7 outer destinations
const MAIN_LOOP_POINTS: [number, number][] = [
  [0, 42], // Spawn
  [-12, 41],
  [-24, 37], // Near 08 Case Study Pavilion (-26, 40)
  [-30, 26],
  [-23, 20], // Near 01 Identity Cabin (-24, 16)
  [-31, 4],
  [-35, -13], // Near 02 Skill Workshop (-38, -16)
  [-26, -33],
  [-11, -38], // Near 03 Experience Station (-12, -42)
  [8, -36],
  [26, -27], // Near 04 Project Discovery Zone (28, -32)
  [37, -10],
  [38, 7], // Near 05 Credentials Observatory (42, 6)
  [29, 25],
  [17, 34], // Near 06 Contact Summit (18, 36)
  [8, 41],
];

// Lakeside spur road serving Location 07 Hobbies Lodge overlooking Frozen Lake
const LAKESIDE_SPUR_POINTS: [number, number][] = [
  [-31, 4], // Junction off West Highway
  [-22, 1],
  [-14.5, -4.5], // Beside 07 Hobbies Lodge (-16, -5)
  [-22, -11],
  [-35, -13], // Rejoins main loop near Skill Workshop
];

function createRoadAsphaltTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  ctx.fillStyle = '#171a21';
  ctx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#b8b8b8';
  rCtx.fillRect(0, 0, size, size);

  // Compacted snow shoulders blending road cleanly into terrain
  const edgeGradLeft = ctx.createLinearGradient(0, 0, 44, 0);
  edgeGradLeft.addColorStop(0, 'rgba(224, 230, 240, 0.78)');
  edgeGradLeft.addColorStop(1, 'rgba(224, 230, 240, 0)');
  ctx.fillStyle = edgeGradLeft;
  ctx.fillRect(0, 0, 44, size);

  const edgeGradRight = ctx.createLinearGradient(size - 44, 0, size, 0);
  edgeGradRight.addColorStop(0, 'rgba(224, 230, 240, 0)');
  edgeGradRight.addColorStop(1, 'rgba(224, 230, 240, 0.78)');
  ctx.fillStyle = edgeGradRight;
  ctx.fillRect(size - 44, 0, 44, size);

  // Subtle wet tire-worn tracks inside lanes (slightly lower roughness)
  rCtx.fillStyle = 'rgba(72, 72, 72, 0.45)';
  rCtx.fillRect(72, 0, 28, size);
  rCtx.fillRect(156, 0, 28, size);

  let seed = 4099;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 950; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 22 + Math.floor(rand() * 24);
    ctx.fillStyle = `rgba(${v}, ${v + 3}, ${v + 8}, 0.35)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle dashed center guidance line
  ctx.fillStyle = 'rgba(244, 241, 234, 0.22)';
  ctx.fillRect(size / 2 - 2, 20, 4, 88);
  ctx.fillRect(size / 2 - 2, 148, 4, 88);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 56);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1, 56);

  return { map, roughnessMap };
}

function buildRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  roadHalfWidth: number,
  samplesOut: THREE.Vector3[]
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    side.crossVectors(tangent, up).normalize();

    if (i < segments) {
      samplesOut.push(pt.clone());
    }

    const lx = pt.x - side.x * roadHalfWidth;
    const lz = pt.z - side.z * roadHalfWidth;
    const rx = pt.x + side.x * roadHalfWidth;
    const rz = pt.z + side.z * roadHalfWidth;

    // Preserve +0.11 vertical offset so terrain triangle chords never clip through road
    const ly = groundHeightAt(lx, lz) + 0.11;
    const ry = groundHeightAt(rx, rz) + 0.11;

    positions.push(lx, ly, lz, rx, ry, rz);
    uvs.push(0, t, 1, t);

    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export function buildRoadNetwork(
  scene: THREE.Scene,
  maxAnisotropy: number
): RoadSystem {
  const mainVectors = MAIN_LOOP_POINTS.map(
    ([x, z]) => new THREE.Vector3(x, groundHeightAt(x, z), z)
  );
  const curve = new THREE.CatmullRomCurve3(mainVectors, true, 'catmullrom', 0.45);

  const spurVectors = LAKESIDE_SPUR_POINTS.map(
    ([x, z]) => new THREE.Vector3(x, groundHeightAt(x, z), z)
  );
  const spurCurve = new THREE.CatmullRomCurve3(spurVectors, false, 'catmullrom', 0.5);

  const samples: THREE.Vector3[] = [];
  const mainRoadGeom = buildRibbonGeometry(curve, 290, 3.85, samples);
  const spurRoadGeom = buildRibbonGeometry(spurCurve, 90, 3.25, samples);

  const { map: roadTex, roughnessMap: roadRoughTex } = createRoadAsphaltTextures();
  roadTex.anisotropy = maxAnisotropy;
  roadRoughTex.anisotropy = maxAnisotropy;

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: roadTex,
    roughnessMap: roadRoughTex,
    roughness: 0.78,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const mainRoadMesh = new THREE.Mesh(mainRoadGeom, roadMat);
  mainRoadMesh.receiveShadow = true;
  scene.add(mainRoadMesh);

  const spurRoadMesh = new THREE.Mesh(spurRoadGeom, roadMat);
  spurRoadMesh.receiveShadow = true;
  scene.add(spurRoadMesh);

  // Subtle alpine road reflector posts along main loop & lakeside spur
  const mainPostCount = 52;
  const spurPostCount = 10;
  const totalPosts = mainPostCount + spurPostCount;
  const postGeom = new THREE.CylinderGeometry(0.06, 0.07, 0.85, 8);
  postGeom.translate(0, 0.425, 0);
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x1e222a,
    roughness: 0.7,
    metalness: 0.3,
  });
  const postsMesh = new THREE.InstancedMesh(postGeom, postMat, totalPosts);
  postsMesh.castShadow = false;
  postsMesh.receiveShadow = true;

  const capGeom = new THREE.BoxGeometry(0.08, 0.14, 0.08);
  capGeom.translate(0, 0.78, 0);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x2f5bea,
    emissive: 0x2f5bea,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const capsMesh = new THREE.InstancedMesh(capGeom, capMat, totalPosts);

  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3();
  const dummy = new THREE.Object3D();

  for (let i = 0; i < mainPostCount; i++) {
    const t = i / mainPostCount;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    side.crossVectors(tangent, up).normalize();
    const sideSign = i % 2 === 0 ? 1 : -1;
    const px = pt.x + side.x * (3.85 + 0.75) * sideSign;
    const pz = pt.z + side.z * (3.85 + 0.75) * sideSign;
    const py = groundHeightAt(px, pz);
    dummy.position.set(px, py, pz);
    dummy.rotation.set(0, Math.atan2(tangent.x, tangent.z), 0);
    dummy.updateMatrix();
    postsMesh.setMatrixAt(i, dummy.matrix);
    capsMesh.setMatrixAt(i, dummy.matrix);
  }

  for (let i = 0; i < spurPostCount; i++) {
    const t = 0.1 + (i / (spurPostCount - 1)) * 0.8;
    const pt = spurCurve.getPointAt(t);
    const tangent = spurCurve.getTangentAt(t).normalize();
    side.crossVectors(tangent, up).normalize();
    const sideSign = i % 2 === 0 ? 1 : -1;
    const px = pt.x + side.x * (3.25 + 0.7) * sideSign;
    const pz = pt.z + side.z * (3.25 + 0.7) * sideSign;
    const py = groundHeightAt(px, pz);
    dummy.position.set(px, py, pz);
    dummy.rotation.set(0, Math.atan2(tangent.x, tangent.z), 0);
    dummy.updateMatrix();
    postsMesh.setMatrixAt(mainPostCount + i, dummy.matrix);
    capsMesh.setMatrixAt(mainPostCount + i, dummy.matrix);
  }

  postsMesh.instanceMatrix.needsUpdate = true;
  capsMesh.instanceMatrix.needsUpdate = true;
  postsMesh.computeBoundingSphere();
  capsMesh.computeBoundingSphere();
  scene.add(postsMesh, capsMesh);

  const isNearRoad = (x: number, z: number, threshold = 6.2) => {
    const threshSq = threshold * threshold;
    for (let i = 0; i < samples.length; i += 2) {
      const dx = x - samples[i].x;
      const dz = z - samples[i].z;
      if (dx * dx + dz * dz < threshSq) return true;
    }
    return false;
  };

  return {
    curve,
    samples,
    isNearRoad,
    dispose: () => {
      mainRoadGeom.dispose();
      spurRoadGeom.dispose();
      roadMat.dispose();
      roadTex.dispose();
      roadRoughTex.dispose();
      postGeom.dispose();
      postMat.dispose();
      capGeom.dispose();
      capMat.dispose();
    },
  };
}
