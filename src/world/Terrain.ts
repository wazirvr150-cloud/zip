import * as THREE from 'three';

export interface PlateauPad {
  x: number;
  z: number;
  radius: number;
  targetY: number;
  blendRadius: number;
}

export const FROZEN_LAKE_CENTER = { x: 8, z: -4 };
export const FROZEN_LAKE_RADIUS_X = 19;
export const FROZEN_LAKE_RADIUS_Z = 14;
export const FROZEN_LAKE_Y = -0.35;

export const WORLD_PLAYABLE_RADIUS = 92;
export const TERRAIN_EXTENT = 460;

const PLATEAU_PADS: PlateauPad[] = [
  // Spawn road plateau
  { x: 0, z: 42, radius: 9, targetY: 0.25, blendRadius: 10 },
  // Location 01: Identity Cabin
  { x: -24, z: 16, radius: 10, targetY: 0.55, blendRadius: 11 },
  // Location 02: Skill Workshop
  { x: -38, z: -16, radius: 10, targetY: 0.75, blendRadius: 11 },
  // Location 03: Experience Station
  { x: -12, z: -42, radius: 10, targetY: 0.9, blendRadius: 11 },
  // Location 04: Project Discovery Zone (wide exhibition plaza)
  { x: 28, z: -32, radius: 15, targetY: 0.7, blendRadius: 13 },
  // Location 05: Credentials Observatory
  { x: 42, z: 6, radius: 10.5, targetY: 1.25, blendRadius: 12 },
  // Location 06: Contact Summit
  { x: 18, z: 36, radius: 11, targetY: 1.45, blendRadius: 12 },
  // Location 07: Hobbies Lodge (scenic lakeside overlook)
  { x: -16, z: -5, radius: 10.5, targetY: 0.72, blendRadius: 10 },
  // Location 08: Case Study Pavilion (grand southwest ridge)
  { x: -26, z: 40, radius: 11.5, targetY: 1.05, blendRadius: 11 },
];

export function isInsideFrozenLake(x: number, z: number): boolean {
  const dx = (x - FROZEN_LAKE_CENTER.x) / FROZEN_LAKE_RADIUS_X;
  const dz = (z - FROZEN_LAKE_CENTER.z) / FROZEN_LAKE_RADIUS_Z;
  return dx * dx + dz * dz <= 1.06;
}

/**
 * Deterministic heightfield shared by terrain mesh, road ribbon, vehicle suspension,
 * trees, rocks, and destination buildings so nothing ever floats or sinks.
 */
export function groundHeightAt(x: number, z: number): number {
  const distFromOrigin = Math.hypot(x, z);

  // Multi-octave rolling alpine valley undulations & wind-carved snow ridges
  let h =
    Math.sin(x * 0.045) * Math.cos(z * 0.04) * 1.18 +
    Math.sin(x * 0.09 + 1.2) * Math.sin(z * 0.08 - 0.5) * 0.48 +
    Math.cos(x * 0.17 - z * 0.14) * 0.14 +
    0.3;

  // Outer mountain rim rises dramatically beyond playable basin
  if (distFromOrigin > 76) {
    const rimT = Math.min((distFromOrigin - 76) / 112, 1.42);
    const ridgeNoise =
      Math.abs(Math.sin(x * 0.032 + z * 0.021)) * 20 +
      Math.abs(Math.cos(x * 0.055 - z * 0.044)) * 11 +
      Math.abs(Math.sin(x * 0.09 - z * 0.07)) * 4;
    h += rimT * rimT * (24 + ridgeNoise);
  }

  // Carve frozen lake basin with soft raised shoreline snowbank rim
  const lakeDx = (x - FROZEN_LAKE_CENTER.x) / FROZEN_LAKE_RADIUS_X;
  const lakeDz = (z - FROZEN_LAKE_CENTER.z) / FROZEN_LAKE_RADIUS_Z;
  const lakeR2 = lakeDx * lakeDx + lakeDz * lakeDz;
  if (lakeR2 < 1.72) {
    const lakeFactor = Math.max(0, 1 - Math.max(0, lakeR2 - 0.72) / 1.0);
    const shoreBank = lakeR2 > 0.96 && lakeR2 < 1.38 ? Math.sin(((lakeR2 - 0.96) / 0.42) * Math.PI) * 0.34 : 0;
    const lakeTarget = lakeR2 < 1.0 ? FROZEN_LAKE_Y - 0.28 : FROZEN_LAKE_Y + 0.18 + shoreBank;
    h = THREE.MathUtils.lerp(h, lakeTarget, lakeFactor * 0.94);
  }

  // Flatten smooth pads for destinations and spawn
  for (let i = 0; i < PLATEAU_PADS.length; i++) {
    const pad = PLATEAU_PADS[i];
    const d = Math.hypot(x - pad.x, z - pad.z);
    if (d < pad.radius + pad.blendRadius) {
      if (d <= pad.radius) {
        h = pad.targetY;
      } else {
        const t = (d - pad.radius) / pad.blendRadius;
        const smooth = t * t * (3 - 2 * t);
        h = THREE.MathUtils.lerp(pad.targetY, h, smooth);
      }
    }
  }

  return h;
}

