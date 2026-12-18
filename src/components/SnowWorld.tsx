import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { WORLD_DESTINATIONS, type DestinationId, type WorldDestination } from '../data/portfolioData';
import { buildTerrain, groundHeightAt } from '../world/Terrain';
import { buildRoadNetwork } from '../world/Roads';
import { buildEnvironment, type AtmospherePreset } from '../world/Environment';
import { buildVehicle } from '../world/Vehicle';
import { createFollowCamera, type CameraDistancePreset } from '../world/FollowCamera';
import { buildSnowParticles, type GraphicsQuality } from '../world/SnowParticles';
import { buildLocationTriggers } from '../world/LocationTrigger';
import {
  createInitialVehicleState,
  stepVehiclePhysics,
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
  nearest: WorldDestination;
  distance: number;
  activeTrigger: WorldDestination | null;
}

export interface WorldController {
  resetVehicle: () => void;
  focusDestination: (id: DestinationId) => void;
  setTouchInput: (key: keyof VehicleInputState, pressed: boolean) => void;
}

interface SnowWorldProps {
  mode: 'intro' | 'playing' | 'paused' | 'panel' | 'portfolio';
  activeDestinationId: DestinationId | null;
  visitedIds: ReadonlySet<DestinationId>;
  quality: GraphicsQuality;
  atmosphere: AtmospherePreset;
  cameraDistance: CameraDistancePreset;
  headlightsOn: boolean;
  snowEnabled: boolean;
  reducedMotion: boolean;
  audioManager: AudioManager;
  controllerRef: React.MutableRefObject<WorldController | null>;
  onTelemetry: (telemetry: HudTelemetry) => void;
  onInteract: (dest: WorldDestination) => void;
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

export default function SnowWorld({
  mode,
  activeDestinationId,
  visitedIds,
  quality,
  atmosphere,
  cameraDistance,
  headlightsOn,
  snowEnabled,
  reducedMotion,
  audioManager,
  controllerRef,
  onTelemetry,
  onInteract,
  onTogglePause,
  onWebGLUnavailable,
}: SnowWorldProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Store reactive props in refs so WebGLRenderer and Scene mount once without teardown
  const modeRef = useRef(mode);
  const activeDestRef = useRef(activeDestinationId);
  const visitedRef = useRef(visitedIds);
  const qualityRef = useRef(quality);
  const atmosphereRef = useRef(atmosphere);
  const cameraDistanceRef = useRef(cameraDistance);
  const headlightsRef = useRef(headlightsOn);
  const snowEnabledRef = useRef(snowEnabled);
  const reducedMotionRef = useRef(reducedMotion);
  const onTelemetryRef = useRef(onTelemetry);
  const onInteractRef = useRef(onInteract);
  const onTogglePauseRef = useRef(onTogglePause);
  const onWebGLUnavailableRef = useRef(onWebGLUnavailable);

  modeRef.current = mode;
  activeDestRef.current = activeDestinationId;
  visitedRef.current = visitedIds;
  qualityRef.current = quality;
  atmosphereRef.current = atmosphere;
  cameraDistanceRef.current = cameraDistance;
  headlightsRef.current = headlightsOn;
  snowEnabledRef.current = snowEnabled;
  reducedMotionRef.current = reducedMotion;
  onTelemetryRef.current = onTelemetry;
  onInteractRef.current = onInteract;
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

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, qualityRef.current === 'low' ? 1.25 : 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl && qualityRef.current !== 'low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      onWebGLUnavailableRef.current();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      56,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.2,
      360
    );

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Build modular 3D world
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
    const navWorld = buildWorldDestinationsSafe(scene, isSoftwareGl);
    const vehicle = buildVehicle(scene, isSoftwareGl);
    const snow = buildSnowParticles(scene, qualityRef.current);
    const camRig = createFollowCamera(camera);
    camRig.setDistancePreset(cameraDistanceRef.current);

