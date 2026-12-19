import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { WORLD_DESTINATIONS, type DestinationId, type WorldDestination } from '../data/portfolioData';
import { buildTerrain } from '../world/Terrain';
import { surfaceHeightAt, type DrivingSurface } from '../world/Surface';
import { buildRoadNetwork } from '../world/Roads';
import { buildEnvironment, type AtmospherePreset } from '../world/Environment';
import { buildVehicle } from '../world/Vehicle';
import { type VehicleFinishId } from '../world/CyberPickupModel';
import { createFollowCamera, type CameraDistancePreset } from '../world/FollowCamera';
import { buildSnowParticles, type GraphicsQuality } from '../world/SnowParticles';
import { buildLocationTriggers } from '../world/LocationTrigger';
import { buildWorldDestinations } from '../world/WorldNavigation';
import {
  createInitialVehicleState,
  stepVehiclePhysics,
  type GearMode,
  type VehicleInputState,
  type VehicleState,
} from '../world/VehiclePhysics';
import type { AudioManager } from '../audio/AudioManager';

export interface HudTelemetry {
  x: number;
  z: number;
  heading: number;
  speedKmh: number;
  boostEnergy: number;
  gear: GearMode;
  surface: DrivingSurface;
  isBoosting: boolean;
  isBraking: boolean;
  nearest: WorldDestination;
  distance: number;
  activeTrigger: WorldDestination | null;
  canEnterInterior: boolean;
}

export interface WorldController {
  resetVehicle: () => void;
  focusDestination: (id: DestinationId) => void;
  setPose: (x: number, z: number, heading: number) => void;
  getPose: () => { x: number; z: number; heading: number };
  setTouchInput: (key: keyof VehicleInputState, pressed: boolean) => void;
}

export type SnowWorldMode =
  | 'intro'
  | 'playing'
  | 'paused'
  | 'panel'
  | 'portfolio'
  | 'garage'
  | 'interior';

interface SnowWorldProps {
  mode: SnowWorldMode;
  activeDestinationId: DestinationId | null;
  visitedIds: ReadonlySet<DestinationId>;
  quality: GraphicsQuality;
  atmosphere: AtmospherePreset;
  cameraDistance: CameraDistancePreset;
  vehicleFinish: VehicleFinishId;
  headlightsOn: boolean;
  snowEnabled: boolean;
  reducedMotion: boolean;
  audioManager: AudioManager;
  controllerRef: React.MutableRefObject<WorldController | null>;
  onTelemetry: (telemetry: HudTelemetry) => void;
  onInteract: (dest: WorldDestination) => void;
  onEnterInterior?: (dest: WorldDestination) => void;
  onTogglePause: () => void;
  onWebGLUnavailable: () => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function hasWalkableInterior(id: DestinationId | undefined | null): boolean {
  return id === 'hobbies' || id === 'case-studies';
}

export default function SnowWorld({
  mode,
  activeDestinationId,
  visitedIds,
  quality,
  atmosphere,
  cameraDistance,
  vehicleFinish,
  headlightsOn,
  snowEnabled,
  reducedMotion,
  audioManager,
  controllerRef,
  onTelemetry,
  onInteract,
  onEnterInterior,
  onTogglePause,
  onWebGLUnavailable,
}: SnowWorldProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const modeRef = useRef(mode);
  const activeDestRef = useRef(activeDestinationId);
  const visitedRef = useRef(visitedIds);
  const qualityRef = useRef(quality);
  const atmosphereRef = useRef(atmosphere);
  const cameraDistanceRef = useRef(cameraDistance);
  const finishRef = useRef(vehicleFinish);
  const headlightsRef = useRef(headlightsOn);
  const snowEnabledRef = useRef(snowEnabled);
  const reducedMotionRef = useRef(reducedMotion);
  const onTelemetryRef = useRef(onTelemetry);
  const onInteractRef = useRef(onInteract);
  const onEnterInteriorRef = useRef(onEnterInterior);
  const onTogglePauseRef = useRef(onTogglePause);
  const onWebGLUnavailableRef = useRef(onWebGLUnavailable);

  modeRef.current = mode;
  activeDestRef.current = activeDestinationId;
  visitedRef.current = visitedIds;
  qualityRef.current = quality;
  atmosphereRef.current = atmosphere;
  cameraDistanceRef.current = cameraDistance;
  finishRef.current = vehicleFinish;
  headlightsRef.current = headlightsOn;
  snowEnabledRef.current = snowEnabled;
  reducedMotionRef.current = reducedMotion;
  onTelemetryRef.current = onTelemetry;
  onInteractRef.current = onInteract;
  onEnterInteriorRef.current = onEnterInterior;
  onTogglePauseRef.current = onTogglePause;
  onWebGLUnavailableRef.current = onWebGLUnavailable;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      onWebGLUnavailableRef.current();
      return;
    }

