import * as THREE from 'three';
import { groundHeightAt } from './Terrain';
import type { ObstacleCircle } from './VehiclePhysics';
import type { WorldDestination } from '../data/portfolioData';

export type CameraDistancePreset = 'close' | 'standard' | 'far';

export interface CameraRig {
  setDistancePreset: (preset: CameraDistancePreset) => void;
  addOrbitDelta: (deltaAzimuth: number, deltaPitch: number) => void;
  resetOrbit: () => void;
  updateIntro: (dt: number, elapsed: number, vehicleX: number, vehicleZ: number) => void;
  updateChase: (
    dt: number,
    vehicleX: number,
    vehicleY: number,
    vehicleZ: number,
    heading: number,
    speed: number,
    isBoosting: boolean,
    cinematicDest: WorldDestination | null,
    obstacles?: readonly ObstacleCircle[]
  ) => void;
  snapBehindVehicle: (vehicleX: number, vehicleY: number, vehicleZ: number, heading: number) => void;
}

const DISTANCE_MULT: Record<CameraDistancePreset, { dist: number; height: number }> = {
  close: { dist: 6.9, height: 3.1 },
  standard: { dist: 9.1, height: 3.9 },
  far: { dist: 12.2, height: 5.0 },
};

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();

export function createFollowCamera(camera: THREE.PerspectiveCamera): CameraRig {
  const currentPos = new THREE.Vector3(0, 4.2, 52);
  const currentTarget = new THREE.Vector3(0, 1.5, 36);
  let initialized = false;
  let distancePreset: CameraDistancePreset = 'standard';

  // Orbit inspection state (active when stationary + user drags)
  let orbitActive = false;
  let orbitAzimuth = 0;
  let orbitPitch = 0.28;

  const setDistancePreset = (preset: CameraDistancePreset) => {
    distancePreset = preset;
  };

  const addOrbitDelta = (deltaAzimuth: number, deltaPitch: number) => {
    orbitActive = true;
    orbitAzimuth += deltaAzimuth;
    orbitPitch = THREE.MathUtils.clamp(orbitPitch + deltaPitch, 0.1, 0.72);
  };

  const resetOrbit = () => {
    orbitActive = false;
    orbitAzimuth = 0;
    orbitPitch = 0.28;
  };

  const snapBehindVehicle = (
    vehicleX: number,
    vehicleY: number,
    vehicleZ: number,
    heading: number
  ) => {
    resetOrbit();
    const backX = Math.sin(heading);
    const backZ = Math.cos(heading);
    const cfg = DISTANCE_MULT[distancePreset];
    currentPos.set(
      vehicleX + backX * cfg.dist,
      Math.max(vehicleY + cfg.height, groundHeightAt(vehicleX + backX * cfg.dist, vehicleZ + backZ * cfg.dist) + 1.6),
      vehicleZ + backZ * cfg.dist
    );
    currentTarget.set(vehicleX - backX * 4, vehicleY + 1.4, vehicleZ - backZ * 4);
    camera.position.copy(currentPos);
    camera.lookAt(currentTarget);
    camera.fov = 56;
    camera.updateProjectionMatrix();
    initialized = true;
  };

  const updateIntro = (dt: number, elapsed: number, vehicleX: number, vehicleZ: number) => {
    const vh = groundHeightAt(vehicleX, vehicleZ);
    const sway = Math.sin(elapsed * 0.22) * 3.2;
    _desiredPos.set(vehicleX - 6.8 + sway, vh + 2.85, vehicleZ + 7.4);
    _desiredTarget.set(vehicleX + 0.8, vh + 1.35, vehicleZ - 14);

    if (!initialized) {
      currentPos.copy(_desiredPos);
      currentTarget.copy(_desiredTarget);
      initialized = true;
    } else {
      const k = 1 - Math.exp(-2.8 * dt);
      currentPos.lerp(_desiredPos, k);
      currentTarget.lerp(_desiredTarget, k);
    }

    camera.position.copy(currentPos);
    camera.lookAt(currentTarget);
  };

  /**
   * Collision-aware pull-in along the camera ray so terrain ridges or building walls
   * never block the view of the vehicle.
   */
  const resolveCameraOcclusion = (
    focusX: number,
    focusY: number,
    focusZ: number,
    desired: THREE.Vector3,
    obstacles?: readonly ObstacleCircle[]
  ) => {
    const dx = desired.x - focusX;
    const dy = desired.y - focusY;
    const dz = desired.z - focusZ;
    const totalLen = Math.hypot(dx, dy, dz);
    if (totalLen < 2.2) return;

    let minScale = 1.0;
    const steps = 6;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const sx = focusX + dx * t;
      const sy = focusY + dy * t;
      const sz = focusZ + dz * t;
      const groundY = groundHeightAt(sx, sz);
      if (sy < groundY + 1.25) {
        desired.y = Math.max(desired.y, groundY + 1.45);
      }

      if (obstacles && s >= 2) {
        for (let i = 0; i < obstacles.length; i++) {
          const obs = obstacles[i];
          // Check obstacle pillars up to reasonable roof height
          if (obs.radius > 1.8 && Math.hypot(sx - obs.x, sz - obs.z) < obs.radius + 0.8) {
            minScale = Math.min(minScale, Math.max(0.38, t - 0.12));
          }
        }
      }
    }

    if (minScale < 1.0) {
      desired.set(focusX + dx * minScale, focusY + dy * minScale, focusZ + dz * minScale);
      const gY = groundHeightAt(desired.x, desired.z);
      if (desired.y < gY + 1.4) desired.y = gY + 1.4;
    }
  };

  const updateChase = (
    dt: number,
    vehicleX: number,
    vehicleY: number,
    vehicleZ: number,
    heading: number,
    speed: number,
    isBoosting: boolean,
    cinematicDest: WorldDestination | null,
    obstacles?: readonly ObstacleCircle[]
  ) => {
    if (cinematicDest) {
      const dy = groundHeightAt(cinematicDest.x, cinematicDest.z);
      _desiredPos.set(
        cinematicDest.x + cinematicDest.cameraOffset[0],
        dy + cinematicDest.cameraOffset[1],
        cinematicDest.z + cinematicDest.cameraOffset[2]
      );
      _desiredTarget.set(
        cinematicDest.x + cinematicDest.lookOffset[0],
        dy + cinematicDest.lookOffset[1],
        cinematicDest.z + cinematicDest.lookOffset[2]
      );
    } else {
      // Auto-blend out of orbit mode once vehicle begins driving
      if (orbitActive && Math.abs(speed) > 1.2) {
        orbitActive = false;
        orbitAzimuth = 0;
      }

      const cfg = DISTANCE_MULT[distancePreset];
      if (orbitActive) {
        const orbitRadius = cfg.dist * 0.85;
        const yaw = heading + orbitAzimuth;
        const ox = vehicleX + Math.sin(yaw) * Math.cos(orbitPitch) * orbitRadius;
        const oz = vehicleZ + Math.cos(yaw) * Math.cos(orbitPitch) * orbitRadius;
        const oy = vehicleY + 1.3 + Math.sin(orbitPitch) * orbitRadius;
        _desiredPos.set(ox, Math.max(oy, groundHeightAt(ox, oz) + 1.35), oz);
        _desiredTarget.set(vehicleX, vehicleY + 1.15, vehicleZ);
      } else {
        const backX = Math.sin(heading);
        const backZ = Math.cos(heading);
        const speedRatio = Math.min(1, Math.abs(speed) / 28);
        const followDist = cfg.dist + speedRatio * 1.9;
        const followHeight = cfg.height + speedRatio * 0.65;

        const rawX = vehicleX + backX * followDist;
        const rawZ = vehicleZ + backZ * followDist;
        const groundUnderCam = groundHeightAt(rawX, rawZ);
        const camY = Math.max(vehicleY + followHeight, groundUnderCam + 1.6);

        _desiredPos.set(rawX, camY, rawZ);
        _desiredTarget.set(
          vehicleX - backX * (3.5 + speedRatio * 2.5),
          vehicleY + 1.35,
          vehicleZ - backZ * (3.5 + speedRatio * 2.5)
        );
      }

      resolveCameraOcclusion(vehicleX, vehicleY + 1.4, vehicleZ, _desiredPos, obstacles);
    }

    const posAlpha = 1 - Math.exp(-(cinematicDest ? 3.2 : 6.0) * dt);
    const lookAlpha = 1 - Math.exp(-(cinematicDest ? 3.6 : 7.8) * dt);
    currentPos.lerp(_desiredPos, posAlpha);
    currentTarget.lerp(_desiredTarget, lookAlpha);

    camera.position.copy(currentPos);
    camera.lookAt(currentTarget);

    const targetFov = cinematicDest
      ? 50
      : 55 + (isBoosting ? 6.5 : 0) + Math.min(4.5, Math.abs(speed) * 0.14);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5, dt);
      camera.updateProjectionMatrix();
    }
  };

  return {
    setDistancePreset,
    addOrbitDelta,
    resetOrbit,
    updateIntro,
    updateChase,
    snapBehindVehicle,
  };
}
