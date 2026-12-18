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
/** Normalized ellipse r^2 where terrain drops cleanly beneath FROZEN_LAKE_Y */
export const FROZEN_LAKE_ICE_R2 = 0.78;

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
  // Location 07: Hobbies Lodge (scenic lakeside overlook, clear of frozen ice rim)
  { x: -17.6, z: -5.2, radius: 6.4, targetY: 0.72, blendRadius: 4.2 },
  // Location 08: Case Study Pavilion (grand southwest ridge)
  { x: -26, z: 40, radius: 11.5, targetY: 1.05, blendRadius: 11 },
];

export function getFrozenLakeNormalizedRadiusSq(x: number, z: number): number {
  const dx = (x - FROZEN_LAKE_CENTER.x) / FROZEN_LAKE_RADIUS_X;
  const dz = (z - FROZEN_LAKE_CENTER.z) / FROZEN_LAKE_RADIUS_Z;
  return dx * dx + dz * dz;
}

export function isInsideFrozenLake(x: number, z: number): boolean {
  return getFrozenLakeNormalizedRadiusSq(x, z) <= 1.04;
}

/**
 * Deterministic heightfield shared by terrain mesh, road ribbon, vehicle suspension,
 * trees, rocks, and destination buildings so nothing ever floats or sinks.
 */
export function groundHeightAt(x: number, z: number): number {
  const distFromOrigin = Math.hypot(x, z);

  // Multi-octave rolling alpine valley undulations & wind-carved snowdrifts
  let h =
    Math.sin(x * 0.045) * Math.cos(z * 0.04) * 1.18 +
    Math.sin(x * 0.09 + 1.2) * Math.sin(z * 0.08 - 0.5) * 0.48 +
    Math.cos(x * 0.17 - z * 0.14) * 0.15 +
    Math.sin(x * 0.31 + z * 0.27) * 0.055 +
    0.3;

  // Sculpted jagged alpine mountain massif rising around the valley perimeter
  if (distFromOrigin > 74) {
    const rimT = Math.min((distFromOrigin - 74) / 108, 1.52);
    const angledA = Math.abs(Math.sin(x * 0.028 + z * 0.024));
    const angledB = Math.abs(Math.cos(x * 0.052 - z * 0.047));
    const ridgeSharp = 1 - Math.abs(Math.sin(x * 0.036 - z * 0.031));
    const couloir = Math.abs(Math.sin(x * 0.085 + z * 0.072)) * 5.2;
    const ridgeHeight =
      angledA * 22 +
      angledB * 12 +
      ridgeSharp * ridgeSharp * 14 +
      couloir;
    h += rimT * rimT * (24 + ridgeHeight);
  }

  // Flatten smooth pads for destinations and spawn first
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

  // Carve frozen lake basin AFTER pad flattening so exposed ice (r^2 <= FROZEN_LAKE_ICE_R2)
  // drops cleanly beneath FROZEN_LAKE_Y with zero coplanar terrain/water triangles while
  // snow shoreline rims (r^2 > FROZEN_LAKE_ICE_R2) rise cleanly above it across all 360 deg.
  const lakeR2 = getFrozenLakeNormalizedRadiusSq(x, z);
  if (lakeR2 < 1.38) {
    if (lakeR2 <= FROZEN_LAKE_ICE_R2) {
      const innerT = Math.max(0, Math.min(1, lakeR2 / FROZEN_LAKE_ICE_R2));
      const smoothIn = innerT * innerT * (3 - 2 * innerT);
      h = THREE.MathUtils.lerp(FROZEN_LAKE_Y - 0.76, FROZEN_LAKE_Y - 0.04, smoothIn);
    } else if (lakeR2 <= 0.94) {
      const rimT = (lakeR2 - FROZEN_LAKE_ICE_R2) / (0.94 - FROZEN_LAKE_ICE_R2);
      const smoothRim = rimT * rimT * (3 - 2 * rimT);
      const bankHeight = Math.max(h, FROZEN_LAKE_Y + 0.48);
      h = THREE.MathUtils.lerp(FROZEN_LAKE_Y + 0.02, bankHeight, smoothRim);
    } else {
      const bankHeight = Math.max(h, FROZEN_LAKE_Y + 0.48);
      const outerT = (lakeR2 - 0.94) / (1.38 - 0.94);
      const outerBlend = outerT * outerT * (3 - 2 * outerT);
      h = THREE.MathUtils.lerp(bankHeight, h, outerBlend);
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
        Math.sin(u * 3 + Math.sin(v * 2) * 0.8) * 0.45 +
        Math.cos(v * 4 - u * 2) * 0.26 +
        Math.sin(u * 7 + v * 5) * 0.1 +
        (rand() - 0.5) * 0.24;
      heightField[y * size + x] = dune;
    }
  }

  for (let i = 0; i < 620; i++) {
    const rx = rand() * size;
    const ry = rand() * size;
    const w = 16 + rand() * 42;
    const h = 3 + rand() * 9;
    const shade = 216 + Math.floor(rand() * 34);
    cCtx.fillStyle = `rgba(${shade}, ${shade + 4}, ${Math.min(255, shade + 10)}, 0.18)`;
    cCtx.fillRect(rx, ry, w, h);
  }

  for (let i = 0; i < 2400; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const bright = rand() > 0.42 ? 250 : 196;
    cCtx.fillStyle = `rgba(${bright}, ${bright + 2}, 254, 0.28)`;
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

  const strength = 3.1;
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

      // Roughness: crisp packed snow (0.72..0.94) with ice-crust glints
      const hVal = heightField[y * size + x];
      const rough = Math.max(180, Math.min(244, Math.round(216 - hVal * 32)));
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
  map.repeat.set(34, 34);

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(34, 34);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(34, 34);

  return { map, normalMap, roughnessMap };
}

export function createFrozenIceTextures(): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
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

  // Seamless deep glacial teal-slate base
  cCtx.fillStyle = '#142436';
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#242424'; // high-gloss wind-polished glacial ice
  rCtx.fillRect(0, 0, size, size);

  nCtx.fillStyle = '#8080ff';
  nCtx.fillRect(0, 0, size, size);

  let seed = 7919;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Subtle frost wind drifts & air-bubble clouds (seamless modulo wrap)
  for (let i = 0; i < 140; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 28 + rand() * 76;
    const h = 4 + rand() * 16;
    cCtx.fillStyle = `rgba(176, 206, 232, ${0.035 + rand() * 0.06})`;
    cCtx.fillRect(x, y, w, h);

    rCtx.fillStyle = `rgba(128, 128, 128, ${0.18 + rand() * 0.24})`;
    rCtx.fillRect(x, y, w, h);
  }

  // Delicate hairline subsurface ice fractures
  for (let i = 0; i < 90; i++) {
    const alpha = 0.05 + rand() * 0.09;
    const width = 0.5 + rand() * 0.7;
    cCtx.strokeStyle = `rgba(210, 232, 250, ${alpha})`;
    cCtx.lineWidth = width;
    nCtx.strokeStyle = `rgba(${112 + Math.floor(rand() * 32)}, ${112 + Math.floor(rand() * 32)}, 250, 0.36)`;
    nCtx.lineWidth = width * 1.2;

    cCtx.beginPath();
    nCtx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    cCtx.moveTo(x, y);
    nCtx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (rand() - 0.5) * 44;
      y += (rand() - 0.5) * 44;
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
  map.repeat.set(6, 6);

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(6, 6);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 6);

  return { map, normalMap, roughnessMap };
}

