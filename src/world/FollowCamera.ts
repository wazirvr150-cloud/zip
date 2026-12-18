import * as THREE from 'three';
import { surfaceHeightAt } from './Surface';
import type { ObstacleBox, ObstacleCircle } from './VehiclePhysics';
import type { WorldDestination } from '../data/portfolioData';

export type CameraDistancePreset = 'close' | 'standard' | 'far';

export interface CameraRig {
  setDistancePreset: (preset: CameraDistancePreset) => void;
  addOrbitDelta: (deltaAzimuth: number, deltaPitch: number) => void;
  addZoomDelta: (deltaDist: number) => void;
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
    obstacles?: readonly ObstacleCircle[],
    boxObstacles?: readonly ObstacleBox[],
    collisionImpact?: number
  ) => void;
  snapBehindVehicle: (vehicleX: number, vehicleY: number, vehicleZ: number, heading: number) => void;
}

const DISTANCE_MULT: Record<CameraDistancePreset, { dist: number; height: number }> = {
  close: { dist: 7.2, height: 3.15 },
  standard: { dist: 9.4, height: 3.95 },
  far: { dist: 12.6, height: 5.1 },
};

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();

function pointInsideBox(x: number, z: number, box: ObstacleBox, pad: number): boolean {
  const cosR = Math.cos(-box.rotY);
  const sinR = Math.sin(-box.rotY);
  const dx = x - box.x;
  const dz = z - box.z;
  const lx = dx * cosR - dz * sinR;
  const lz = dx * sinR + dz * cosR;
  return Math.abs(lx) < box.halfW + pad && Math.abs(lz) < box.halfD + pad;
}

