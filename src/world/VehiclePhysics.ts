import { getSurfaceTypeAt, surfaceHeightAt, type DrivingSurface } from './Surface';

export interface ObstacleCircle {
  x: number;
  z: number;
  radius: number;
}

export interface ObstacleBox {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotY: number;
}

export type GearMode = 'P' | 'R' | 'N' | 'D';

export interface VehicleInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  handbrake: boolean;
  boost: boolean;
}

export interface VehicleState {
  x: number;
  z: number;
  heading: number; // 0 = facing -Z (north)
  speed: number; // signed longitudinal velocity (m/s) along heading
  vx: number; // world X velocity (m/s)
  vz: number; // world Z velocity (m/s)
  lateralSlip: number; // lateral drift/slip m/s across chassis right axis
  steerAngle: number; // front wheel angle in radians
  wheelSpin: number; // cumulative wheel rotation
  pitch: number; // acceleration/brake body pitch
  roll: number; // cornering body roll
  suspensionHeave: number; // vertical spring travel (meters)
  suspensionVel: number; // vertical spring velocity
  boostEnergy: number; // 0..1
  surface: DrivingSurface;
  gear: GearMode;
  collisionImpact: number; // 0..1 frame impact impulse
  isBoosting: boolean;
  isBraking: boolean;
  isReversing: boolean;
}

export interface PhysicsConfig {
  maxSpeed: number;
  boostMaxSpeed: number;
  maxReverseSpeed: number;
  acceleration: number;
  boostAcceleration: number;
  brakeDeceleration: number;
  naturalDrag: number;
  handbrakeDrag: number;
  turnSpeed: number;
  worldRadius: number;
  vehicleRadius: number;
}

export const DEFAULT_PHYSICS_CONFIG: PhysicsConfig = {
  maxSpeed: 23.5,
  boostMaxSpeed: 33,
  maxReverseSpeed: 9.2,
  acceleration: 16.5,
  boostAcceleration: 27,
  brakeDeceleration: 25.5,
  naturalDrag: 4.8,
  handbrakeDrag: 23,
  turnSpeed: 2.18,
  worldRadius: 86,
  vehicleRadius: 1.65,
};

interface SurfacePhysicsProfile {
  maxSpeedMult: number;
  accelMult: number;
  dragMult: number;
  brakeMult: number;
  lateralGrip: number;
  steerAuthority: number;
  bumpAmp: number;
}

export const SURFACE_PHYSICS_PROFILES: Record<DrivingSurface, SurfacePhysicsProfile> = {
  asphalt: {
    maxSpeedMult: 1.0,
    accelMult: 1.0,
    dragMult: 0.9,
    brakeMult: 1.08,
    lateralGrip: 13.5, // High tire bite, grounded cornering
    steerAuthority: 1.0,
    bumpAmp: 0.004,
  },
  ice: {
    maxSpeedMult: 0.95,
    accelMult: 0.58,
    dragMult: 0.32, // Low rolling resistance -> glides long distance
    brakeMult: 0.42, // Much longer stopping distance on glare ice
    lateralGrip: 2.2, // Real drift & inertia slide on frozen lake
    steerAuthority: 0.54,
    bumpAmp: 0.003,
  },
  snow: {
    maxSpeedMult: 0.72, // Deep snow slows top velocity
    accelMult: 0.68,
    dragMult: 1.68, // Heavy snow rolling drag
    brakeMult: 0.88,
    lateralGrip: 6.2,
    steerAuthority: 0.76,
    bumpAmp: 0.016,
  },
};

export function createInitialVehicleState(): VehicleState {
  return {
    x: 0,
    z: 42,
    heading: 0,
    speed: 0,
    vx: 0,
    vz: 0,
    lateralSlip: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    suspensionHeave: 0,
    suspensionVel: 0,
    boostEnergy: 1,
    surface: 'asphalt',
    gear: 'P',
    collisionImpact: 0,
    isBoosting: false,
    isBraking: false,
    isReversing: false,
  };
}

