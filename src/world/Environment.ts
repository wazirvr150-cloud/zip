import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { groundHeightAt, isInsideFrozenLake, WORLD_PLAYABLE_RADIUS } from './Terrain';
import type { ObstacleCircle } from './VehiclePhysics';
import type { RoadSystem } from './Roads';
import { WORLD_DESTINATIONS } from '../data/portfolioData';
import type { GraphicsQuality } from './SnowParticles';

export type AtmospherePreset = 'moonlit' | 'daylight' | 'overcast';

export interface EnvironmentSystem {
  obstacles: ObstacleCircle[];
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
}

const ATMOSPHERE_PRESETS: Record<AtmospherePreset, AtmosphereConfig> = {
  moonlit: {
    fogColor: 0x0c111b,
    fogDensity: 0.0086,
    skyTop: 0x05070c,
    skyMid: 0x0d1422,
    skyHorizon: 0x162134,
    hemiSky: 0x88a8dc,
    hemiGround: 0x161b24,
    hemiIntensity: 0.85,
    keyColor: 0xfff4e0,
    keyIntensity: 1.45,
    keyOffset: [-42, 68, -56],
    rimColor: 0x4f74d4,
    rimIntensity: 0.55,
    celestialVisible: true,
    starsOpacity: 0.72,
    exposure: 1.12,
  },
  daylight: {
    fogColor: 0xb3c5da,
    fogDensity: 0.0058,
    skyTop: 0x7ea2cc,
    skyMid: 0x9ab7d9,
    skyHorizon: 0xb9cce0,
    hemiSky: 0xd6e6ff,
    hemiGround: 0x455366,
    hemiIntensity: 1.18,
    keyColor: 0xfff5e6,
    keyIntensity: 2.1,
    keyOffset: [58, 76, -42],
    rimColor: 0x8bb0e8,
    rimIntensity: 0.45,
    celestialVisible: false,
    starsOpacity: 0,
    exposure: 1.0,
  },
  overcast: {
    fogColor: 0x4a5566,
    fogDensity: 0.0112,
    skyTop: 0x2c3442,
    skyMid: 0x424d5e,
    skyHorizon: 0x5c687a,
    hemiSky: 0xa6b4c8,
    hemiGround: 0x252b35,
    hemiIntensity: 1.05,
    keyColor: 0xdbe3ef,
    keyIntensity: 0.95,
    keyOffset: [-25, 82, 20],
    rimColor: 0x7385a1,
    rimIntensity: 0.4,
    celestialVisible: false,
    starsOpacity: 0,
    exposure: 1.04,
  },
};

