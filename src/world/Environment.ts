import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { groundHeightAt, isInsideFrozenLake, WORLD_PLAYABLE_RADIUS } from './Terrain';
import type { ObstacleCircle } from './VehiclePhysics';
import type { RoadSystem } from './Roads';
import { WORLD_DESTINATIONS } from '../data/portfolioData';
import type { GraphicsQuality } from './SnowParticles';

export type AtmospherePreset = 'moonlit' | 'daylight' | 'overcast';

export interface EnvironmentSystem {
  obstacles: ObstacleCircle[];
  getHeadlightScale: () => number;
  update: (elapsed: number, vehicleX: number, vehicleZ: number) => void;
  setQuality: (quality: GraphicsQuality, isSoftwareGl: boolean) => void;
  setAtmosphere: (preset: AtmospherePreset) => void;
  dispose: () => void;
}

interface AtmosphereConfig {
  fogColor: number;
  fogDensity: number;
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  groundBounce: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  keyOffset: [number, number, number];
  rimColor: number;
  rimIntensity: number;
  celestialVisible: boolean;
  starsOpacity: number;
  exposure: number;
  headlightScale: number;
}

const ATMOSPHERE_PRESETS: Record<AtmospherePreset, AtmosphereConfig> = {
  moonlit: {
    fogColor: 0x0e1522,
    fogDensity: 0.0076,
    skyTop: 0x050810,
    skyMid: 0x0e1729,
    skyHorizon: 0x17243a,
    groundBounce: 0x1f293b,
    hemiSky: 0x95b6ea,
    hemiGround: 0x222d3e,
    hemiIntensity: 0.96,
    keyColor: 0xfff4e2,
    keyIntensity: 1.55,
    keyOffset: [-42, 68, -56],
    rimColor: 0x5880df,
    rimIntensity: 0.62,
    celestialVisible: true,
    starsOpacity: 0.76,
    exposure: 1.12,
    headlightScale: 1.0,
  },
  daylight: {
    fogColor: 0xc2d5e9,
    fogDensity: 0.0044,
    skyTop: 0x5c88bd,
    skyMid: 0x8fb3db,
    skyHorizon: 0xc2d5e9,
    groundBounce: 0xdde7f3,
    hemiSky: 0xdcebff,
    hemiGround: 0x9eb2c7,
    hemiIntensity: 1.44,
    keyColor: 0xfff5e4,
    keyIntensity: 2.28,
    keyOffset: [58, 76, -42],
    rimColor: 0xa2c4ee,
    rimIntensity: 0.68,
    celestialVisible: false,
    starsOpacity: 0,
    exposure: 1.04,
    headlightScale: 0.14,
  },
  overcast: {
    fogColor: 0x566477,
    fogDensity: 0.0095,
    skyTop: 0x333d4d,
    skyMid: 0x485568,
    skyHorizon: 0x5d6c80,
    groundBounce: 0x7b889a,
    hemiSky: 0xb6c4d8,
    hemiGround: 0x566274,
    hemiIntensity: 1.24,
    keyColor: 0xe4ebf6,
    keyIntensity: 1.15,
    keyOffset: [-25, 82, 20],
    rimColor: 0x8497b2,
    rimIntensity: 0.52,
    celestialVisible: false,
    starsOpacity: 0,
    exposure: 1.05,
    headlightScale: 0.58,
  },
};

function createBarkTextures(): { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture } {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#33251d';
  ctx.fillRect(0, 0, size, size);

  const n = document.createElement('canvas');
  n.width = size;
  n.height = size;
  const nCtx = n.getContext('2d')!;
  nCtx.fillStyle = '#8080ff';
  nCtx.fillRect(0, 0, size, size);

  let s = 1717;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 300; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 2 + rand() * 5;
    const h = 14 + rand() * 36;
    const shade = 28 + Math.floor(rand() * 32);
    ctx.fillStyle = `rgb(${shade + 16}, ${shade + 6}, ${shade})`;
    ctx.fillRect(x, y, w, h);
    nCtx.fillStyle = `rgb(${94 + Math.floor(rand() * 68)}, 128, 255)`;
    nCtx.fillRect(x, y, w, h);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  const normalMap = new THREE.CanvasTexture(n);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  return { map, normalMap };
}

/**
 * Generates an alpha-cutout high-detail pine needle bough texture + normal map
 * with snow-frosted needle tips so conifer crowns silhouette organically instead
 * of reading as bare low-poly solid cones.
 */