export function stepVehiclePhysics(
  state: VehicleState,
  input: VehicleInputState,
  rawDt: number,
  obstacles: readonly ObstacleCircle[],
  config: PhysicsConfig = DEFAULT_PHYSICS_CONFIG,
  boxObstacles: readonly ObstacleBox[] = [],
  surfaceOverride?: DrivingSurface
): VehicleState {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  if (dt <= 0) return state;

  let {
    x,
    z,
    heading,
    vx,
    vz,
    steerAngle,
    wheelSpin,
    pitch,
    roll,
    suspensionHeave,
    suspensionVel,
    boostEnergy,
  } = state;

  const surface: DrivingSurface = surfaceOverride ?? getSurfaceTypeAt(x, z);
  const surf = SURFACE_PHYSICS_PROFILES[surface];

  const dirX = -Math.sin(heading);
  const dirZ = -Math.cos(heading);
  const rightX = Math.cos(heading);
  const rightZ = -Math.sin(heading);

  // Decompose current world velocity into chassis forward & lateral components
  let fwdSpeed = vx * dirX + vz * dirZ;
  let latSpeed = vx * rightX + vz * rightZ;

  // Heavy electric pickup speed-weighted steering angle
  const targetSteerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  const speedSteerLimit =
    (0.44 - Math.min(0.16, (Math.abs(fwdSpeed) / config.boostMaxSpeed) * 0.16)) *
    (0.7 + 0.3 * surf.steerAuthority);
  const targetSteerAngle = targetSteerInput * speedSteerLimit;
  steerAngle += (targetSteerAngle - steerAngle) * Math.min(1, dt * 9.5);

  const wantsBoost = input.boost && input.forward && !input.handbrake && boostEnergy > 0.04;
  const isBoosting = wantsBoost;

  if (isBoosting) {
    boostEnergy = Math.max(0, boostEnergy - dt * 0.32);
  } else {
    boostEnergy = Math.min(1, boostEnergy + dt * 0.16);
  }

  const maxFwd = (isBoosting ? config.boostMaxSpeed : config.maxSpeed) * surf.maxSpeedMult;
  const accelRate = (isBoosting ? config.boostAcceleration : config.acceleration) * surf.accelMult;

  let isBraking = false;
  let isReversing = false;
  const prevFwdSpeed = fwdSpeed;

  // Longitudinal slope gravity component along heading
  const hAhead = surfaceHeightAt(x + dirX * 1.4, z + dirZ * 1.4);
  const hBehind = surfaceHeightAt(x - dirX * 1.4, z - dirZ * 1.4);
  const slopeSin = Math.max(-0.35, Math.min(0.35, (hAhead - hBehind) / 2.8));
  const gravitySlopeAccel = -slopeSin * 9.2;

  if (input.handbrake) {
    isBraking = true;
    const decel = config.handbrakeDrag * surf.brakeMult * dt;
    if (Math.abs(fwdSpeed) <= decel) {
      fwdSpeed = 0;
    } else {
      fwdSpeed -= Math.sign(fwdSpeed) * decel;
    }
  } else if (input.forward && !input.backward) {
    if (fwdSpeed < -0.25) {
      isBraking = true;
      fwdSpeed += config.brakeDeceleration * surf.brakeMult * dt;
    } else {
      const headroom = Math.max(0.22, 1 - (fwdSpeed / maxFwd) * 0.45);
      fwdSpeed = Math.min(maxFwd, fwdSpeed + (accelRate * headroom + gravitySlopeAccel) * dt);
    }
  } else if (input.backward && !input.forward) {
    if (fwdSpeed > 0.45) {
      isBraking = true;
      fwdSpeed -= config.brakeDeceleration * surf.brakeMult * dt;
    } else {
      isReversing = true;
      const maxRev = config.maxReverseSpeed * surf.maxSpeedMult;
      fwdSpeed = Math.max(-maxRev, fwdSpeed - config.acceleration * 0.72 * surf.accelMult * dt);
    }
  } else {
    fwdSpeed += gravitySlopeAccel * dt;
    const drag = config.naturalDrag * surf.dragMult * dt;
    if (Math.abs(fwdSpeed) <= drag) {
      fwdSpeed = 0;
    } else {
      fwdSpeed -= Math.sign(fwdSpeed) * drag;
    }
  }

  if (fwdSpeed < -0.25) {
    isReversing = true;
  }

  // Yaw rotation scaled by speed and surface traction
  const speedRatio = Math.min(1, Math.abs(fwdSpeed) / 4.2);
  const steerDir = fwdSpeed >= -0.05 ? 1 : -1;
  const normalizedSteer = steerAngle / 0.44;
  if (Math.abs(fwdSpeed) > 0.16) {
    const yawDelta =
      normalizedSteer * config.turnSpeed * surf.steerAuthority * speedRatio * steerDir * dt;
    heading += yawDelta;
    // Rotate heading causes lateral velocity transfer unless tires grip strongly
    latSpeed += fwdSpeed * Math.sin(yawDelta) * (input.handbrake ? 1.15 : 0.68);
  }

  // Surface-specific lateral tire grip damping (Asphalt high bite, Ice long glide, Snow moderate)
  const effectiveGrip = input.handbrake ? surf.lateralGrip * 0.35 : surf.lateralGrip;
  latSpeed *= Math.exp(-effectiveGrip * dt);
  if (Math.abs(latSpeed) < 0.01) latSpeed = 0;

  // Reconstruct new heading axes & world velocity
  const nDirX = -Math.sin(heading);
  const nDirZ = -Math.cos(heading);
  const nRightX = Math.cos(heading);
  const nRightZ = -Math.sin(heading);

  vx = nDirX * fwdSpeed + nRightX * latSpeed;
  vz = nDirZ * fwdSpeed + nRightZ * latSpeed;

  let nextX = x + vx * dt;
  let nextZ = z + vz * dt;

  // Resolve 3D OBB building collisions + circular obstacle collisions with realistic sliding & impact
  let maxImpact = 0;

  for (let i = 0; i < boxObstacles.length; i++) {
    const box = boxObstacles[i];
    const cosR = Math.cos(-box.rotY);
    const sinR = Math.sin(-box.rotY);
    const dx = nextX - box.x;
    const dz = nextZ - box.z;

    const localX = dx * cosR - dz * sinR;
    const localZ = dx * sinR + dz * cosR;

    const clampedX = Math.max(-box.halfW, Math.min(box.halfW, localX));
    const clampedZ = Math.max(-box.halfD, Math.min(box.halfD, localZ));

    const diffX = localX - clampedX;
    const diffZ = localZ - clampedZ;
    const distSq = diffX * diffX + diffZ * diffZ;

    if (distSq < config.vehicleRadius * config.vehicleRadius) {
      let pushLocalX = 0;
      let pushLocalZ = 0;
      let nLocalX = 0;
      let nLocalZ = 0;

      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        nLocalX = diffX / dist;
        nLocalZ = diffZ / dist;
        const pen = config.vehicleRadius - dist;
        pushLocalX = nLocalX * pen;
        pushLocalZ = nLocalZ * pen;
      } else {
        // Center is inside box -> push out shortest face
        const penX = box.halfW - Math.abs(localX);
        const penZ = box.halfD - Math.abs(localZ);
        if (penX < penZ) {
          nLocalX = localX >= 0 ? 1 : -1;
          pushLocalX = nLocalX * (penX + config.vehicleRadius);
        } else {
          nLocalZ = localZ >= 0 ? 1 : -1;
          pushLocalZ = nLocalZ * (penZ + config.vehicleRadius);
        }
      }

      const cosW = Math.cos(box.rotY);
      const sinW = Math.sin(box.rotY);
      const worldPushX = pushLocalX * cosW - pushLocalZ * sinW;
      const worldPushZ = pushLocalX * sinW + pushLocalZ * cosW;
      const nx = nLocalX * cosW - nLocalZ * sinW;
      const nz = nLocalX * sinW + nLocalZ * cosW;

      nextX += worldPushX;
      nextZ += worldPushZ;

      const vn = vx * nx + vz * nz;
      if (vn < 0) {
        maxImpact = Math.max(maxImpact, Math.min(1, Math.abs(vn) / 14));
        vx -= 1.18 * vn * nx;
        vz -= 1.18 * vn * nz;
        vx *= 0.85;
        vz *= 0.85;
      }
    }
  }

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const minDist = obs.radius + config.vehicleRadius;
    const dx = nextX - obs.x;
    const dz = nextZ - obs.z;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist && distSq > 1e-6) {
      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const nz = dz / dist;
      nextX = obs.x + nx * minDist;
      nextZ = obs.z + nz * minDist;

      const vn = vx * nx + vz * nz;
      if (vn < 0) {
        maxImpact = Math.max(maxImpact, Math.min(1, Math.abs(vn) / 14));
        vx -= 1.15 * vn * nx;
        vz -= 1.15 * vn * nz;
        vx *= 0.84;
        vz *= 0.84;
      }
    }
  }

  // Soft outer mountain perimeter containment
  const radialDist = Math.hypot(nextX, nextZ);
  if (radialDist > config.worldRadius) {
    const nx = -nextX / radialDist;
    const nz = -nextZ / radialDist;
    const scale = config.worldRadius / radialDist;
    nextX *= scale;
    nextZ *= scale;
    const vn = vx * nx + vz * nz;
    if (vn < 0) {
      vx -= 1.1 * vn * nx;
      vz -= 1.1 * vn * nz;
      vx *= 0.72;
      vz *= 0.72;
    }
  }

  fwdSpeed = vx * nDirX + vz * nDirZ;
  latSpeed = vx * nRightX + vz * nRightZ;

  // Gear estimation
  let gear: GearMode = 'N';
  if (input.handbrake && Math.abs(fwdSpeed) < 0.45) {
    gear = 'P';
  } else if (fwdSpeed < -0.35 || (isReversing && Math.abs(fwdSpeed) >= 0.05)) {
    gear = 'R';
  } else if (fwdSpeed > 0.35 || input.forward) {
    gear = 'D';
  }

  // Wheel spin, weight-transfer pitch/roll, and damped suspension heave
  wheelSpin += (fwdSpeed * dt) / 0.46;
  const accelDelta = (fwdSpeed - prevFwdSpeed) / Math.max(dt, 0.001);
  const targetPitch = isBraking
    ? 0.045 * surf.brakeMult
    : input.forward
      ? isBoosting
        ? -0.044
        : Math.max(-0.032, -accelDelta * 0.0019)
      : isReversing
        ? 0.022
        : 0;
  const targetRoll = normalizedSteer * Math.min(1, Math.abs(fwdSpeed) / 11) * 0.054;
  pitch += (targetPitch - pitch) * Math.min(1, dt * 8.5);
  roll += (targetRoll - roll) * Math.min(1, dt * 8.5);

  const roadRipple =
    Math.abs(fwdSpeed) > 1.2
      ? Math.sin(wheelSpin * 0.75) * surf.bumpAmp * Math.min(1, Math.abs(fwdSpeed) / 16)
      : 0;
  const targetHeave =
    (maxImpact > 0.08 ? -0.06 * maxImpact : 0) +
    (isBraking && Math.abs(fwdSpeed) > 4 ? -0.024 : 0) +
    roadRipple;
  const springForce = (targetHeave - suspensionHeave) * 76 - suspensionVel * 11.5;
  suspensionVel += springForce * dt;
  suspensionHeave = Math.max(-0.1, Math.min(0.1, suspensionHeave + suspensionVel * dt));

  return {
    x: nextX,
    z: nextZ,
    heading,
    speed: fwdSpeed,
    vx,
    vz,
    lateralSlip: latSpeed,
    steerAngle,
    wheelSpin,
    pitch,
    roll,
    suspensionHeave,
    suspensionVel,
    boostEnergy,
    surface,
    gear,
    collisionImpact: maxImpact,
    isBoosting,
    isBraking,
    isReversing,
  };
}

export function findNearestDestination<T extends { id: string; x: number; z: number; triggerRadius: number }>(
  x: number,
  z: number,
  destinations: readonly T[]
): { destination: T; distance: number; inTriggerZone: boolean } | null {
  if (destinations.length === 0) return null;
  let best = destinations[0];
  let bestDist = Math.hypot(x - best.x, z - best.z);

  for (let i = 1; i < destinations.length; i++) {
    const d = Math.hypot(x - destinations[i].x, z - destinations[i].z);
    if (d < bestDist) {
      bestDist = d;
      best = destinations[i];
    }
  }

  return {
    destination: best,
    distance: bestDist,
    inTriggerZone: bestDist <= best.triggerRadius,
  };
}