    const initW = container.clientWidth || window.innerWidth;
    const initH = container.clientHeight || window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    const getRenderPixelRatio = (renderQuality: GraphicsQuality) =>
      isSoftwareGl
        ? 1
        : Math.min(
            window.devicePixelRatio || 1,
            renderQuality === 'high' ? 2 : renderQuality === 'medium' ? 1.5 : 1
          );

    renderer.setPixelRatio(getRenderPixelRatio(qualityRef.current));
    renderer.shadowMap.enabled = !isSoftwareGl && qualityRef.current !== 'low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(initW, initH);

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      onWebGLUnavailableRef.current();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(56, initW / initH, 0.2, 420);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Build modular 3D open world
    const terrain = buildTerrain(scene, maxAnisotropy);
    const roads = buildRoadNetwork(scene, maxAnisotropy);
    const env = buildEnvironment(
      scene,
      renderer,
      roads,
      isSoftwareGl,
      qualityRef.current,
      atmosphereRef.current
    );
    const destinations = buildLocationTriggers(scene);
    const navWorld = buildWorldDestinations(scene, isSoftwareGl);
    const vehicle = buildVehicle(scene, isSoftwareGl, maxAnisotropy, finishRef.current);
    const snow = buildSnowParticles(scene, qualityRef.current);
    const camRig = createFollowCamera(camera);
    camRig.setDistancePreset(cameraDistanceRef.current);

    const allCircleObstacles = [...env.obstacles, ...navWorld.obstacles];
    const allBoxObstacles = navWorld.boxObstacles;

    // Optional GPU post-processing pipeline (SSAO on High + subtle high-threshold Bloom)
    let composer: EffectComposer | null = null;
    let ssaoPass: SSAOPass | null = null;
    let bloomPass: UnrealBloomPass | null = null;

    if (!isSoftwareGl) {
      try {
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));