function createPineNeedleBoughTextures(): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const n = document.createElement('canvas');
  n.width = size;
  n.height = size;
  const nCtx = n.getContext('2d')!;
  nCtx.fillStyle = '#8080ff';
  nCtx.fillRect(0, 0, size, size);

  let s = 5501;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  const drawSubBranch = (
    x0: number,
    y0: number,
    angle: number,
    len: number,
    needleScale: number
  ) => {
    const x1 = x0 + Math.cos(angle) * len;
    const y1 = y0 + Math.sin(angle) * len;

    ctx.strokeStyle = '#3c2c22';
    ctx.lineWidth = Math.max(1.5, 4 * needleScale);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    const steps = Math.floor(len * 0.65);
    for (let i = 2; i < steps; i++) {
      const t = i / steps;
      const bx = x0 + (x1 - x0) * t;
      const by = y0 + (y1 - y0) * t;
      const nLen = (10 + (1 - t * 0.5) * 14 * rand()) * needleScale;

      for (const side of [-1, 1]) {
        const na = angle + side * (0.58 + rand() * 0.34);
        const nx = bx + Math.cos(na) * nLen;
        const ny = by + Math.sin(na) * nLen;

        const gShift = Math.floor(rand() * 24);
        const isFrosted = rand() > 0.72 && t > 0.35;
        ctx.strokeStyle = isFrosted
          ? `rgba(${210 + Math.floor(rand() * 35)}, ${220 + Math.floor(rand() * 30)}, 236, 0.96)`
          : `rgba(${56 + gShift}, ${98 + gShift}, ${76 + Math.floor(gShift * 0.6)}, 0.98)`;
        ctx.lineWidth = 2.0 + rand() * 1.4;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        nCtx.strokeStyle = `rgb(${112 + side * 26}, ${118 + Math.floor(rand() * 24)}, 250)`;
        nCtx.lineWidth = 2.4;
        nCtx.beginPath();
        nCtx.moveTo(bx, by);
        nCtx.lineTo(nx, ny);
        nCtx.stroke();
      }
    }
  };

  // Central upward conifer frond + radiating side bough plumes (bottom anchor = u:0.5, v:0)
  drawSubBranch(128, 250, -Math.PI / 2, 232, 1.05);
  drawSubBranch(128, 212, -Math.PI / 2 - 0.54, 152, 0.95);
  drawSubBranch(128, 212, -Math.PI / 2 + 0.54, 152, 0.95);
  drawSubBranch(128, 165, -Math.PI / 2 - 0.68, 134, 0.88);
  drawSubBranch(128, 165, -Math.PI / 2 + 0.68, 134, 0.88);
  drawSubBranch(128, 118, -Math.PI / 2 - 0.58, 96, 0.78);
  drawSubBranch(128, 118, -Math.PI / 2 + 0.58, 96, 0.78);
  drawSubBranch(128, 72, -Math.PI / 2 - 0.45, 58, 0.65);
  drawSubBranch(128, 72, -Math.PI / 2 + 0.45, 58, 0.65);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = new THREE.CanvasTexture(n);
  return { map, normalMap };
}

function createGraniteTextures(): { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture } {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#56606e';
  ctx.fillRect(0, 0, size, size);

  const n = document.createElement('canvas');
  n.width = size;
  n.height = size;
  const nCtx = n.getContext('2d')!;
  nCtx.fillStyle = '#8080ff';
  nCtx.fillRect(0, 0, size, size);

  let s = 4421;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 720; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 9;
    const v = 64 + Math.floor(rand() * 58);
    ctx.fillStyle = `rgba(${v}, ${v + 5}, ${v + 12}, 0.38)`;
    ctx.fillRect(x, y, r, r * 0.7);
    nCtx.fillStyle = `rgba(${86 + Math.floor(rand() * 84)}, ${86 + Math.floor(rand() * 84)}, 250, 0.46)`;
    nCtx.fillRect(x, y, r, r * 0.7);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  const normalMap = new THREE.CanvasTexture(n);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  return { map, normalMap };
}

function createMoonTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = w;
  bCanvas.height = h;
  const bCtx = bCanvas.getContext('2d')!;

  ctx.fillStyle = '#dddcd6';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  let s = 9182;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Large lunar basalt maria basins
  for (let i = 0; i < 18; i++) {
    const mx = rand() * w;
    const my = 28 + rand() * (h - 56);
    const rx = 24 + rand() * 58;
    const ry = 18 + rand() * 38;
    ctx.fillStyle = `rgba(116, 122, 134, ${0.14 + rand() * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(mx, my, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = `rgba(96, 96, 96, 0.25)`;
    bCtx.beginPath();
    bCtx.ellipse(mx, my, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Impact craters with bright ejecta rims and depressed bowls
  for (let i = 0; i < 95; i++) {
    const cx = rand() * w;
    const cy = 12 + rand() * (h - 24);
    const rad = 3 + rand() * 14;
    ctx.strokeStyle = `rgba(245, 244, 240, ${0.22 + rand() * 0.2})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(140, 144, 152, ${0.16 + rand() * 0.18})`;
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.78, 0, Math.PI * 2);
    ctx.fill();

    bCtx.strokeStyle = 'rgba(220, 220, 220, 0.55)';
    bCtx.lineWidth = 1.8;
    bCtx.beginPath();
    bCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    bCtx.stroke();

    bCtx.fillStyle = 'rgba(54, 54, 54, 0.5)';
    bCtx.beginPath();
    bCtx.arc(cx, cy, rad * 0.75, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function createMoonHaloTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 64);
  grad.addColorStop(0, 'rgba(225, 234, 252, 0.36)');
  grad.addColorStop(0.45, 'rgba(130, 168, 230, 0.12)');
  grad.addColorStop(1, 'rgba(100, 140, 210, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

/**
 * Builds a multi-branched radial foliage whorl by merging radiating downward-pitched
 * textured branch fronds around the trunk so every tree species has realistic serrated
 * needles instead of solid cone silhouettes.
 */
function buildBranchWhorlGeometry(
  whorls: { y: number; radius: number; pitch: number; frondCount: number; seed: number }[]
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const w of whorls) {
    for (let i = 0; i < w.frondCount; i++) {
      const azim = (i / w.frondCount) * Math.PI * 2 + w.seed + (i % 2) * 0.18;
      const len = w.radius * (0.86 + ((i * 7 + Math.round(w.seed * 10)) % 5) * 0.06);
      const width = len * 0.82;

      // Primary vertical-tilted needle plume + horizontal splayed frond
      for (const roll of [0.24, -0.24]) {
        const g = new THREE.PlaneGeometry(width, len);
        // Bottom edge at y=0 extends upward to y=len so pivot stays strictly at trunk center
        g.translate(0, len * 0.5, 0);
        g.rotateX(Math.PI * 0.5 + w.pitch);
        g.rotateZ(roll);
        g.rotateY(azim);
        g.translate(0, w.y, 0);
        parts.push(g);
      }
    }
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/**
 * Sculpts snow-laden branch pillows draped across conifer upper tiers.
 */
function buildSnowBoughClusterGeometry(
  clusters: { y: number; radius: number; height: number; spokes: number; seed: number }[]
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const cl of clusters) {
    const geom = new THREE.ConeGeometry(cl.radius, cl.height, cl.spokes * 2, 3);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      if (r > 0.04) {
        const angle = Math.atan2(z, x);
        const hFrac = (y + cl.height * 0.5) / cl.height;
        const primaryLobe = 0.62 + 0.38 * Math.cos(angle * cl.spokes + cl.seed);
        const microJitter = 0.9 + 0.14 * Math.sin(angle * (cl.spokes * 2 + 1) - cl.seed * 1.7);
        const lobe = primaryLobe * microJitter;
        const droop = (1 - hFrac) * (-0.24 - 0.12 * primaryLobe);
        pos.setXYZ(i, x * lobe, y + cl.y + droop, z * lobe);
      } else {
        pos.setY(i, y + cl.y);
      }
    }
    geom.computeVertexNormals();
    parts.push(geom);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

function buildSculptedGraniteGeometry(seedVal: number): THREE.BufferGeometry {
  const geom = new THREE.DodecahedronGeometry(1.18, 2);
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const rockDark = new THREE.Color(0x4c5666);
  const rockMid = new THREE.Color(0x697485);
  const snowTint = new THREE.Color(0xe6edf6);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const ridge = Math.abs(Math.sin(x * 2.5 + seedVal) * Math.cos(z * 2.3 - seedVal));
    const shelf = Math.sin(y * 3.4 + x * 1.8 - seedVal) * 0.16;
    const frac = 0.86 + ridge * 0.34 + shelf;
    x *= frac;
    y *= frac * (y < 0 ? 0.52 : 0.94);
    z *= frac;
    pos.setXYZ(i, x, y, z);

    const snowFactor = y > 0.22 ? Math.min(1, (y - 0.22) * 1.45) : 0;
    tmp.copy(rockDark).lerp(rockMid, ridge);
    tmp.lerp(snowTint, snowFactor * 0.88);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  return geom;
}

function createOutdoorAlpineEnvTexture(
  renderer: THREE.WebGLRenderer,
  cfg: AtmosphereConfig
): THREE.Texture {
  const envScene = new THREE.Scene();
  const domeGeom = new THREE.SphereGeometry(20, 24, 16);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color(cfg.skyTop) },
      horizonColor: { value: new THREE.Color(cfg.skyHorizon) },
      groundColor: { value: new THREE.Color(cfg.groundBounce) },
      sunColor: { value: new THREE.Color(cfg.keyColor) },
      sunDir: { value: new THREE.Vector3(...cfg.keyOffset).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 groundColor;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 sky = mix(horizonColor, topColor, smoothstep(0.0, 0.72, max(d.y, 0.0)));
        vec3 col = d.y >= 0.0
          ? sky
          : mix(horizonColor, groundColor, smoothstep(0.0, 0.45, -d.y));
        float sunGlow = pow(max(dot(d, sunDir), 0.0), 18.0);
        col += sunColor * sunGlow * 0.65;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(domeGeom, domeMat);
  envScene.add(dome);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  domeGeom.dispose();
  domeMat.dispose();
  return rt.texture;
}

export function buildEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  roads: RoadSystem,
  isSoftwareGl: boolean,
  initialQuality: GraphicsQuality,
  initialAtmosphere: AtmospherePreset = 'moonlit'
): EnvironmentSystem {
  const disposables: { dispose: () => void }[] = [];
  const windTimeUniform = { value: 0 };

  // 1. Sky Dome & Horizon-Matched Atmospheric Fog
  const fogColor = new THREE.Color(ATMOSPHERE_PRESETS[initialAtmosphere].fogColor);
  scene.background = fogColor;
  const sceneFog = new THREE.FogExp2(
    ATMOSPHERE_PRESETS[initialAtmosphere].fogColor,
    ATMOSPHERE_PRESETS[initialAtmosphere].fogDensity
  );
  scene.fog = sceneFog;

  const skyGeom = new THREE.SphereGeometry(340, 28, 18);
  disposables.push(skyGeom);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(ATMOSPHERE_PRESETS[initialAtmosphere].skyTop) },
      midColor: { value: new THREE.Color(ATMOSPHERE_PRESETS[initialAtmosphere].skyMid) },
      horizonColor: { value: new THREE.Color(ATMOSPHERE_PRESETS[initialAtmosphere].skyHorizon) },
      sunColor: { value: new THREE.Color(ATMOSPHERE_PRESETS[initialAtmosphere].keyColor) },
      sunDir: { value: new THREE.Vector3(...ATMOSPHERE_PRESETS[initialAtmosphere].keyOffset).normalize() },
      sunGlowStrength: { value: initialAtmosphere === 'daylight' ? 0.35 : 0.06 },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      uniform float sunGlowStrength;
      varying vec3 vWorldPosition;
      void main() {
        vec3 d = normalize(vWorldPosition);
        float h = d.y;
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, max(h, 0.0)));
        col = mix(col, topColor, smoothstep(0.28, 0.85, max(h, 0.0)));
        float sunHalo = pow(max(dot(d, sunDir), 0.0), 16.0);
        col += sunColor * sunHalo * sunGlowStrength;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  disposables.push(skyMat);
  const skyDome = new THREE.Mesh(skyGeom, skyMat);
  scene.add(skyDome);

  // Shaded 3D Cratered Spherical Moon + Terminator Shading + Subtle Halo
  const moonTextures = createMoonTextures();
  const haloTex = createMoonHaloTexture();
  disposables.push(moonTextures.map, moonTextures.bumpMap, haloTex);

  const moonGeom = new THREE.SphereGeometry(9.6, 36, 28);
  const moonMat = new THREE.MeshStandardMaterial({
    map: moonTextures.map,
    bumpMap: moonTextures.bumpMap,
    bumpScale: 0.36,
    color: 0xf4f2eb,
    roughness: 0.94,
    metalness: 0.0,
    emissive: 0x161f30, // Subtle earthshine in shadowed lunar terminator
    emissiveIntensity: 0.34,
    fog: false,
  });
  const moonMesh = new THREE.Mesh(moonGeom, moonMat);
  moonMesh.position.set(-76, 108, -198);
  moonMesh.rotation.y = 0.7;

  const haloGeom = new THREE.PlaneGeometry(36, 36);
  const haloMat = new THREE.MeshBasicMaterial({
    map: haloTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const moonHalo = new THREE.Mesh(haloGeom, haloMat);
  moonHalo.position.set(-76.4, 108.4, -200);
  moonHalo.lookAt(0, 0, 0);
  disposables.push(moonGeom, moonMat, haloGeom, haloMat);
  scene.add(moonHalo, moonMesh);

  // Starfield
  const starCount = 460;
  const starPositions = new Float32Array(starCount * 3);
  let seed = 2026;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = rand() * Math.PI * 0.42;
    const r = 270;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi) + 12;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeom = new THREE.BufferGeometry();
  starGeom.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe6ecf8,
    size: 0.78,
    sizeAttenuation: false,
    fog: false,
    transparent: true,
    opacity: 0.76,
  });
  disposables.push(starGeom, starMat);
  const starField = new THREE.Points(starGeom, starMat);
  scene.add(starField);

  // 2. Outdoor Alpine IBL Environment + Warm/Cool Lighting Rig
  const envTexByPreset: Partial<Record<AtmospherePreset, THREE.Texture>> = {};
  const ensureOutdoorEnv = (preset: AtmospherePreset) => {
    let tex = envTexByPreset[preset];
    if (!tex) {
      tex = createOutdoorAlpineEnvTexture(renderer, ATMOSPHERE_PRESETS[preset]);
      envTexByPreset[preset] = tex;
      disposables.push(tex);
    }
    scene.environment = tex;
  };
  ensureOutdoorEnv(initialAtmosphere);

  const hemiLight = new THREE.HemisphereLight(0x95b6ea, 0x222d3e, 0.96);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4e2, 1.55);
  keyLight.position.set(-42, 68, -56);
  keyLight.castShadow = !isSoftwareGl && initialQuality !== 'low';
  const shadowDim = initialQuality === 'high' ? 1536 : 1024;
  keyLight.shadow.mapSize.set(shadowDim, shadowDim);
  keyLight.shadow.camera.near = 10;
  keyLight.shadow.camera.far = 220;
  const d = 66;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight(0x5880df, 0.62);
  rimLight.position.set(60, 28, 55);
  scene.add(rimLight);

  let currentKeyOffset: [number, number, number] = ATMOSPHERE_PRESETS[initialAtmosphere].keyOffset;
  let currentHeadlightScale = ATMOSPHERE_PRESETS[initialAtmosphere].headlightScale;

  const setAtmosphere = (preset: AtmospherePreset) => {
    const cfg = ATMOSPHERE_PRESETS[preset];
    fogColor.setHex(cfg.fogColor);
    sceneFog.color.setHex(cfg.fogColor);
    sceneFog.density = cfg.fogDensity;

    (skyMat.uniforms.topColor.value as THREE.Color).setHex(cfg.skyTop);
    (skyMat.uniforms.midColor.value as THREE.Color).setHex(cfg.skyMid);
    (skyMat.uniforms.horizonColor.value as THREE.Color).setHex(cfg.skyHorizon);
    (skyMat.uniforms.sunColor.value as THREE.Color).setHex(cfg.keyColor);
    (skyMat.uniforms.sunDir.value as THREE.Vector3).set(...cfg.keyOffset).normalize();
    skyMat.uniforms.sunGlowStrength.value = preset === 'daylight' ? 0.38 : 0.06;

    hemiLight.color.setHex(cfg.hemiSky);
    hemiLight.groundColor.setHex(cfg.hemiGround);
    hemiLight.intensity = cfg.hemiIntensity;

    keyLight.color.setHex(cfg.keyColor);
    keyLight.intensity = cfg.keyIntensity;
    currentKeyOffset = cfg.keyOffset;

    rimLight.color.setHex(cfg.rimColor);
    rimLight.intensity = cfg.rimIntensity;

    moonMesh.visible = cfg.celestialVisible;
    moonHalo.visible = cfg.celestialVisible;
    starField.visible = cfg.celestialVisible;
    starMat.opacity = cfg.starsOpacity;
    renderer.toneMappingExposure = cfg.exposure;
    currentHeadlightScale = cfg.headlightScale;
    ensureOutdoorEnv(preset);
  };
  setAtmosphere(initialAtmosphere);

  // 3. Three Distinct Conifer Tree Species with Textured Pine-Needle Fronds & Trunk-Anchored Wind Sway
  const barkTex = createBarkTextures();
  const needleTex = createPineNeedleBoughTextures();
  disposables.push(barkTex.map, barkTex.normalMap, needleTex.map, needleTex.normalMap);

  const attachWindSway = (mat: THREE.Material) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windTimeUniform;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nuniform float uWindTime;`)
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float swayMask = smoothstep(0.6, 5.2, position.y);
          #ifdef USE_INSTANCING
            vec3 instOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
            float windPhase = instOrigin.x * 0.17 + instOrigin.z * 0.13;
          #else
            float windPhase = 0.0;
          #endif
          transformed.x += sin(uWindTime * 1.15 + windPhase) * swayMask * swayMask * 0.34;
          transformed.z += cos(uWindTime * 0.92 + windPhase * 1.3) * swayMask * swayMask * 0.2;`
        );
    };
  };

  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkTex.map,
    normalMap: barkTex.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    color: 0xffffff,
    roughness: 0.94,
  });
  attachWindSway(trunkMat);

  const needleMat = new THREE.MeshStandardMaterial({
    map: needleTex.map,
    normalMap: needleTex.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    color: 0xffffff,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.84,
    metalness: 0.02,
  });
  attachWindSway(needleMat);

  const snowCapMat = new THREE.MeshStandardMaterial({
    color: 0xeef3fa,
    roughness: 0.82,
    metalness: 0.02,
  });
  attachWindSway(snowCapMat);

  disposables.push(trunkMat, needleMat, snowCapMat);

  interface TreeArchetype {
    trunk: THREE.BufferGeometry;
    foliage: THREE.BufferGeometry;
    snowCaps: THREE.BufferGeometry;
    maxCount: number;
    baseColor: THREE.Color;
    placed: number;
  }

  // Species 1: Subalpine Spruce (Tall spire crown, 5 dense downward-swept needle whorls)
  const spruceTrunk = new THREE.CylinderGeometry(0.11, 0.32, 6.4, 8);
  spruceTrunk.translate(0, 3.2, 0);
  const spruceFoliage = buildBranchWhorlGeometry([
    { y: 1.9, radius: 2.35, pitch: 0.34, frondCount: 7, seed: 0.2 },
    { y: 3.1, radius: 1.98, pitch: 0.3, frondCount: 7, seed: 0.9 },
    { y: 4.3, radius: 1.56, pitch: 0.26, frondCount: 6, seed: 1.7 },
    { y: 5.4, radius: 1.12, pitch: 0.22, frondCount: 5, seed: 2.4 },
    { y: 6.3, radius: 0.72, pitch: 0.16, frondCount: 4, seed: 3.1 },
  ]);
  const spruceSnowCaps = buildSnowBoughClusterGeometry([
    { y: 3.45, radius: 1.58, height: 0.9, spokes: 9, seed: 0.9 },
    { y: 4.65, radius: 1.24, height: 0.82, spokes: 8, seed: 1.7 },
    { y: 5.85, radius: 0.85, height: 1.0, spokes: 8, seed: 2.4 },
  ]);

  // Species 2: Broad Alpine Cedar (Wide horizontal tiered lacy fronds & snow shelves)
  const cedarTrunk = new THREE.CylinderGeometry(0.18, 0.4, 5.1, 8);
  cedarTrunk.translate(0, 2.55, 0);
  const cedarFoliage = buildBranchWhorlGeometry([
    { y: 1.7, radius: 2.68, pitch: 0.14, frondCount: 8, seed: 0.4 },
    { y: 2.85, radius: 2.24, pitch: 0.16, frondCount: 7, seed: 1.3 },
    { y: 3.95, radius: 1.68, pitch: 0.18, frondCount: 6, seed: 2.2 },
    { y: 4.85, radius: 1.04, pitch: 0.14, frondCount: 5, seed: 3.0 },
  ]);
  const cedarSnowCaps = buildSnowBoughClusterGeometry([
    { y: 2.15, radius: 2.02, height: 0.72, spokes: 10, seed: 0.4 },
    { y: 3.25, radius: 1.68, height: 0.7, spokes: 9, seed: 1.3 },
    { y: 4.45, radius: 1.15, height: 0.82, spokes: 8, seed: 2.2 },
  ]);

  // Species 3: Windswept Ridge Pine (High bare lower bark trunk + tufted upper boughs)
  const ridgeTrunk = new THREE.CylinderGeometry(0.12, 0.28, 6.2, 7);
  ridgeTrunk.translate(0, 3.1, 0);
  const ridgeFoliage = buildBranchWhorlGeometry([
    { y: 2.95, radius: 1.72, pitch: 0.24, frondCount: 6, seed: 0.6 },
    { y: 4.2, radius: 1.44, pitch: 0.22, frondCount: 6, seed: 1.9 },
    { y: 5.35, radius: 1.08, pitch: 0.18, frondCount: 5, seed: 2.8 },
    { y: 6.1, radius: 0.68, pitch: 0.12, frondCount: 4, seed: 3.6 },
  ]);
  const ridgeSnowCaps = buildSnowBoughClusterGeometry([
    { y: 4.55, radius: 1.06, height: 0.76, spokes: 8, seed: 1.9 },
    { y: 5.75, radius: 0.76, height: 0.92, spokes: 7, seed: 2.8 },
  ]);

  const archetypes: TreeArchetype[] = [
    {
      trunk: spruceTrunk,
      foliage: spruceFoliage,
      snowCaps: spruceSnowCaps,
      maxCount: 150,
      baseColor: new THREE.Color(0x9abca6),
      placed: 0,
    },
    {
      trunk: cedarTrunk,
      foliage: cedarFoliage,
      snowCaps: cedarSnowCaps,
      maxCount: 115,
      baseColor: new THREE.Color(0xa6c4ae),
      placed: 0,
    },
    {
      trunk: ridgeTrunk,
      foliage: ridgeFoliage,
      snowCaps: ridgeSnowCaps,
      maxCount: 110,
      baseColor: new THREE.Color(0x8faea0),
      placed: 0,
    },
  ];

  for (const arch of archetypes) {
    disposables.push(arch.trunk, arch.foliage, arch.snowCaps);
  }

  const enableCastShadow = !isSoftwareGl && initialQuality !== 'low';
  const archMeshes = archetypes.map((arch) => {
    const trunkInst = new THREE.InstancedMesh(arch.trunk, trunkMat, arch.maxCount);
    trunkInst.castShadow = enableCastShadow;
    trunkInst.receiveShadow = true;

    const foliageInst = new THREE.InstancedMesh(arch.foliage, needleMat, arch.maxCount);
    foliageInst.castShadow = enableCastShadow;
    foliageInst.receiveShadow = true;

    const capInst = new THREE.InstancedMesh(arch.snowCaps, snowCapMat, arch.maxCount);
    capInst.castShadow = enableCastShadow;
    capInst.receiveShadow = true;

    scene.add(trunkInst, foliageInst, capInst);
    return { arch, trunkInst, foliageInst, capInst };
  });

  const obstacles: ObstacleCircle[] = [];
  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();

  const totalTargetTrees = 345;
  let totalPlaced = 0;
  let attempts = 0;
  while (totalPlaced < totalTargetTrees && attempts < 3000) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    const radius = 15 + rand() * (WORLD_PLAYABLE_RADIUS + 46);
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;

    if (isInsideFrozenLake(tx, tz)) continue;
    if (roads.isNearRoad(tx, tz, 6.8)) continue;

    let nearDest = false;
    for (const dest of WORLD_DESTINATIONS) {
      if (Math.hypot(tx - dest.x, tz - dest.z) < dest.triggerRadius + 5.2) {
        nearDest = true;
        break;
      }
    }
    if (nearDest) continue;
    if (Math.hypot(tx - 0, tz - 42) < 11) continue;

    const pickIdx = Math.floor(rand() * archMeshes.length);
    const group = archMeshes[pickIdx];
    if (group.arch.placed >= group.arch.maxCount) continue;

    const ty = groundHeightAt(tx, tz);
    const sc = 0.8 + rand() * 0.56;
    const heightStretch = 0.88 + rand() * 0.32;
    dummy.position.set(tx, ty - 0.14, tz);
    dummy.rotation.set((rand() - 0.5) * 0.05, rand() * Math.PI * 2, (rand() - 0.5) * 0.05);
    dummy.scale.set(sc, sc * heightStretch, sc);
    dummy.updateMatrix();

    const idx = group.arch.placed;
    group.trunkInst.setMatrixAt(idx, dummy.matrix);
    tintColor.copy(group.arch.baseColor).offsetHSL((rand() - 0.5) * 0.04, 0, (rand() - 0.5) * 0.1);
    group.foliageInst.setMatrixAt(idx, dummy.matrix);
    group.foliageInst.setColorAt(idx, tintColor);
    group.capInst.setMatrixAt(idx, dummy.matrix);

    if (radius < WORLD_PLAYABLE_RADIUS) {
      obstacles.push({ x: tx, z: tz, radius: 0.92 * sc });
    }
    group.arch.placed++;
    totalPlaced++;
  }

  for (const g of archMeshes) {
    g.trunkInst.count = g.arch.placed;
    g.trunkInst.instanceMatrix.needsUpdate = true;
    g.trunkInst.computeBoundingSphere();

    g.foliageInst.count = g.arch.placed;
    g.foliageInst.instanceMatrix.needsUpdate = true;
    if (g.foliageInst.instanceColor) g.foliageInst.instanceColor.needsUpdate = true;
    g.foliageInst.computeBoundingSphere();

    g.capInst.count = g.arch.placed;
    g.capInst.instanceMatrix.needsUpdate = true;
    g.capInst.computeBoundingSphere();
  }

  // 4. Sculpted Irregular Granite Outcrops with PBR Maps & Snow Dusting (4 angular variants)
  const graniteTex = createGraniteTextures();
  disposables.push(graniteTex.map, graniteTex.normalMap);

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: graniteTex.map,
    normalMap: graniteTex.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.89,
    metalness: 0.06,
  });
  disposables.push(rockMat);

  const rockGeoms = [
    buildSculptedGraniteGeometry(1.1),
    buildSculptedGraniteGeometry(3.4),
    buildSculptedGraniteGeometry(6.2),
    buildSculptedGraniteGeometry(9.7),
  ];
  disposables.push(...rockGeoms);

  const rockPerVariant = 28;
  const rockInsts = rockGeoms.map((g) => {
    const m = new THREE.InstancedMesh(g, rockMat, rockPerVariant);
    m.castShadow = enableCastShadow;
    m.receiveShadow = true;
    scene.add(m);
    return { mesh: m, placed: 0 };
  });

  let placedRocks = 0;
  let rAttempts = 0;
  while (placedRocks < 104 && rAttempts < 1400) {
    rAttempts++;
    const angle = rand() * Math.PI * 2;
    const radius = 16 + rand() * (WORLD_PLAYABLE_RADIUS + 22);
    const rx = Math.cos(angle) * radius;
    const rz = Math.sin(angle) * radius;

    if (roads.isNearRoad(rx, rz, 6.8)) continue;
    if (Math.hypot(rx - 0, rz - 42) < 9) continue;

    let nearDest = false;
    for (const dest of WORLD_DESTINATIONS) {
      if (Math.hypot(rx - dest.x, rz - dest.z) < dest.triggerRadius + 4.2) {
        nearDest = true;
        break;
      }
    }
    if (nearDest) continue;

    const variant = rockInsts[placedRocks % rockInsts.length];
    if (variant.placed >= rockPerVariant) continue;

    const ry = groundHeightAt(rx, rz);
    const sx = 0.78 + rand() * 1.45;
    const sy = 0.56 + rand() * 0.96;
    const sz = 0.78 + rand() * 1.45;

    dummy.position.set(rx, ry + sy * 0.14, rz);
    dummy.rotation.set(rand() * 0.35, rand() * Math.PI * 2, rand() * 0.35);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    variant.mesh.setMatrixAt(variant.placed, dummy.matrix);

    tintColor.setHex(0xffffff).offsetHSL(0, 0, (rand() - 0.5) * 0.1);
    variant.mesh.setColorAt(variant.placed, tintColor);

    if (radius < WORLD_PLAYABLE_RADIUS && !isInsideFrozenLake(rx, rz)) {
      obstacles.push({ x: rx, z: rz, radius: Math.max(sx, sz) * 0.92 });
    }
    variant.placed++;
    placedRocks++;
  }

  for (const v of rockInsts) {
    v.mesh.count = v.placed;
    v.mesh.instanceMatrix.needsUpdate = true;
    if (v.mesh.instanceColor) v.mesh.instanceColor.needsUpdate = true;
    v.mesh.computeBoundingSphere();
  }

  const setQuality = (quality: GraphicsQuality, softwareGl: boolean) => {
    const enableShadows = !softwareGl && quality !== 'low';
    renderer.shadowMap.enabled = enableShadows;
    keyLight.castShadow = enableShadows;
    const mapSize = quality === 'high' ? 1536 : 1024;
    keyLight.shadow.mapSize.set(mapSize, mapSize);
    for (const g of archMeshes) {
      g.trunkInst.castShadow = enableShadows;
      g.foliageInst.castShadow = enableShadows;
      g.capInst.castShadow = enableShadows;
    }
    for (const r of rockInsts) {
      r.mesh.castShadow = enableShadows;
    }
  };

  const update = (elapsed: number, vehicleX: number, vehicleZ: number) => {
    keyLight.position.set(
      vehicleX + currentKeyOffset[0],
      currentKeyOffset[1],
      vehicleZ + currentKeyOffset[2]
    );
    keyLight.target.position.set(vehicleX, 0, vehicleZ);
    keyLight.target.updateMatrixWorld();

    windTimeUniform.value = elapsed;
  };

  return {
    obstacles,
    getHeadlightScale: () => currentHeadlightScale,
    update,
    setQuality,
    setAtmosphere,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