export function buildEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  roads: RoadSystem,
  isSoftwareGl: boolean,
  initialQuality: GraphicsQuality,
  initialAtmosphere: AtmospherePreset = 'moonlit'
): EnvironmentSystem {
  const disposables: { dispose: () => void }[] = [];

  // 1. Sky Dome & Fog
  const fogColor = new THREE.Color(ATMOSPHERE_PRESETS[initialAtmosphere].fogColor);
  scene.background = fogColor;
  const sceneFog = new THREE.FogExp2(
    ATMOSPHERE_PRESETS[initialAtmosphere].fogColor,
    ATMOSPHERE_PRESETS[initialAtmosphere].fogDensity
  );
  scene.fog = sceneFog;

  const skyGeom = new THREE.SphereGeometry(310, 24, 16);
  disposables.push(skyGeom);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(ATMOSPHERE_PRESETS[initialAtmosphere].skyTop) },
      midColor: { value: new THREE.Color(ATMOSPHERE_PRESETS[initialAtmosphere].skyMid) },
      horizonColor: { value: new THREE.Color(ATMOSPHERE_PRESETS[initialAtmosphere].skyHorizon) },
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
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, max(h, 0.0)));
        col = mix(col, topColor, smoothstep(0.28, 0.85, max(h, 0.0)));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  disposables.push(skyMat);
  const skyDome = new THREE.Mesh(skyGeom, skyMat);
  scene.add(skyDome);

  // Moon disc & starfield (shown in Moonlit preset)
  const moonGeom = new THREE.CircleGeometry(9, 28);
  disposables.push(moonGeom);
  const moonMat = new THREE.MeshBasicMaterial({
    color: 0xf4f1ea,
    fog: false,
  });
  disposables.push(moonMat);
  const moonMesh = new THREE.Mesh(moonGeom, moonMat);
  moonMesh.position.set(-75, 108, -195);
  moonMesh.lookAt(0, 0, 0);
  scene.add(moonMesh);

  const starCount = 440;
  const starPositions = new Float32Array(starCount * 3);
  let seed = 2026;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = rand() * Math.PI * 0.42;
    const r = 250;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi) + 12;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeom = new THREE.BufferGeometry();
  starGeom.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  disposables.push(starGeom);
  const starMat = new THREE.PointsMaterial({
    color: 0xe6ecf8,
    size: 0.75,
    sizeAttenuation: false,
    fog: false,
    transparent: true,
    opacity: 0.72,
  });
  disposables.push(starMat);
  const starField = new THREE.Points(starGeom, starMat);
  scene.add(starField);

  // 2. Studio IBL Environment + Key / Fill / Rim Lighting Rig
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  disposables.push(envTex);
  pmrem.dispose();

  const hemiLight = new THREE.HemisphereLight(0x88a8dc, 0x161b24, 0.85);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.45);
  keyLight.position.set(-42, 68, -56);
  keyLight.castShadow = !isSoftwareGl && initialQuality !== 'low';
  keyLight.shadow.mapSize.set(initialQuality === 'high' ? 1536 : 1024, initialQuality === 'high' ? 1536 : 1024);
  keyLight.shadow.camera.near = 10;
  keyLight.shadow.camera.far = 220;
  const d = 64;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight(0x4f74d4, 0.55);
  rimLight.position.set(60, 28, 55);
  scene.add(rimLight);

  let currentKeyOffset: [number, number, number] = ATMOSPHERE_PRESETS[initialAtmosphere].keyOffset;

  const setAtmosphere = (preset: AtmospherePreset) => {
    const cfg = ATMOSPHERE_PRESETS[preset];
    fogColor.setHex(cfg.fogColor);
    sceneFog.color.setHex(cfg.fogColor);
    sceneFog.density = cfg.fogDensity;

    (skyMat.uniforms.topColor.value as THREE.Color).setHex(cfg.skyTop);
    (skyMat.uniforms.midColor.value as THREE.Color).setHex(cfg.skyMid);
    (skyMat.uniforms.horizonColor.value as THREE.Color).setHex(cfg.skyHorizon);

    hemiLight.color.setHex(cfg.hemiSky);
    hemiLight.groundColor.setHex(cfg.hemiGround);
    hemiLight.intensity = cfg.hemiIntensity;

    keyLight.color.setHex(cfg.keyColor);
    keyLight.intensity = cfg.keyIntensity;
    currentKeyOffset = cfg.keyOffset;

    rimLight.color.setHex(cfg.rimColor);
    rimLight.intensity = cfg.rimIntensity;

    moonMesh.visible = cfg.celestialVisible;
    starField.visible = cfg.celestialVisible;
    starMat.opacity = cfg.starsOpacity;
    renderer.toneMappingExposure = cfg.exposure;
  };
  setAtmosphere(initialAtmosphere);

  // 3. Multi-Archetype Instanced Alpine Pine Forests (3 distinct tree species/shapes)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.92 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xedf1f7, roughness: 0.8 });
  disposables.push(trunkMat, pineMat, snowCapMat);

  interface TreeArchetype {
    trunk: THREE.BufferGeometry;
    tiers: THREE.BufferGeometry[];
    caps: THREE.BufferGeometry[];
    maxCount: number;
    baseColor: THREE.Color;
    placed: number;
  }

  // Archetype A: Tall Alpine Spruce (3 layered boughs + crown snow)
  const spruceTrunk = new THREE.CylinderGeometry(0.16, 0.34, 2.6, 7);
  spruceTrunk.translate(0, 1.3, 0);
  const spruceT1 = new THREE.ConeGeometry(1.9, 3.3, 8);
  spruceT1.translate(0, 3.3, 0);
  const spruceT2 = new THREE.ConeGeometry(1.42, 2.9, 8);
  spruceT2.translate(0, 5.1, 0);
  const spruceT3 = new THREE.ConeGeometry(0.92, 2.3, 8);
  spruceT3.translate(0, 6.6, 0);
  const spruceCap1 = new THREE.ConeGeometry(1.36, 1.15, 8);
  spruceCap1.translate(0, 5.85, 0);
  const spruceCap2 = new THREE.ConeGeometry(0.86, 1.35, 8);
  spruceCap2.translate(0, 7.15, 0);

  // Archetype B: Broad Snow-Heavy Cedar (wider, lower profile)
  const cedarTrunk = new THREE.CylinderGeometry(0.22, 0.4, 2.0, 7);
  cedarTrunk.translate(0, 1.0, 0);
  const cedarT1 = new THREE.ConeGeometry(2.35, 2.9, 9);
  cedarT1.translate(0, 2.8, 0);
  const cedarT2 = new THREE.ConeGeometry(1.68, 2.5, 9);
  cedarT2.translate(0, 4.35, 0);
  const cedarCap1 = new THREE.ConeGeometry(2.2, 0.95, 9);
  cedarCap1.translate(0, 3.7, 0);
  const cedarCap2 = new THREE.ConeGeometry(1.58, 1.35, 9);
  cedarCap2.translate(0, 4.95, 0);

  // Archetype C: Slender High-Ridge Pine
  const ridgeTrunk = new THREE.CylinderGeometry(0.14, 0.28, 2.8, 6);
  ridgeTrunk.translate(0, 1.4, 0);
  const ridgeT1 = new THREE.ConeGeometry(1.35, 3.5, 7);
  ridgeT1.translate(0, 3.6, 0);
  const ridgeT2 = new THREE.ConeGeometry(0.95, 2.8, 7);
  ridgeT2.translate(0, 5.5, 0);
  const ridgeCap = new THREE.ConeGeometry(0.88, 1.45, 7);
  ridgeCap.translate(0, 6.25, 0);

  const archetypes: TreeArchetype[] = [
    {
      trunk: spruceTrunk,
      tiers: [spruceT1, spruceT2, spruceT3],
      caps: [spruceCap1, spruceCap2],
      maxCount: 145,
      baseColor: new THREE.Color(0x14241f),
      placed: 0,
    },
    {
      trunk: cedarTrunk,
      tiers: [cedarT1, cedarT2],
      caps: [cedarCap1, cedarCap2],
      maxCount: 110,
      baseColor: new THREE.Color(0x182b24),
      placed: 0,
    },
    {
      trunk: ridgeTrunk,
      tiers: [ridgeT1, ridgeT2],
      caps: [ridgeCap],
      maxCount: 105,
      baseColor: new THREE.Color(0x12201c),
      placed: 0,
    },
  ];

  for (const arch of archetypes) {
    disposables.push(arch.trunk, ...arch.tiers, ...arch.caps);
  }

  const archMeshes = archetypes.map((arch) => {
    const trunkInst = new THREE.InstancedMesh(arch.trunk, trunkMat, arch.maxCount);
    trunkInst.castShadow = !isSoftwareGl;
    const tierInsts = arch.tiers.map((g) => {
      const m = new THREE.InstancedMesh(g, pineMat, arch.maxCount);
      m.castShadow = !isSoftwareGl;
      m.receiveShadow = true;
      return m;
    });
    const capInsts = arch.caps.map((g) => {
      const m = new THREE.InstancedMesh(g, snowCapMat, arch.maxCount);
      m.receiveShadow = true;
      return m;
    });
    scene.add(trunkInst, ...tierInsts, ...capInsts);
    return { arch, trunkInst, tierInsts, capInsts };
  });

  const obstacles: ObstacleCircle[] = [];
  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();

  const totalTargetTrees = 340;
  let totalPlaced = 0;
  let attempts = 0;
  while (totalPlaced < totalTargetTrees && attempts < 2900) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    const radius = 15 + rand() * (WORLD_PLAYABLE_RADIUS + 46);
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;

    if (isInsideFrozenLake(tx, tz)) continue;
    if (roads.isNearRoad(tx, tz, 6.2)) continue;

    let nearDest = false;
    for (const dest of WORLD_DESTINATIONS) {
      if (Math.hypot(tx - dest.x, tz - dest.z) < dest.triggerRadius + 5.2) {
        nearDest = true;
        break;
      }
    }
    if (nearDest) continue;
    if (Math.hypot(tx - 0, tz - 42) < 11) continue;

    // Pick archetype weighted cleanly
    const pickIdx = Math.floor(rand() * archMeshes.length);
    const group = archMeshes[pickIdx];
    if (group.arch.placed >= group.arch.maxCount) continue;

    const ty = groundHeightAt(tx, tz);
    const sc = 0.8 + rand() * 0.55; // +/- ~25% variation
    const heightStretch = 0.88 + rand() * 0.32;
    dummy.position.set(tx, ty - 0.12, tz);
    dummy.rotation.set((rand() - 0.5) * 0.06, rand() * Math.PI * 2, (rand() - 0.5) * 0.06);
    dummy.scale.set(sc, sc * heightStretch, sc);
    dummy.updateMatrix();

    const idx = group.arch.placed;
    group.trunkInst.setMatrixAt(idx, dummy.matrix);
    tintColor.copy(group.arch.baseColor).offsetHSL((rand() - 0.5) * 0.035, 0, (rand() - 0.5) * 0.06);
    for (const tInst of group.tierInsts) {
      tInst.setMatrixAt(idx, dummy.matrix);
      tInst.setColorAt(idx, tintColor);
    }
    for (const cInst of group.capInsts) {
      cInst.setMatrixAt(idx, dummy.matrix);
    }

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
    for (const tInst of g.tierInsts) {
      tInst.count = g.arch.placed;
      tInst.instanceMatrix.needsUpdate = true;
      if (tInst.instanceColor) tInst.instanceColor.needsUpdate = true;
      tInst.computeBoundingSphere();
    }
    for (const cInst of g.capInsts) {
      cInst.count = g.arch.placed;
      cInst.instanceMatrix.needsUpdate = true;
      cInst.computeBoundingSphere();
    }
  }

  // 4. Instanced Frozen Alpine Rocks & Outcrops
  const rockCount = 96;
  const rockGeom = new THREE.DodecahedronGeometry(1.1, 1);
  disposables.push(rockGeom);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.08,
  });
  disposables.push(rockMat);
  const rockInst = new THREE.InstancedMesh(rockGeom, rockMat, rockCount);
  rockInst.receiveShadow = true;

  const baseRock = new THREE.Color(0x3a4352);
  let placedRocks = 0;
  let rAttempts = 0;
  while (placedRocks < rockCount && rAttempts < 1100) {
    rAttempts++;
    const angle = rand() * Math.PI * 2;
    const radius = 16 + rand() * (WORLD_PLAYABLE_RADIUS + 20);
    const rx = Math.cos(angle) * radius;
    const rz = Math.sin(angle) * radius;

    if (roads.isNearRoad(rx, rz, 6.2)) continue;
    if (Math.hypot(rx - 0, rz - 42) < 9) continue;

    let nearDest = false;
    for (const dest of WORLD_DESTINATIONS) {
      if (Math.hypot(rx - dest.x, rz - dest.z) < dest.triggerRadius + 4.2) {
        nearDest = true;
        break;
      }
    }
    if (nearDest) continue;

    const ry = groundHeightAt(rx, rz);
    const sx = 0.75 + rand() * 1.45;
    const sy = 0.52 + rand() * 0.95;
    const sz = 0.75 + rand() * 1.45;

    dummy.position.set(rx, ry + sy * 0.18, rz);
    dummy.rotation.set(rand() * 0.5, rand() * Math.PI * 2, rand() * 0.5);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rockInst.setMatrixAt(placedRocks, dummy.matrix);

    tintColor.copy(baseRock).offsetHSL(0, 0, (rand() - 0.5) * 0.08);
    rockInst.setColorAt(placedRocks, tintColor);

    if (radius < WORLD_PLAYABLE_RADIUS && !isInsideFrozenLake(rx, rz)) {
      obstacles.push({ x: rx, z: rz, radius: Math.max(sx, sz) * 0.9 });
    }
    placedRocks++;
  }

  rockInst.count = placedRocks;
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  scene.add(rockInst);

  const setQuality = (quality: GraphicsQuality, softwareGl: boolean) => {
    const enableShadows = !softwareGl && quality !== 'low';
    renderer.shadowMap.enabled = enableShadows;
    keyLight.castShadow = enableShadows;
    keyLight.shadow.mapSize.set(
      quality === 'high' ? 1536 : 1024,
      quality === 'high' ? 1536 : 1024
    );
  };

  const update = (elapsed: number, vehicleX: number, vehicleZ: number) => {
    keyLight.position.set(
      vehicleX + currentKeyOffset[0],
      currentKeyOffset[1],
      vehicleZ + currentKeyOffset[2]
    );
    keyLight.target.position.set(vehicleX, 0, vehicleZ);
    keyLight.target.updateMatrixWorld();

    // Subtle wind sway on tree tops without excessive oscillation
    const sway = Math.sin(elapsed * 0.85) * 0.007;
    for (const g of archMeshes) {
      if (g.tierInsts.length > 1) {
        g.tierInsts[g.tierInsts.length - 1].rotation.z = sway;
      }
      for (const cInst of g.capInsts) {
        cInst.rotation.z = sway;
      }
    }
  };

  return {
    obstacles,
    update,
    setQuality,
    setAtmosphere,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
