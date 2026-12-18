import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {
  InteriorAabb,
  InteriorInteractable,
} from './InteriorController';

export type WalkableInteriorId = 'hobbies' | 'case-studies';

export interface InteriorBuildResult {
  roomGroup: THREE.Group;
  bounds: InteriorAabb;
  obstacles: InteriorAabb[];
  interactables: InteriorInteractable[];
  spawn: { x: number; z: number; yaw: number };
  update: (time: number, highlightedId: string | null) => void;
  dispose: () => void;
}

function createWoodPlankTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  cCtx.fillStyle = '#4a3222';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(160,160,160)';
  rCtx.fillRect(0, 0, size, size);

  const plankH = 32;
  for (let row = 0; row < size / plankH; row++) {
    const y = row * plankH;
    const toneShift = ((row * 37) % 18) - 9;
    cCtx.fillStyle = `rgb(${78 + toneShift}, ${53 + Math.round(toneShift * 0.6)}, ${36 + Math.round(toneShift * 0.4)})`;
    cCtx.fillRect(0, y + 1, size, plankH - 2);

    cCtx.fillStyle = '#24170f';
    cCtx.fillRect(0, y, size, 1.5);
    rCtx.fillStyle = 'rgb(215,215,215)';
    rCtx.fillRect(0, y, size, 1.5);

    const jointX = ((row * 97 + 41) % (size - 32)) + 16;
    cCtx.fillRect(jointX, y, 1.5, plankH);

    for (let g = 0; g < 16; g++) {
      const gy = y + 3 + ((g * 7 + row * 3) % (plankH - 6));
      cCtx.fillStyle = g % 2 === 0 ? 'rgba(32,18,10,0.16)' : 'rgba(134,94,63,0.14)';
      cCtx.fillRect(0, gy, size, 1);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 4);
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 4);

  return { map, roughnessMap };
}

function createWovenRugTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1f2839';
  ctx.fillRect(0, 0, w, h);

  // Subtle wool weft grain
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(0, y, w, 1.5);
  }
  for (let x = 0; x < w; x += 4) {
    ctx.fillStyle = 'rgba(255,255,255,0.02)';
    ctx.fillRect(x, 0, 1, h);
  }

  // Nordic border bands
  ctx.strokeStyle = '#c89b5f';
  ctx.lineWidth = 8;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  ctx.strokeStyle = '#536c94';
  ctx.lineWidth = 4;
  ctx.strokeRect(38, 38, w - 76, h - 76);

  // Geometric center diamond motif
  ctx.strokeStyle = 'rgba(229, 176, 107, 0.52)';
  ctx.lineWidth = 3;
  for (let step = 0; step < 3; step++) {
    const r = 74 + step * 34;
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2 - r);
    ctx.lineTo(w / 2 + r * 1.15, h / 2);
    ctx.lineTo(w / 2, h / 2 + r);
    ctx.lineTo(w / 2 - r * 1.15, h / 2);
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStoneHearthTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#262930';
  ctx.fillRect(0, 0, size, size);

  const rows = 6;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const offset = (r % 2) * 32;
    for (let x = -32; x < size; x += 64) {
      const shade = 52 + ((r * 13 + x * 7) % 24);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 7})`;
      ctx.fillRect(x + offset + 2, y + 2, 60, rowH - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(x + offset + 3, y + 3, 58, 3);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSlateFloorTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  cCtx.fillStyle = '#121721';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(108,108,108)';
  rCtx.fillRect(0, 0, size, size);

  const tile = 64;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const delta = ((row * 5 + col * 11) % 10) - 5;
      cCtx.fillStyle = `rgb(${23 + delta}, ${28 + delta}, ${37 + delta})`;
      cCtx.fillRect(col * tile + 1, row * tile + 1, tile - 2, tile - 2);
      rCtx.fillStyle = `rgb(${92 + delta * 3}, ${92 + delta * 3}, ${92 + delta * 3})`;
      rCtx.fillRect(col * tile + 1, row * tile + 1, tile - 2, tile - 2);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 5);
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5, 5);

  return { map, roughnessMap };
}

function createManuscriptTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 384;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f2eadc';
  ctx.fillRect(0, 0, w, h);

  // Center spine shadow
  const spineGrad = ctx.createLinearGradient(w / 2 - 22, 0, w / 2 + 22, 0);
  spineGrad.addColorStop(0, 'rgba(70,52,32,0)');
  spineGrad.addColorStop(0.5, 'rgba(70,52,32,0.34)');
  spineGrad.addColorStop(1, 'rgba(70,52,32,0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(w / 2 - 22, 0, 44, h);

  ctx.fillStyle = '#33281d';
  ctx.font = 'italic 600 18px Georgia, serif';
  ctx.fillText('Chapter IV — Lakeside Echoes', 32, 48);

  // Inked prose lines on left page
  ctx.fillStyle = 'rgba(48, 38, 29, 0.72)';
  for (let y = 78; y <= 324; y += 16) {
    const lineLen = 158 + ((y * 19) % 34);
    ctx.fillRect(32, y, lineLen, 3);
  }

  // Right page heading + ink sketch frame
  ctx.fillStyle = '#33281d';
  ctx.fillText('Notes & Cadence', w / 2 + 28, 48);
  ctx.strokeStyle = 'rgba(58, 46, 36, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(w / 2 + 28, 70, 196, 112);

  // Simple mountain ink line sketch inside frame
  ctx.beginPath();
  ctx.moveTo(w / 2 + 36, 168);
  ctx.lineTo(w / 2 + 82, 108);
  ctx.lineTo(w / 2 + 124, 144);
  ctx.lineTo(w / 2 + 166, 92);
  ctx.lineTo(w / 2 + 216, 168);
  ctx.stroke();

  ctx.fillStyle = 'rgba(48, 38, 29, 0.72)';
  for (let y = 204; y <= 324; y += 16) {
    const lineLen = 148 + ((y * 23) % 42);
    ctx.fillRect(w / 2 + 28, y, lineLen, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addScreenArtwork(
  title: string,
  subtitle: string,
  accentHex: string,
  mode: 'wave' | 'bars' = 'wave'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, '#090D16');
  grad.addColorStop(1, '#121B2E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 484, 292);

  // Subtle background grid
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let x = 36; x <= 476; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 155);
    ctx.lineTo(x, 250);
    ctx.stroke();
  }

  if (mode === 'wave') {
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 36; x <= 476; x += 10) {
      const t = (x - 36) / 440;
      const y = 210 + Math.sin(t * Math.PI * 6) * 30 * Math.sin(t * Math.PI);
      if (x === 36) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle = accentHex;
    for (let i = 0; i < 18; i++) {
      const bh = 18 + Math.round(Math.abs(Math.sin(i * 0.72)) * 56);
      ctx.fillRect(42 + i * 24, 240 - bh, 14, bh);
    }
  }

  ctx.fillStyle = accentHex;
  ctx.font = '600 18px sans-serif';
  ctx.fillText(subtitle.toUpperCase(), 38, 68);

  ctx.fillStyle = '#F4F1EA';
  ctx.font = '700 32px sans-serif';
  ctx.fillText(title, 38, 120);

  ctx.fillStyle = '#9BA4B5';
  ctx.font = '400 18px sans-serif';
  ctx.fillText('Press [E] to Inspect', 38, 278);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAlpineVistaSkyTexture(warmHorizon: boolean): THREE.CanvasTexture {
  const w = 1024;
  const h = 384;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, '#070d19');
  skyGrad.addColorStop(0.55, warmHorizon ? '#13223a' : '#0f1b30');
  skyGrad.addColorStop(1, warmHorizon ? '#243c5e' : '#1b3150');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle polar aurora ribbon
  const aurora = ctx.createRadialGradient(w * 0.34, h * 0.34, 14, w * 0.34, h * 0.34, 260);
  aurora.addColorStop(0, 'rgba(92, 168, 224, 0.22)');
  aurora.addColorStop(1, 'rgba(92, 168, 224, 0)');
  ctx.fillStyle = aurora;
  ctx.fillRect(0, 0, w, h);

  // Soft moonlight halo centered cleanly above mountain crest in window view
  const moonGlow = ctx.createRadialGradient(w * 0.7, h * 0.44, 10, w * 0.7, h * 0.44, 105);
  moonGlow.addColorStop(0, 'rgba(235, 244, 255, 0.94)');
  moonGlow.addColorStop(0.22, 'rgba(195, 220, 255, 0.44)');
  moonGlow.addColorStop(1, 'rgba(195, 220, 255, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(w * 0.7, h * 0.44, 105, 0, Math.PI * 2);
  ctx.fill();

  // Sharp starfield extending down toward alpine peaks
  for (let i = 0; i < 210; i++) {
    const sx = ((i * 197 + 53) % (w - 16)) + 8;
    const sy = ((i * 89 + 17) % Math.round(h * 0.84)) + 6;
    const r = i % 9 === 0 ? 1.8 : 1.0;
    ctx.fillStyle = `rgba(236, 244, 255, ${0.48 + (i % 5) * 0.12})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSculptedVistaPineParts(): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
  snowGeo: THREE.BufferGeometry;
} {
  const trunk = new THREE.CylinderGeometry(0.11, 0.18, 2.2, 8);
  trunk.translate(0, 1.1, 0);

  const foliageParts: THREE.BufferGeometry[] = [];
  const snowParts: THREE.BufferGeometry[] = [];

  const tiers = [
    { y: 1.55, r: 1.25, h: 1.05, lobes: 9 },
    { y: 2.25, r: 1.04, h: 0.98, lobes: 8 },
    { y: 2.9, r: 0.82, h: 0.9, lobes: 8 },
    { y: 3.48, r: 0.56, h: 0.78, lobes: 7 },
    { y: 3.98, r: 0.32, h: 0.62, lobes: 6 },
  ];

  tiers.forEach((tier, tIdx) => {
    const radialSegs = tier.lobes * 2;
    const cone = new THREE.ConeGeometry(tier.r, tier.h, radialSegs, 2, false);
    const pos = cone.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const radial = Math.hypot(vx, vz);
      if (radial > 0.05) {
        const angle = Math.atan2(vz, vx);
        const branchNotch = 0.78 + 0.28 * Math.cos(angle * tier.lobes + tIdx * 0.7);
        const droop = vy < 0 ? -0.14 * (radial / tier.r) : 0;
        pos.setXYZ(i, vx * branchNotch, vy + droop, vz * branchNotch);
      }
    }
    cone.computeVertexNormals();
    cone.translate(0, tier.y, 0);
    foliageParts.push(cone);

    // Snow cap resting along upper boughs of each tier
    const cap = new THREE.ConeGeometry(tier.r * 0.86, tier.h * 0.42, radialSegs, 1, false);
    const capPos = cap.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < capPos.count; i++) {
      const vx = capPos.getX(i);
      const vy = capPos.getY(i);
      const vz = capPos.getZ(i);
      const radial = Math.hypot(vx, vz);
      if (radial > 0.05) {
        const angle = Math.atan2(vz, vx);
        const branchNotch = 0.76 + 0.26 * Math.cos(angle * tier.lobes + tIdx * 0.7);
        capPos.setXYZ(i, vx * branchNotch, vy, vz * branchNotch);
      }
    }
    cap.computeVertexNormals();
    cap.translate(0, tier.y + tier.h * 0.24, 0);
    snowParts.push(cap);
  });

  const foliageGeo = mergeGeometries(foliageParts, false);
  const snowGeo = mergeGeometries(snowParts, false);
  for (const g of foliageParts) g.dispose();
  for (const g of snowParts) g.dispose();

  return { trunkGeo: trunk, foliageGeo, snowGeo };
}

