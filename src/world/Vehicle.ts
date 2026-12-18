import * as THREE from 'three';
import {
  applyCyberFinish,
  bindCyberGLBHandles,
  buildCyberPickupAssembly,
  createCyberPBRTextures,
  loadPreferredVehicleGLB,
  type CyberPickupHandles,
  type VehicleFinishId,
} from './CyberPickupModel';
import { computeFourWheelContacts, surfaceHeightAt } from './Surface';
import type { VehicleState } from './VehiclePhysics';

export interface VehicleVisual {
  root: THREE.Group;
  update: (
    state: VehicleState,
    dt: number,
    headlightsOn: boolean,
    ambientHeadlightScale?: number
  ) => void;
  setFinish: (finish: VehicleFinishId) => void;
  resetTracks: () => void;
  dispose: () => void;
}

const TIRE_TRACK_CAPACITY = 420;
const SPRAY_PARTICLE_COUNT = 104;

export function buildVehicle(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
  maxAnisotropy = 4,
  initialFinish: VehicleFinishId = 'stainless'
): VehicleVisual {
  const root = new THREE.Group();
  scene.add(root);

  const pbrMaps = createCyberPBRTextures(maxAnisotropy);
  let currentFinish: VehicleFinishId = initialFinish;
  let disposed = false;

  // Immediate synchronous assembly so frame 0 renders with zero pop-in,
  // then seamlessly hot-swap to the active GLB asset loaded from /models/vehicles/manifest.json
  let activeHandles: CyberPickupHandles = buildCyberPickupAssembly({
    isSoftwareGl,
    finish: currentFinish,
    pbrMaps,
  });
  root.add(activeHandles.root);

  const textures: THREE.Texture[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const regGeom = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Load real binary GLB via manifest (supports external DCC override + baseline cyber-pickup.glb)
  const abortController = new AbortController();
  void loadPreferredVehicleGLB(abortController.signal).then((result) => {
    if (disposed || !result) return;
    const glbHandles = bindCyberGLBHandles(result.scene, {
      isSoftwareGl,
      finish: currentFinish,
      pbrMaps,
      sourceLabel: result.sourceLabel,
      targetLengthMeters: result.targetLengthMeters,
    });
    root.remove(activeHandles.root);
    activeHandles.dispose();
    activeHandles = glbHandles;
    root.add(activeHandles.root);
  });

  // =========================================================================
  // Headlight Volumetric Cones & Dynamic SpotLight (attached to Vehicle root)
  // =========================================================================
  const beamCanvas = document.createElement('canvas');
  beamCanvas.width = 64;
  beamCanvas.height = 128;
  const bCtx = beamCanvas.getContext('2d')!;
  const bGrad = bCtx.createLinearGradient(0, 0, 0, 128);
  bGrad.addColorStop(0, 'rgba(244, 239, 228, 0.92)');
  bGrad.addColorStop(0.45, 'rgba(244, 239, 228, 0.34)');
  bGrad.addColorStop(1, 'rgba(244, 239, 228, 0)');
  bCtx.fillStyle = bGrad;
  bCtx.fillRect(0, 0, 64, 128);
  const beamTex = new THREE.CanvasTexture(beamCanvas);
  textures.push(beamTex);

  const beamGeom = regGeom(new THREE.ConeGeometry(2.4, 13.5, 18, 1, true));
  beamGeom.translate(0, -6.75, 0);
  beamGeom.rotateX(Math.PI / 2);
  const beamMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0xf4efe4,
      map: beamTex,
      transparent: true,
      opacity: 0.055,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );

  const beamLeft = new THREE.Mesh(beamGeom, beamMat);
  beamLeft.position.set(-0.72, 0.88, -2.26);
  beamLeft.rotation.x = 0.08;
  const beamRight = new THREE.Mesh(beamGeom, beamMat);
  beamRight.position.set(0.72, 0.88, -2.26);
  beamRight.rotation.x = 0.08;
  root.add(beamLeft, beamRight);

  const headSpot = new THREE.SpotLight(0xf6f2e8, 38, 46, Math.PI / 4.2, 0.62, 1.45);
  headSpot.position.set(0, 0.98, -2.22);
  headSpot.target.position.set(0, -0.35, -19);
  headSpot.castShadow = false;
  root.add(headSpot, headSpot.target);

  // =========================================================================
  // Ground Contact Shadow Disc
  // =========================================================================
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(64, 64, 14, 64, 64, 62);
  sGrad.addColorStop(0, 'rgba(4, 6, 10, 0.74)');
  sGrad.addColorStop(0.65, 'rgba(4, 6, 10, 0.34)');
  sGrad.addColorStop(1, 'rgba(4, 6, 10, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  textures.push(shadowTex);

  const shadowGeom = regGeom(new THREE.PlaneGeometry(3.25, 5.5));
  shadowGeom.rotateX(-Math.PI / 2);
  const shadowMat = regMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.82,
    })
  );
  const shadowPlane = new THREE.Mesh(shadowGeom, shadowMat);
  shadowPlane.position.y = 0.08;
  root.add(shadowPlane);

  // =========================================================================
  // 4-Wheel Slope-Conforming Textured Tire Tracks (FL, FR, RL, RR)
  // =========================================================================
  const treadCanvas = document.createElement('canvas');
  treadCanvas.width = 64;
  treadCanvas.height = 128;
  const trCtx = treadCanvas.getContext('2d')!;
  trCtx.clearRect(0, 0, 64, 128);
  const sideFade = trCtx.createLinearGradient(0, 0, 64, 0);
  sideFade.addColorStop(0, 'rgba(255,255,255,0)');
  sideFade.addColorStop(0.18, 'rgba(255,255,255,0.85)');
  sideFade.addColorStop(0.5, 'rgba(255,255,255,0.95)');
  sideFade.addColorStop(0.82, 'rgba(255,255,255,0.85)');
  sideFade.addColorStop(1, 'rgba(255,255,255,0)');
  trCtx.fillStyle = sideFade;
  trCtx.fillRect(0, 0, 64, 128);
  trCtx.fillStyle = 'rgba(0,0,0,0.45)';
  for (let ty = 4; ty < 124; ty += 16) {
    trCtx.fillRect(6, ty, 20, 6);
    trCtx.fillRect(38, ty + 7, 20, 6);
  }
  const trackTex = new THREE.CanvasTexture(treadCanvas);
  trackTex.anisotropy = maxAnisotropy;
  textures.push(trackTex);

  const trackGeom = regGeom(new THREE.PlaneGeometry(0.36, 0.88));
  trackGeom.rotateX(-Math.PI / 2);
  const trackMat = regMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      alphaMap: trackTex,
      transparent: true,
      opacity: 0.42,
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
  const baseTrackColor = new THREE.Color(0x1b2433);
  const snowFadeColor = new THREE.Color(0xcbd5e4);
  const iceFadeColor = new THREE.Color(0x28415a);
  const asphaltFadeColor = new THREE.Color(0x191e27);
  const tmpTrackColor = new THREE.Color();
  const tmpFadeTarget = new THREE.Color();

  for (let i = 0; i < TIRE_TRACK_CAPACITY; i++) {
    trackMesh.setMatrixAt(i, hiddenDummy.matrix);
    trackMesh.setColorAt(i, baseTrackColor);
  }
  trackMesh.instanceMatrix.needsUpdate = true;
  if (trackMesh.instanceColor) trackMesh.instanceColor.needsUpdate = true;
  scene.add(trackMesh);

  interface TrackSlot {
    active: boolean;
    age: number;
    surfaceColor: number;
    fadeColor: number;
  }
  const trackSlots: TrackSlot[] = Array.from({ length: TIRE_TRACK_CAPACITY }, () => ({
    active: false,
    age: 0,
    surfaceColor: 0x1b2433,
    fadeColor: 0xcbd5e4,
  }));

  let trackHead = 0;
  let lastTrackX = 0;
  let lastTrackZ = 42;
  const trackDummy = new THREE.Object3D();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const slopeNormal = new THREE.Vector3();
  const slopeQuat = new THREE.Quaternion();
  const yawQuat = new THREE.Quaternion();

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
  // Surface-Aware Wheel Spray Particle Pool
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
      size: 0.5,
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

  const update = (
    state: VehicleState,
    dt: number,
    headlightsOn: boolean,
    ambientHeadlightScale = 1
  ) => {
    const groundY = surfaceHeightAt(state.x, state.z);
    root.position.set(state.x, groundY, state.z);
    root.rotation.set(0, state.heading, 0);

    // 4-corner surface normal alignment + damped suspension travel
    const cosH = Math.cos(state.heading);
    const sinH = Math.sin(state.heading);
    const cornerY = (lx: number, lz: number) => {
      const wx = state.x + lx * cosH + lz * sinH;
      const wz = state.z - lx * sinH + lz * cosH;
      return surfaceHeightAt(wx, wz);
    };

    const flY = cornerY(-0.98, -1.42);
    const frY = cornerY(0.98, -1.42);
    const rlY = cornerY(-0.98, 1.42);
    const rrY = cornerY(0.98, 1.42);

    const frontAvg = (flY + frY) * 0.5;
    const rearAvg = (rlY + rrY) * 0.5;
    const leftAvg = (flY + rlY) * 0.5;
    const rightAvg = (frY + rrY) * 0.5;

    const slopePitch = Math.atan2(frontAvg - rearAvg, 2.84);
    const slopeRoll = Math.atan2(leftAvg - rightAvg, 1.96);

    activeHandles.bodyTiltGroup.position.y = state.suspensionHeave;
    activeHandles.bodyTiltGroup.rotation.x = slopePitch + state.pitch;
    activeHandles.bodyTiltGroup.rotation.z = slopeRoll + state.roll;

    const wheelHeights = [flY, frY, rlY, rrY];
    for (let i = 0; i < activeHandles.wheelCornerBases.length; i++) {
      const wc = activeHandles.wheelCornerBases[i];
      const deltaY = THREE.MathUtils.clamp(wheelHeights[i] - groundY, -0.2, 0.2);
      wc.pivot.position.y = wc.baseY + deltaY;
    }

    for (const p of activeHandles.frontSteerPivots) {
      p.rotation.y = state.steerAngle;
    }
    for (const w of activeHandles.wheelSpinGroups) {
      w.rotation.x = -state.wheelSpin;
    }
    activeHandles.steeringWheel.rotation.z = state.steerAngle * 2.4;

    // Headlight spot + volumetric beams dimmed sensibly in Daylight preset
    headSpot.visible = headlightsOn;
    headSpot.intensity = 38 * ambientHeadlightScale;
    beamLeft.visible = headlightsOn && ambientHeadlightScale > 0.35;
    beamRight.visible = headlightsOn && ambientHeadlightScale > 0.35;
    beamMat.opacity = 0.055 * ambientHeadlightScale;
    activeHandles.headlightMat.emissiveIntensity = headlightsOn ? 2.5 : 0.35;
    activeHandles.tailMat.emissiveIntensity = state.isBraking
      ? 3.8
      : state.isReversing
        ? 2.2
        : 1.25;
    activeHandles.reverseMat.emissiveIntensity = state.isReversing ? 2.8 : 0.12;

    // Age & softly fade tire marks toward their surface color
    let tracksDirty = false;
    let colorDirty = false;
    for (let i = 0; i < TIRE_TRACK_CAPACITY; i++) {
      const slot = trackSlots[i];
      if (!slot.active) continue;
      slot.age += dt;
      if (slot.age > 24) {
        slot.active = false;
        trackMesh.setMatrixAt(i, hiddenDummy.matrix);
        tracksDirty = true;
      } else if (slot.age > 7) {
        const t = Math.min(1, (slot.age - 7) / 17);
        tmpFadeTarget.setHex(slot.fadeColor);
        tmpTrackColor.setHex(slot.surfaceColor).lerp(tmpFadeTarget, t * 0.92);
        trackMesh.setColorAt(i, tmpTrackColor);
        colorDirty = true;
      }
    }

    const moved = Math.hypot(state.x - lastTrackX, state.z - lastTrackZ);
    if (moved >= 0.62) {
      lastTrackX = state.x;
      lastTrackZ = state.z;
      const contacts = computeFourWheelContacts(
        state.x,
        state.z,
        state.heading,
        state.steerAngle
      );

      for (let wIdx = 0; wIdx < contacts.length; wIdx++) {
        const c = contacts[wIdx];
        const trackTint =
          c.surface === 'ice' ? 0xa9cce8 : c.surface === 'asphalt' ? 0x0b0e14 : 0x222f42;
        const fadeHex =
          c.surface === 'ice'
            ? iceFadeColor.getHex()
            : c.surface === 'asphalt'
              ? asphaltFadeColor.getHex()
              : snowFadeColor.getHex();
        const widthScale = c.surface === 'ice' ? 0.72 : c.surface === 'asphalt' ? 0.85 : 1.04;

        const slot = trackSlots[trackHead];
        slot.active = true;
        slot.age = 0;
        slot.surfaceColor = trackTint;
        slot.fadeColor = fadeHex;

        slopeNormal.set(c.normalX, c.normalY, c.normalZ);
        slopeQuat.setFromUnitVectors(worldUp, slopeNormal);
        yawQuat.setFromAxisAngle(worldUp, c.wheelYaw);
        slopeQuat.multiply(yawQuat);

        trackDummy.position.set(
          c.x + c.normalX * 0.026,
          c.y + c.normalY * 0.026,
          c.z + c.normalZ * 0.026
        );
        trackDummy.quaternion.copy(slopeQuat);
        trackDummy.scale.set(widthScale, 1, 1);
        trackDummy.updateMatrix();
        trackMesh.setMatrixAt(trackHead, trackDummy.matrix);
        tmpTrackColor.setHex(trackTint);
        trackMesh.setColorAt(trackHead, tmpTrackColor);
        trackHead = (trackHead + 1) % TIRE_TRACK_CAPACITY;
      }
      tracksDirty = true;
      colorDirty = true;
    }
    if (tracksDirty) {
      trackMesh.instanceMatrix.needsUpdate = true;
    }
    if (colorDirty && trackMesh.instanceColor) {
      trackMesh.instanceColor.needsUpdate = true;
    }

    // Surface-specific wheel spray (snow powder vs ice frost mist vs minimal asphalt mist)
    const absSpeed = Math.abs(state.speed) + Math.abs(state.lateralSlip) * 0.8;
    const surfMultiplier =
      state.surface === 'snow' ? 1.25 : state.surface === 'ice' ? 0.72 : 0.28;
    sprayMat.color.setHex(state.surface === 'ice' ? 0xd2e7fa : 0xeef3fa);
    const emitIntensity =
      absSpeed > 3.2
        ? Math.min(1.2, absSpeed / 19) * surfMultiplier * (state.isBoosting ? 1.45 : 1)
        : 0;
    sprayAccum += dt * emitIntensity * 54;

    while (sprayAccum >= 1) {
      sprayAccum -= 1;
      const sideSign = sprayCursor % 2 === 0 ? -0.98 : 0.98;
      const localZ = 1.6;
      const wx = state.x + sideSign * cosH + localZ * sinH;
      const wz = state.z - sideSign * sinH + localZ * cosH;
      const wy = surfaceHeightAt(wx, wz) + 0.16;
      const idx = sprayCursor * 3;
      sprayPos[idx] = wx + (Math.random() - 0.5) * 0.28;
      sprayPos[idx + 1] = wy;
      sprayPos[idx + 2] = wz + (Math.random() - 0.5) * 0.28;

      sprayVel[idx] = sinH * (2.2 + absSpeed * 0.14) + (Math.random() - 0.5) * 1.5;
      sprayVel[idx + 1] = 1.15 + Math.random() * 1.6 + (state.isBoosting ? 0.85 : 0);
      sprayVel[idx + 2] = cosH * (2.2 + absSpeed * 0.14) + (Math.random() - 0.5) * 1.5;
      sprayLife[sprayCursor] = 0.52 + Math.random() * 0.32;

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

  const setFinish = (finish: VehicleFinishId) => {
    currentFinish = finish;
    applyCyberFinish(activeHandles.bodyMaterial, finish);
  };

  return {
    root,
    update,
    setFinish,
    resetTracks,
    dispose: () => {
      disposed = true;
      abortController.abort();
      activeHandles.dispose();
      pbrMaps.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
