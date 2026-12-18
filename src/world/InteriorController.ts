export interface InteriorAabb {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type InteriorStationKind =
  | 'writings'
  | 'music'
  | 'story'
  | 'case-studies'
  | 'projects'
  | 'exit';

export interface InteriorInteractable {
  id: string;
  label: string;
  actionText: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  kind: InteriorStationKind;
}

export interface InteriorWalkState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  vx: number;
  vz: number;
  speed: number;
  bobPhase: number;
  movedStep: boolean;
}

export interface InteriorInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
}

const PLAYER_RADIUS = 0.42;
const EYE_HEIGHT = 1.66;
const WALK_SPEED = 3.6;
const SPRINT_SPEED = 5.6;

export function createInitialInteriorState(
  x = 0,
  z = 5.1,
  yaw = 0
): InteriorWalkState {
  return {
    x,
    y: EYE_HEIGHT,
    z,
    yaw,
    pitch: -0.02,
    vx: 0,
    vz: 0,
    speed: 0,
    bobPhase: 0,
    movedStep: false,
  };
}

export function applyInteriorLook(
  state: InteriorWalkState,
  deltaYaw: number,
  deltaPitch: number
): InteriorWalkState {
  const maxPitch = Math.PI * 0.41;
  return {
    ...state,
    yaw: state.yaw + deltaYaw,
    pitch: Math.max(-maxPitch, Math.min(maxPitch, state.pitch + deltaPitch)),
  };
}

function clampToRoomAndObstacles(
  px: number,
  pz: number,
  prevX: number,
  prevZ: number,
  bounds: InteriorAabb,
  obstacles: readonly InteriorAabb[]
): { x: number; z: number } {
  const minX = bounds.minX + PLAYER_RADIUS;
  const maxX = bounds.maxX - PLAYER_RADIUS;
  const minZ = bounds.minZ + PLAYER_RADIUS;
  const maxZ = bounds.maxZ - PLAYER_RADIUS;

  let x = Math.max(minX, Math.min(maxX, px));
  let z = Math.max(minZ, Math.min(maxZ, pz));

  for (const box of obstacles) {
    const bMinX = box.minX - PLAYER_RADIUS;
    const bMaxX = box.maxX + PLAYER_RADIUS;
    const bMinZ = box.minZ - PLAYER_RADIUS;
    const bMaxZ = box.maxZ + PLAYER_RADIUS;

    if (x > bMinX && x < bMaxX && z > bMinZ && z < bMaxZ) {
      // Slide cleanly along whichever axis penetrated least or came from outside
      const fromLeft = prevX <= bMinX;
      const fromRight = prevX >= bMaxX;
      const fromTop = prevZ <= bMinZ;
      const fromBottom = prevZ >= bMaxZ;

      if (fromLeft || fromRight) {
        x = fromLeft ? bMinX : bMaxX;
      } else if (fromTop || fromBottom) {
        z = fromTop ? bMinZ : bMaxZ;
      } else {
        const penLeft = Math.abs(x - bMinX);
        const penRight = Math.abs(bMaxX - x);
        const penTop = Math.abs(z - bMinZ);
        const penBottom = Math.abs(bMaxZ - z);
        const smallest = Math.min(penLeft, penRight, penTop, penBottom);
        if (smallest === penLeft) x = bMinX;
        else if (smallest === penRight) x = bMaxX;
        else if (smallest === penTop) z = bMinZ;
        else z = bMaxZ;
      }
    }
  }

  return {
    x: Math.max(minX, Math.min(maxX, x)),
    z: Math.max(minZ, Math.min(maxZ, z)),
  };
}

export function stepInteriorWalk(
  state: InteriorWalkState,
  input: InteriorInputState,
  rawDt: number,
  bounds: InteriorAabb,
  obstacles: readonly InteriorAabb[]
): InteriorWalkState {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));

  const forwardAxis = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
  const strafeAxis = (input.right ? 1 : 0) - (input.left ? 1 : 0);

  // Camera yaw=0 looks toward -Z
  const fwdX = -Math.sin(state.yaw);
  const fwdZ = -Math.cos(state.yaw);
  const rightX = Math.cos(state.yaw);
  const rightZ = -Math.sin(state.yaw);

  let wishX = fwdX * forwardAxis + rightX * strafeAxis;
  let wishZ = fwdZ * forwardAxis + rightZ * strafeAxis;
  const wishLen = Math.hypot(wishX, wishZ);
  if (wishLen > 1e-4) {
    wishX /= wishLen;
    wishZ /= wishLen;
  }

  const targetSpeed = wishLen > 1e-4 ? (input.sprint ? SPRINT_SPEED : WALK_SPEED) : 0;
  const targetVx = wishX * targetSpeed;
  const targetVz = wishZ * targetSpeed;

  const accelRate = targetSpeed > 0 ? 14 : 11;
  const alpha = 1 - Math.exp(-accelRate * dt);
  const vx = state.vx + (targetVx - state.vx) * alpha;
  const vz = state.vz + (targetVz - state.vz) * alpha;

  const nextX = state.x + vx * dt;
  const nextZ = state.z + vz * dt;

  // Axis-separated resolution enables smooth wall sliding
  const afterX = clampToRoomAndObstacles(nextX, state.z, state.x, state.z, bounds, obstacles);
  const afterXZ = clampToRoomAndObstacles(afterX.x, nextZ, afterX.x, state.z, bounds, obstacles);

  const actualDx = afterXZ.x - state.x;
  const actualDz = afterXZ.z - state.z;
  const speed = Math.hypot(actualDx, actualDz) / dt;

  const prevCycle = Math.floor(state.bobPhase / Math.PI);
  const nextBob = speed > 0.45 ? state.bobPhase + speed * dt * 2.15 : state.bobPhase;
  const nextCycle = Math.floor(nextBob / Math.PI);
  const movedStep = speed > 0.5 && nextCycle > prevCycle;

  const bobOffset = speed > 0.45 ? Math.sin(nextBob * 2) * 0.028 * Math.min(1, speed / WALK_SPEED) : 0;

  return {
    x: afterXZ.x,
    y: EYE_HEIGHT + bobOffset,
    z: afterXZ.z,
    yaw: state.yaw,
    pitch: state.pitch,
    vx: actualDx / dt,
    vz: actualDz / dt,
    speed,
    bobPhase: nextBob,
    movedStep,
  };
}

export function findNearestInteractable(
  state: InteriorWalkState,
  interactables: readonly InteriorInteractable[]
): InteriorInteractable | null {
  const fwdX = -Math.sin(state.yaw);
  const fwdZ = -Math.cos(state.yaw);

  let best: InteriorInteractable | null = null;
  let bestScore = Infinity;

  for (const item of interactables) {
    const dx = item.x - state.x;
    const dz = item.z - state.z;
    const dist = Math.hypot(dx, dz);
    if (dist > item.radius) continue;

    const dirX = dist > 1e-4 ? dx / dist : fwdX;
    const dirZ = dist > 1e-4 ? dz / dist : fwdZ;
    const dot = fwdX * dirX + fwdZ * dirZ;

    // Allow interaction either if looking toward station or standing very close
    if (dot >= 0.15 || dist <= item.radius * 0.65) {
      const score = dist - Math.max(0, dot) * 0.9;
      if (score < bestScore) {
        bestScore = score;
        best = item;
      }
    }
  }

  return best;
}