/**
 * Generates seamless procedural PBR maps (albedo, normal, roughness) for snow terrain.
 */
export function createSnowSurfaceTextures(): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const heightField = new Float32Array(size * size);

  cCtx.fillStyle = '#dde4ee';
  cCtx.fillRect(0, 0, size, size);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Seamless wind-swept snow ripples in heightfield
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const dune =
        Math.sin(u * 3 + Math.sin(v * 2) * 0.8) * 0.42 +
        Math.cos(v * 4 - u * 2) * 0.24 +
        (rand() - 0.5) * 0.22;
      heightField[y * size + x] = dune;
    }
  }

  for (let i = 0; i < 480; i++) {
    const rx = rand() * size;
    const ry = rand() * size;
    const w = 18 + rand() * 36;
    const h = 3 + rand() * 8;
    const shade = 216 + Math.floor(rand() * 32);
    cCtx.fillStyle = `rgba(${shade}, ${shade + 4}, ${Math.min(255, shade + 10)}, 0.16)`;
    cCtx.fillRect(rx, ry, w, h);
  }

  for (let i = 0; i < 1800; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const bright = rand() > 0.45 ? 248 : 200;
    cCtx.fillStyle = `rgba(${bright}, ${bright + 2}, 253, 0.24)`;
    cCtx.fillRect(px, py, 1.5, 1.5);
  }

  // Convert heightfield to tangent-space normal map + roughness map
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const strength = 2.6;
  for (let y = 0; y < size; y++) {
    const yPrev = (y - 1 + size) % size;
    const yNext = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xPrev = (x - 1 + size) % size;
      const xNext = (x + 1) % size;

      const hL = heightField[y * size + xPrev];
      const hR = heightField[y * size + xNext];
      const hU = heightField[yPrev * size + x];
      const hD = heightField[yNext * size + x];

      const dx = (hL - hR) * strength;
      const dy = (hU - hD) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;

      // Roughness: crisp packed snow (0.78..0.94) with slight frosted crest variation
      const hVal = heightField[y * size + x];
      const rough = Math.max(185, Math.min(242, Math.round(218 - hVal * 28)));
      rImg.data[idx] = rough;
      rImg.data[idx + 1] = rough;
      rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(32, 32);

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(32, 32);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(32, 32);

  return { map, normalMap, roughnessMap };
}

