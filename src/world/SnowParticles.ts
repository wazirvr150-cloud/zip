import * as THREE from 'three';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface SnowSystem {
  update: (dt: number, centerX: number, centerZ: number, windStrength: number) => void;
  setQuality: (quality: GraphicsQuality) => void;
  dispose: () => void;
}

function createSnowflakeTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(244, 241, 234, 0.95)');
  grad.addColorStop(0.45, 'rgba(225, 234, 248, 0.55)');
  grad.addColorStop(1, 'rgba(225, 234, 248, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const MAX_SNOW_COUNT = 1600;
const BOX_SPAN = 74;
const BOX_HEIGHT = 28;

export function buildSnowParticles(
  scene: THREE.Scene,
  initialQuality: GraphicsQuality
): SnowSystem {
  const positions = new Float32Array(MAX_SNOW_COUNT * 3);
  const speeds = new Float32Array(MAX_SNOW_COUNT);
  const phases = new Float32Array(MAX_SNOW_COUNT);

  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < MAX_SNOW_COUNT; i++) {
    positions[i * 3] = (rand() - 0.5) * BOX_SPAN;
    positions[i * 3 + 1] = rand() * BOX_HEIGHT;
    positions[i * 3 + 2] = (rand() - 0.5) * BOX_SPAN;
    speeds[i] = 1.6 + rand() * 1.9;
    phases[i] = rand() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const sprite = createSnowflakeTexture();
  const material = new THREE.PointsMaterial({
    color: 0xf4f1ea,
    size: 0.42,
    map: sprite,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  let activeCount = MAX_SNOW_COUNT;
  const setQuality = (q: GraphicsQuality) => {
    activeCount = q === 'low' ? 480 : q === 'medium' ? 950 : MAX_SNOW_COUNT;
    geometry.setDrawRange(0, activeCount);
  };
  setQuality(initialQuality);

  let elapsed = 0;

  const update = (dt: number, centerX: number, centerZ: number, windStrength: number) => {
    elapsed += dt;
    const posAttr = geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const halfSpan = BOX_SPAN * 0.5;

    for (let i = 0; i < activeCount; i++) {
      const idx = i * 3;
      let px = arr[idx];
      let py = arr[idx + 1];
      let pz = arr[idx + 2];

      py -= speeds[i] * dt;
      px += (Math.sin(elapsed * 0.8 + phases[i]) * 0.7 + windStrength * 1.9) * dt;
      pz += (Math.cos(elapsed * 0.65 + phases[i]) * 0.45 + windStrength * 0.7) * dt;

      if (py < 0) py += BOX_HEIGHT;

      // Wrap relative to camera/vehicle center so snow stays dense around the player
      if (px - centerX > halfSpan) px -= BOX_SPAN;
      else if (px - centerX < -halfSpan) px += BOX_SPAN;

      if (pz - centerZ > halfSpan) pz -= BOX_SPAN;
      else if (pz - centerZ < -halfSpan) pz += BOX_SPAN;

      arr[idx] = px;
      arr[idx + 1] = py;
      arr[idx + 2] = pz;
    }

    posAttr.needsUpdate = true;
  };

  return {
    update,
    setQuality,
    dispose: () => {
      geometry.dispose();
      material.dispose();
      sprite.dispose();
    },
  };
}
