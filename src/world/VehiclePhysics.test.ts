import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialVehicleState,
  findNearestDestination,
  stepVehiclePhysics,
  type VehicleInputState,
} from './VehiclePhysics';
import { WORLD_DESTINATIONS } from '../data/portfolioData';
import { groundHeightAt } from './Terrain';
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

test('vehicle starts stationary at open spawn facing north (-Z)', () => {
  const s = createInitialVehicleState();
  assert.equal(s.x, 0);
  assert.equal(s.z, 42);
  assert.equal(s.speed, 0);
  assert.equal(s.heading, 0);
});

test('accelerating forward decreases Z (north) and increases speed', () => {
  let s = createInitialVehicleState();
  for (let i = 0; i < 30; i++) {
    s = stepVehiclePhysics(s, { ...IDLE_INPUT, forward: true }, 1 / 60, []);
  }
  assert.ok(s.speed > 5, `expected speed > 5, got ${s.speed}`);
  assert.ok(s.z < 42, `expected z < 42, got ${s.z}`);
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

test('obstacle collision pushes vehicle out of obstacle radius and compresses suspension', () => {
  let s = { ...createInitialVehicleState(), x: 0, z: 10, speed: 15 };
  const obstacles = [{ x: 0, z: 8, radius: 3 }];
  s = stepVehiclePhysics(s, { ...IDLE_INPUT, forward: true }, 0.05, obstacles);
  const dist = Math.hypot(s.x - 0, s.z - 8);
  assert.ok(dist >= 4.5, `expected vehicle pushed outside obstacle + vehicle radius, got ${dist}`);
  assert.ok(Number.isFinite(s.suspensionHeave));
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
