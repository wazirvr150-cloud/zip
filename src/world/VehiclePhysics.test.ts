import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialVehicleState,
  DEFAULT_PHYSICS_CONFIG,
  findNearestDestination,
  stepVehiclePhysics,
  type ObstacleBox,
  type VehicleInputState,
} from './VehiclePhysics';
import { WORLD_DESTINATIONS } from '../data/portfolioData';
import {
  FROZEN_LAKE_ICE_R2,
  FROZEN_LAKE_Y,
  getFrozenLakeNormalizedRadiusSq,
  groundHeightAt,
} from './Terrain';
import {
  computeFourWheelContacts,
  FROZEN_LAKE_VISIBLE_ICE_R2,
  getSurfaceTypeAt,
  isOnFrozenLakeIce,
  surfaceHeightAt,
} from './Surface';
import {
  applyInteriorLook,
  createInitialInteriorState,
  findNearestInteractable,
  stepInteriorWalk,
  type InteriorAabb,
  type InteriorInteractable,
} from './InteriorController';
import { sanitizeSavedExpedition } from '../utils/saveProgress';
import { parseYouTubeUrl, YOUTUBE_MUSIC_URL } from '../data/hobbiesData';
import { CASE_STUDIES } from '../data/caseStudiesData';

const IDLE_INPUT: VehicleInputState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  handbrake: false,
  boost: false,
};

test('vehicle starts stationary at open spawn facing north (-Z) in Park gear', () => {
  const s = createInitialVehicleState();
  assert.equal(s.x, 0);
  assert.equal(s.z, 42);
  assert.equal(s.speed, 0);
  assert.equal(s.heading, 0);
  assert.equal(s.gear, 'P');
});

test('accelerating forward decreases Z (north), switches to Drive gear, and increases speed', () => {
  let s = createInitialVehicleState();
  for (let i = 0; i < 30; i++) {
    s = stepVehiclePhysics(s, { ...IDLE_INPUT, forward: true }, 1 / 60, []);
  }
  assert.ok(s.speed > 5, `expected speed > 5, got ${s.speed}`);
  assert.ok(s.z < 42, `expected z < 42, got ${s.z}`);
  assert.equal(s.gear, 'D');
});

test('reversing switches gear to R and moves south (+Z)', () => {
  let s = createInitialVehicleState();
  for (let i = 0; i < 25; i++) {
    s = stepVehiclePhysics(s, { ...IDLE_INPUT, backward: true }, 1 / 60, []);
  }
  assert.equal(s.gear, 'R');
  assert.ok(s.speed < -2, `expected negative speed in reverse, got ${s.speed}`);
  assert.ok(s.z > 42, `expected z > 42 when reversing from north-facing spawn, got ${s.z}`);
});

test('steering left while moving rotates heading positively and shifts X negatively', () => {
  let s = createInitialVehicleState();
  for (let i = 0; i < 30; i++) {
    s = stepVehiclePhysics(s, { ...IDLE_INPUT, forward: true, left: true }, 1 / 60, []);
  }
  assert.ok(s.heading > 0.1, `expected positive heading, got ${s.heading}`);
  assert.ok(s.x < 0, `expected x < 0 when steering left from north, got ${s.x}`);
});

test('handbrake brings moving vehicle quickly toward rest', () => {
  let s = createInitialVehicleState();
  for (let i = 0; i < 45; i++) {
    s = stepVehiclePhysics(s, { ...IDLE_INPUT, forward: true }, 1 / 60, []);
  }
  const peak = s.speed;
  for (let i = 0; i < 45; i++) {
    s = stepVehiclePhysics(s, { ...IDLE_INPUT, handbrake: true }, 1 / 60, []);
  }
  assert.ok(s.speed < peak * 0.25, `expected handbrake to stop vehicle rapidly, got ${s.speed} from ${peak}`);
});

test('surface classification & physics respond differently on asphalt vs frozen lake ice vs deep snow', () => {
  assert.equal(getSurfaceTypeAt(8, -4), 'ice');
  assert.equal(getSurfaceTypeAt(0, 42), 'asphalt');
  assert.equal(getSurfaceTypeAt(55, 55), 'snow');

  // Acceleration on asphalt vs ice
  let sAsphalt = { ...createInitialVehicleState(), x: 0, z: 42, heading: 0 };
  let sIce = { ...createInitialVehicleState(), x: 8, z: -4, heading: 0 };
  for (let i = 0; i < 30; i++) {
    sAsphalt = stepVehiclePhysics(sAsphalt, { ...IDLE_INPUT, forward: true }, 1 / 60, []);
    sIce = stepVehiclePhysics(sIce, { ...IDLE_INPUT, forward: true }, 1 / 60, []);
  }
  assert.equal(sAsphalt.surface, 'asphalt');
  assert.equal(sIce.surface, 'ice');
  assert.ok(
    sAsphalt.speed > sIce.speed,
    `asphalt acceleration (${sAsphalt.speed}) should exceed frozen lake ice traction (${sIce.speed})`
  );
  assert.ok(Number.isFinite(surfaceHeightAt(8, -4)));
});

