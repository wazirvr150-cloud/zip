import * as THREE from 'three';
import {
  FROZEN_LAKE_ICE_R2,
  FROZEN_LAKE_Y,
  getFrozenLakeNormalizedRadiusSq,
  groundHeightAt,
} from './Terrain';

export type DrivingSurface = 'asphalt' | 'ice' | 'snow';

export const MAIN_ROAD_HALF_WIDTH = 3.85;
export const SPUR_ROAD_HALF_WIDTH = 3.25;
export const ROAD_DECK_OFFSET = 0.11;

// The rendered ice disc is inset to 88% of the terrain basin radii.
export const FROZEN_LAKE_VISIBLE_ICE_R2 = FROZEN_LAKE_ICE_R2 * 0.88 * 0.88;

// Main scenic winter highway connecting Spawn + 7 outer destinations
export const MAIN_LOOP_POINTS: [number, number][] = [
  [0, 42], // Spawn
  [-12, 41],
  [-24, 37], // Near 08 Case Study Pavilion (-26, 40)
  [-30, 26],
  [-23, 20], // Near 01 Identity Cabin (-24, 16)
  [-31, 4],
  [-35, -13], // Near 02 Skill Workshop (-38, -16)
  [-26, -33],
  [-11, -38], // Near 03 Experience Station (-12, -42)
  [8, -36],
  [26, -27], // Near 04 Project Discovery Zone (28, -32)
  [37, -10],
  [38, 7], // Near 05 Credentials Observatory (42, 6)
  [29, 25],
  [17, 34], // Near 06 Contact Summit (18, 36)
  [8, 41],
];

// Lakeside spur road serving Location 07 Hobbies Lodge overlooking Frozen Lake
export const LAKESIDE_SPUR_POINTS: [number, number][] = [
  [-31, 4],
  [-22, 1],
  [-14.5, -4.5], // Beside 07 Hobbies Lodge (-16, -5)
  [-22, -11],
  [-35, -13],
];

interface RoadSegmentSample {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  halfWidth: number;
}

let cachedSegments: RoadSegmentSample[] | null = null;
let cachedMainCurve: THREE.CatmullRomCurve3 | null = null;
let cachedSpurCurve: THREE.CatmullRomCurve3 | null = null;

function ensureRoadCache(): {
  segments: RoadSegmentSample[];
  mainCurve: THREE.CatmullRomCurve3;
  spurCurve: THREE.CatmullRomCurve3;
} {
  if (cachedSegments && cachedMainCurve && cachedSpurCurve) {
    return {
      segments: cachedSegments,
      mainCurve: cachedMainCurve,
      spurCurve: cachedSpurCurve,
    };
  }

  const mainVectors = MAIN_LOOP_POINTS.map(
    ([x, z]) => new THREE.Vector3(x, groundHeightAt(x, z), z)
  );
  const mainCurve = new THREE.CatmullRomCurve3(mainVectors, true, 'catmullrom', 0.45);

  const spurVectors = LAKESIDE_SPUR_POINTS.map(
    ([x, z]) => new THREE.Vector3(x, groundHeightAt(x, z), z)
  );
  const spurCurve = new THREE.CatmullRomCurve3(spurVectors, false, 'catmullrom', 0.5);

  const segments: RoadSegmentSample[] = [];
  const sampleCurve = (curve: THREE.CatmullRomCurve3, count: number, halfWidth: number, closed: boolean) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= count; i++) {
      pts.push(curve.getPointAt(i / count));
    }
    for (let i = 0; i < count; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      segments.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, halfWidth });
    }
    if (closed && pts.length > 1) {
      const last = pts[pts.length - 1];
      const first = pts[0];
      if (Math.hypot(last.x - first.x, last.z - first.z) > 0.01) {
        segments.push({ ax: last.x, az: last.z, bx: first.x, bz: first.z, halfWidth });
      }
    }
  };

  sampleCurve(mainCurve, 140, MAIN_ROAD_HALF_WIDTH, true);
  sampleCurve(spurCurve, 44, SPUR_ROAD_HALF_WIDTH, false);

  cachedSegments = segments;
  cachedMainCurve = mainCurve;
  cachedSpurCurve = spurCurve;

  return { segments, mainCurve, spurCurve };
}

export function getRoadCurves(): {
  mainCurve: THREE.CatmullRomCurve3;
  spurCurve: THREE.CatmullRomCurve3;
} {
  const { mainCurve, spurCurve } = ensureRoadCache();
  return { mainCurve, spurCurve };
}

export interface RoadProximityInfo {
  distToCenter: number;
  roadHalfWidth: number;
  onAsphalt: boolean;
  roadBlend: number;
}

