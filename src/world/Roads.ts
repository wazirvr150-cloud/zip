import * as THREE from 'three';
import { createSnowSurfaceTextures, groundHeightAt } from './Terrain';
import {
  getRoadCurves,
  getRoadProximity,
  MAIN_ROAD_HALF_WIDTH,
  ROAD_DECK_OFFSET,
  SPUR_ROAD_HALF_WIDTH,
} from './Surface';
import { WORLD_DESTINATIONS } from '../data/portfolioData';

export interface RoadSystem {
  curve: THREE.CatmullRomCurve3;
  samples: THREE.Vector3[];
  isNearRoad: (x: number, z: number, threshold?: number) => boolean;
  dispose: () => void;
}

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

  ctx.fillStyle = '#181c24';
  ctx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#b4b4b4';
  rCtx.fillRect(0, 0, size, size);

  // Thin compacted snow dust feathering along pavement shoulder
  const edgeGradLeft = ctx.createLinearGradient(0, 0, 26, 0);
  edgeGradLeft.addColorStop(0, 'rgba(220, 228, 240, 0.72)');
  edgeGradLeft.addColorStop(1, 'rgba(220, 228, 240, 0)');
  ctx.fillStyle = edgeGradLeft;
  ctx.fillRect(0, 0, 26, size);

  const edgeGradRight = ctx.createLinearGradient(size - 26, 0, size, 0);
  edgeGradRight.addColorStop(0, 'rgba(220, 228, 240, 0)');
  edgeGradRight.addColorStop(1, 'rgba(220, 228, 240, 0.72)');
  ctx.fillStyle = edgeGradRight;
  ctx.fillRect(size - 26, 0, 26, size);

  // Wet tire-worn tracks inside lanes (lower roughness for realistic night/daylight sheen)
  rCtx.fillStyle = 'rgba(58, 58, 58, 0.58)';
  rCtx.fillRect(72, 0, 30, size);
  rCtx.fillRect(154, 0, 30, size);

  let seed = 4099;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 1400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 22 + Math.floor(rand() * 26);
    ctx.fillStyle = `rgba(${v}, ${v + 3}, ${v + 8}, 0.35)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle dashed center guidance line
  ctx.fillStyle = 'rgba(244, 241, 234, 0.28)';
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

    const ly = groundHeightAt(lx, lz) + ROAD_DECK_OFFSET;
    const ry = groundHeightAt(rx, rz) + ROAD_DECK_OFFSET;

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

/**
 * Generates real 3D plowed snowbanks flanking both sides of a road curve, tapering smoothly
 * down at road junctions and destination pull-off aprons so players can exit cleanly.
 */
function buildRoadSnowbankSideGeometry(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  roadHalfWidth: number,
  sideSign: -1 | 1,
  otherCurve: THREE.CatmullRomCurve3,
  taperEnds: boolean
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3();

  // Sample other curve coarsely to detect merge intersections cleanly
  const otherSamples: THREE.Vector3[] = [];
  for (let j = 0; j <= 64; j++) {
    otherSamples.push(otherCurve.getPointAt(j / 64));
  }

  // 4-point cross-section profile per station (inner toe -> crest -> outer shoulder -> outer toe)
  const colToe = new THREE.Color('#b6c2d4');
  const colCrest = new THREE.Color('#f1f5fb');
  const colOuter = new THREE.Color('#dce4ef');

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    side.crossVectors(tangent, up).normalize();

    const bankMidX = pt.x + side.x * sideSign * (roadHalfWidth + 0.55);
    const bankMidZ = pt.z + side.z * sideSign * (roadHalfWidth + 0.55);

    // Taper smoothly at open spur endpoints
    let bermScale = 1.0;
    if (taperEnds) {
      if (t < 0.09) bermScale = Math.min(bermScale, t / 0.09);
      if (t > 0.91) bermScale = Math.min(bermScale, (1 - t) / 0.09);
    }

    // Taper near junctions with the intersecting curve
    for (let k = 0; k < otherSamples.length; k++) {
      const os = otherSamples[k];
      const d = Math.hypot(bankMidX - os.x, bankMidZ - os.z);
      if (d < roadHalfWidth + 1.4) {
        const jFactor = Math.max(0, (d - (roadHalfWidth - 0.8)) / 2.2);
        bermScale = Math.min(bermScale, jFactor);
      }
    }

    // Taper berm cleanly on the side facing any destination trigger apron or spawn
    for (let dIdx = 0; dIdx < WORLD_DESTINATIONS.length; dIdx++) {
      const dest = WORLD_DESTINATIONS[dIdx];
      const distDest = Math.hypot(bankMidX - dest.x, bankMidZ - dest.z);
      if (distDest < dest.triggerRadius + 2.2) {
        const dFactor = Math.max(0, (distDest - (dest.triggerRadius - 1.5)) / 3.7);
        bermScale = Math.min(bermScale, dFactor);
      }
    }
    const distSpawn = Math.hypot(bankMidX - 0, bankMidZ - 42);
    if (distSpawn < 8.5) {
      bermScale = Math.min(bermScale, Math.max(0, (distSpawn - 5.2) / 3.3));
    }

    const wave =
      0.52 +
      Math.sin(t * Math.PI * 34 + sideSign * 1.4) * 0.12 +
      Math.cos(t * Math.PI * 72) * 0.05;
    const peakHeight = Math.max(0.0, wave * bermScale);

    const offsets = [
      roadHalfWidth - 0.14,
      roadHalfWidth + 0.56,
      roadHalfWidth + 1.38,
      roadHalfWidth + 2.15,
    ];
    const hOffsets = [
      ROAD_DECK_OFFSET - 0.06,
      peakHeight,
      peakHeight * 0.52,
      -0.08,
    ];
    const profileCols = [colToe, colCrest, colOuter, colToe];

    for (let p = 0; p < 4; p++) {
      const vx = pt.x + side.x * sideSign * offsets[p];
      const vz = pt.z + side.z * sideSign * offsets[p];
      const vy = groundHeightAt(vx, vz) + hOffsets[p];
      positions.push(vx, vy, vz);
      uvs.push(p / 3, t * 24);
      colors.push(profileCols[p].r, profileCols[p].g, profileCols[p].b);
    }

    if (i < segments) {
      const base = i * 4;
      const next = (i + 1) * 4;
      for (let q = 0; q < 3; q++) {
        if (sideSign > 0) {
          indices.push(base + q, next + q, base + q + 1, base + q + 1, next + q, next + q + 1);
        } else {
          indices.push(base + q, base + q + 1, next + q, base + q + 1, next + q + 1, next + q);
        }
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export function buildRoadNetwork(
  scene: THREE.Scene,
  maxAnisotropy: number
): RoadSystem {
  const { mainCurve: curve, spurCurve } = getRoadCurves();

  const samples: THREE.Vector3[] = [];
  const mainRoadGeom = buildRibbonGeometry(curve, 290, MAIN_ROAD_HALF_WIDTH, samples);
  const spurRoadGeom = buildRibbonGeometry(spurCurve, 90, SPUR_ROAD_HALF_WIDTH, samples);

  const { map: roadTex, roughnessMap: roadRoughTex } = createRoadAsphaltTextures();
  roadTex.anisotropy = maxAnisotropy;
  roadRoughTex.anisotropy = maxAnisotropy;

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: roadTex,
    roughnessMap: roadRoughTex,
    roughness: 0.86,
    metalness: 0.05,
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

  // 3D Plowed Roadside Snowbanks flanking both Main Highway and Lakeside Spur
  const snowTex = createSnowSurfaceTextures();
  snowTex.map.repeat.set(2, 18);
  snowTex.normalMap.repeat.set(2, 18);
  snowTex.roughnessMap.repeat.set(2, 18);
  snowTex.map.anisotropy = maxAnisotropy;
  snowTex.normalMap.anisotropy = maxAnisotropy;
  snowTex.roughnessMap.anisotropy = maxAnisotropy;

  const snowbankMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: snowTex.map,
    normalMap: snowTex.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: snowTex.roughnessMap,
    roughness: 0.86,
    metalness: 0.02,
  });

  const bankGeoms = [
    buildRoadSnowbankSideGeometry(curve, 240, MAIN_ROAD_HALF_WIDTH, -1, spurCurve, false),
    buildRoadSnowbankSideGeometry(curve, 240, MAIN_ROAD_HALF_WIDTH, 1, spurCurve, false),
    buildRoadSnowbankSideGeometry(spurCurve, 84, SPUR_ROAD_HALF_WIDTH, -1, curve, true),
    buildRoadSnowbankSideGeometry(spurCurve, 84, SPUR_ROAD_HALF_WIDTH, 1, curve, true),
  ];

  for (const bg of bankGeoms) {
    const bankMesh = new THREE.Mesh(bg, snowbankMat);
    bankMesh.receiveShadow = true;
    bankMesh.castShadow = true;
    scene.add(bankMesh);
  }

  // Subtle alpine road reflector posts mounted atop outer shoulder
  const mainPostCount = 52;
  const spurPostCount = 10;
  const totalPosts = mainPostCount + spurPostCount;
  const postGeom = new THREE.CylinderGeometry(0.06, 0.07, 0.92, 8);
  postGeom.translate(0, 0.46, 0);
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x1e222a,
    roughness: 0.7,
    metalness: 0.3,
  });
  const postsMesh = new THREE.InstancedMesh(postGeom, postMat, totalPosts);
  postsMesh.castShadow = false;
  postsMesh.receiveShadow = true;

  const capGeom = new THREE.BoxGeometry(0.08, 0.14, 0.08);
  capGeom.translate(0, 0.85, 0);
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
    const px = pt.x + side.x * (MAIN_ROAD_HALF_WIDTH + 1.02) * sideSign;
    const pz = pt.z + side.z * (MAIN_ROAD_HALF_WIDTH + 1.02) * sideSign;
    const py = groundHeightAt(px, pz) + 0.16;
    dummy.position.set(px, py, pz);
    dummy.rotation.set(0, Math.atan2(tangent.x, tangent.z), 0);
    dummy.updateMatrix();
    postsMesh.setMatrixAt(i, dummy.matrix);
    capsMesh.setMatrixAt(i, dummy.matrix);
  }

  for (let i = 0; i < spurPostCount; i++) {
    const t = 0.12 + (i / (spurPostCount - 1)) * 0.76;
    const pt = spurCurve.getPointAt(t);
    const tangent = spurCurve.getTangentAt(t).normalize();
    side.crossVectors(tangent, up).normalize();
    const sideSign = i % 2 === 0 ? 1 : -1;
    const px = pt.x + side.x * (SPUR_ROAD_HALF_WIDTH + 0.95) * sideSign;
    const pz = pt.z + side.z * (SPUR_ROAD_HALF_WIDTH + 0.95) * sideSign;
    const py = groundHeightAt(px, pz) + 0.16;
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

  const isNearRoad = (x: number, z: number, threshold = 6.8) => {
    return getRoadProximity(x, z).distToCenter < threshold;
  };

  return {
    curve,
    samples,
    isNearRoad,
    dispose: () => {
      mainRoadGeom.dispose();
      spurRoadGeom.dispose();
      bankGeoms.forEach((g) => g.dispose());
      snowTex.map.dispose();
      snowTex.normalMap.dispose();
      snowTex.roughnessMap.dispose();
      snowbankMat.dispose();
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