export function createFollowCamera(camera: THREE.PerspectiveCamera): CameraRig {
  const currentPos = new THREE.Vector3(0, 4.2, 52);
  const currentTarget = new THREE.Vector3(0, 1.5, 36);
  let initialized = false;
  let distancePreset: CameraDistancePreset = 'standard';

  let orbitActive = false;
  let orbitAzimuth = 0;
  let orbitPitch = 0.28;
  let orbitZoomOffset = 0;
  let trauma = 0;

  const setDistancePreset = (preset: CameraDistancePreset) => {
    distancePreset = preset;
  };

  const addOrbitDelta = (deltaAzimuth: number, deltaPitch: number) => {
    orbitActive = true;
    orbitAzimuth += deltaAzimuth;
    orbitPitch = THREE.MathUtils.clamp(orbitPitch + deltaPitch, 0.08, 0.72);
  };

  const addZoomDelta = (deltaDist: number) => {
    orbitZoomOffset = THREE.MathUtils.clamp(orbitZoomOffset + deltaDist, -2.5, 4.5);
  };

  const resetOrbit = () => {
    orbitActive = false;
    orbitAzimuth = 0;
    orbitPitch = 0.28;
    orbitZoomOffset = 0;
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
      Math.max(
        vehicleY + cfg.height,
        surfaceHeightAt(vehicleX + backX * cfg.dist, vehicleZ + backZ * cfg.dist) + 1.6
      ),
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
    const vh = surfaceHeightAt(vehicleX, vehicleZ);
    const orbitAngle = Math.sin(elapsed * 0.18) * 0.65 - 0.55;
    const rad = 9.5;
    _desiredPos.set(
      vehicleX + Math.sin(orbitAngle) * rad,
      vh + 2.65 + Math.sin(elapsed * 0.25) * 0.35,
      vehicleZ + Math.cos(orbitAngle) * rad
    );
    _desiredTarget.set(vehicleX - 1.2, vh + 1.35, vehicleZ - 6.5);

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

  const resolveCameraOcclusion = (
    focusX: number,
    focusY: number,
    focusZ: number,
    desired: THREE.Vector3,
    obstacles?: readonly ObstacleCircle[],
    boxObstacles?: readonly ObstacleBox[]
  ) => {
    const dx = desired.x - focusX;
    const dy = desired.y - focusY;
    const dz = desired.z - focusZ;
    const totalLen = Math.hypot(dx, dy, dz);
    if (totalLen < 2.2) return;

    let minScale = 1.0;
    const steps = 8;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const sx = focusX + dx * t;
      const sy = focusY + dy * t;
      const sz = focusZ + dz * t;
      const groundY = surfaceHeightAt(sx, sz);
      if (sy < groundY + 1.25) {
        desired.y = Math.max(desired.y, groundY + 1.45);
      }

      if (s >= 2) {
        if (boxObstacles && sy < groundY + 4.8) {
          for (let i = 0; i < boxObstacles.length; i++) {
            if (pointInsideBox(sx, sz, boxObstacles[i], 0.75)) {
              minScale = Math.min(minScale, Math.max(0.38, t - 0.1));
            }
          }
        }
        if (obstacles) {
          for (let i = 0; i < obstacles.length; i++) {
            const obs = obstacles[i];
            if (obs.radius > 1.4 && Math.hypot(sx - obs.x, sz - obs.z) < obs.radius + 0.75) {
              minScale = Math.min(minScale, Math.max(0.38, t - 0.1));
            }
          }
        }
      }
    }

    if (minScale < 1.0) {
      desired.set(focusX + dx * minScale, focusY + dy * minScale, focusZ + dz * minScale);
      const gY = surfaceHeightAt(desired.x, desired.z);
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
    obstacles?: readonly ObstacleCircle[],
    boxObstacles?: readonly ObstacleBox[],
    collisionImpact = 0
  ) => {
    if (collisionImpact > 0.08) {
      trauma = Math.min(1, trauma + collisionImpact * 0.65);
    }
    trauma = Math.max(0, trauma - dt * 2.1);

    if (cinematicDest) {
      const dy = surfaceHeightAt(cinematicDest.x, cinematicDest.z);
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
      if (orbitActive && Math.abs(speed) > 1.4) {
        orbitActive = false;
        orbitAzimuth = 0;
      }

      const cfg = DISTANCE_MULT[distancePreset];
      if (orbitActive) {
        const orbitRadius = Math.max(4.6, cfg.dist * 0.88 + orbitZoomOffset);
        const yaw = heading + orbitAzimuth;
        const ox = vehicleX + Math.sin(yaw) * Math.cos(orbitPitch) * orbitRadius;
        const oz = vehicleZ + Math.cos(yaw) * Math.cos(orbitPitch) * orbitRadius;
        const oy = vehicleY + 1.35 + Math.sin(orbitPitch) * orbitRadius;
        _desiredPos.set(ox, Math.max(oy, surfaceHeightAt(ox, oz) + 1.35), oz);
        _desiredTarget.set(vehicleX, vehicleY + 1.15, vehicleZ);
      } else {
        const backX = Math.sin(heading);
        const backZ = Math.cos(heading);
        const speedRatio = Math.min(1, Math.abs(speed) / 30);
        const followDist = Math.max(4.8, cfg.dist + orbitZoomOffset + speedRatio * 1.9);
        const followHeight = cfg.height + speedRatio * 0.62;

        const rawX = vehicleX + backX * followDist;
        const rawZ = vehicleZ + backZ * followDist;
        const groundUnderCam = surfaceHeightAt(rawX, rawZ);
        const desiredY = Math.max(vehicleY + followHeight, groundUnderCam + 1.85);

        _desiredPos.set(rawX, desiredY, rawZ);
        _desiredTarget.set(
          vehicleX - backX * (3.2 + speedRatio * 2.1),
          vehicleY + 1.35,
          vehicleZ - backZ * (3.2 + speedRatio * 2.1)
        );
      }

      resolveCameraOcclusion(
        vehicleX,
        vehicleY + 1.25,
        vehicleZ,
        _desiredPos,
        obstacles,
        boxObstacles
      );
    }

    const posAlpha = 1 - Math.exp(-(cinematicDest ? 3.4 : orbitActive ? 8.5 : 5.8) * dt);
    const targetAlpha = 1 - Math.exp(-(cinematicDest ? 3.8 : 9.2) * dt);
    currentPos.lerp(_desiredPos, posAlpha);
    currentTarget.lerp(_desiredTarget, targetAlpha);

    const shake = trauma * trauma * 0.24;
    camera.position.set(
      currentPos.x + (Math.random() - 0.5) * shake,
      currentPos.y + (Math.random() - 0.5) * shake * 0.65,
      currentPos.z + (Math.random() - 0.5) * shake
    );
    camera.lookAt(currentTarget);

    const desiredFov = cinematicDest ? 50 : isBoosting ? 64 : 56 + Math.min(5, Math.abs(speed) * 0.16);
    if (Math.abs(camera.fov - desiredFov) > 0.05) {
      camera.fov += (desiredFov - camera.fov) * (1 - Math.exp(-5.0 * dt));
      camera.updateProjectionMatrix();
    }
  };

  return {
    setDistancePreset,
    addOrbitDelta,
    addZoomDelta,
    resetOrbit,
    updateIntro,
    updateChase,
    snapBehindVehicle,
  };
}