export function getRoadProximity(x: number, z: number): RoadProximityInfo {
  const { segments } = ensureRoadCache();
  let minDistSq = Infinity;
  let matchedHalfWidth = MAIN_ROAD_HALF_WIDTH;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const abx = seg.bx - seg.ax;
    const abz = seg.bz - seg.az;
    const abLenSq = abx * abx + abz * abz;
    let t = 0;
    if (abLenSq > 1e-6) {
      t = ((x - seg.ax) * abx + (z - seg.az) * abz) / abLenSq;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
    }
    const cx = seg.ax + abx * t;
    const cz = seg.az + abz * t;
    const dx = x - cx;
    const dz = z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDistSq) {
      minDistSq = dSq;
      matchedHalfWidth = seg.halfWidth;
    }
  }

  const distToCenter = Math.sqrt(minDistSq);
  const onAsphalt = distToCenter <= matchedHalfWidth - 0.12;
  let roadBlend = 0;
  if (distToCenter <= matchedHalfWidth) {
    roadBlend = 1;
  } else if (distToCenter < matchedHalfWidth + 0.9) {
    const s = 1 - (distToCenter - matchedHalfWidth) / 0.9;
    roadBlend = s * s * (3 - 2 * s);
  }

  return {
    distToCenter,
    roadHalfWidth: matchedHalfWidth,
    onAsphalt,
    roadBlend,
  };
}

export function isOnFrozenLakeIce(x: number, z: number): boolean {
  // The visible ice disc is inset to 88% of the lake radii. Keep physics and
  // traction inside that same footprint so the snowy shoreline never behaves like ice.
  const visibleIceRadiusSq = FROZEN_LAKE_ICE_R2 * 0.88 * 0.88;
  return getFrozenLakeNormalizedRadiusSq(x, z) <= visibleIceRadiusSq && groundHeightAt(x, z) < FROZEN_LAKE_Y;
}

export function getSurfaceTypeAt(x: number, z: number): DrivingSurface {
  const road = getRoadProximity(x, z);
  if (road.onAsphalt) return 'asphalt';
  if (isOnFrozenLakeIce(x, z)) return 'ice';
  return 'snow';
}

/**
 * Authoritative physical driving surface height matching the rendered road ribbon,
 * frozen lake ice sheet, and off-road snow terrain.
 */
export function surfaceHeightAt(x: number, z: number): number {
  const baseH = groundHeightAt(x, z);
  const road = getRoadProximity(x, z);
  if (road.roadBlend > 0) {
    return baseH + ROAD_DECK_OFFSET * road.roadBlend;
  }
  if (isOnFrozenLakeIce(x, z)) {
    return Math.max(baseH, FROZEN_LAKE_Y + 0.015);
  }
  return baseH;
}

export interface WheelContactSample {
  x: number;
  y: number;
  z: number;
  surface: DrivingSurface;
  normalX: number;
  normalY: number;
  normalZ: number;
}

/**
 * Samples surface elevation, driving surface classification, and local surface normal
 * around an individual wheel contact patch so decals conform accurately to slopes.
 */
export function sampleWheelSurfaceContact(wx: number, wz: number): WheelContactSample {
  const eps = 0.28;
  const hCenter = surfaceHeightAt(wx, wz);
  const hL = surfaceHeightAt(wx - eps, wz);
  const hR = surfaceHeightAt(wx + eps, wz);
  const hB = surfaceHeightAt(wx, wz - eps);
  const hF = surfaceHeightAt(wx, wz + eps);

  const nx = hL - hR;
  const ny = 2 * eps;
  const nz = hB - hF;
  const len = Math.hypot(nx, ny, nz) || 1;

  return {
    x: wx,
    y: hCenter,
    z: wz,
    surface: getSurfaceTypeAt(wx, wz),
    normalX: nx / len,
    normalY: ny / len,
    normalZ: nz / len,
  };
}

export interface WheelTrackContact extends WheelContactSample {
  id: 'FL' | 'FR' | 'RL' | 'RR';
  isFront: boolean;
  wheelYaw: number;
}

const WHEEL_OFFSETS: readonly { id: 'FL' | 'FR' | 'RL' | 'RR'; lx: number; lz: number; isFront: boolean }[] = [
  { id: 'FL', lx: -0.98, lz: -1.42, isFront: true },
  { id: 'FR', lx: 0.98, lz: -1.42, isFront: true },
  { id: 'RL', lx: -0.98, lz: 1.42, isFront: false },
  { id: 'RR', lx: 0.98, lz: 1.42, isFront: false },
];

export function computeFourWheelContacts(
  vx: number,
  vz: number,
  heading: number,
  steerAngle: number
): WheelTrackContact[] {
  const cosH = Math.cos(heading);
  const sinH = Math.sin(heading);

  return WHEEL_OFFSETS.map((w) => {
    const wx = vx + w.lx * cosH + w.lz * sinH;
    const wz = vz - w.lx * sinH + w.lz * cosH;
    const contact = sampleWheelSurfaceContact(wx, wz);
    return {
      ...contact,
      id: w.id,
      isFront: w.isFront,
      wheelYaw: w.isFront ? heading + steerAngle : heading,
    };
  });
}