test('obstacle circle and OBB box collisions push vehicle clear and emit collisionImpact', () => {
  let sCircle = { ...createInitialVehicleState(), x: 0, z: 10, speed: 15, vz: -15 };
  const obstacles = [{ x: 0, z: 8, radius: 3 }];
  sCircle = stepVehiclePhysics(sCircle, { ...IDLE_INPUT, forward: true }, 0.05, obstacles);
  const dist = Math.hypot(sCircle.x - 0, sCircle.z - 8);
  assert.ok(dist >= 4.5, `expected vehicle pushed outside obstacle + vehicle radius, got ${dist}`);
  assert.ok(sCircle.collisionImpact > 0);

  let sBox = { ...createInitialVehicleState(), x: 0, z: 10, speed: 14, vz: -14 };
  const boxObstacles: ObstacleBox[] = [{ x: 0, z: 6, halfW: 3.5, halfD: 2.5, rotY: 0.25 }];
  sBox = stepVehiclePhysics(
    sBox,
    { ...IDLE_INPUT, forward: true },
    0.05,
    [],
    DEFAULT_PHYSICS_CONFIG,
    boxObstacles
  );
  assert.ok(sBox.z > 8.5, `expected vehicle stopped/pushed outside OBB, got z=${sBox.z}`);
  assert.ok(sBox.collisionImpact > 0);
});

test('all 8 destinations are registered with finite terrain heights and non-overlapping trigger detection', () => {
  assert.equal(WORLD_DESTINATIONS.length, 8);
  for (const dest of WORLD_DESTINATIONS) {
    const h = groundHeightAt(dest.x, dest.z);
    assert.ok(Number.isFinite(h), `terrain height at ${dest.name} must be finite`);

    const hit = findNearestDestination(dest.x + 1, dest.z - 1, WORLD_DESTINATIONS);
    assert.ok(hit !== null);
    assert.equal(hit.destination.id, dest.id);
    assert.equal(hit.inTriggerZone, true);
  }
});

test('interior walker slides along AABB furniture/walls and detects nearest interactable', () => {
  const bounds: InteriorAabb = { minX: -6, maxX: 6, minZ: -6, maxZ: 6 };
  const furniture: InteriorAabb[] = [{ minX: -1.5, maxX: 1.5, minZ: -1.5, maxZ: 1.5 }];
  let w = createInitialInteriorState(0, 2.2, 0);

  // Walk straight forward into center obstacle + strafe right; should slide instead of penetrating
  for (let i = 0; i < 40; i++) {
    w = stepInteriorWalk(
      w,
      { forward: true, backward: false, left: false, right: true, sprint: false },
      1 / 60,
      bounds,
      furniture
    );
  }
  const insideBox = w.x > -1.5 && w.x < 1.5 && w.z > -1.5 && w.z < 1.5;
  assert.equal(insideBox, false, 'walker must never penetrate interior furniture AABB');

  // Look toward exit doorway behind spawn
  let lookState = applyInteriorLook(createInitialInteriorState(0, 5.1, Math.PI), 0, 0);
  const items: InteriorInteractable[] = [
    {
      id: 'station-exit',
      label: 'Exit',
      actionText: 'Return to Cyber Pickup',
      x: 0,
      y: 1.4,
      z: 5.85,
      radius: 2.4,
      kind: 'exit',
    },
  ];
  const hit = findNearestInteractable(lookState, items);
  assert.equal(hit?.id, 'station-exit');
});

test('save progress sanitizer filters invalid destination IDs, rejects NaN, and clamps extreme coordinates', () => {
  assert.equal(sanitizeSavedExpedition(null), null);
  assert.equal(sanitizeSavedExpedition({ x: Number.NaN, z: 10 }), null);

  const sanitized = sanitizeSavedExpedition({
    x: 400,
    z: 0,
    heading: 1.2,
    visitedIds: ['identity', 'not-a-real-id', 'hobbies', 'identity'],
    atmosphere: 'daylight',
    vehicleFinish: 'obsidian',
  });
  assert.ok(sanitized !== null);
  assert.ok(Math.hypot(sanitized.x, sanitized.z) <= 84.01);
  assert.deepEqual(sanitized.visitedIds, ['identity', 'hobbies']);
  assert.equal(sanitized.atmosphere, 'daylight');
  assert.equal(sanitized.vehicleFinish, 'obsidian');
});