export function buildTerrain(
  scene: THREE.Scene,
  maxAnisotropy: number
): { dispose: () => void } {
  const segments = 224;
  const geom = new THREE.PlaneGeometry(TERRAIN_EXTENT, TERRAIN_EXTENT, segments, segments);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const snowColor = new THREE.Color('#f1f5fa');
  const shadowSlopeColor = new THREE.Color('#8c9cb3');
  const rockPeakColor = new THREE.Color('#4d5766');
  const graniteDark = new THREE.Color('#39414d');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = groundHeightAt(x, z);
    pos.setY(i, y);

    // Estimate slope for natural alpine snow vs exposed basalt/granite mountain cliff faces
    const hx = groundHeightAt(x + 2.2, z);
    const hz = groundHeightAt(x, z + 2.2);
    const slope = Math.hypot(hx - y, hz - y) / 2.2;
    const altNoise = Math.sin(x * 0.08 + z * 0.06) * 0.5 + 0.5;

    if (y > 12 && slope > 0.44) {
      const rockMix = Math.min(0.9, (slope - 0.44) * 1.4);
      tmpColor.copy(rockPeakColor).lerp(graniteDark, altNoise * 0.45);
      tmpColor.lerp(snowColor, 1 - rockMix);
    } else if (y > 3.5 && slope > 0.28) {
      tmpColor.copy(snowColor).lerp(shadowSlopeColor, Math.min(0.55, slope * 0.72));
    } else {
      tmpColor.copy(snowColor).lerp(shadowSlopeColor, Math.min(0.32, slope * 0.48));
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
    normalScale: new THREE.Vector2(0.62, 0.62),
    roughnessMap,
    roughness: 0.88,
    metalness: 0.03,
  });

  const terrainMesh = new THREE.Mesh(geom, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // Frozen Lake surface tucked cleanly inside snow shoreline (r = 0.88 -> r^2 = 0.7744 < 0.78)
  // so visible exposed glacial ice never extends beyond the physical ICE surface classification
  const lakeGeom = new THREE.CircleGeometry(1, 72);
  lakeGeom.rotateX(-Math.PI / 2);
  lakeGeom.scale(FROZEN_LAKE_RADIUS_X * 0.88, 1, FROZEN_LAKE_RADIUS_Z * 0.88);
  const iceTextures = createFrozenIceTextures();
  iceTextures.map.anisotropy = maxAnisotropy;
  iceTextures.normalMap.anisotropy = maxAnisotropy;
  iceTextures.roughnessMap.anisotropy = maxAnisotropy;

  const lakeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: iceTextures.map,
    normalMap: iceTextures.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: iceTextures.roughnessMap,
    roughness: 0.32,
    metalness: 0.12,
    clearcoat: 0.94,
    clearcoatRoughness: 0.08,
    reflectivity: 0.92,
    envMapIntensity: 1.35,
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
