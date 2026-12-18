export interface ObstacleCircle {
  x: number;
  z: number;
  radius: number;
}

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
  speed: number; // signed m/s along heading
  lateralSlip: number; // lateral drift/turn slip indicator
  steerAngle: number; // front wheel angle in radians
  wheelSpin: number; // cumulative wheel rotation
  pitch: number; // acceleration/brake body pitch
  roll: number; // cornering body roll
  suspensionHeave: number; // vertical spring travel (meters)
  suspensionVel: number; // vertical spring velocity
  boostEnergy: number; // 0..1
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
  maxSpeed: 22,
  boostMaxSpeed: 31,
  maxReverseSpeed: 8.8,
  acceleration: 15.2,
  boostAcceleration: 26,
  brakeDeceleration: 24.5,
  naturalDrag: 5.2,
  handbrakeDrag: 22.5,
  turnSpeed: 2.28,
  worldRadius: 86,
  vehicleRadius: 1.6,
};

export function createInitialVehicleState(): VehicleState {
  return {
    x: 0,
    z: 42,
    heading: 0,
    speed: 0,
    lateralSlip: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    suspensionHeave: 0,
    suspensionVel: 0,
    boostEnergy: 1,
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
  config: PhysicsConfig = DEFAULT_PHYSICS_CONFIG
): VehicleState {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  if (dt <= 0) return state;

  let {
    x,
    z,
    heading,
    speed,
    lateralSlip,
    steerAngle,
    wheelSpin,
    pitch,
    roll,
    suspensionHeave,
    suspensionVel,
    boostEnergy,
  } = state;

  const targetSteerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  // Subtle high-speed steering reduction for weighty realism
  const speedSteerLimit = 0.44 - Math.min(0.14, (Math.abs(speed) / config.boostMaxSpeed) * 0.14);
  const targetSteerAngle = targetSteerInput * speedSteerLimit;
  steerAngle += (targetSteerAngle - steerAngle) * Math.min(1, dt * 10.5);

  const wantsBoost = input.boost && input.forward && !input.handbrake && boostEnergy > 0.04;
  const isBoosting = wantsBoost;

  if (isBoosting) {
    boostEnergy = Math.max(0, boostEnergy - dt * 0.34);
  } else {
    boostEnergy = Math.min(1, boostEnergy + dt * 0.16);
  }

  const maxFwd = isBoosting ? config.boostMaxSpeed : config.maxSpeed;
  const accelRate = isBoosting ? config.boostAcceleration : config.acceleration;

  let isBraking = false;
  let isReversing = false;
  const prevSpeed = speed;

  if (input.handbrake) {
    isBraking = true;
    if (Math.abs(speed) <= config.handbrakeDrag * dt) {
      speed = 0;
    } else {
      speed -= Math.sign(speed) * config.handbrakeDrag * dt;
    }
  } else if (input.forward && !input.backward) {
    if (speed < 0) {
      isBraking = true;
      speed += config.brakeDeceleration * dt;
    } else {
      // Progressive torque curve: stronger launch, natural top-end taper
      const headroom = Math.max(0.25, 1 - (speed / maxFwd) * 0.45);
      speed = Math.min(maxFwd, speed + accelRate * headroom * dt);
    }
  } else if (input.backward && !input.forward) {
    if (speed > 0.5) {
      isBraking = true;
      speed -= config.brakeDeceleration * dt;
    } else {
      isReversing = true;
      speed = Math.max(-config.maxReverseSpeed, speed - config.acceleration * 0.72 * dt);
    }
  } else {
    if (Math.abs(speed) <= config.naturalDrag * dt) {
      speed = 0;
    } else {
      speed -= Math.sign(speed) * config.naturalDrag * dt;
    }
  }

  if (speed < -0.25) {
    isReversing = true;
  }

  // Smooth speed-weighted steering & snow traction slip feel
  const speedRatio = Math.min(1, Math.abs(speed) / 4.2);
  const steerDirection = speed >= -0.05 ? 1 : -1;
  const normalizedSteer = steerAngle / 0.44;
  if (Math.abs(speed) > 0.15) {
    heading += normalizedSteer * config.turnSpeed * speedRatio * steerDirection * dt;
  }

  const targetSlip = normalizedSteer * Math.min(1, Math.abs(speed) / 14) * (input.handbrake ? 1.4 : 0.75);
  lateralSlip += (targetSlip - lateralSlip) * Math.min(1, dt * 6);

  // Forward unit vector for heading 0 -> (0, 0, -1), plus subtle drift offset on snow
  const dirX = -Math.sin(heading);
  const dirZ = -Math.cos(heading);
  const rightX = Math.cos(heading);
  const rightZ = -Math.sin(heading);

  let nextX = x + (dirX * speed + rightX * lateralSlip * 1.15) * dt;
  let nextZ = z + (dirZ * speed + rightZ * lateralSlip * 1.15) * dt;

  // Resolve obstacle circle collisions smoothly (sliding response + suspension jolt)
  let collided = false;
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
      speed *= 0.62;
      collided = true;
    }
  }

  // Soft outer mountain perimeter containment
  const radialDist = Math.hypot(nextX, nextZ);
  if (radialDist > config.worldRadius) {
    const scale = config.worldRadius / radialDist;
    nextX *= scale;
    nextZ *= scale;
    speed *= 0.55;
  }

  // Wheel spin, weight-transfer pitch/roll, and damped suspension heave
  wheelSpin += (speed * dt) / 0.43;
  const accelDelta = (speed - prevSpeed) / Math.max(dt, 0.001);
  const targetPitch = isBraking
    ? 0.042
    : input.forward
      ? isBoosting
        ? -0.042
        : Math.max(-0.03, -accelDelta * 0.0018)
      : isReversing
        ? 0.022
        : 0;
  const targetRoll = normalizedSteer * Math.min(1, Math.abs(speed) / 11) * 0.056;
  pitch += (targetPitch - pitch) * Math.min(1, dt * 8.5);
  roll += (targetRoll - roll) * Math.min(1, dt * 8.5);

  // Spring-damper suspension compression on bumps/braking/impact
  const roadRipple = Math.abs(speed) > 1.5 ? Math.sin(wheelSpin * 0.7) * 0.008 * Math.min(1, Math.abs(speed) / 18) : 0;
  const targetHeave = (collided ? -0.05 : 0) + (isBraking && Math.abs(speed) > 4 ? -0.025 : 0) + roadRipple;
  const springForce = (targetHeave - suspensionHeave) * 72 - suspensionVel * 11;
  suspensionVel += springForce * dt;
  suspensionHeave = Math.max(-0.09, Math.min(0.09, suspensionHeave + suspensionVel * dt));

  return {
    x: nextX,
    z: nextZ,
    heading,
    speed,
    lateralSlip,
    steerAngle,
    wheelSpin,
    pitch,
    roll,
    suspensionHeave,
    suspensionVel,
    boostEnergy,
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