        ssaoPass = new SSAOPass(scene, camera, initW, initH);
        ssaoPass.kernelRadius = 6;
        ssaoPass.minDistance = 0.005;
        ssaoPass.maxDistance = 0.08;
        ssaoPass.enabled = qualityRef.current === 'high';
        composer.addPass(ssaoPass);

        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(Math.floor(initW / 2), Math.floor(initH / 2)),
          0.26, // subtle, restrained glow
          0.35,
          0.92 // high threshold so snow stays crisp without glowing
        );
        bloomPass.enabled = qualityRef.current !== 'low';
        composer.addPass(bloomPass);

        composer.addPass(new OutputPass());
      } catch {
        composer = null;
      }
    }

    const renderFrame = () => {
      if (composer && !isSoftwareGl && qualityRef.current !== 'low') {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };

    let vehicleState: VehicleState = createInitialVehicleState();
    const keyInput: VehicleInputState = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      handbrake: false,
      boost: false,
    };
    const touchInput: VehicleInputState = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      handbrake: false,
      boost: false,
    };

    const clearAllInputs = () => {
      keyInput.forward = false;
      keyInput.backward = false;
      keyInput.left = false;
      keyInput.right = false;
      keyInput.handbrake = false;
      keyInput.boost = false;
      touchInput.forward = false;
      touchInput.backward = false;
      touchInput.left = false;
      touchInput.right = false;
      touchInput.handbrake = false;
      touchInput.boost = false;
    };

    let currentTriggerDest: WorldDestination | null = null;
    let prevMode = modeRef.current;

    const resetVehicle = () => {
      vehicleState = createInitialVehicleState();
      vehicle.resetTracks();
      clearAllInputs();
      camRig.snapBehindVehicle(
        vehicleState.x,
        surfaceHeightAt(vehicleState.x, vehicleState.z),
        vehicleState.z,
        vehicleState.heading
      );
    };

    const setPose = (x: number, z: number, heading: number) => {
      vehicleState = {
        ...createInitialVehicleState(),
        x,
        z,
        heading,
        speed: 0,
      };
      vehicle.resetTracks();
      clearAllInputs();
      camRig.snapBehindVehicle(x, surfaceHeightAt(x, z), z, heading);
    };

    const focusDestination = (id: DestinationId) => {
      const dest = WORLD_DESTINATIONS.find((d) => d.id === id);
      if (!dest) return;
      const angleToCenter = Math.atan2(-dest.x, -dest.z);
      const offsetDist = Math.max(3.8, dest.triggerRadius * 0.65);
      const vx = dest.x + Math.sin(angleToCenter) * offsetDist;
      const vz = dest.z + Math.cos(angleToCenter) * offsetDist;
      const heading = Math.atan2(vx - dest.x, vz - dest.z);
      setPose(vx, vz, heading);
    };

    controllerRef.current = {
      resetVehicle,
      focusDestination,
      setPose,
      getPose: () => ({
        x: vehicleState.x,
        z: vehicleState.z,
        heading: vehicleState.heading,
      }),
      setTouchInput: (k, pressed) => {
        touchInput[k] = pressed;
      },
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const isTypingInForm = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingInForm(e)) return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (modeRef.current === 'playing' || modeRef.current === 'paused') {
          e.preventDefault();
          clearAllInputs();
          onTogglePauseRef.current();
          return;
        }
      }

      if (modeRef.current !== 'playing') return;

      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          keyInput.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          keyInput.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          keyInput.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          keyInput.right = true;
          break;
        case 'Space':
          e.preventDefault();
          keyInput.handbrake = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          keyInput.boost = true;
          break;
        case 'KeyE':
          if (!e.repeat && currentTriggerDest) {
            e.preventDefault();
            clearAllInputs();
            onInteractRef.current(currentTriggerDest);
          }
          break;
        case 'KeyF':
          if (
            !e.repeat &&
            currentTriggerDest &&
            hasWalkableInterior(currentTriggerDest.id) &&
            onEnterInteriorRef.current
          ) {
            e.preventDefault();
            clearAllInputs();
            onEnterInteriorRef.current(currentTriggerDest);
          }
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          keyInput.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          keyInput.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          keyInput.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          keyInput.right = false;
          break;
        case 'Space':
          keyInput.handbrake = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          keyInput.boost = false;
          break;
      }
    };

    const onVisibilityOrBlur = () => {
      clearAllInputs();
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (composer) {
        composer.setSize(w, h);
      } else {
        renderer.setSize(w, h);
      }
      if (modeRef.current === 'playing' || modeRef.current === 'intro' || modeRef.current === 'panel') {
        renderFrame();
      }
    };

    let isOrbitDragging = false;
    let lastPtrX = 0;
    let lastPtrY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (modeRef.current !== 'playing') return;
      isOrbitDragging = true;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isOrbitDragging || modeRef.current !== 'playing') return;
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      camRig.addOrbitDelta(-dx * 0.006, dy * 0.004);
    };

    const onPointerUp = () => {
      isOrbitDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (modeRef.current !== 'playing') return;
      camRig.addZoomDelta(e.deltaY * 0.004);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onVisibilityOrBlur);
    document.addEventListener('visibilitychange', onVisibilityOrBlur);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let lastAppliedQuality: GraphicsQuality = qualityRef.current;
    let lastAppliedAtmosphere: AtmospherePreset = atmosphereRef.current;
    let lastAppliedCameraDistance: CameraDistancePreset = cameraDistanceRef.current;
    let lastAppliedFinish: VehicleFinishId = finishRef.current;

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastHudEmit = 0;
    let lastTriggerId: DestinationId | null = null;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      const curMode = modeRef.current;

      if (lastAppliedQuality !== qualityRef.current) {
        lastAppliedQuality = qualityRef.current;
        env.setQuality(lastAppliedQuality, isSoftwareGl);
        snow.setQuality(lastAppliedQuality);
        const nextPixelRatio = getRenderPixelRatio(lastAppliedQuality);
        const width = container.clientWidth || window.innerWidth;
        const height = container.clientHeight || window.innerHeight;
        if (composer) {
          composer.setPixelRatio(nextPixelRatio);
        } else {
          renderer.setPixelRatio(nextPixelRatio);
          renderer.setSize(width, height);
        }
        renderer.shadowMap.needsUpdate = !isSoftwareGl && lastAppliedQuality !== 'low';
        if (ssaoPass) ssaoPass.enabled = lastAppliedQuality === 'high';
        if (bloomPass) bloomPass.enabled = lastAppliedQuality !== 'low';
      }

      if (lastAppliedAtmosphere !== atmosphereRef.current) {
        lastAppliedAtmosphere = atmosphereRef.current;
        env.setAtmosphere(lastAppliedAtmosphere);
      }

      if (lastAppliedCameraDistance !== cameraDistanceRef.current) {
        lastAppliedCameraDistance = cameraDistanceRef.current;
        camRig.setDistancePreset(lastAppliedCameraDistance);
      }

      if (lastAppliedFinish !== finishRef.current) {
        lastAppliedFinish = finishRef.current;
        vehicle.setFinish(lastAppliedFinish);
      }

      if (
        (prevMode === 'intro' || prevMode === 'garage' || prevMode === 'interior') &&
        curMode === 'playing'
      ) {
        clearAllInputs();
        camRig.snapBehindVehicle(
          vehicleState.x,
          surfaceHeightAt(vehicleState.x, vehicleState.z),
          vehicleState.z,
          vehicleState.heading
        );
      }
      prevMode = curMode;

      // Suspend outdoor WebGL render while full-screen Portfolio, Garage, or Interior WebGL view is active
      if (curMode === 'portfolio' || curMode === 'garage' || curMode === 'interior') {
        if (isSoftwareGl) frameId = window.setTimeout(tick, 180);
        else frameId = requestAnimationFrame(tick);
        return;
      }

      if (curMode !== 'paused') {
        elapsed += dt;
      }

      if (curMode === 'playing') {
        const combinedInput: VehicleInputState = {
          forward: keyInput.forward || touchInput.forward,
          backward: keyInput.backward || touchInput.backward,
          left: keyInput.left || touchInput.left,
          right: keyInput.right || touchInput.right,
          handbrake: keyInput.handbrake || touchInput.handbrake,
          boost: keyInput.boost || touchInput.boost,
        };
        vehicleState = stepVehiclePhysics(
          vehicleState,
          combinedInput,
          dt,
          allCircleObstacles,
          undefined,
          allBoxObstacles
        );
        if (vehicleState.collisionImpact > 0.14) {
          audioManager.playCollisionThud(vehicleState.collisionImpact);
        }
      } else if (curMode === 'panel') {
        vehicleState = stepVehiclePhysics(
          vehicleState,
          { forward: false, backward: false, left: false, right: false, handbrake: true, boost: false },
          dt,
          allCircleObstacles,
          undefined,
          allBoxObstacles
        );
      }

      const vehicleY = surfaceHeightAt(vehicleState.x, vehicleState.z);
      vehicle.update(vehicleState, dt, headlightsRef.current, env.getHeadlightScale());

      const triggerInfo = destinations.update(
        vehicleState.x,
        vehicleState.z,
        visitedRef.current,
        elapsed
      );
      currentTriggerDest = triggerInfo.activeTrigger;

      const activePanelDest =
        curMode === 'panel' && activeDestRef.current
          ? WORLD_DESTINATIONS.find((d) => d.id === activeDestRef.current) || null
          : null;

      if (curMode === 'intro') {
        camRig.updateIntro(dt, reducedMotionRef.current ? 0 : elapsed, vehicleState.x, vehicleState.z);
      } else {
        camRig.updateChase(
          dt,
          vehicleState.x,
          vehicleY,
          vehicleState.z,
          vehicleState.heading,
          vehicleState.speed,
          vehicleState.isBoosting,
          activePanelDest,
          allCircleObstacles,
          allBoxObstacles,
          vehicleState.collisionImpact
        );
      }

      if (snowEnabledRef.current && !reducedMotionRef.current && curMode !== 'paused') {
        snow.update(dt, vehicleState.x, vehicleState.z, 0.45);
      }

      env.update(reducedMotionRef.current ? 0 : elapsed, vehicleState.x, vehicleState.z);
      audioManager.updateDriving(
        curMode === 'playing' ? vehicleState.speed : 0,
        vehicleState.isBoosting,
        vehicleState.surface
      );

      if (composer && !isSoftwareGl && qualityRef.current !== 'low') {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      const triggerId = triggerInfo.activeTrigger?.id ?? null;
      if (now - lastHudEmit > 100 || triggerId !== lastTriggerId) {
        lastHudEmit = now;
        lastTriggerId = triggerId;
        onTelemetryRef.current({
          x: vehicleState.x,
          z: vehicleState.z,
          heading: vehicleState.heading,
          speedKmh: Math.round(Math.abs(vehicleState.speed) * 3.6),
          boostEnergy: vehicleState.boostEnergy,
          gear: vehicleState.gear,
          surface: vehicleState.surface,
          isBoosting: vehicleState.isBoosting,
          isBraking: vehicleState.isBraking,
          nearest: triggerInfo.nearest,
          distance: Math.round(triggerInfo.distance),
          activeTrigger: triggerInfo.activeTrigger,
          canEnterInterior: hasWalkableInterior(triggerInfo.activeTrigger?.id),
        });
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controllerRef.current = null;

      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onVisibilityOrBlur);
      document.removeEventListener('visibilitychange', onVisibilityOrBlur);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      composer?.dispose();
      terrain.dispose();
      roads.dispose();
      env.dispose();
      destinations.dispose();
      navWorld.dispose();
      vehicle.dispose();
      snow.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [audioManager, controllerRef]);

  return (
    <div
      ref={mountRef}
      data-testid="snow-world-canvas"
      className="fixed inset-0 z-0 w-full h-full overflow-hidden bg-[#08090A]"
    />
  );
}