function createMountainRidgeBackdropGeometry(): THREE.BufferGeometry {
  const cols = 48;
  const rows = 10;
  const width = 62;
  const depth = 13;
  const geo = new THREE.PlaneGeometry(width, depth, cols, rows);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const color = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const zNorm = 1 - (z + depth * 0.5) / depth; // 0 front shore -> 1 rear crest

    const peak1 = Math.exp(-Math.pow((x + 16) / 7.5, 2)) * 5.6;
    const peak2 = Math.exp(-Math.pow((x + 3.5) / 5.4, 2)) * 4.4;
    const peak3 = Math.exp(-Math.pow((x - 9.5) / 6.8, 2)) * 6.0;
    const peak4 = Math.exp(-Math.pow((x - 22) / 8.0, 2)) * 5.1;
    const ridgeCrag =
      Math.abs(Math.sin(x * 0.43 + z * 0.27)) * 1.15 +
      Math.cos(x * 0.91 - z * 0.52) * 0.36;

    const envelope = Math.sin(Math.max(0, Math.min(1, zNorm)) * Math.PI * 0.88);
    const h = (0.9 + peak1 + peak2 + peak3 + peak4 + ridgeCrag) * envelope;
    pos.setY(i, Math.max(0, h));

    const snowFactor = THREE.MathUtils.clamp((h - 1.2) / 3.2, 0.35, 1.0);
    color.setRGB(
      THREE.MathUtils.lerp(0.18, 0.84, snowFactor),
      THREE.MathUtils.lerp(0.24, 0.89, snowFactor),
      THREE.MathUtils.lerp(0.35, 0.96, snowFactor)
    );
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export function buildInteriorScene(id: WalkableInteriorId): InteriorBuildResult {
  const roomGroup = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const beaconRefs: { id: string; mat: THREE.MeshBasicMaterial; ring: THREE.Mesh }[] = [];
  let emberLight: THREE.PointLight | null = null;
  let emberMat: THREE.MeshStandardMaterial | null = null;

  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // --- Shared Alpine Vista Outside Panoramic Window (-Z, all within far=60 clip) ---
  const vistaGroup = new THREE.Group();
  const skyTex = track(createAlpineVistaSkyTexture(id === 'hobbies'));
  const vistaSkyMat = track(new THREE.MeshBasicMaterial({ map: skyTex }));
  const vistaSky = new THREE.Mesh(track(new THREE.PlaneGeometry(68, 24)), vistaSkyMat);
  vistaSky.position.set(0, 6.2, -35.5);
  vistaGroup.add(vistaSky);

  const vistaSnowMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc2d3e8, roughness: 0.92, metalness: 0.02 })
  );
  const vistaSnow = new THREE.Mesh(track(new THREE.PlaneGeometry(62, 26)), vistaSnowMat);
  vistaSnow.rotation.x = -Math.PI / 2;
  vistaSnow.position.set(0, -0.05, -20.5);
  vistaGroup.add(vistaSnow);

  // Frozen glacial lake reflection visible outside the window
  const vistaIceMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b597d,
      roughness: 0.14,
      metalness: 0.28,
    })
  );
  const vistaLake = new THREE.Mesh(track(new THREE.CircleGeometry(7.8, 36)), vistaIceMat);
  vistaLake.rotation.x = -Math.PI / 2;
  vistaLake.scale.set(1.85, 0.72, 1);
  vistaLake.position.set(0, -0.01, -15.8);
  vistaGroup.add(vistaLake);

  // Sculpted snow-capped mountain range behind the lake
  const mtnGeo = track(createMountainRidgeBackdropGeometry());
  const mtnMat = track(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const mountainRange = new THREE.Mesh(mtnGeo, mtnMat);
  mountainRange.position.set(0, -0.1, -27.2);
  vistaGroup.add(mountainRange);

  // Multi-tier sculpted snow-dusted pines replacing bare cones
  const pineParts = createSculptedVistaPineParts();
  track(pineParts.trunkGeo);
  track(pineParts.foliageGeo);
  track(pineParts.snowGeo);
  const vistaTrunkMat = track(new THREE.MeshStandardMaterial({ color: 0x2d2018, roughness: 0.92 }));
  const vistaNeedleMat = track(new THREE.MeshStandardMaterial({ color: 0x1b372c, roughness: 0.84 }));
  const vistaCapMat = track(new THREE.MeshStandardMaterial({ color: 0xd9e6f6, roughness: 0.86 }));

  const vistaPinePlacements = [
    { x: -10.8, z: -11.4, s: 1.05, r: 0.4 },
    { x: -7.4, z: -10.4, s: 0.92, r: 1.2 },
    { x: -4.6, z: -11.8, s: 1.12, r: 2.1 },
    { x: 4.9, z: -11.5, s: 1.08, r: 0.9 },
    { x: 7.9, z: -10.2, s: 0.95, r: 2.7 },
    { x: 11.4, z: -12.0, s: 1.18, r: 1.6 },
    { x: -13.6, z: -14.8, s: 1.28, r: 0.2 },
    { x: 13.8, z: -15.2, s: 1.22, r: 1.9 },
  ];
  for (const p of vistaPinePlacements) {
    const pineGrp = new THREE.Group();
    pineGrp.add(new THREE.Mesh(pineParts.trunkGeo, vistaTrunkMat));
    pineGrp.add(new THREE.Mesh(pineParts.foliageGeo, vistaNeedleMat));
    pineGrp.add(new THREE.Mesh(pineParts.snowGeo, vistaCapMat));
    pineGrp.position.set(p.x, -0.05, p.z);
    pineGrp.scale.setScalar(p.s);
    pineGrp.rotation.y = p.r;
    vistaGroup.add(pineGrp);
  }

  // Soft moonlight key on the outdoor vista so pine foliage and snowy ridges read clearly through glass
  const vistaMoonLight = new THREE.DirectionalLight(0xa4c4f5, 1.35);
  vistaMoonLight.position.set(10, 14, -12);
  vistaGroup.add(vistaMoonLight);
  roomGroup.add(vistaGroup);

  if (id === 'hobbies') {
    // 07 HOBBIES & CREATIVE LODGE INTERIOR (13m wide x 13m deep)
    const bounds: InteriorAabb = { minX: -6.3, maxX: 6.3, minZ: -6.2, maxZ: 6.2 };
    const obstacles: InteriorAabb[] = [
      // Music Studio Desk + tucked ergonomic chair (-X, -Z corner)
      { minX: -5.6, maxX: -2.5, minZ: -5.4, maxZ: -3.2 },
      // Writings Library Wall Bookshelves (+X, -Z)
      { minX: 2.3, maxX: 5.7, minZ: -5.6, maxZ: -3.9 },
      // Story Writing Desk + wooden chair (+X, +Z side)
      { minX: 2.8, maxX: 5.5, minZ: 0.2, maxZ: 2.4 },
      // Cozy Lounge Rug Coffee Table center
      { minX: -1.1, maxX: 1.1, minZ: -1.1, maxZ: 1.1 },
      // Left-wall Stone Hearth Fireplace
      { minX: -6.35, maxX: -5.4, minZ: -1.25, maxZ: 0.85 },
    ];

    const interactables: InteriorInteractable[] = [
      {
        id: 'station-music',
        label: 'EchoCrafted Music Studio',
        actionText: 'Open Music Production Corner',
        x: -4.0,
        y: 1.35,
        z: -4.2,
        radius: 3.1,
        kind: 'music',
      },
      {
        id: 'station-writings',
        label: 'Writings of WazirV Library',
        actionText: 'Explore Story Archive',
        x: 4.0,
        y: 1.45,
        z: -4.5,
        radius: 3.1,
        kind: 'writings',
      },
      {
        id: 'station-story',
        label: 'Lakeside Story Writing Desk',
        actionText: 'Read Story Writing Notes',
        x: 4.1,
        y: 1.3,
        z: 1.25,
        radius: 2.9,
        kind: 'story',
      },
      {
        id: 'station-exit',
        label: 'Lodge Timber Doorway',
        actionText: 'Return to Cyber Pickup',
        x: 0,
        y: 1.4,
        z: 5.95,
        radius: 1.75,
        kind: 'exit',
      },
    ];

    const wood = createWoodPlankTextures();
    track(wood.map);
    track(wood.roughnessMap);

    const floorMat = track(
      new THREE.MeshStandardMaterial({
        map: wood.map,
        roughnessMap: wood.roughnessMap,
        roughness: 0.68,
        metalness: 0.05,
      })
    );
    const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(13.2, 13)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    roomGroup.add(floor);

    // Woven Nordic rug with subtle wool weave & fringe trim
    const rugTex = track(createWovenRugTexture());
    const rugMat = track(new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.94 }));
    const rug = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.032, 3.5)), rugMat);
    rug.position.set(0, 0.016, 0);
    roomGroup.add(rug);

    // Timber walls, wainscoting, baseboards, and panoramic back window
    const wallMat = track(new THREE.MeshStandardMaterial({ color: 0x332419, roughness: 0.84 }));
    const wainscotMat = track(new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.78 }));
    const trimMat = track(new THREE.MeshStandardMaterial({ color: 0x1b120d, roughness: 0.72 }));
    const ceilingMat = track(new THREE.MeshStandardMaterial({ color: 0x211711, roughness: 0.88 }));
    const brassMat = track(new THREE.MeshStandardMaterial({ color: 0xc89b5a, roughness: 0.28, metalness: 0.85 }));

    const leftWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.3, 4.4, 13)), wallMat);
    leftWall.position.set(-6.5, 2.2, 0);
    roomGroup.add(leftWall);

    const rightWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.3, 4.4, 13)), wallMat);
    rightWall.position.set(6.5, 2.2, 0);
    roomGroup.add(rightWall);

    // Wainscoting panels + cap rail on left & right walls
    const leftWainscot = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 1.08, 12.6)), wainscotMat);
    leftWainscot.position.set(-6.32, 0.54, 0);
    roomGroup.add(leftWainscot);
    const leftRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.07, 12.6)), trimMat);
    leftRail.position.set(-6.3, 1.1, 0);
    roomGroup.add(leftRail);

    const rightWainscot = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 1.08, 12.6)), wainscotMat);
    rightWainscot.position.set(6.32, 0.54, 0);
    roomGroup.add(rightWainscot);
    const rightRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.07, 12.6)), trimMat);
    rightRail.position.set(6.3, 1.1, 0);
    roomGroup.add(rightRail);

    // Front wall (+Z) split around exit door
    const frontLeft = new THREE.Mesh(track(new THREE.BoxGeometry(5.1, 4.4, 0.3)), wallMat);
    frontLeft.position.set(-3.9, 2.2, 6.4);
    roomGroup.add(frontLeft);

    const frontRight = new THREE.Mesh(track(new THREE.BoxGeometry(5.1, 4.4, 0.3)), wallMat);
    frontRight.position.set(3.9, 2.2, 6.4);
    roomGroup.add(frontRight);

    const frontHeader = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 1.4, 0.3)), wallMat);
    frontHeader.position.set(0, 3.7, 6.4);
    roomGroup.add(frontHeader);

    // Back wall (-Z) with central panoramic lakeside window + timber mullions & deep sill
    const backLeft = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 4.4, 0.3)), wallMat);
    backLeft.position.set(-4.6, 2.2, -6.4);
    roomGroup.add(backLeft);

    const backRight = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 4.4, 0.3)), wallMat);
    backRight.position.set(4.6, 2.2, -6.4);
    roomGroup.add(backRight);

    const backBottom = new THREE.Mesh(track(new THREE.BoxGeometry(5.4, 1.1, 0.3)), wallMat);
    backBottom.position.set(0, 0.55, -6.4);
    roomGroup.add(backBottom);

    const backTop = new THREE.Mesh(track(new THREE.BoxGeometry(5.4, 1.0, 0.3)), wallMat);
    backTop.position.set(0, 3.9, -6.4);
    roomGroup.add(backTop);

    // Window trim mullions & sill
    const winSill = new THREE.Mesh(track(new THREE.BoxGeometry(5.65, 0.1, 0.44)), trimMat);
    winSill.position.set(0, 1.12, -6.34);
    roomGroup.add(winSill);
    const winHeaderTrim = new THREE.Mesh(track(new THREE.BoxGeometry(5.65, 0.12, 0.38)), trimMat);
    winHeaderTrim.position.set(0, 3.42, -6.34);
    roomGroup.add(winHeaderTrim);
    [-2.7, -0.9, 0.9, 2.7].forEach((mx) => {
      const mullion = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 2.34, 0.34)), trimMat);
      mullion.position.set(mx, 2.27, -6.36);
      roomGroup.add(mullion);
    });

    const glassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xd4e6ff,
        transparent: true,
        opacity: 0.14,
        roughness: 0.08,
        metalness: 0.1,
      })
    );
    const windowGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(5.3, 2.3)), glassMat);
    windowGlass.position.set(0, 2.25, -6.38);
    roomGroup.add(windowGlass);

    // Ceiling & exposed rafters
    const ceiling = new THREE.Mesh(track(new THREE.PlaneGeometry(13.2, 13)), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 4.35;
    roomGroup.add(ceiling);

    for (let rz = -4.5; rz <= 4.5; rz += 3.0) {
      const beam = new THREE.Mesh(track(new THREE.BoxGeometry(13, 0.24, 0.28)), trimMat);
      beam.position.set(0, 4.18, rz);
      roomGroup.add(beam);
    }

    // --- Cozy Stone & Cast-Iron Hearth Fireplace on Left Wall (-6.0, -0.2) ---
    const stoneTex = track(createStoneHearthTexture());
    const stoneMat = track(new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92 }));
    const hearthBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.16, 2.0)), stoneMat);
    hearthBase.position.set(-5.92, 0.08, -0.2);
    roomGroup.add(hearthBase);

    const hearthBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.64, 4.2, 1.75)), stoneMat);
    hearthBody.position.set(-6.04, 2.1, -0.2);
    roomGroup.add(hearthBody);

    const mantelShelf = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.12, 1.98)), trimMat);
    mantelShelf.position.set(-5.96, 1.48, -0.2);
    roomGroup.add(mantelShelf);

    const fireboxMat = track(new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.85 }));
    const firebox = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.86, 1.05)), fireboxMat);
    firebox.position.set(-5.76, 0.62, -0.2);
    roomGroup.add(firebox);

    emberMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xff6a1a,
        emissive: 0xff5a12,
        emissiveIntensity: 1.85,
        roughness: 0.45,
      })
    );
    const emberBed = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.18, 0.78)), emberMat);
    emberBed.position.set(-5.68, 0.28, -0.2);
    roomGroup.add(emberBed);

    // Split firewood logs inside hearth
    const logMat = track(new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.9 }));
    [-0.28, 0.04].forEach((lz, idx) => {
      const log = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.085, 0.62, 10)), logMat);
      log.rotation.x = Math.PI / 2;
      log.rotation.z = idx === 0 ? 0.18 : -0.22;
      log.position.set(-5.66, 0.36 + idx * 0.05, -0.2 + lz * 0.4);
      roomGroup.add(log);
    });

    emberLight = new THREE.PointLight(0xff7d32, 14, 11, 1.4);
    emberLight.position.set(-5.25, 0.72, -0.2);
    roomGroup.add(emberLight);

    // --- Station A: Music Production Desk (-4.0, -4.3) ---
    const deskTopMat = track(
      new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.38, metalness: 0.38 })
    );
    const musicDesk = new THREE.Mesh(track(new THREE.BoxGeometry(2.85, 0.08, 1.25)), deskTopMat);
    musicDesk.position.set(-4.0, 0.78, -4.3);
    roomGroup.add(musicDesk);

    [-5.25, -2.75].forEach((lx) => {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.76, 1.1)), trimMat);
      leg.position.set(lx, 0.38, -4.3);
      roomGroup.add(leg);
    });

    // Acoustic wall treatment panels behind music desk
    const acousticMat = track(new THREE.MeshStandardMaterial({ color: 0x1f2739, roughness: 0.94 }));
    for (let ax = -5.1; ax <= -2.9; ax += 0.55) {
      for (let ay = 1.65; ay <= 2.95; ay += 0.65) {
        const panel = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.56, 0.06)), acousticMat);
        panel.position.set(ax, ay, -6.22);
        roomGroup.add(panel);
      }
    }

    // Dual Studio DAW Monitors on VESA stand
    const standPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.045, 0.52, 10)), deskTopMat);
    standPost.position.set(-4.0, 1.06, -4.74);
    roomGroup.add(standPost);

    const dawScreenTex = track(
      addScreenArtwork('EchoCrafted', 'Music Production Studio', '#2F5BEA', 'wave')
    );
    const dawScreen = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.18, 0.66, 0.05)),
      track(new THREE.MeshStandardMaterial({ map: dawScreenTex, emissive: 0x1d346b, emissiveIntensity: 0.65 }))
    );
    dawScreen.position.set(-4.18, 1.26, -4.65);
    dawScreen.rotation.y = 0.08;
    roomGroup.add(dawScreen);

    const specScreenTex = track(
      addScreenArtwork('Mix Spectrum', 'Master Bus & Harmonics', '#6893FF', 'bars')
    );
    const specScreen = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.62, 0.54, 0.045)),
      track(new THREE.MeshStandardMaterial({ map: specScreenTex, emissive: 0x1a2e62, emissiveIntensity: 0.58 }))
    );
    specScreen.position.set(-3.26, 1.22, -4.56);
    specScreen.rotation.y = -0.34;
    roomGroup.add(specScreen);

    // Studio speaker monitors (Left & Right) on isolation pads
    const speakerMat = track(new THREE.MeshStandardMaterial({ color: 0x111319, roughness: 0.48 }));
    const coneMat = track(new THREE.MeshStandardMaterial({ color: 0xd0a25e, roughness: 0.35, metalness: 0.4 }));
    [-5.02, -2.88].forEach((sx, idx) => {
      const isoPad = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 0.05, 0.34)), acousticMat);
      isoPad.position.set(sx, 0.84, -4.58);
      roomGroup.add(isoPad);

      const spk = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.46, 0.32)), speakerMat);
      spk.position.set(sx, 1.09, -4.58);
      spk.rotation.y = idx === 0 ? 0.22 : -0.22;
      roomGroup.add(spk);

      const woofer = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16)), coneMat);
      woofer.rotation.x = Math.PI / 2;
      woofer.position.set(sx + (idx === 0 ? 0.03 : -0.03), 1.03, -4.42);
      woofer.rotation.z = idx === 0 ? -0.22 : 0.22;
      roomGroup.add(woofer);
    });

    // Audio interface box + condenser microphone on boom arm
    const audioBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 0.08, 0.22)), speakerMat);
    audioBox.position.set(-4.62, 0.86, -4.02);
    roomGroup.add(audioBox);

    const boomArm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.56, 8)), brassMat);
    boomArm.position.set(-3.36, 1.06, -4.08);
    boomArm.rotation.z = 0.28;
    roomGroup.add(boomArm);
    const micCapsule = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.03, 0.14, 12)), brassMat);
    micCapsule.position.set(-3.44, 1.32, -4.02);
    roomGroup.add(micCapsule);

    // MIDI keyboard on desk
    const midi = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.07, 0.34)), speakerMat);
    midi.position.set(-4.0, 0.85, -3.95);
    roomGroup.add(midi);
    const keys = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.96, 0.03, 0.16)),
      track(new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.3 }))
    );
    keys.position.set(-4.0, 0.89, -3.88);
    roomGroup.add(keys);

    // Studio chair tucked cleanly inside desk collider maxZ (-3.2)
    const chairSeat = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.08, 0.52)), acousticMat);
    chairSeat.position.set(-4.0, 0.48, -3.48);
    roomGroup.add(chairSeat);
    const chairBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.58, 0.08)), acousticMat);
    chairBack.position.set(-4.0, 0.82, -3.26);
    roomGroup.add(chairBack);
    const chairStem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.05, 0.44, 10)), deskTopMat);
    chairStem.position.set(-4.0, 0.24, -3.48);
    roomGroup.add(chairStem);

    // --- Station B: Writings of WazirV Library Wall (+4.0, -4.8) ---
    const shelfWoodMat = track(new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.72 }));
    const bookcase = new THREE.Mesh(track(new THREE.BoxGeometry(3.14, 2.75, 0.62)), shelfWoodMat);
    bookcase.position.set(4.0, 1.375, -5.05);
    roomGroup.add(bookcase);
    const bookcaseCrown = new THREE.Mesh(track(new THREE.BoxGeometry(3.28, 0.12, 0.72)), trimMat);
    bookcaseCrown.position.set(4.0, 2.78, -5.02);
    roomGroup.add(bookcaseCrown);

    // Shelf trim ledges & upright dividers
    for (const divX of [2.5, 4.0, 5.5]) {
      const divider = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 2.66, 0.66)), trimMat);
      divider.position.set(divX, 1.36, -5.02);
      roomGroup.add(divider);
    }

    const bookColors = [0x2f5bea, 0x8e3b2e, 0xd8d1c2, 0x3b584f, 0xc99652];
    const bookMats = bookColors.map((col) =>
      track(new THREE.MeshStandardMaterial({ color: col, roughness: 0.76 }))
    );
    for (const shelfY of [0.75, 1.38, 2.02]) {
      const ledge = new THREE.Mesh(track(new THREE.BoxGeometry(3.14, 0.045, 0.66)), trimMat);
      ledge.position.set(4.0, shelfY - 0.02, -5.0);
      roomGroup.add(ledge);

      for (let bx = 2.68; bx <= 5.28; bx += 0.22) {
        if (Math.abs(bx - 4.0) < 0.12) continue;
        const bMat = bookMats[Math.floor((bx * 10 + shelfY * 3) % bookMats.length)];
        const bh = 0.28 + ((Math.round(bx * 13) % 4) * 0.032);
        const book = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, bh, 0.28)), bMat);
        book.position.set(bx, shelfY + bh / 2, -4.78);
        roomGroup.add(book);
      }
    }

    // Dual brass sconce lamps over library showcase
    [-3.15, -4.85].forEach((offsetX) => {
      const sconce = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.12, 0.14, 12)), brassMat);
      sconce.position.set(-offsetX, 3.68, -5.05);
      roomGroup.add(sconce);
    });

    const libraryScreenTex = track(
      addScreenArtwork('Writings of WazirV', 'The Story Vault', '#E5B06B', 'wave')
    );
    const plaqueBezel = new THREE.Mesh(track(new THREE.BoxGeometry(1.56, 0.92, 0.05)), brassMat);
    plaqueBezel.position.set(4.0, 3.3, -5.12);
    roomGroup.add(plaqueBezel);
    const libraryPlaque = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.45, 0.82, 0.06)),
      track(new THREE.MeshStandardMaterial({ map: libraryScreenTex, emissive: 0x453118, emissiveIntensity: 0.45 }))
    );
    libraryPlaque.position.set(4.0, 3.3, -5.09);
    roomGroup.add(libraryPlaque);

    // --- Station C: Story Writing Desk (+4.2, +1.3) — Carved table, blotter, open manuscript ---
    const storyDeskTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.58, 0.08, 1.98)), shelfWoodMat);
    storyDeskTop.position.set(4.2, 0.74, 1.3);
    roomGroup.add(storyDeskTop);

    // Tapered legs & modesty apron
    [
      [3.52, 0.42],
      [4.88, 0.42],
      [3.52, 2.18],
      [4.88, 2.18],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.72, 0.09)), trimMat);
      leg.position.set(lx, 0.36, lz);
      roomGroup.add(leg);
    });

    // Leather writing blotter
    const blotter = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.68, 0.015, 0.94)),
      track(new THREE.MeshStandardMaterial({ color: 0x1b2434, roughness: 0.65 }))
    );
    blotter.position.set(4.02, 0.788, 1.3);
    roomGroup.add(blotter);

    // Open manuscript with inked pages & mountain sketch texture
    const manuscriptTex = track(createManuscriptTexture());
    const manuscript = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.46, 0.028, 0.64)),
      track(new THREE.MeshStandardMaterial({ map: manuscriptTex, roughness: 0.86 }))
    );
    manuscript.position.set(4.0, 0.805, 1.28);
    roomGroup.add(manuscript);

    // Stacked hardcover journals & mug
    const journal1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.04, 0.32)), bookMats[1]);
    journal1.position.set(4.42, 0.8, 1.92);
    journal1.rotation.y = 0.22;
    roomGroup.add(journal1);
    const mug = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.055, 0.05, 0.11, 14)),
      track(new THREE.MeshStandardMaterial({ color: 0xd9d4ca, roughness: 0.35 }))
    );
    mug.position.set(3.72, 0.84, 0.66);
    roomGroup.add(mug);

    // Articulated brass architect desk lamp
    const lampBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.12, 0.04, 14)), brassMat);
    lampBase.position.set(4.48, 0.8, 0.68);
    roomGroup.add(lampBase);
    const lampArm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 8)), brassMat);
    lampArm.position.set(4.48, 1.0, 0.72);
    lampArm.rotation.x = 0.24;
    roomGroup.add(lampArm);
    const lampShade = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.2, 0.22, 16)),
      track(new THREE.MeshStandardMaterial({ color: 0xe6a85c, emissive: 0xe6a85c, emissiveIntensity: 0.92 }))
    );
    lampShade.position.set(4.42, 1.22, 0.8);
    lampShade.rotation.z = 0.22;
    roomGroup.add(lampShade);

    // Tucked reading chair inside desk collider (minX: 2.8)
    const writingChairSeat = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.06, 0.48)), shelfWoodMat);
    writingChairSeat.position.set(3.15, 0.46, 1.3);
    roomGroup.add(writingChairSeat);
    const writingChairBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.52, 0.46)), shelfWoodMat);
    writingChairBack.position.set(2.94, 0.74, 1.3);
    roomGroup.add(writingChairBack);

    // Central Lounge Coffee Table (tapered legs + open art monograph)
    const coffeeTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.64, 0.07, 1.12)), shelfWoodMat);
    coffeeTop.position.set(0, 0.42, 0);
    roomGroup.add(coffeeTop);
    [
      [-0.7, -0.45],
      [0.7, -0.45],
      [-0.7, 0.45],
      [0.7, 0.45],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, 0.4, 0.07)), trimMat);
      leg.position.set(lx, 0.2, lz);
      roomGroup.add(leg);
    });
    const tableBook = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.38, 0.03, 0.28)),
      track(new THREE.MeshStandardMaterial({ map: manuscriptTex, roughness: 0.78 }))
    );
    tableBook.position.set(-0.18, 0.47, 0.08);
    tableBook.rotation.y = -0.25;
    roomGroup.add(tableBook);

    // Exit door frame (+Z) with architectural casing & brass handle
    const doorMat = track(new THREE.MeshStandardMaterial({ color: 0x24170f, roughness: 0.68 }));
    const doorLeaf = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 2.9, 0.14)), doorMat);
    doorLeaf.position.set(0, 1.45, 6.4);
    roomGroup.add(doorLeaf);
    const doorTrim = new THREE.Mesh(track(new THREE.BoxGeometry(2.44, 0.12, 0.24)), trimMat);
    doorTrim.position.set(0, 2.94, 6.32);
    roomGroup.add(doorTrim);
    const doorHandle = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.05, 0.1)), brassMat);
    doorHandle.position.set(0.84, 1.08, 6.29);
    roomGroup.add(doorHandle);

    const exitSignTex = track(
      addScreenArtwork('Exit to Snow World', 'Return to Cyber Pickup', '#2F5BEA', 'wave')
    );
    const exitSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.4, 0.42)),
      track(new THREE.MeshBasicMaterial({ map: exitSignTex }))
    );
    exitSign.rotation.y = Math.PI;
    exitSign.position.set(0, 3.22, 6.22);
    roomGroup.add(exitSign);

    // Lighting for warm creative cabin
    roomGroup.add(new THREE.AmbientLight(0xd9cdb8, 0.92));
    roomGroup.add(new THREE.HemisphereLight(0xaac8f0, 0x4b3524, 1.32));

    const studioLight = new THREE.PointLight(0x6c96ff, 18, 16, 1.35);
    studioLight.position.set(-4.0, 3.1, -3.5);
    roomGroup.add(studioLight);

    const libraryLight = new THREE.PointLight(0xffb86b, 22, 16, 1.35);
    libraryLight.position.set(4.0, 3.1, -3.6);
    roomGroup.add(libraryLight);

    const deskLight = new THREE.PointLight(0xffaa58, 16, 14, 1.35);
    deskLight.position.set(4.1, 2.35, 1.2);
    roomGroup.add(deskLight);

    const centerLight = new THREE.PointLight(0xffe1b8, 24, 20, 1.25);
    centerLight.position.set(0, 3.85, 0.5);
    roomGroup.add(centerLight);

    for (const st of interactables) {
      const mat = track(
        new THREE.MeshBasicMaterial({
          color: st.kind === 'exit' ? 0x2f5bea : 0xe5b06b,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        })
      );
      const ring = new THREE.Mesh(track(new THREE.RingGeometry(0.45, 0.62, 24)), mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(st.x, 0.04, st.kind === 'exit' ? 5.65 : st.z + 1.0);
      roomGroup.add(ring);
      beaconRefs.push({ id: st.id, mat, ring });
    }

    return {
      roomGroup,
      bounds,
      obstacles,
      interactables,
      spawn: { x: 0, z: 3.1, yaw: 0 },
      update: (time, highlightedId) => {
        for (const b of beaconRefs) {
          const active = b.id === highlightedId;
          b.mat.opacity = active ? 0.85 : 0.32 + Math.sin(time * 2.4) * 0.1;
          const s = active ? 1.15 : 1;
          b.ring.scale.set(s, s, 1);
        }
        if (emberLight && emberMat) {
          const flicker = 0.88 + Math.sin(time * 5.2) * 0.08 + Math.cos(time * 8.7) * 0.05;
          emberLight.intensity = 14 * flicker;
          emberMat.emissiveIntensity = 1.85 * flicker;
        }
      },
      dispose: () => {
        for (const d of disposables) d.dispose();
      },
    };
  }

  // 08 CASE STUDY PAVILION INTERIOR (13m x 13m architectural gallery)
  const bounds: InteriorAabb = { minX: -6.3, maxX: 6.3, minZ: -6.2, maxZ: 6.2 };
  const obstacles: InteriorAabb[] = [
    { minX: -4.4, maxX: -2.6, minZ: -2.8, maxZ: -1.0 },
    { minX: -0.9, maxX: 0.9, minZ: -3.2, maxZ: -1.4 },
    { minX: 2.6, maxX: 4.4, minZ: -2.8, maxZ: -1.0 },
    // Left-wall architectural reading bench
    { minX: -6.35, maxX: -5.3, minZ: 0.3, maxZ: 2.9 },
  ];

  const interactables: InteriorInteractable[] = [
    {
      id: 'station-cases',
      label: 'Case Study Exhibition Archive',
      actionText: 'Open Case Study Pavilion Archive',
      x: 0,
      y: 1.4,
      z: -2.3,
      radius: 3.1,
      kind: 'case-studies',
    },
    {
      id: 'station-projects',
      label: 'Featured Architecture & Product Wall',
      actionText: 'Inspect Featured Projects',
      x: -3.5,
      y: 1.4,
      z: -1.9,
      radius: 2.9,
      kind: 'projects',
    },
    {
      id: 'station-cases-east',
      label: 'Standalone HTML Preservation Spec',
      actionText: 'View Case Study Index Spec',
      x: 3.5,
      y: 1.4,
      z: -1.9,
      radius: 2.9,
      kind: 'case-studies',
    },
    {
      id: 'station-exit',
      label: 'Pavilion Glass Entrance',
      actionText: 'Return to Cyber Pickup',
      x: 0,
      y: 1.4,
      z: 5.95,
      radius: 1.75,
      kind: 'exit',
    },
  ];

  const slate = createSlateFloorTextures();
  track(slate.map);
  track(slate.roughnessMap);

  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: slate.map,
      roughnessMap: slate.roughnessMap,
      roughness: 0.42,
      metalness: 0.22,
    })
  );
  const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(13.2, 13)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  roomGroup.add(floor);

  const concreteMat = track(new THREE.MeshStandardMaterial({ color: 0x1a212e, roughness: 0.68 }));
  const travertineMat = track(new THREE.MeshStandardMaterial({ color: 0x2c3444, roughness: 0.52 }));
  const steelMat = track(new THREE.MeshStandardMaterial({ color: 0x8290a6, roughness: 0.26, metalness: 0.88 }));
  const darkMullionMat = track(new THREE.MeshStandardMaterial({ color: 0x0e131c, roughness: 0.36, metalness: 0.72 }));

  // Subtle recessed metallic floor guide strip from entrance toward exhibition center
  const inlayMat = track(new THREE.MeshStandardMaterial({ color: 0x45608c, roughness: 0.32, metalness: 0.75 }));
  const floorRunner = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.012, 6.2)), inlayMat);
  floorRunner.position.set(0, 0.006, 2.2);
  roomGroup.add(floorRunner);

  const leftWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.3, 4.6, 13)), concreteMat);
  leftWall.position.set(-6.5, 2.3, 0);
  roomGroup.add(leftWall);

  const rightWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.3, 4.6, 13)), concreteMat);
  rightWall.position.set(6.5, 2.3, 0);
  roomGroup.add(rightWall);

  // Wall pilasters for architectural depth
  [-3.8, 0, 3.8].forEach((pz) => {
    const pilasterL = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 4.5, 0.36)), travertineMat);
    pilasterL.position.set(-6.28, 2.25, pz);
    roomGroup.add(pilasterL);

    const pilasterR = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 4.5, 0.36)), travertineMat);
    pilasterR.position.set(6.28, 2.25, pz);
    roomGroup.add(pilasterR);
  });

  const frontLeft = new THREE.Mesh(track(new THREE.BoxGeometry(5.1, 4.6, 0.3)), concreteMat);
  frontLeft.position.set(-3.9, 2.3, 6.4);
  roomGroup.add(frontLeft);

  const frontRight = new THREE.Mesh(track(new THREE.BoxGeometry(5.1, 4.6, 0.3)), concreteMat);
  frontRight.position.set(3.9, 2.3, 6.4);
  roomGroup.add(frontRight);

  const frontHeader = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 1.5, 0.3)), concreteMat);
  frontHeader.position.set(0, 3.85, 6.4);
  roomGroup.add(frontHeader);

  // Back panoramic glass curtain wall with structural mullions & sill curb
  const backCurb = new THREE.Mesh(track(new THREE.BoxGeometry(13.2, 0.28, 0.34)), concreteMat);
  backCurb.position.set(0, 0.14, -6.38);
  roomGroup.add(backCurb);

  const backHeader = new THREE.Mesh(track(new THREE.BoxGeometry(13.2, 0.9, 0.34)), concreteMat);
  backHeader.position.set(0, 4.15, -6.38);
  roomGroup.add(backHeader);

  [-4.4, -2.2, 0, 2.2, 4.4].forEach((mx) => {
    const mullion = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 3.7, 0.22)), darkMullionMat);
    mullion.position.set(mx, 2.0, -6.36);
    roomGroup.add(mullion);
  });

  const transomBar = new THREE.Mesh(track(new THREE.BoxGeometry(12.8, 0.08, 0.18)), darkMullionMat);
  transomBar.position.set(0, 2.95, -6.36);
  roomGroup.add(transomBar);

  const galleryGlass = new THREE.Mesh(
    track(new THREE.PlaneGeometry(12.6, 3.55)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: 0xd8e8ff,
        transparent: true,
        opacity: 0.14,
        roughness: 0.08,
      })
    )
  );
  galleryGlass.position.set(0, 1.98, -6.38);
  roomGroup.add(galleryGlass);

  // Architectural coffered ceiling & suspended light track
  const ceiling = new THREE.Mesh(
    track(new THREE.PlaneGeometry(13.2, 13)),
    track(new THREE.MeshStandardMaterial({ color: 0x0f131b, roughness: 0.82 }))
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.55;
  roomGroup.add(ceiling);

  const trackRail = new THREE.Mesh(track(new THREE.BoxGeometry(8.8, 0.08, 0.12)), darkMullionMat);
  trackRail.position.set(0, 4.12, -1.65);
  roomGroup.add(trackRail);

  // Gallery visitor bench along left wall
  const benchTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.08, 2.2)), travertineMat);
  benchTop.position.set(-5.78, 0.46, 1.6);
  roomGroup.add(benchTop);
  [0.72, 2.48].forEach((bz) => {
    const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.42, 0.1)), steelMat);
    leg.position.set(-5.78, 0.21, bz);
    roomGroup.add(leg);
  });

  // Three multi-tiered Museum Vitrine Plinths + cantilevered architectural displays
  const plinthConfigs = [
    { x: -3.5, z: -1.9, title: 'Featured Systems', sub: 'Neon Pulse & Inner Root', accent: '#3B82F6', mode: 'bars' as const },
    { x: 0, z: -2.3, title: 'Case Study Archive', sub: 'Standalone HTML Viewer', accent: '#2F5BEA', mode: 'wave' as const },
    { x: 3.5, z: -1.9, title: 'Design Preservation', sub: 'Isolated Route Architecture', accent: '#6893FF', mode: 'bars' as const },
  ];

  for (const cfg of plinthConfigs) {
    // Lower shadow-reveal plinth base
    const baseFoot = new THREE.Mesh(track(new THREE.BoxGeometry(1.56, 0.14, 1.56)), darkMullionMat);
    baseFoot.position.set(cfg.x, 0.07, cfg.z);
    roomGroup.add(baseFoot);

    const plinthBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.44, 0.88, 1.44)), travertineMat);
    plinthBody.position.set(cfg.x, 0.58, cfg.z);
    roomGroup.add(plinthBody);

    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, 0.06, 1.52)), steelMat);
    trim.position.set(cfg.x, 1.05, cfg.z);
    roomGroup.add(trim);

    // Brushed steel display stanchion + chamfered monitor housing
    const stanchion = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.06, 0.54, 12)), steelMat);
    stanchion.position.set(cfg.x, 1.32, cfg.z - 0.14);
    roomGroup.add(stanchion);

    const housing = new THREE.Mesh(track(new THREE.BoxGeometry(1.44, 0.94, 0.065)), steelMat);
    housing.position.set(cfg.x, 1.66, cfg.z);
    housing.rotation.x = -0.1;
    roomGroup.add(housing);

    const screenTex = track(addScreenArtwork(cfg.title, cfg.sub, cfg.accent, cfg.mode));
    const display = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.34, 0.84)),
      track(new THREE.MeshStandardMaterial({ map: screenTex, emissive: 0x182b5c, emissiveIntensity: 0.65 }))
    );
    display.position.set(cfg.x, 1.66, cfg.z + 0.036);
    display.rotation.x = -0.1;
    roomGroup.add(display);

    // Track spotlight fixture directly above plinth
    const spotCan = new THREE.Mesh(track(new THREE.CylinderGeometry(0.07, 0.09, 0.2, 12)), steelMat);
    spotCan.position.set(cfg.x, 3.98, -1.65);
    spotCan.rotation.x = 0.28;
    roomGroup.add(spotCan);
  }

  // Exit door frame (+Z)
  const exitGlassDoor = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.3, 3.0, 0.12)),
    track(new THREE.MeshStandardMaterial({ color: 0x1d273b, roughness: 0.28, metalness: 0.72 }))
  );
  exitGlassDoor.position.set(0, 1.5, 6.4);
  roomGroup.add(exitGlassDoor);

  const exitSignTex = track(
    addScreenArtwork('Exit Pavilion', 'Return to Cyber Pickup', '#2F5BEA', 'wave')
  );
  const exitSign = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.5, 0.44)),
    track(new THREE.MeshBasicMaterial({ map: exitSignTex }))
  );
  exitSign.rotation.y = Math.PI;
  exitSign.position.set(0, 3.24, 6.22);
  roomGroup.add(exitSign);

  roomGroup.add(new THREE.AmbientLight(0xbdd0ef, 0.9));
  roomGroup.add(new THREE.HemisphereLight(0x9ac0ff, 0x1f2838, 1.25));
  [-3.5, 0, 3.5].forEach((lx) => {
    const spot = new THREE.PointLight(0x7ca6ff, 22, 16, 1.35);
    spot.position.set(lx, 3.5, -1.4);
    roomGroup.add(spot);
  });
  const hallLight = new THREE.PointLight(0xe4eeff, 20, 18, 1.3);
  hallLight.position.set(0, 3.8, 2.2);
  roomGroup.add(hallLight);

  for (const st of interactables) {
    const mat = track(
      new THREE.MeshBasicMaterial({
        color: 0x2f5bea,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
      })
    );
    const ring = new THREE.Mesh(track(new THREE.RingGeometry(0.45, 0.62, 24)), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(st.x, 0.04, st.kind === 'exit' ? 5.65 : st.z + 1.25);
    roomGroup.add(ring);
    beaconRefs.push({ id: st.id, mat, ring });
  }

  return {
    roomGroup,
    bounds,
    obstacles,
    interactables,
    spawn: { x: 0, z: 3.1, yaw: 0 },
    update: (time, highlightedId) => {
      for (const b of beaconRefs) {
        const active = b.id === highlightedId;
        b.mat.opacity = active ? 0.9 : 0.34 + Math.sin(time * 2.4) * 0.1;
        const s = active ? 1.15 : 1;
        b.ring.scale.set(s, s, 1);
      }
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
