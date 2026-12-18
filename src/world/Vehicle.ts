import * as THREE from 'three';
import { groundHeightAt } from './Terrain';
import type { VehicleState } from './VehiclePhysics';

export interface VehicleVisual {
  root: THREE.Group;
  update: (state: VehicleState, dt: number, headlightsOn: boolean) => void;
  resetTracks: () => void;
  dispose: () => void;
}

const TIRE_TRACK_CAPACITY = 180;
const SPRAY_PARTICLE_COUNT = 88;

function createPaintMicroMaps(): {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 128;
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#404040';
  rCtx.fillRect(0, 0, size, size);

  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d')!;
  nCtx.fillStyle = '#8080ff';
  nCtx.fillRect(0, 0, size, size);

  let seed = 887;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 52 + Math.floor(rand() * 28);
    rCtx.fillStyle = `rgb(${r}, ${r}, ${r})`;
    rCtx.fillRect(x, y, 2, 2);

    const nx = 124 + Math.floor(rand() * 8);
    const ny = 124 + Math.floor(rand() * 8);
    nCtx.fillStyle = `rgb(${nx}, ${ny}, 255)`;
    nCtx.fillRect(x, y, 2, 2);
  }

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 4);

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(4, 4);

  return { normalMap, roughnessMap };
}