export function createFrozenIceTextures(): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;

  // Deep alpine lake ice gradient
  cCtx.fillStyle = '#132030';
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#282828'; // glossy wind-polished dark ice
  rCtx.fillRect(0, 0, size, size);

  nCtx.fillStyle = '#8080ff';
  nCtx.fillRect(0, 0, size, size);

  let seed = 7919;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Frost wind streaks (rougher, paler patches)
  for (let i = 0; i < 60; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 24 + rand() * 58;
    const h = 4 + rand() * 14;
    cCtx.fillStyle = `rgba(170, 198, 224, ${0.04 + rand() * 0.08})`;
    cCtx.fillRect(x, y, w, h);

    rCtx.fillStyle = `rgba(130, 130, 130, ${0.22 + rand() * 0.25})`;
    rCtx.fillRect(x, y, w, h);
  }

  // Sub-surface ice fractures & crack networks
  for (let i = 0; i < 48; i++) {
    const alpha = 0.09 + rand() * 0.16;
    const width = 0.7 + rand() * 1.15;
    cCtx.strokeStyle = `rgba(198, 222, 245, ${alpha})`;
    cCtx.lineWidth = width;
    nCtx.strokeStyle = `rgba(${100 + Math.floor(rand() * 56)}, ${100 + Math.floor(rand() * 56)}, 245, 0.45)`;
    nCtx.lineWidth = width * 1.3;

    cCtx.beginPath();
    nCtx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    cCtx.moveTo(x, y);
    nCtx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 68;
      y += (rand() - 0.5) * 68;
      cCtx.lineTo(x, y);
      nCtx.lineTo(x, y);
    }
    cCtx.stroke();
    nCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.5, 3.5);

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3.5, 3.5);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3.5, 3.5);

  return { map, normalMap, roughnessMap };
}

export function buildTerrain(
  scene: THREE.Scene,
  maxAnisotropy: number
): { dispose: () => void } {
  const segments = 160;
  const geom = new THREE.PlaneGeometry(TERRAIN_EXTENT, TERRAIN_EXTENT, segments, segments);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const snowColor = new THREE.Color('#eef2f7');
  const shadowSlopeColor = new THREE.Color('#778396');
  const rockPeakColor = new THREE.Color('#4a5464');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = groundHeightAt(x, z);
    pos.setY(i, y);

    // Estimate slope for natural alpine snow vs exposed basalt rock faces
    const hx = groundHeightAt(x + 2.5, z);
    const hz = groundHeightAt(x, z + 2.5);
    const slope = Math.hypot(hx - y, hz - y) / 2.5;

    if (y > 16 && slope > 0.52) {
      tmpColor.copy(snowColor).lerp(rockPeakColor, Math.min(0.82, (slope - 0.52) * 1.25));
    } else {
      tmpColor.copy(snowColor).lerp(shadowSlopeColor, Math.min(0.4, slope * 0.52));
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();

  const { map, normalMap, roughnessMap } = createSnowSurfaceTextures();
  map.anisotropy = maxAnisotropy;
  normalMap.anisotropy = maxAnisotropy;
  roughnessMap.anisotropy = maxAnisotropy;

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap,
    roughness: 0.92,
    metalness: 0.03,
  });

  const terrainMesh = new THREE.Mesh(geom, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // Frozen Lake surface with crack normals & frost roughness variation
  const lakeGeom = new THREE.CircleGeometry(1, 56);
  lakeGeom.rotateX(-Math.PI / 2);
  lakeGeom.scale(FROZEN_LAKE_RADIUS_X, 1, FROZEN_LAKE_RADIUS_Z);
  const iceTextures = createFrozenIceTextures();
  iceTextures.map.anisotropy = maxAnisotropy;
  iceTextures.normalMap.anisotropy = maxAnisotropy;
  iceTextures.roughnessMap.anisotropy = maxAnisotropy;

  const lakeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: iceTextures.map,
    normalMap: iceTextures.normalMap,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughnessMap: iceTextures.roughnessMap,
    roughness: 0.35,
    metalness: 0.14,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
    reflectivity: 0.9,
    envMapIntensity: 1.25,
  });
  const lakeMesh = new THREE.Mesh(lakeGeom, lakeMat);
  lakeMesh.position.set(FROZEN_LAKE_CENTER.x, FROZEN_LAKE_Y, FROZEN_LAKE_CENTER.z);
  lakeMesh.receiveShadow = true;
  scene.add(lakeMesh);

  return {
    dispose: () => {
      geom.dispose();
      terrainMat.dispose();
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
      lakeGeom.dispose();
      lakeMat.dispose();
      iceTextures.map.dispose();
      iceTextures.normalMap.dispose();
      iceTextures.roughnessMap.dispose();
    },
  };
}
