import { WORLD_DESTINATIONS, type DestinationId } from '../data/portfolioData';
import type { AtmospherePreset } from '../world/Environment';
import type { VehicleFinishId } from '../world/CyberPickupModel';

export const EXPEDITION_SAVE_KEY = 'varun_winter_expedition_v4_save';

export interface SavedExpeditionState {
  version: 4;
  x: number;
  z: number;
  heading: number;
  visitedIds: DestinationId[];
  atmosphere: AtmospherePreset;
  vehicleFinish: VehicleFinishId;
  updatedAt: string;
}

const VALID_DEST_IDS = new Set<string>(WORLD_DESTINATIONS.map((d) => d.id));
const VALID_ATMOSPHERES = new Set<string>(['moonlit', 'daylight', 'overcast']);
const VALID_FINISHES = new Set<string>(['stainless', 'obsidian', 'glacier']);

export function sanitizeSavedExpedition(raw: unknown): SavedExpeditionState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const x = typeof obj.x === 'number' && Number.isFinite(obj.x) ? obj.x : null;
  const z = typeof obj.z === 'number' && Number.isFinite(obj.z) ? obj.z : null;
  const heading = typeof obj.heading === 'number' && Number.isFinite(obj.heading) ? obj.heading : 0;

  if (x === null || z === null) return null;

  // Clamp coordinates cleanly inside playable valley
  const radial = Math.hypot(x, z);
  let safeX = x;
  let safeZ = z;
  if (radial > 84) {
    const s = 84 / radial;
    safeX *= s;
    safeZ *= s;
  }

  const visitedIds = Array.isArray(obj.visitedIds)
    ? Array.from(
        new Set(
          obj.visitedIds.filter(
            (id): id is DestinationId => typeof id === 'string' && VALID_DEST_IDS.has(id)
          )
        )
      )
    : [];

  const atmosphere: AtmospherePreset =
    typeof obj.atmosphere === 'string' && VALID_ATMOSPHERES.has(obj.atmosphere)
      ? (obj.atmosphere as AtmospherePreset)
      : 'moonlit';

  const vehicleFinish: VehicleFinishId =
    typeof obj.vehicleFinish === 'string' && VALID_FINISHES.has(obj.vehicleFinish)
      ? (obj.vehicleFinish as VehicleFinishId)
      : 'stainless';

  return {
    version: 4,
    x: Math.round(safeX * 100) / 100,
    z: Math.round(safeZ * 100) / 100,
    heading,
    visitedIds,
    atmosphere,
    vehicleFinish,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

export function loadSavedExpedition(): SavedExpeditionState | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(EXPEDITION_SAVE_KEY);
    if (!raw) return null;
    return sanitizeSavedExpedition(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveExpeditionProgress(state: Omit<SavedExpeditionState, 'version' | 'updatedAt'>): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const payload: SavedExpeditionState = {
      version: 4,
      x: Math.round(state.x * 100) / 100,
      z: Math.round(state.z * 100) / 100,
      heading: state.heading,
      visitedIds: Array.from(new Set(state.visitedIds)),
      atmosphere: state.atmosphere,
      vehicleFinish: state.vehicleFinish,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(EXPEDITION_SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearSavedExpedition(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(EXPEDITION_SAVE_KEY);
  } catch {
    // ignore
  }
}