function createTireTreadBumpMap(): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#606060';
  ctx.fillRect(0, 0, w, h);

  // Off-road alpine snow chevron treads
  ctx.fillStyle = '#d4d4d4';
  for (let y = 0; y < h; y += 16) {
    ctx.fillRect(10, y, 42, 8);
    ctx.fillRect(w - 52, y + 6, 42, 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  return tex;
}

export function buildVehicle(
  scene: THREE.Scene,
  isSoftwareGl: boolean
): VehicleVisual {
  const root = new THREE.Group();
  const bodyTiltGroup = new THREE.Group();
  root.add(bodyTiltGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const regGeom = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // PBR Body Materials
  const paintMaps = createPaintMicroMaps();
  textures.push(paintMaps.normalMap, paintMaps.roughnessMap);

  const bodyPaintMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b0e14,
      roughness: 0.34,
      metalness: 0.62,
      clearcoat: 0.52,
      clearcoatRoughness: 0.28,
      envMapIntensity: 0.45,
      normalMap: paintMaps.normalMap,
      normalScale: new THREE.Vector2(0.08, 0.08),
      roughnessMap: paintMaps.roughnessMap,
    })
  );

  const satinTrimMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x151922,
      roughness: 0.8,
      metalness: 0.18,
    })
  );

  const titaniumSkidMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b424f,
      roughness: 0.44,
      metalness: 0.76,
    })
  );

  const glassMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0c131d,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      reflectivity: 0.94,
      transparent: true,
      opacity: 0.72,
    })
  );

  const interiorMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x14161b,
      roughness: 0.88,
      metalness: 0.08,
    })
  );

  const cobaltMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x2f5bea,
      emissive: 0x1b3eb5,
      emissiveIntensity: 0.7,
      roughness: 0.24,
      metalness: 0.72,
    })
  );

  // =========================================================================
  // 1. Primary Sculpted Expedition SUV Hull (lower chassis + hood + haunches)
  // =========================================================================
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-2.12, 0.4);
  hullShape.lineTo(2.08, 0.4);
  hullShape.lineTo(2.14, 0.76);
  hullShape.lineTo(1.42, 1.02);
  hullShape.lineTo(0.84, 1.48);
  hullShape.lineTo(-1.08, 1.52);
  hullShape.lineTo(-1.74, 1.14);
  hullShape.lineTo(-2.14, 0.92);
  hullShape.closePath();

  const hullGeom = regGeom(
    new THREE.ExtrudeGeometry(hullShape, {
      depth: 1.74,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.075,
      bevelSegments: 3,
    })
  );
  hullGeom.translate(0, 0, -0.87);
  hullGeom.rotateY(-Math.PI / 2);

  const hullMesh = new THREE.Mesh(hullGeom, bodyPaintMat);
  hullMesh.castShadow = !isSoftwareGl;
  hullMesh.receiveShadow = true;
  bodyTiltGroup.add(hullMesh);

  // Sculpted Hood Power Bulge & Center Crease
  const hoodBulgeGeom = regGeom(new THREE.BoxGeometry(1.12, 0.08, 1.28));
  const hoodBulge = new THREE.Mesh(hoodBulgeGeom, bodyPaintMat);
  hoodBulge.position.set(0, 1.0, -1.44);
  hoodBulge.rotation.x = 0.08;
  bodyTiltGroup.add(hoodBulge);

  // Lower Armored Cladding, Rocker Skirts & Flared Wheel Arch Fenders
  const claddingGeom = regGeom(new THREE.BoxGeometry(1.94, 0.25, 4.32));
  const claddingMesh = new THREE.Mesh(claddingGeom, satinTrimMat);
  claddingMesh.position.set(0, 0.39, 0);
  claddingMesh.castShadow = !isSoftwareGl;
  bodyTiltGroup.add(claddingMesh);

  const fenderGeom = regGeom(new THREE.TorusGeometry(0.49, 0.09, 8, 16, Math.PI));
  fenderGeom.rotateY(Math.PI / 2);
  const fenderSpots: [number, number, number][] = [
    [-0.95, 0.44, -1.35],
    [0.95, 0.44, -1.35],
    [-0.95, 0.44, 1.35],
    [0.95, 0.44, 1.35],
  ];
  for (const [fx, fy, fz] of fenderSpots) {
    const arch = new THREE.Mesh(fenderGeom, satinTrimMat);
    arch.position.set(fx, fy, fz);
    bodyTiltGroup.add(arch);
  }

  // Front & Rear Armored Bumpers + Titanium Bash/Skid Plates
  const frontBumper = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.92, 0.24, 0.26)), satinTrimMat);
  frontBumper.position.set(0, 0.46, -2.14);
  const frontSkid = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.16, 0.18, 0.2)), titaniumSkidMat);
  frontSkid.position.set(0, 0.36, -2.16);
  frontSkid.rotation.x = -0.35;

  const rearBumper = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.92, 0.26, 0.26)), satinTrimMat);
  rearBumper.position.set(0, 0.46, 2.15);
  const rearDiffuser = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.24, 0.16, 0.2)), titaniumSkidMat);
  rearDiffuser.position.set(0, 0.36, 2.17);
  bodyTiltGroup.add(frontBumper, frontSkid, rearBumper, rearDiffuser);

  // Dual Rear Exhaust Pipes
  const pipeGeom = regGeom(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 10));
  pipeGeom.rotateX(Math.PI / 2);
  for (const px of [-0.56, 0.56]) {
    const pipe = new THREE.Mesh(pipeGeom, titaniumSkidMat);
    pipe.position.set(px, 0.34, 2.26);
    bodyTiltGroup.add(pipe);
  }

  // Front Mesh Grille + Cobalt Signature Light Bar
  const grille = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.06, 0.22, 0.09)), satinTrimMat);
  grille.position.set(0, 0.72, -2.15);
  const grilleCobaltBar = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.96, 0.035, 0.11)), cobaltMat);
  grilleCobaltBar.position.set(0, 0.76, -2.16);
  bodyTiltGroup.add(grille, grilleCobaltBar);

  // =========================================================================
  // 2. Dark Tinted Greenhouse Glass + Visible Interior & Steering Wheel
  // =========================================================================
  const interiorTub = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.42, 0.35, 1.9)), interiorMat);
  interiorTub.position.set(0, 0.96, 0.08);
  bodyTiltGroup.add(interiorTub);

  // Two sculpted headrests & seats visible through side/front glass
  const seatGeom = regGeom(new THREE.BoxGeometry(0.42, 0.44, 0.18));
  for (const sx of [-0.36, 0.36]) {
    const seat = new THREE.Mesh(seatGeom, interiorMat);
    seat.position.set(sx, 1.18, 0.16);
    seat.rotation.x = -0.18;
    bodyTiltGroup.add(seat);
  }

  // Dashboard + illuminated cobalt telemetry strip
  const dash = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.38, 0.22, 0.35)), interiorMat);
  dash.position.set(0, 1.08, -0.68);
  const clusterGlow = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.32, 0.07, 0.03)), cobaltMat);
  clusterGlow.position.set(-0.36, 1.16, -0.52);
  bodyTiltGroup.add(dash, clusterGlow);

  // Rotating Steering Wheel (left-hand driver side)
  const steeringWheelGroup = new THREE.Group();
  steeringWheelGroup.position.set(-0.36, 1.16, -0.44);
  steeringWheelGroup.rotation.x = -0.32;
  const swRing = new THREE.Mesh(regGeom(new THREE.TorusGeometry(0.14, 0.022, 8, 18)), interiorMat);
  const swSpoke = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.24, 0.025, 0.02)), titaniumSkidMat);
  steeringWheelGroup.add(swRing, swSpoke);
  bodyTiltGroup.add(steeringWheelGroup);

  // Tinted Glass Wrap + Sloped Windshield + Sloped Rear Glass
  const glassMesh = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.66, 0.42, 2.1)), glassMat);
  glassMesh.position.set(0, 1.24, 0.18);
  const windshieldMesh = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.62, 0.42, 0.7)), glassMat);
  windshieldMesh.position.set(0, 1.21, -0.95);
  windshieldMesh.rotation.x = 0.56;
  const rearGlassMesh = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.58, 0.34, 0.56)), glassMat);
  rearGlassMesh.position.set(0, 1.18, 1.32);
  rearGlassMesh.rotation.x = -0.58;
  bodyTiltGroup.add(glassMesh, windshieldMesh, rearGlassMesh);

  // Side Wing Mirrors, Flush Door Handles, Door Seams & Rear Roof Spoiler
  const mirrorArmGeom = regGeom(new THREE.BoxGeometry(0.18, 0.05, 0.08));
  const mirrorHeadGeom = regGeom(new THREE.BoxGeometry(0.18, 0.11, 0.13));
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(mirrorArmGeom, satinTrimMat);
    arm.position.set(side * 0.96, 1.06, -0.68);
    const head = new THREE.Mesh(mirrorHeadGeom, bodyPaintMat);
    head.position.set(side * 1.05, 1.08, -0.66);
    bodyTiltGroup.add(arm, head);
  }

  const handleGeom = regGeom(new THREE.BoxGeometry(0.03, 0.04, 0.18));
  for (const side of [-1, 1]) {
    for (const hz of [-0.22, 0.62]) {
      const handle = new THREE.Mesh(handleGeom, titaniumSkidMat);
      handle.position.set(side * 0.94, 0.92, hz);
      bodyTiltGroup.add(handle);
    }
  }

  const rearSpoiler = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.56, 0.06, 0.32)), bodyPaintMat);
  rearSpoiler.position.set(0, 1.54, 1.32);
  rearSpoiler.rotation.x = 0.1;
  bodyTiltGroup.add(rearSpoiler);

  // Expedition Roof Rack + Cobalt Trim Rails + Side Accent Strip
  const rackRailGeom = regGeom(new THREE.BoxGeometry(0.08, 0.07, 1.88));
  const railLeft = new THREE.Mesh(rackRailGeom, cobaltMat);
  railLeft.position.set(-0.68, 1.61, 0.16);
  const railRight = new THREE.Mesh(rackRailGeom, cobaltMat);
  railRight.position.set(0.68, 1.61, 0.16);
  bodyTiltGroup.add(railLeft, railRight);

  const crossBarGeom = regGeom(new THREE.BoxGeometry(1.42, 0.05, 0.09));
  for (const bz of [-0.55, 0.15, 0.85]) {
    const bar = new THREE.Mesh(crossBarGeom, satinTrimMat);
    bar.position.set(0, 1.61, bz);
    bodyTiltGroup.add(bar);
  }

  const sideTrim = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.92, 0.04, 2.58)), cobaltMat);
  sideTrim.position.set(0, 0.62, 0.02);
  bodyTiltGroup.add(sideTrim);

  // =========================================================================
  // 3. Recessed Multi-Element Headlights, Tail Light Bar & Headlight Beams
  // =========================================================================
  const headlightMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f1ea,
      emissive: 0xf4f1ea,
      emissiveIntensity: 2.3,
      roughness: 0.12,
    })
  );
  const hlHousingGeom = regGeom(new THREE.BoxGeometry(0.42, 0.14, 0.08));
  const hlLensGeom = regGeom(new THREE.BoxGeometry(0.36, 0.09, 0.05));
  for (const sx of [-0.68, 0.68]) {
    const housing = new THREE.Mesh(hlHousingGeom, satinTrimMat);
    housing.position.set(sx, 0.78, -2.14);
    const lens = new THREE.Mesh(hlLensGeom, headlightMat);
    lens.position.set(sx, 0.78, -2.17);
    bodyTiltGroup.add(housing, lens);
  }

  const beamCanvas = document.createElement('canvas');
  beamCanvas.width = 64;
  beamCanvas.height = 128;
  const bCtx = beamCanvas.getContext('2d')!;
  const bGrad = bCtx.createLinearGradient(0, 0, 0, 128);
  bGrad.addColorStop(0, 'rgba(244, 239, 228, 0.9)');
  bGrad.addColorStop(0.45, 'rgba(244, 239, 228, 0.35)');
  bGrad.addColorStop(1, 'rgba(244, 239, 228, 0)');
  bCtx.fillStyle = bGrad;
  bCtx.fillRect(0, 0, 64, 128);
  const beamTex = new THREE.CanvasTexture(beamCanvas);
  textures.push(beamTex);

  const beamGeom = regGeom(new THREE.ConeGeometry(2.3, 12.5, 18, 1, true));
  beamGeom.translate(0, -6.25, 0);
  beamGeom.rotateX(Math.PI / 2);
  const beamMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0xf4efe4,
      map: beamTex,
      transparent: true,
      opacity: 0.052,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );

  const beamLeft = new THREE.Mesh(beamGeom, beamMat);
  beamLeft.position.set(-0.68, 0.74, -2.2);
  beamLeft.rotation.x = 0.08;
  const beamRight = new THREE.Mesh(beamGeom, beamMat);
  beamRight.position.set(0.68, 0.74, -2.2);
  beamRight.rotation.x = 0.08;
  bodyTiltGroup.add(beamLeft, beamRight);

  const headSpot = new THREE.SpotLight(0xf6f2e8, 36, 44, Math.PI / 4.2, 0.62, 1.45);
  headSpot.position.set(0, 0.95, -2.12);
  headSpot.target.position.set(0, -0.35, -18.5);
  headSpot.castShadow = false;
  bodyTiltGroup.add(headSpot, headSpot.target);

  // Tail Light Bar + Reverse Strip
  const tailMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xc92a35,
      emissive: 0xb81d28,
      emissiveIntensity: 1.15,
      roughness: 0.18,
    })
  );
  const tailBar = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.56, 0.06, 0.06)), tailMat);
  tailBar.position.set(0, 0.88, 2.15);
  const tlLeft = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.42, 0.1, 0.08)), tailMat);
  tlLeft.position.set(-0.64, 0.88, 2.15);
  const tlRight = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.42, 0.1, 0.08)), tailMat);
  tlRight.position.set(0.64, 0.88, 2.15);
  bodyTiltGroup.add(tailBar, tlLeft, tlRight);

  // =========================================================================
  // 4. Detailed Wheels (Treaded Rubber Tire + 5-Spoke Alloy Rim + Brake Caliper)
  // =========================================================================
  const tireTreadBump = createTireTreadBumpMap();
  textures.push(tireTreadBump);

  const tireGeom = regGeom(new THREE.CylinderGeometry(0.43, 0.43, 0.31, 24));
  tireGeom.rotateZ(Math.PI / 2);
  const tireMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x111216,
      roughness: 0.9,
      metalness: 0.06,
      bumpMap: tireTreadBump,
      bumpScale: 0.04,
    })
  );

  const rimDishGeom = regGeom(new THREE.CylinderGeometry(0.26, 0.26, 0.32, 16));
  rimDishGeom.rotateZ(Math.PI / 2);
  const rimMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x7e8592,
      roughness: 0.24,
      metalness: 0.88,
    })
  );
  const spokeGeom = regGeom(new THREE.BoxGeometry(0.33, 0.045, 0.44));
  const rotorGeom = regGeom(new THREE.CylinderGeometry(0.19, 0.19, 0.18, 16));
  rotorGeom.rotateZ(Math.PI / 2);
  const caliperGeom = regGeom(new THREE.BoxGeometry(0.18, 0.12, 0.09));
  const hubGeom = regGeom(new THREE.CylinderGeometry(0.075, 0.075, 0.35, 12));
  hubGeom.rotateZ(Math.PI / 2);

  const wheelDefs: [number, number, number, boolean][] = [
    [-0.95, 0.43, -1.35, true],
    [0.95, 0.43, -1.35, true],
    [-0.95, 0.43, 1.35, false],
    [0.95, 0.43, 1.35, false],
  ];

  const frontSteerPivots: THREE.Group[] = [];
  const wheelSpinGroups: THREE.Group[] = [];
  const wheelCornerBases: { pivot: THREE.Group; lx: number; lz: number; baseY: number }[] = [];

  for (const [wx, wy, wz, isFront] of wheelDefs) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, wy, wz);
    root.add(steerPivot);

    // Stationary brake caliper inside wheel
    const caliper = new THREE.Mesh(caliperGeom, cobaltMat);
    caliper.position.set(wx > 0 ? -0.05 : 0.05, 0.06, -0.14);
    steerPivot.add(caliper);

    const spinGroup = new THREE.Group();
    steerPivot.add(spinGroup);

    const tire = new THREE.Mesh(tireGeom, tireMat);
    tire.castShadow = !isSoftwareGl;
    const rim = new THREE.Mesh(rimDishGeom, rimMat);
    const rotor = new THREE.Mesh(rotorGeom, titaniumSkidMat);
    const hub = new THREE.Mesh(hubGeom, cobaltMat);
    spinGroup.add(tire, rim, rotor, hub);

    // 5-spoke dark metallic pattern
    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(spokeGeom, satinTrimMat);
      spoke.rotation.x = (s * Math.PI) / 5;
      spinGroup.add(spoke);
    }

    if (isFront) frontSteerPivots.push(steerPivot);
    wheelSpinGroups.push(spinGroup);
    wheelCornerBases.push({ pivot: steerPivot, lx: wx, lz: wz, baseY: wy });
  }

  // =========================================================================
  // 5. Ground Contact Shadow Disc
  // =========================================================================
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(64, 64, 14, 64, 64, 62);
  sGrad.addColorStop(0, 'rgba(4, 6, 10, 0.7)');
  sGrad.addColorStop(0.65, 'rgba(4, 6, 10, 0.3)');
  sGrad.addColorStop(1, 'rgba(4, 6, 10, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  textures.push(shadowTex);

  const shadowGeom = regGeom(new THREE.PlaneGeometry(3.1, 5.2));
  shadowGeom.rotateX(-Math.PI / 2);
  const shadowMat = regMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  const shadowPlane = new THREE.Mesh(shadowGeom, shadowMat);
  shadowPlane.position.y = 0.08;
  root.add(shadowPlane);

  scene.add(root);

  // =========================================================================
  // 6. Age-Fading Tire Track InstancedMesh Pool
  // =========================================================================
  const trackGeom = regGeom(new THREE.PlaneGeometry(0.32, 0.78));
  trackGeom.rotateX(-Math.PI / 2);
  const trackMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0x1b222f,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );

  const trackMesh = new THREE.InstancedMesh(trackGeom, trackMat, TIRE_TRACK_CAPACITY);
  trackMesh.frustumCulled = false;
  const hiddenDummy = new THREE.Object3D();
  hiddenDummy.scale.set(0, 0, 0);
  hiddenDummy.updateMatrix();
  for (let i = 0; i < TIRE_TRACK_CAPACITY; i++) {
    trackMesh.setMatrixAt(i, hiddenDummy.matrix);
  }
  trackMesh.instanceMatrix.needsUpdate = true;
  scene.add(trackMesh);

  interface TrackSlot {
    active: boolean;
    x: number;
    y: number;
    z: number;
    heading: number;
    age: number;
  }
  const trackSlots: TrackSlot[] = Array.from({ length: TIRE_TRACK_CAPACITY }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    heading: 0,
    age: 0,
  }));

  let trackHead = 0;
  let lastTrackX = 0;
  let lastTrackZ = 42;
  const trackDummy = new THREE.Object3D();

  const resetTracks = () => {
    for (let i = 0; i < TIRE_TRACK_CAPACITY; i++) {
      trackSlots[i].active = false;
      trackMesh.setMatrixAt(i, hiddenDummy.matrix);
    }
    trackMesh.instanceMatrix.needsUpdate = true;
    trackHead = 0;
    lastTrackX = 0;
    lastTrackZ = 42;
  };

  // =========================================================================
  // 7. Wheel Snow Spray Particle System
  // =========================================================================
  const sprayPos = new Float32Array(SPRAY_PARTICLE_COUNT * 3);
  const sprayVel = new Float32Array(SPRAY_PARTICLE_COUNT * 3);
  const sprayLife = new Float32Array(SPRAY_PARTICLE_COUNT);
  for (let i = 0; i < SPRAY_PARTICLE_COUNT; i++) {
    sprayPos[i * 3 + 1] = -999;
    sprayLife[i] = 0;
  }

  const sprayGeom = regGeom(new THREE.BufferGeometry());
  sprayGeom.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));

  const sprayCanvas = document.createElement('canvas');
  sprayCanvas.width = 32;
  sprayCanvas.height = 32;
  const spCtx = sprayCanvas.getContext('2d')!;
  const spGrad = spCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
  spGrad.addColorStop(0, 'rgba(244, 241, 234, 0.92)');
  spGrad.addColorStop(1, 'rgba(220, 230, 245, 0)');
  spCtx.fillStyle = spGrad;
  spCtx.fillRect(0, 0, 32, 32);
  const sprayTex = new THREE.CanvasTexture(sprayCanvas);
  textures.push(sprayTex);

  const sprayMat = regMat(
    new THREE.PointsMaterial({
      color: 0xeef3fa,
      size: 0.48,
      map: sprayTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      sizeAttenuation: true,
    })
  );
  const sprayPoints = new THREE.Points(sprayGeom, sprayMat);
  sprayPoints.frustumCulled = false;
  scene.add(sprayPoints);
  let sprayCursor = 0;
  let sprayAccum = 0;

  const update = (state: VehicleState, dt: number, headlightsOn: boolean) => {
    const groundY = groundHeightAt(state.x, state.z);
    root.position.set(state.x, groundY, state.z);
    root.rotation.set(0, state.heading, 0);

    // 4-corner terrain normal alignment + suspension travel
    const cosH = Math.cos(state.heading);
    const sinH = Math.sin(state.heading);
    const cornerY = (lx: number, lz: number) => {
      const wx = state.x + lx * cosH + lz * sinH;
      const wz = state.z - lx * sinH + lz * cosH;
      return groundHeightAt(wx, wz);
    };

    const flY = cornerY(-0.95, -1.35);
    const frY = cornerY(0.95, -1.35);
    const rlY = cornerY(-0.95, 1.35);
    const rrY = cornerY(0.95, 1.35);

    const frontAvg = (flY + frY) * 0.5;
    const rearAvg = (rlY + rrY) * 0.5;
    const leftAvg = (flY + rlY) * 0.5;
    const rightAvg = (frY + rrY) * 0.5;

    const slopePitch = Math.atan2(frontAvg - rearAvg, 2.7);
    const slopeRoll = Math.atan2(leftAvg - rightAvg, 1.9);

    bodyTiltGroup.position.y = state.suspensionHeave;
    bodyTiltGroup.rotation.x = slopePitch + state.pitch;
    bodyTiltGroup.rotation.z = slopeRoll + state.roll;

    // Independent vertical wheel seating onto snow surface
    const wheelHeights = [flY, frY, rlY, rrY];
    for (let i = 0; i < wheelCornerBases.length; i++) {
      const wc = wheelCornerBases[i];
      const deltaY = THREE.MathUtils.clamp(wheelHeights[i] - groundY, -0.18, 0.18);
      wc.pivot.position.y = wc.baseY + deltaY;
    }

    for (const p of frontSteerPivots) {
      p.rotation.y = state.steerAngle;
    }
    for (const w of wheelSpinGroups) {
      w.rotation.x = -state.wheelSpin;
    }
    steeringWheelGroup.rotation.z = state.steerAngle * 2.4;

    // Headlights & Brake/Reverse lights
    headSpot.visible = headlightsOn;
    beamLeft.visible = headlightsOn;
    beamRight.visible = headlightsOn;
    headlightMat.emissiveIntensity = headlightsOn ? 2.4 : 0.25;
    tailMat.emissiveIntensity = state.isBraking ? 3.4 : state.isReversing ? 2.2 : 1.05;

    // Age & fade existing tire marks cleanly
    let tracksDirty = false;
    for (let i = 0; i < TIRE_TRACK_CAPACITY; i++) {
      const slot = trackSlots[i];
      if (!slot.active) continue;
      slot.age += dt;
      if (slot.age > 24) {
        slot.active = false;
        trackMesh.setMatrixAt(i, hiddenDummy.matrix);
        tracksDirty = true;
      } else if (slot.age > 10) {
        const fade = Math.max(0.02, 1 - (slot.age - 10) / 14);
        trackDummy.position.set(slot.x, slot.y, slot.z);
        trackDummy.rotation.set(0, slot.heading, 0);
        trackDummy.scale.set(fade, 1, fade);
        trackDummy.updateMatrix();
        trackMesh.setMatrixAt(i, trackDummy.matrix);
        tracksDirty = true;
      }
    }

    // Emit new tire tracks every ~0.64m of travel
    const moved = Math.hypot(state.x - lastTrackX, state.z - lastTrackZ);
    if (moved >= 0.64) {
      lastTrackX = state.x;
      lastTrackZ = state.z;
      for (const sideX of [-0.95, 0.95]) {
        const localZ = 1.35;
        const wx = state.x + sideX * cosH + localZ * sinH;
        const wz = state.z - sideX * sinH + localZ * cosH;
        const wy = groundHeightAt(wx, wz) + 0.13;
        const slot = trackSlots[trackHead];
        slot.active = true;
        slot.x = wx;
        slot.y = wy;
        slot.z = wz;
        slot.heading = state.heading;
        slot.age = 0;
        trackDummy.position.set(wx, wy, wz);
        trackDummy.rotation.set(0, state.heading, 0);
        trackDummy.scale.set(1, 1, 1);
        trackDummy.updateMatrix();
        trackMesh.setMatrixAt(trackHead, trackDummy.matrix);
        trackHead = (trackHead + 1) % TIRE_TRACK_CAPACITY;
      }
      tracksDirty = true;
    }
    if (tracksDirty) {
      trackMesh.instanceMatrix.needsUpdate = true;
    }

    // Update wheel snow spray particles
    const absSpeed = Math.abs(state.speed);
    const emitIntensity = absSpeed > 3.5 ? Math.min(1, absSpeed / 20) * (state.isBoosting ? 1.5 : 1) : 0;
    sprayAccum += dt * emitIntensity * 52;

    while (sprayAccum >= 1) {
      sprayAccum -= 1;
      const sideSign = sprayCursor % 2 === 0 ? -0.95 : 0.95;
      const localZ = 1.55;
      const wx = state.x + sideSign * cosH + localZ * sinH;
      const wz = state.z - sideSign * sinH + localZ * cosH;
      const wy = groundHeightAt(wx, wz) + 0.18;
      const idx = sprayCursor * 3;
      sprayPos[idx] = wx + (Math.random() - 0.5) * 0.25;
      sprayPos[idx + 1] = wy;
      sprayPos[idx + 2] = wz + (Math.random() - 0.5) * 0.25;

      // Kick snow backward & outward
      sprayVel[idx] = sinH * (2.2 + absSpeed * 0.14) + (Math.random() - 0.5) * 1.4;
      sprayVel[idx + 1] = 1.2 + Math.random() * 1.6 + (state.isBoosting ? 0.8 : 0);
      sprayVel[idx + 2] = cosH * (2.2 + absSpeed * 0.14) + (Math.random() - 0.5) * 1.4;
      sprayLife[sprayCursor] = 0.55 + Math.random() * 0.3;

      sprayCursor = (sprayCursor + 1) % SPRAY_PARTICLE_COUNT;
    }

    for (let i = 0; i < SPRAY_PARTICLE_COUNT; i++) {
      if (sprayLife[i] <= 0) continue;
      sprayLife[i] -= dt;
      const idx = i * 3;
      if (sprayLife[i] <= 0) {
        sprayPos[idx + 1] = -999;
      } else {
        sprayVel[idx + 1] -= 5.8 * dt;
        sprayPos[idx] += sprayVel[idx] * dt;
        sprayPos[idx + 1] += sprayVel[idx + 1] * dt;
        sprayPos[idx + 2] += sprayVel[idx + 2] * dt;
      }
    }
    (sprayGeom.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  };

  return {
    root,
    update,
    resetTracks,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