    const allObstacles = [...env.obstacles, ...navWorld.obstacles];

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
        groundHeightAt(vehicleState.x, vehicleState.z),
        vehicleState.z,
        vehicleState.heading
      );
    };

    const focusDestination = (id: DestinationId) => {
      const dest = WORLD_DESTINATIONS.find((d) => d.id === id);
      if (!dest) return;
      // Place vehicle neatly on the approach side of the destination trigger ring facing the landmark
      const angleToCenter = Math.atan2(-dest.x, -dest.z);
      const offsetDist = Math.max(3.5, dest.triggerRadius * 0.65);
      const vx = dest.x + Math.sin(angleToCenter) * offsetDist;
      const vz = dest.z + Math.cos(angleToCenter) * offsetDist;
      const heading = Math.atan2(vx - dest.x, vz - dest.z);
      vehicleState = {
        ...createInitialVehicleState(),
        x: vx,
        z: vz,
        heading,
        speed: 0,
      };
      clearAllInputs();
      camRig.snapBehindVehicle(vx, groundHeightAt(vx, vz), vz, heading);
    };

    controllerRef.current = {
      resetVehicle,
      focusDestination,
      setTouchInput: (k, pressed) => {
        touchInput[k] = pressed;
      },
    };

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Window keyboard controls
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
      renderer.setSize(w, h);
      if (modeRef.current !== 'portfolio') {
        renderer.render(scene, camera);
      }
    };

    // Pointer drag orbit inspection when stationary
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

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onVisibilityOrBlur);
    document.addEventListener('visibilitychange', onVisibilityOrBlur);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // Sync quality, atmosphere, and camera distance changes without recreating WebGL context
    let lastAppliedQuality: GraphicsQuality = qualityRef.current;
    let lastAppliedAtmosphere: AtmospherePreset = atmosphereRef.current;
    let lastAppliedCameraDistance: CameraDistancePreset = cameraDistanceRef.current;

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

      // Apply quality, atmosphere & camera distance updates on change
      if (lastAppliedQuality !== qualityRef.current) {
        lastAppliedQuality = qualityRef.current;
        env.setQuality(lastAppliedQuality, isSoftwareGl);
        snow.setQuality(lastAppliedQuality);
        renderer.setPixelRatio(
          isSoftwareGl
            ? 1
            : Math.min(window.devicePixelRatio || 1, lastAppliedQuality === 'low' ? 1.25 : 2)
        );
      }

      if (lastAppliedAtmosphere !== atmosphereRef.current) {
        lastAppliedAtmosphere = atmosphereRef.current;
        env.setAtmosphere(lastAppliedAtmosphere);
      }

      if (lastAppliedCameraDistance !== cameraDistanceRef.current) {
        lastAppliedCameraDistance = cameraDistanceRef.current;
        camRig.setDistancePreset(lastAppliedCameraDistance);
      }

      if (prevMode === 'intro' && curMode === 'playing') {
        clearAllInputs();
        camRig.snapBehindVehicle(
          vehicleState.x,
          groundHeightAt(vehicleState.x, vehicleState.z),
          vehicleState.z,
          vehicleState.heading
        );
      }
      prevMode = curMode;

      // Skip rendering when full-screen conventional portfolio view is open
      if (curMode === 'portfolio') {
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
        vehicleState = stepVehiclePhysics(vehicleState, combinedInput, dt, allObstacles);
      } else if (curMode === 'panel') {
        // Gentle coast to zero if opened while moving
        vehicleState = stepVehiclePhysics(
          vehicleState,
          { forward: false, backward: false, left: false, right: false, handbrake: true, boost: false },
          dt,
          allObstacles
        );
      }

      const vehicleY = groundHeightAt(vehicleState.x, vehicleState.z);
      vehicle.update(vehicleState, dt, headlightsRef.current);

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
          allObstacles
        );
      }

      if (snowEnabledRef.current && !reducedMotionRef.current && curMode !== 'paused') {
        snow.update(dt, vehicleState.x, vehicleState.z, 0.45);
      }

      env.update(reducedMotionRef.current ? 0 : elapsed, vehicleState.x, vehicleState.z);
      audioManager.updateDriving(curMode === 'playing' ? vehicleState.speed : 0, vehicleState.isBoosting);

      renderer.render(scene, camera);

      // Throttled HUD telemetry updates (<= 10Hz + immediate on trigger transition)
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
          nearest: triggerInfo.nearest,
          distance: Math.round(triggerInfo.distance),
          activeTrigger: triggerInfo.activeTrigger,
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
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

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

// Helper import placed cleanly so buildWorldDestinations is bundled directly
import { buildWorldDestinations } from '../world/WorldNavigation';
function buildWorldDestinationsSafe(scene: THREE.Scene, isSoftwareGl: boolean) {
  return buildWorldDestinations(scene, isSoftwareGl);
}