test('YouTube URL parser rejects unconfigured placeholder and supports both @EchoCrafted_Music channel and video embeds without autoplay', () => {
  const placeholderResult = parseYouTubeUrl('[INSERT MY YOUTUBE URL HERE]');
  assert.equal(placeholderResult.configured, false);
  assert.equal(placeholderResult.embedUrl, null);

  const channelResult = parseYouTubeUrl(YOUTUBE_MUSIC_URL);
  assert.equal(channelResult.configured, true);
  assert.equal(channelResult.kind, 'channel');
  assert.equal(channelResult.channelHandle, '@EchoCrafted_Music');

  const watchResult = parseYouTubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(watchResult.configured, true);
  assert.equal(watchResult.videoId, 'dQw4w9WgXcQ');
  assert.equal(watchResult.embedUrl, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&autoplay=0');

  const shortResult = parseYouTubeUrl('https://youtu.be/dQw4w9WgXcQ');
  assert.equal(shortResult.configured, true);
  assert.equal(shortResult.videoId, 'dQw4w9WgXcQ');
});

test('case study archive defaults to empty array until real files are supplied', () => {
  assert.ok(Array.isArray(CASE_STUDIES));
  assert.equal(CASE_STUDIES.length, 0);
});

test('frozen lake ice classification strictly matches depressed lake basin and never leaks onto Hobbies Lodge snowy shore', () => {
  // Center of lake must be depressed ice
  assert.equal(getSurfaceTypeAt(8, -4), 'ice');
  assert.equal(isOnFrozenLakeIce(8, -4), true);
  assert.ok(groundHeightAt(8, -4) < FROZEN_LAKE_Y);

  // Hobbies Lodge destination center (-16, -5) and entire trigger rim (-10.5, -5) must NOT read as ice
  assert.equal(isOnFrozenLakeIce(-16, -5), false);
  assert.equal(isOnFrozenLakeIce(-10.5, -5), false);
  assert.notEqual(getSurfaceTypeAt(-10.5, -5), 'ice');
  assert.ok(groundHeightAt(-10.5, -5) > FROZEN_LAKE_Y);

  // Match traction to the actual rendered ice disc (88% of the terrain basin).
  const visibleEdgeInsideX = 8 + 19 * Math.sqrt(FROZEN_LAKE_VISIBLE_ICE_R2 - 0.0001);
  const visibleEdgeOutsideX = 8 + 19 * Math.sqrt(FROZEN_LAKE_VISIBLE_ICE_R2 + 0.0001);
  assert.equal(isOnFrozenLakeIce(visibleEdgeInsideX, -4), true);
  assert.equal(isOnFrozenLakeIce(visibleEdgeOutsideX, -4), false);

  // Verify 4 cardinal shoreline boundary transitions match groundHeightAt < FROZEN_LAKE_Y vs > FROZEN_LAKE_Y
  const checks: [number, number][] = [
    [8 - 19 * 0.84, -4], // inside west ice
    [8 - 19 * 0.92, -4], // outside west snow shore
    [8 + 19 * 0.84, -4], // inside east ice
    [8 + 19 * 0.92, -4], // outside east snow shore
    [8, -4 - 14 * 0.84], // inside north ice
    [8, -4 + 14 * 0.92], // outside south snow shore
  ];
  for (const [cx, cz] of checks) {
    const r2 = getFrozenLakeNormalizedRadiusSq(cx, cz);
    const onIce = isOnFrozenLakeIce(cx, cz);
    const gh = groundHeightAt(cx, cz);
    if (r2 <= FROZEN_LAKE_ICE_R2) {
      assert.equal(onIce, true, `point (${cx.toFixed(1)}, ${cz.toFixed(1)}) r2=${r2.toFixed(3)} should be ice`);
      assert.ok(gh <= FROZEN_LAKE_Y + 0.001, `inside ice height ${gh} should sit <= lake surface ${FROZEN_LAKE_Y}`);
    } else {
      assert.equal(onIce, false, `point (${cx.toFixed(1)}, ${cz.toFixed(1)}) r2=${r2.toFixed(3)} should be snow shore`);
      assert.ok(gh >= FROZEN_LAKE_Y - 0.001, `shore height ${gh} should rise >= lake surface ${FROZEN_LAKE_Y}`);
    }
  }
});

test('computeFourWheelContacts returns all 4 wheels with steered front yaw and unit terrain normals', () => {
  const contacts = computeFourWheelContacts(8, -4, 0, 0.25);
  assert.equal(contacts.length, 4);
  assert.deepEqual(
    contacts.map((c) => c.id),
    ['FL', 'FR', 'RL', 'RR']
  );

  // Front wheels include steer angle, rear wheels match heading
  assert.ok(Math.abs(contacts[0].wheelYaw - 0.25) < 1e-6);
  assert.ok(Math.abs(contacts[1].wheelYaw - 0.25) < 1e-6);
  assert.ok(Math.abs(contacts[2].wheelYaw - 0) < 1e-6);
  assert.ok(Math.abs(contacts[3].wheelYaw - 0) < 1e-6);

  // On flat ice, normals point straight up (0, 1, 0)
  for (const c of contacts) {
    assert.equal(c.surface, 'ice');
    assert.ok(c.normalY > 0.99);
  }

  // On sloped outer mountain rim, surface normals tilt naturally away from vertical
  const sloped = computeFourWheelContacts(0, -88, 0, 0);
  assert.ok(
    sloped.some((c) => c.normalY < 0.995 && Math.hypot(c.normalX, c.normalZ) > 0.05),
    'expected sloped mountain contacts to have tilted surface normals'
  );
});
