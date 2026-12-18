import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type VehicleFinishId = 'stainless' | 'obsidian' | 'glacier';

export interface VehicleFinishPreset {
  id: VehicleFinishId;
  label: string;
  subtitle: string;
  colorHex: number;
  swatchCss: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  envMapIntensity: number;
}

export const VEHICLE_FINISHES: Record<VehicleFinishId, VehicleFinishPreset> = {
  stainless: {
    id: 'stainless',
    label: 'Brushed Stainless',
    subtitle: '30X Cold-Rolled Exoskeleton',
    colorHex: 0xbec7d2,
    swatchCss: '#b6c0cb',
    metalness: 0.92,
    roughness: 0.25,
    clearcoat: 0.28,
    envMapIntensity: 1.2,
  },
  obsidian: {
    id: 'obsidian',
    label: 'Stealth Obsidian',
    subtitle: 'Satin Matte Armor Wrap',
    colorHex: 0x171b23,
    swatchCss: '#1b202b',
    metalness: 0.68,
    roughness: 0.36,
    clearcoat: 0.38,
    envMapIntensity: 0.9,
  },
  glacier: {
    id: 'glacier',
    label: 'Glacier Titanium',
    subtitle: 'Frosted Alpine Finish',
    colorHex: 0xdbe3ed,
    swatchCss: '#dce4ef',
    metalness: 0.58,
    roughness: 0.4,
    clearcoat: 0.45,
    envMapIntensity: 1.0,
  },
};

export interface CyberPBRTextureSet {
  steelNormalMap: THREE.CanvasTexture;
  steelRoughnessMap: THREE.CanvasTexture;
  steelMetalnessMap: THREE.CanvasTexture;
  steelAoMap: THREE.CanvasTexture;
  tireBumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createCyberPBRTextures(maxAnisotropy = 4): CyberPBRTextureSet {
  const size = 256;

  // 1. Brushed Stainless Normal + Roughness + Metalness + AO maps
  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d')!;
  nCtx.fillStyle = '#8080ff';
  nCtx.fillRect(0, 0, size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#464646';
  rCtx.fillRect(0, 0, size, size);

  const mCanvas = document.createElement('canvas');
  mCanvas.width = size;
  mCanvas.height = size;
  const mCtx = mCanvas.getContext('2d')!;
  mCtx.fillStyle = '#f2f2f2';
  mCtx.fillRect(0, 0, size, size);

  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = size;
  aoCanvas.height = size;
  const aoCtx = aoCanvas.getContext('2d')!;
  aoCtx.fillStyle = '#ffffff';
  aoCtx.fillRect(0, 0, size, size);

  let seed = 314159;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 1100; i++) {
    const y = Math.floor(rand() * size);
    const x = Math.floor(rand() * size);
    const len = 20 + rand() * 88;
    const ny = 123 + Math.floor(rand() * 10);
    nCtx.fillStyle = `rgba(128, ${ny}, 255, 0.28)`;
    nCtx.fillRect(x, y, len, 1);

    const rv = 48 + Math.floor(rand() * 40);
    rCtx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.36)`;
    rCtx.fillRect(x, y, len, 1);

    const mv = 230 + Math.floor(rand() * 25);
    mCtx.fillStyle = `rgba(${mv}, ${mv}, ${mv}, 0.42)`;
    mCtx.fillRect(x, y, len, 1);
  }

  const aoGrad = aoCtx.createLinearGradient(0, 0, 0, size);
  aoGrad.addColorStop(0, '#eef1f5');
  aoGrad.addColorStop(0.14, '#ffffff');
  aoGrad.addColorStop(0.86, '#ffffff');
  aoGrad.addColorStop(1, '#cfd5dd');
  aoCtx.fillStyle = aoGrad;
  aoCtx.fillRect(0, 0, size, size);

  // 2. Heavy All-Terrain Tire Chevron Tread Bump Map
  const tCanvas = document.createElement('canvas');
  tCanvas.width = 128;
  tCanvas.height = 128;
  const tCtx = tCanvas.getContext('2d')!;
  tCtx.fillStyle = '#404040';
  tCtx.fillRect(0, 0, 128, 128);
  tCtx.fillStyle = '#e5e5e5';
  for (let y = 0; y < 128; y += 14) {
    tCtx.fillRect(6, y, 42, 8);
    tCtx.fillRect(80, y + 6, 42, 8);
    tCtx.fillRect(52, y + 2, 24, 6);
  }

  const steelNormalMap = new THREE.CanvasTexture(nCanvas);
  steelNormalMap.wrapS = THREE.RepeatWrapping;
  steelNormalMap.wrapT = THREE.RepeatWrapping;
  steelNormalMap.repeat.set(3, 3);
  steelNormalMap.anisotropy = maxAnisotropy;

  const steelRoughnessMap = new THREE.CanvasTexture(rCanvas);
  steelRoughnessMap.wrapS = THREE.RepeatWrapping;
  steelRoughnessMap.wrapT = THREE.RepeatWrapping;
  steelRoughnessMap.repeat.set(3, 3);
  steelRoughnessMap.anisotropy = maxAnisotropy;

  const steelMetalnessMap = new THREE.CanvasTexture(mCanvas);
  steelMetalnessMap.wrapS = THREE.RepeatWrapping;
  steelMetalnessMap.wrapT = THREE.RepeatWrapping;
  steelMetalnessMap.repeat.set(3, 3);
  steelMetalnessMap.anisotropy = maxAnisotropy;

  const steelAoMap = new THREE.CanvasTexture(aoCanvas);
  steelAoMap.wrapS = THREE.RepeatWrapping;
  steelAoMap.wrapT = THREE.RepeatWrapping;
  steelAoMap.anisotropy = maxAnisotropy;

  const tireBumpMap = new THREE.CanvasTexture(tCanvas);
  tireBumpMap.wrapS = THREE.RepeatWrapping;
  tireBumpMap.wrapT = THREE.RepeatWrapping;
  tireBumpMap.repeat.set(1, 4);
  tireBumpMap.anisotropy = maxAnisotropy;

  return {
    steelNormalMap,
    steelRoughnessMap,
    steelMetalnessMap,
    steelAoMap,
    tireBumpMap,
    dispose: () => {
      steelNormalMap.dispose();
      steelRoughnessMap.dispose();
      steelMetalnessMap.dispose();
      steelAoMap.dispose();
      tireBumpMap.dispose();
    },
  };
}

export interface CyberPickupHandles {
  root: THREE.Group;
  bodyTiltGroup: THREE.Group;
  steeringWheel: THREE.Object3D;
  frontSteerPivots: THREE.Object3D[];
  wheelSpinGroups: THREE.Object3D[];
  wheelCornerBases: { pivot: THREE.Object3D; lx: number; lz: number; baseY: number }[];
  bodyMaterial: THREE.MeshPhysicalMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  tailMat: THREE.MeshStandardMaterial;
  reverseMat: THREE.MeshStandardMaterial;
  sourceLabel: string;
  dispose: () => void;
}

export const CYBER_WHEEL_DEFS: readonly [number, number, number, boolean, string][] = [
  [-1.0, 0.45, -1.42, true, 'WheelFL'],
  [1.0, 0.45, -1.42, true, 'WheelFR'],
  [-1.0, 0.45, 1.42, false, 'WheelRL'],
  [1.0, 0.45, 1.42, false, 'WheelRR'],
];

function createExactQuadGeometry(
  p0: [number, number, number],
  p1: [number, number, number],
  p2: [number, number, number],
  p3: [number, number, number]
): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    p0[0], p0[1], p0[2],
    p1[0], p1[1], p1[2],
    p2[0], p2[1], p2[2],
    p0[0], p0[1], p0[2],
    p2[0], p2[1], p2[2],
    p3[0], p3[1], p3[2],
  ]);
  const uvs = new Float32Array([
    0, 0,
    1, 0,
    1, 1,
    0, 0,
    1, 1,
    0, 1,
  ]);
  geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setAttribute('uv1', new THREE.BufferAttribute(uvs.slice(), 2));
  geom.computeVertexNormals();
  return geom;
}

/**
 * Constructs a continuous, seam-welded Cybertruck-inspired electric pickup assembly
 * using single-piece extruded fender flares, flush-mitered A/B/C/sail cantrails,
 * continuous flush-fitted glass panels, and sculpted teardrop side mirrors (no bare
 * primitive mirror cones or detached arch strips).
 */
export function buildCyberPickupAssembly(options: {
  isSoftwareGl: boolean;
  finish?: VehicleFinishId;
  pbrMaps?: CyberPBRTextureSet | null;
}): CyberPickupHandles {
  const { isSoftwareGl, finish = 'stainless', pbrMaps = null } = options;
  const finishCfg = VEHICLE_FINISHES[finish];

  const root = new THREE.Group();
  root.name = 'CyberPickupRoot';

  const bodyTiltGroup = new THREE.Group();
  bodyTiltGroup.name = 'BodyTilt';
  root.add(bodyTiltGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const regGeom = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const ensureUv1 = (g: THREE.BufferGeometry) => {
    if (g.attributes.uv && !g.attributes.uv1) {
      g.setAttribute('uv1', g.attributes.uv.clone());
    }
    return g;
  };

  // 1. Calibrated Automotive PBR Materials
  const bodyMaterial = regMat(
    new THREE.MeshPhysicalMaterial({
      name: 'CyberSteelBody',
      color: finishCfg.colorHex,
      metalness: finishCfg.metalness,
      roughness: finishCfg.roughness,
      clearcoat: finishCfg.clearcoat,
      clearcoatRoughness: 0.22,
      envMapIntensity: finishCfg.envMapIntensity,
      normalMap: pbrMaps?.steelNormalMap ?? null,
      normalScale: new THREE.Vector2(0.13, 0.13),
      roughnessMap: pbrMaps?.steelRoughnessMap ?? null,
      metalnessMap: pbrMaps?.steelMetalnessMap ?? null,
      aoMap: pbrMaps?.steelAoMap ?? null,
      aoMapIntensity: 0.42,
    })
  );

  const compositeTrimMat = regMat(
    new THREE.MeshStandardMaterial({
      name: 'CompositeArmorTrim',
      color: 0x161a22,
      roughness: 0.78,
      metalness: 0.18,
    })
  );

  const wheelLinerMat = regMat(
    new THREE.MeshStandardMaterial({
      name: 'WheelWellLiner',
      color: 0x0b0d12,
      roughness: 0.94,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  const vaultTonneauMat = regMat(
    new THREE.MeshStandardMaterial({
      name: 'VaultTonneauSlats',
      color: 0x1f2530,
      roughness: 0.52,
      metalness: 0.48,
    })
  );

  const titaniumChassisMat = regMat(
    new THREE.MeshStandardMaterial({
      name: 'TitaniumChassis',
      color: 0x454f5e,
      roughness: 0.34,
      metalness: 0.84,
    })
  );

  const interiorMat = regMat(
    new THREE.MeshStandardMaterial({
      name: 'CockpitInterior',
      color: 0x14171d,
      roughness: 0.85,
      metalness: 0.08,
    })
  );

  const seatBolsterMat = regMat(
    new THREE.MeshStandardMaterial({
      name: 'SeatBolsters',
      color: 0x222732,
      roughness: 0.7,
      metalness: 0.1,
    })
  );

  const cobaltAccentMat = regMat(
    new THREE.MeshStandardMaterial({
      name: 'CobaltTelemetry',
      color: 0x2f5bea,
      emissive: 0x244ad0,
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.65,
    })
  );

  const headlightMat = regMat(
    new THREE.MeshStandardMaterial({
      name: 'HeadlightBladeMat',
      color: 0xf7f5f0,
      emissive: 0xf4f1ea,
      emissiveIntensity: 2.5,
      roughness: 0.08,
    })
  );

  const tailMat = regMat(
    new THREE.MeshStandardMaterial({
      name: 'TailLightBladeMat',
      color: 0xd92632,
      emissive: 0xc41a26,
      emissiveIntensity: 1.4,
      roughness: 0.14,
    })
  );

  const reverseMat = regMat(
    new THREE.MeshStandardMaterial({
      name: 'ReverseBladeMat',
      color: 0xc8d0da,
      emissive: 0xf4f1ea,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    })
  );

  const mirrorGlassMat = regMat(
    new THREE.MeshStandardMaterial({
      name: 'WingMirrorGlass',
      color: 0xd3dff0,
      roughness: 0.05,
      metalness: 0.98,
    })
  );

  const cockpitGlassMat = regMat(
    new THREE.MeshPhysicalMaterial({
      name: 'ArmoredTintedGlass',
      color: 0x0b1624,
      roughness: 0.05,
      metalness: 0.16,
      clearcoat: 1.0,
      reflectivity: 0.96,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  // =========================================================================
  // 2. Seam-Welded Lower Exoskeleton Hull + Integrated Sculpted Quarter Panels
  //    Coordinates reference: X across [-0.95, +0.95], Z front(-2.28)..rear(+2.26)
  // =========================================================================
  const lowerTubShape = new THREE.Shape();
  lowerTubShape.moveTo(-2.16, 0.46); // Front lower chin
  lowerTubShape.lineTo(2.16, 0.48); // Rear lower rocker
  lowerTubShape.lineTo(2.26, 0.72); // Rear bumper step
  lowerTubShape.lineTo(2.24, 1.24); // Tailgate upper lip
  lowerTubShape.lineTo(0.62, 1.24); // Rear cab bulkhead
  lowerTubShape.lineTo(-1.12, 1.24); // Windshield lower cowl
  lowerTubShape.lineTo(-2.22, 0.92); // Front wedge nose
  lowerTubShape.lineTo(-2.26, 0.68); // Front fascia bevel
  lowerTubShape.closePath();

  const mainHullGeom = regGeom(
    ensureUv1(
      new THREE.ExtrudeGeometry(lowerTubShape, {
        depth: 1.84,
        bevelEnabled: true,
        bevelThickness: 0.055,
        bevelSize: 0.025,
        bevelSegments: 2,
      })
    )
  );
  mainHullGeom.translate(0, 0, -0.92);
  mainHullGeom.rotateY(-Math.PI / 2);

  const mainHull = new THREE.Mesh(mainHullGeom, bodyMaterial);
  mainHull.name = 'ExoskeletonHull';
  mainHull.castShadow = !isSoftwareGl;
  mainHull.receiveShadow = true;
  bodyTiltGroup.add(mainHull);

  // Flush Sculpted Lower Door & Rocker Quarter Flanks between Wheel Wells (zero boxy overlap)
  const doorFlankShape = new THREE.Shape();
  doorFlankShape.moveTo(-0.84, 0.45);
  doorFlankShape.lineTo(0.84, 0.45);
  doorFlankShape.lineTo(0.92, 0.88);
  doorFlankShape.lineTo(0.64, 1.22);
  doorFlankShape.lineTo(-0.98, 1.22);
  doorFlankShape.lineTo(-0.94, 0.84);
  doorFlankShape.closePath();

  const doorFlankGeom = regGeom(
    ensureUv1(
      new THREE.ExtrudeGeometry(doorFlankShape, {
        depth: 1.96,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.015,
        bevelSegments: 1,
      })
    )
  );
  doorFlankGeom.translate(0, 0, -0.98);
  doorFlankGeom.rotateY(-Math.PI / 2);
  const doorFlankMesh = new THREE.Mesh(doorFlankGeom, bodyMaterial);
  doorFlankMesh.name = 'CenterDoorsFlank';
  doorFlankMesh.castShadow = !isSoftwareGl;
  doorFlankMesh.receiveShadow = true;
  bodyTiltGroup.add(doorFlankMesh);

  // Subtle recessed door shut lines & flush capacitive door B-pillar triggers
  const shutLineGeom = regGeom(new THREE.BoxGeometry(2.015, 0.68, 0.012));
  for (const sz of [-0.72, 0.04, 0.78]) {
    const shut = new THREE.Mesh(shutLineGeom, compositeTrimMat);
    shut.position.set(0, 0.84, sz);
    bodyTiltGroup.add(shut);
  }

  // =========================================================================
  // 3. Continuous Closed Cab Exoskeleton Frame + Sail Pillars (NO corner gaps!)
  //    Shared exact frame coordinates:
  //      Cowl corner:  x = ±0.88, y = 1.24, z = -1.12
  //      Roof Apex:    x = ±0.85, y = 1.76, z = -0.18
  //      Cab Rear Top: x = ±0.85, y = 1.62, z = 0.56
  //      Sail Tail:    x = ±0.88, y = 1.24, z = 2.24
  // =========================================================================
  const sideCantrailShape = new THREE.Shape();
  // Outer profile of upper cab frame + rear bed sail wall
  sideCantrailShape.moveTo(-1.14, 1.23);
  sideCantrailShape.lineTo(-0.18, 1.76);
  sideCantrailShape.lineTo(2.24, 1.24);
  sideCantrailShape.lineTo(2.24, 1.18);
  sideCantrailShape.lineTo(0.54, 1.22);
  sideCantrailShape.lineTo(0.54, 1.5);
  sideCantrailShape.lineTo(-0.18, 1.68);
  sideCantrailShape.lineTo(-1.02, 1.23);
  sideCantrailShape.closePath();

  const sideCantrailGeom = regGeom(
    ensureUv1(
      new THREE.ExtrudeGeometry(sideCantrailShape, {
        depth: 0.095,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 2,
      })
    )
  );
  sideCantrailGeom.translate(0, 0, -0.0475);
  sideCantrailGeom.rotateY(-Math.PI / 2);

  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(sideCantrailGeom, bodyMaterial);
    rail.position.x = side * 0.875;
    rail.castShadow = !isSoftwareGl;
    rail.receiveShadow = true;
    bodyTiltGroup.add(rail);

    // Glossy black flush B-pillar dividing front & rear door glass
    const bPillar = new THREE.Mesh(
      regGeom(new THREE.BoxGeometry(0.06, 0.44, 0.11)),
      compositeTrimMat
    );
    bPillar.position.set(side * 0.865, 1.46, -0.04);
    bPillar.rotation.z = side * -0.08;
    bodyTiltGroup.add(bPillar);
  }

  // Welded Upper Roof Apex Crossheader + Cowl Scuttle Beam + Wiper Housing
  const roofApexHeader = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(1.82, 0.082, 0.24)),
    bodyMaterial
  );
  roofApexHeader.position.set(0, 1.725, -0.18);
  roofApexHeader.castShadow = !isSoftwareGl;

  const cowlScuttle = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(1.84, 0.07, 0.18)),
    compositeTrimMat
  );
  cowlScuttle.position.set(0, 1.24, -1.1);

  const gigaWiper = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(0.04, 0.035, 0.94)),
    compositeTrimMat
  );
  gigaWiper.position.set(-0.74, 1.5, -0.68);
  gigaWiper.rotation.x = -0.49;

  bodyTiltGroup.add(roofApexHeader, cowlScuttle, gigaWiper);

  // =========================================================================
  // 4. Exact Seamless Windshield, Panoramic Roof & Side Windows (corner-matched)
  // =========================================================================
  const windshieldGeom = regGeom(
    createExactQuadGeometry(
      [-0.84, 1.24, -1.1],
      [0.84, 1.24, -1.1],
      [0.82, 1.73, -0.18],
      [-0.82, 1.73, -0.18]
    )
  );
  const windshield = new THREE.Mesh(windshieldGeom, cockpitGlassMat);
  windshield.name = 'WindshieldGlass';

  // Top ceramic frit border under roof apex
  const roofGlassGeom = regGeom(
    createExactQuadGeometry(
      [-0.82, 1.73, -0.16],
      [0.82, 1.73, -0.16],
      [0.82, 1.56, 0.56],
      [-0.82, 1.56, 0.56]
    )
  );
  const roofGlass = new THREE.Mesh(roofGlassGeom, cockpitGlassMat);

  const rearCabGlassGeom = regGeom(
    createExactQuadGeometry(
      [-0.81, 1.24, 0.58],
      [0.81, 1.24, 0.58],
      [0.81, 1.56, 0.56],
      [-0.81, 1.56, 0.56]
    )
  );
  const rearCabGlass = new THREE.Mesh(rearCabGlassGeom, cockpitGlassMat);

  const sideWinShape = new THREE.Shape();
  sideWinShape.moveTo(-1.02, 1.24);
  sideWinShape.lineTo(0.54, 1.24);
  sideWinShape.lineTo(0.54, 1.5);
  sideWinShape.lineTo(-0.18, 1.68);
  sideWinShape.closePath();

  const sideWinGeom = regGeom(new THREE.ShapeGeometry(sideWinShape));
  sideWinGeom.rotateY(-Math.PI / 2);
  for (const side of [-1, 1]) {
    const winMesh = new THREE.Mesh(sideWinGeom, cockpitGlassMat);
    winMesh.position.x = side * 0.855;
    bodyTiltGroup.add(winMesh);
  }
  bodyTiltGroup.add(windshield, roofGlass, rearCabGlass);

  // =========================================================================
  // 5. Vault Motorized Slatted Tonneau Cover + Side Bed Rails
  // =========================================================================
  const tonneauBase = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(1.68, 0.05, 1.94)),
    vaultTonneauMat
  );
  tonneauBase.name = 'VaultTonneauCover';
  tonneauBase.position.set(0, 1.445, 1.32);
  tonneauBase.rotation.x = 0.21;
  bodyTiltGroup.add(tonneauBase);

  const slatGeom = regGeom(new THREE.BoxGeometry(1.62, 0.024, 0.085));
  for (let s = 0; s < 10; s++) {
    const slat = new THREE.Mesh(slatGeom, compositeTrimMat);
    const t = -0.82 + s * 0.182;
    slat.position.set(0, 1.462 - t * Math.sin(0.21), 1.32 + t * Math.cos(0.21));
    slat.rotation.x = 0.21;
    bodyTiltGroup.add(slat);
  }

  // =========================================================================
  // 6. Single-Piece Beveled Wheel-Arch Fender Flares + Inner Wheel-Well Liners
  //    Replaces detached segmented BoxGeometry strips with continuous molded arches
  // =========================================================================
  const fenderArchShape = new THREE.Shape();
  // Outer trapezoidal fender eyebrow
  fenderArchShape.moveTo(-0.62, -0.05);
  fenderArchShape.lineTo(-0.36, 0.56);
  fenderArchShape.lineTo(0.36, 0.56);
  fenderArchShape.lineTo(0.62, -0.05);
  // Step inward along bottom to carve inner wheelhouse arch
  fenderArchShape.lineTo(0.49, -0.05);
  fenderArchShape.lineTo(0.29, 0.44);
  fenderArchShape.lineTo(-0.29, 0.44);
  fenderArchShape.lineTo(-0.49, -0.05);
  fenderArchShape.closePath();

  const fenderArchGeom = regGeom(
    ensureUv1(
      new THREE.ExtrudeGeometry(fenderArchShape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.012,
        bevelSegments: 2,
      })
    )
  );
  fenderArchGeom.translate(0, 0, -0.08);
  fenderArchGeom.rotateY(-Math.PI / 2);

  // Dark inner wheelhouse shell drum blocking hollow gaps behind wheels
  const wheelWellLinerGeom = regGeom(
    new THREE.CylinderGeometry(0.56, 0.56, 0.46, 14, 1, true, 0, Math.PI)
  );
  wheelWellLinerGeom.rotateZ(Math.PI / 2);

  for (const [, , wz] of CYBER_WHEEL_DEFS) {
    for (const side of [-1, 1]) {
      const flare = new THREE.Mesh(fenderArchGeom, compositeTrimMat);
      flare.position.set(side * 0.96, 0.46, wz);
      flare.castShadow = !isSoftwareGl;
      flare.receiveShadow = true;
      bodyTiltGroup.add(flare);

      const liner = new THREE.Mesh(wheelWellLinerGeom, wheelLinerMat);
      liner.position.set(side * 0.78, 0.46, wz);
      bodyTiltGroup.add(liner);
    }
  }

  // Rocker Armor Sill Skirts + Full-Length Undertray + Heavy Bumpers
  const rockerArmor = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(2.04, 0.16, 1.54)),
    compositeTrimMat
  );
  rockerArmor.position.set(0, 0.44, 0);
  bodyTiltGroup.add(rockerArmor);

  const underTray = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(1.52, 0.08, 3.7)),
    titaniumChassisMat
  );
  underTray.position.set(0, 0.37, 0);
  bodyTiltGroup.add(underTray);

  const frontBumper = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(2.0, 0.22, 0.2)),
    compositeTrimMat
  );
  frontBumper.position.set(0, 0.54, -2.21);
  const frontSkid = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(1.28, 0.16, 0.2)),
    titaniumChassisMat
  );
  frontSkid.position.set(0, 0.42, -2.18);
  frontSkid.rotation.x = -0.38;
  bodyTiltGroup.add(frontBumper, frontSkid);

  const towHookGeom = regGeom(new THREE.TorusGeometry(0.048, 0.016, 8, 14));
  for (const tx of [-0.48, 0.48]) {
    const hook = new THREE.Mesh(towHookGeom, titaniumChassisMat);
    hook.position.set(tx, 0.46, -2.31);
    hook.rotation.y = Math.PI / 2;
    bodyTiltGroup.add(hook);
  }

  const rearBumper = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(2.0, 0.25, 0.25)),
    compositeTrimMat
  );
  rearBumper.position.set(0, 0.55, 2.23);
  const rearDiffuser = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(1.28, 0.16, 0.2)),
    titaniumChassisMat
  );
  rearDiffuser.position.set(0, 0.43, 2.24);
  const hitch = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(0.14, 0.12, 0.16)),
    compositeTrimMat
  );
  hitch.position.set(0, 0.43, 2.34);
  bodyTiltGroup.add(rearBumper, rearDiffuser, hitch);

  // =========================================================================
  // 7. Sculpted Angular Side Wing Mirrors (ExtrudeGeometry bevelled teardrop
  //    housings on swept mounting stalks — zero ConeGeometry primitives!)
  // =========================================================================
  const mirrorHousingShape = new THREE.Shape();
  mirrorHousingShape.moveTo(-0.08, -0.055);
  mirrorHousingShape.lineTo(0.11, -0.048);
  mirrorHousingShape.lineTo(0.14, 0.0);
  mirrorHousingShape.lineTo(0.1, 0.055);
  mirrorHousingShape.lineTo(-0.08, 0.048);
  mirrorHousingShape.closePath();

  const mirrorHousingGeom = regGeom(
    new THREE.ExtrudeGeometry(mirrorHousingShape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 2,
    })
  );
  mirrorHousingGeom.translate(0, 0, -0.065);
  mirrorHousingGeom.rotateY(Math.PI / 2);

  const mirrorStalkShape = new THREE.Shape();
  mirrorStalkShape.moveTo(0, 0);
  mirrorStalkShape.lineTo(0.16, 0.03);
  mirrorStalkShape.lineTo(0.16, 0.068);
  mirrorStalkShape.lineTo(0, 0.048);
  mirrorStalkShape.closePath();

  const mirrorStalkGeom = regGeom(
    new THREE.ExtrudeGeometry(mirrorStalkShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 1,
    })
  );
  mirrorStalkGeom.translate(0, 0, -0.0325);

  const mirrorGlassGeom = regGeom(new THREE.BoxGeometry(0.15, 0.082, 0.014));

  for (const side of [-1, 1]) {
    const mirrorGroup = new THREE.Group();
    mirrorGroup.name = side < 0 ? 'MirrorLeft' : 'MirrorRight';
    mirrorGroup.position.set(side * 0.96, 1.19, -0.82);

    const stalk = new THREE.Mesh(mirrorStalkGeom, compositeTrimMat);
    if (side < 0) stalk.scale.x = -1;
    stalk.position.set(0, -0.02, 0);

    const cap = new THREE.Mesh(mirrorHousingGeom, compositeTrimMat);
    cap.position.set(side * 0.16, 0.03, 0.01);
    cap.rotation.y = side * -0.14;
    cap.castShadow = !isSoftwareGl;

    const glass = new THREE.Mesh(mirrorGlassGeom, mirrorGlassMat);
    glass.position.set(side * 0.16, 0.03, 0.075);
    glass.rotation.y = side * -0.14;

    mirrorGroup.add(stalk, cap, glass);
    bodyTiltGroup.add(mirrorGroup);
  }

  // =========================================================================
  // 8. Detailed Cabin Interior + Center Console + Illuminated Dash & Yoke
  // =========================================================================
  const cabinFloor = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(1.56, 0.06, 1.72)),
    interiorMat
  );
  cabinFloor.position.set(0, 1.24, -0.2);
  bodyTiltGroup.add(cabinFloor);

  const centerConsole = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(0.28, 0.22, 0.94)),
    seatBolsterMat
  );
  centerConsole.position.set(0, 1.33, -0.25);
  bodyTiltGroup.add(centerConsole);

  const seatBackGeom = regGeom(new THREE.BoxGeometry(0.44, 0.38, 0.11));
  const headrestGeom = regGeom(new THREE.BoxGeometry(0.24, 0.14, 0.09));
  for (const sx of [-0.38, 0.38]) {
    const back = new THREE.Mesh(seatBackGeom, seatBolsterMat);
    back.position.set(sx, 1.4, -0.02);
    back.rotation.x = -0.2;
    const head = new THREE.Mesh(headrestGeom, interiorMat);
    head.position.set(sx, 1.61, 0.02);
    bodyTiltGroup.add(back, head);

    const rearSeat = new THREE.Mesh(seatBackGeom, interiorMat);
    rearSeat.position.set(sx, 1.38, 0.46);
    rearSeat.rotation.x = -0.15;
    bodyTiltGroup.add(rearSeat);
  }

  const dashBeam = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(1.56, 0.14, 0.34)),
    interiorMat
  );
  dashBeam.position.set(0, 1.3, -0.78);
  const centerScreen = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(0.34, 0.2, 0.025)),
    cobaltAccentMat
  );
  centerScreen.position.set(0, 1.39, -0.63);
  centerScreen.rotation.x = -0.2;
  bodyTiltGroup.add(dashBeam, centerScreen);

  const steeringWheel = new THREE.Group();
  steeringWheel.name = 'SteeringWheel';
  steeringWheel.position.set(-0.38, 1.38, -0.54);
  steeringWheel.rotation.x = -0.35;
  const yokeRim = new THREE.Mesh(
    regGeom(new THREE.TorusGeometry(0.125, 0.02, 8, 4)),
    seatBolsterMat
  );
  yokeRim.rotation.z = Math.PI / 4;
  yokeRim.scale.set(1.22, 0.85, 1);
  const yokeHub = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(0.1, 0.07, 0.028)),
    compositeTrimMat
  );
  const yokeSpoke = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(0.22, 0.026, 0.02)),
    titaniumChassisMat
  );
  steeringWheel.add(yokeRim, yokeHub, yokeSpoke);
  bodyTiltGroup.add(steeringWheel);

  // =========================================================================
  // 9. Recessed Full-Width Front DRL Blade & Tail Light Bar Assemblies
  // =========================================================================
  const frontBezel = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(1.94, 0.1, 0.07)),
    compositeTrimMat
  );
  frontBezel.position.set(0, 0.9, -2.26);

  const frontBlade = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(1.88, 0.056, 0.05)),
    headlightMat
  );
  frontBlade.name = 'HeadlightBar';
  frontBlade.position.set(0, 0.9, -2.29);

  const fogGeom = regGeom(new THREE.BoxGeometry(0.28, 0.068, 0.045));
  const fogBezelGeom = regGeom(new THREE.BoxGeometry(0.32, 0.095, 0.04));
  for (const fx of [-0.68, 0.68]) {
    const fBezel = new THREE.Mesh(fogBezelGeom, titaniumChassisMat);
    fBezel.position.set(fx, 0.56, -2.35);
    const fog = new THREE.Mesh(fogGeom, headlightMat);
    fog.position.set(fx, 0.56, -2.37);
    bodyTiltGroup.add(fBezel, fog);
  }
  bodyTiltGroup.add(frontBezel, frontBlade);

  const rearBezel = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(1.92, 0.095, 0.065)),
    compositeTrimMat
  );
  rearBezel.position.set(0, 1.21, 2.25);

  const rearBlade = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(1.86, 0.054, 0.06)),
    tailMat
  );
  rearBlade.name = 'TailLightBar';
  rearBlade.position.set(0, 1.21, 2.275);

  const reverseBlade = new THREE.Mesh(
    regGeom(new THREE.BoxGeometry(0.92, 0.036, 0.04)),
    reverseMat
  );
  reverseBlade.name = 'ReverseLightBar';
  reverseBlade.position.set(0, 0.62, 2.36);
  bodyTiltGroup.add(rearBezel, rearBlade, reverseBlade);

  // =========================================================================
  // 10. Heavy 35" Tires, Beveled Sidewalls, 7-Spoke Aero Alloy Rims & Struts
  // =========================================================================
  const tireGeom = regGeom(new THREE.CylinderGeometry(0.45, 0.45, 0.34, 32));
  tireGeom.rotateZ(Math.PI / 2);
  const tireShoulderGeom = regGeom(new THREE.CylinderGeometry(0.41, 0.445, 0.355, 28));
  tireShoulderGeom.rotateZ(Math.PI / 2);

  const tireMat = regMat(
    new THREE.MeshStandardMaterial({
      name: 'AllTerrainTire',
      color: 0x111419,
      roughness: 0.9,
      metalness: 0.06,
      bumpMap: pbrMaps?.tireBumpMap ?? null,
      bumpScale: 0.05,
    })
  );

  const rimMat = regMat(
    new THREE.MeshStandardMaterial({
      name: 'CyberAeroRim',
      color: 0x5c6472,
      roughness: 0.26,
      metalness: 0.88,
    })
  );

  const rimDishGeom = regGeom(new THREE.CylinderGeometry(0.285, 0.285, 0.348, 21));
  rimDishGeom.rotateZ(Math.PI / 2);
  const aeroCoverGeom = regGeom(new THREE.CylinderGeometry(0.225, 0.225, 0.354, 7));
  aeroCoverGeom.rotateZ(Math.PI / 2);
  const spokeBladeGeom = regGeom(new THREE.BoxGeometry(0.358, 0.042, 0.5));
  const rotorGeom = regGeom(new THREE.CylinderGeometry(0.205, 0.205, 0.16, 20));
  rotorGeom.rotateZ(Math.PI / 2);
  const caliperGeom = regGeom(new THREE.BoxGeometry(0.16, 0.13, 0.1));
  const hubCapGeom = regGeom(new THREE.CylinderGeometry(0.082, 0.082, 0.365, 7));
  hubCapGeom.rotateZ(Math.PI / 2);

  const strutGeom = regGeom(new THREE.CylinderGeometry(0.045, 0.04, 0.46, 10));
  const armWishboneGeom = regGeom(new THREE.BoxGeometry(0.46, 0.04, 0.12));

  const frontSteerPivots: THREE.Object3D[] = [];
  const wheelSpinGroups: THREE.Object3D[] = [];
  const wheelCornerBases: { pivot: THREE.Object3D; lx: number; lz: number; baseY: number }[] = [];

  for (const [wx, wy, wz, isFront, nodeName] of CYBER_WHEEL_DEFS) {
    const steerPivot = new THREE.Group();
    steerPivot.name = nodeName;
    steerPivot.position.set(wx, wy, wz);
    root.add(steerPivot);

    const inwardSign = wx > 0 ? -1 : 1;

    const caliper = new THREE.Mesh(caliperGeom, cobaltAccentMat);
    caliper.position.set(inwardSign * 0.06, 0.07, -0.15);
    steerPivot.add(caliper);

    const strut = new THREE.Mesh(strutGeom, cobaltAccentMat);
    strut.position.set(inwardSign * 0.24, 0.26, 0);
    strut.rotation.z = inwardSign * 0.22;
    steerPivot.add(strut);

    const arm = new THREE.Mesh(armWishboneGeom, titaniumChassisMat);
    arm.position.set(inwardSign * 0.26, 0.04, 0);
    steerPivot.add(arm);

    const spinGroup = new THREE.Group();
    spinGroup.name = nodeName.replace('Wheel', 'WheelSpin');
    steerPivot.add(spinGroup);

    const tire = new THREE.Mesh(tireGeom, tireMat);
    tire.castShadow = !isSoftwareGl;
    const tireShoulder = new THREE.Mesh(tireShoulderGeom, tireMat);
    const rim = new THREE.Mesh(rimDishGeom, rimMat);
    const aeroCover = new THREE.Mesh(aeroCoverGeom, compositeTrimMat);
    const rotor = new THREE.Mesh(rotorGeom, titaniumChassisMat);
    const hub = new THREE.Mesh(hubCapGeom, rimMat);
    spinGroup.add(tire, tireShoulder, rim, aeroCover, rotor, hub);

    for (let s = 0; s < 7; s++) {
      const spoke = new THREE.Mesh(spokeBladeGeom, rimMat);
      spoke.rotation.x = (s * Math.PI) / 7;
      spinGroup.add(spoke);
    }

    if (isFront) frontSteerPivots.push(steerPivot);
    wheelSpinGroups.push(spinGroup);
    wheelCornerBases.push({ pivot: steerPivot, lx: wx, lz: wz, baseY: wy });
  }

  return {
    root,
    bodyTiltGroup,
    steeringWheel,
    frontSteerPivots,
    wheelSpinGroups,
    wheelCornerBases,
    bodyMaterial,
    headlightMat,
    tailMat,
    reverseMat,
    sourceLabel: 'Procedural CyberPickup GLB',
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export function applyCyberFinish(
  bodyMaterial: THREE.MeshPhysicalMaterial,
  finish: VehicleFinishId
): void {
  const cfg = VEHICLE_FINISHES[finish];
  bodyMaterial.color.setHex(cfg.colorHex);
  bodyMaterial.metalness = cfg.metalness;
  bodyMaterial.roughness = cfg.roughness;
  bodyMaterial.clearcoat = cfg.clearcoat;
  bodyMaterial.envMapIntensity = cfg.envMapIntensity;
  bodyMaterial.needsUpdate = true;
}

/**
 * Binds both our exported cyber-pickup.glb and arbitrary third-party external DCC GLBs:
 * - Auto-normalizes third-party scale & ground contact if BodyTilt is absent
 * - Auto-detects wheels (named WheelFL..RR or wheel_fl/front_left patterns)
 * - Injects PBR brushed steel & tire bump textures cleanly
 */
export function bindCyberGLBHandles(
  loadedRoot: THREE.Group,
  options: {
    isSoftwareGl: boolean;
    finish: VehicleFinishId;
    pbrMaps: CyberPBRTextureSet;
    sourceLabel?: string;
    targetLengthMeters?: number;
  }
): CyberPickupHandles {
  const {
    isSoftwareGl,
    finish,
    pbrMaps,
    sourceLabel = 'Loaded GLB Asset',
    targetLengthMeters = 4.65,
  } = options;
  const finishCfg = VEHICLE_FINISHES[finish];

  const isNativeRig = Boolean(loadedRoot.getObjectByName('BodyTilt'));
  if (!isNativeRig) {
    // Auto-normalize arbitrary external DCC GLB scale and ground origin
    loadedRoot.updateMatrixWorld(true);
    const bbox = new THREE.Box3().setFromObject(loadedRoot);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    bbox.getSize(size);
    bbox.getCenter(center);
    const longest = Math.max(size.x, size.z, 0.001);
    const normScale = targetLengthMeters / longest;
    loadedRoot.scale.multiplyScalar(normScale);
    loadedRoot.position.set(-center.x * normScale, -bbox.min.y * normScale, -center.z * normScale);
    loadedRoot.updateMatrixWorld(true);
  }

  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    name: 'CyberSteelBody',
    color: finishCfg.colorHex,
    metalness: finishCfg.metalness,
    roughness: finishCfg.roughness,
    clearcoat: finishCfg.clearcoat,
    clearcoatRoughness: 0.22,
    envMapIntensity: finishCfg.envMapIntensity,
    normalMap: pbrMaps.steelNormalMap,
    normalScale: new THREE.Vector2(0.13, 0.13),
    roughnessMap: pbrMaps.steelRoughnessMap,
    metalnessMap: pbrMaps.steelMetalnessMap,
    aoMap: pbrMaps.steelAoMap,
    aoMapIntensity: 0.42,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf7f5f0,
    emissive: 0xf4f1ea,
    emissiveIntensity: 2.5,
    roughness: 0.08,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xd92632,
    emissive: 0xc41a26,
    emissiveIntensity: 1.4,
    roughness: 0.14,
  });
  const reverseMat = new THREE.MeshStandardMaterial({
    color: 0xc8d0da,
    emissive: 0xf4f1ea,
    emissiveIntensity: 0.15,
    roughness: 0.2,
  });

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [bodyMaterial, headlightMat, tailMat, reverseMat];

  loadedRoot.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.geometry) {
      if (obj.geometry.attributes.uv && !obj.geometry.attributes.uv1) {
        obj.geometry.setAttribute('uv1', obj.geometry.attributes.uv.clone());
      }
      geometries.push(obj.geometry);
    }

    const mat = obj.material as THREE.Material | undefined;
    const matName = (mat?.name || '').toLowerCase();
    const objName = (obj.name || '').toLowerCase();

    if (matName === 'cybersteelbody' || (!isNativeRig && (objName.includes('body') || objName.includes('chassis')))) {
      mat?.dispose?.();
      obj.material = bodyMaterial;
      obj.castShadow = !isSoftwareGl;
      obj.receiveShadow = true;
    } else if ((matName === 'allterraintire' || objName.includes('tire')) && mat instanceof THREE.MeshStandardMaterial) {
      mat.bumpMap = pbrMaps.tireBumpMap;
      mat.bumpScale = 0.05;
      mat.needsUpdate = true;
      obj.castShadow = !isSoftwareGl;
      materials.push(mat);
    } else if (matName === 'headlightblademat' || (!isNativeRig && objName.includes('headlight'))) {
      mat?.dispose?.();
      obj.material = headlightMat;
    } else if (matName === 'taillightblademat' || (!isNativeRig && objName.includes('taillight'))) {
      mat?.dispose?.();
      obj.material = tailMat;
    } else if (matName === 'reverseblademat') {
      mat?.dispose?.();
      obj.material = reverseMat;
    } else if (mat) {
      materials.push(mat);
    }
  });

  const bodyTiltGroup =
    (loadedRoot.getObjectByName('BodyTilt') as THREE.Group | undefined) ?? loadedRoot;
  const steeringWheel =
    loadedRoot.getObjectByName('SteeringWheel') ??
    loadedRoot.getObjectByName('steering_wheel') ??
    new THREE.Group();

  const frontSteerPivots: THREE.Object3D[] = [];
  const wheelSpinGroups: THREE.Object3D[] = [];
  const wheelCornerBases: { pivot: THREE.Object3D; lx: number; lz: number; baseY: number }[] = [];

  for (const [wx, wy, wz, isFront, nodeName] of CYBER_WHEEL_DEFS) {
    const aliasPattern = nodeName.toLowerCase().replace('wheel', '');
    let pivot = loadedRoot.getObjectByName(nodeName);
    if (!pivot) {
      loadedRoot.traverse((candidate) => {
        if (pivot) return;
        const n = (candidate.name || '').toLowerCase().replace(/[_-]/g, '');
        if (n.includes('wheel') && n.endsWith(aliasPattern)) {
          pivot = candidate;
        }
      });
    }
    if (pivot) {
      if (isFront) frontSteerPivots.push(pivot);
      const spin = pivot.getObjectByName(nodeName.replace('Wheel', 'WheelSpin')) ?? pivot;
      wheelSpinGroups.push(spin);
      wheelCornerBases.push({
        pivot,
        lx: wx,
        lz: wz,
        baseY: pivot.position.y || wy,
      });
    }
  }

  return {
    root: loadedRoot,
    bodyTiltGroup,
    steeringWheel,
    frontSteerPivots,
    wheelSpinGroups,
    wheelCornerBases,
    bodyMaterial,
    headlightMat,
    tailMat,
    reverseMat,
    sourceLabel,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export async function loadCyberPickupGLB(
  url: string,
  signal?: AbortSignal
): Promise<THREE.Group | null> {
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) return null;

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('text/html')) return null;

    const buffer = await response.arrayBuffer();
    if (buffer.byteLength < 12) return null;

    const bytes = new Uint8Array(buffer, 0, Math.min(16, buffer.byteLength));
    const isBinaryGlb =
      bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46;
    let isJsonGltf = false;
    if (!isBinaryGlb) {
      for (let i = 0; i < bytes.length; i++) {
        const ch = bytes[i];
        if (ch === 0x20 || ch === 0x09 || ch === 0x0a || ch === 0x0d) continue;
        isJsonGltf = ch === 0x7b;
        break;
      }
    }
    if (!isBinaryGlb && !isJsonGltf) return null;

    const basePath = url.slice(0, url.lastIndexOf('/') + 1);
    const loader = new GLTFLoader();
    const gltf = await loader.parseAsync(buffer, basePath);
    return gltf.scene;
  } catch {
    return null;
  }
}

export interface VehicleManifestLoadResult {
  scene: THREE.Group;
  sourceLabel: string;
  isExternalDcc: boolean;
  targetLengthMeters: number;
}

/**
 * Integration-ready manifest loader:
 * Reads /models/vehicles/manifest.json, tries externalOverrideUrl first when configured,
 * and falls back cleanly to fallbackGlbUrl (/models/vehicles/cyber-pickup.glb).
 */
export async function loadPreferredVehicleGLB(
  signal?: AbortSignal
): Promise<VehicleManifestLoadResult | null> {
  let externalUrl: string | null = null;
  let fallbackUrl = '/models/vehicles/cyber-pickup.glb';
  let targetLengthMeters = 4.65;
  let sourceLabel = 'Procedural CyberPickup GLB';

  try {
    const manifestResp = await fetch('/models/vehicles/manifest.json', { signal });
    if (manifestResp.ok) {
      const ct = (manifestResp.headers.get('content-type') || '').toLowerCase();
      if (!ct.includes('text/html')) {
        const json = (await manifestResp.json()) as {
          externalOverrideUrl?: string | null;
          fallbackGlbUrl?: string;
          calibration?: { targetLengthMeters?: number };
          attribution?: { source?: string };
        };
        if (typeof json.externalOverrideUrl === 'string' && json.externalOverrideUrl.trim()) {
          externalUrl = json.externalOverrideUrl.trim();
        }
        if (typeof json.fallbackGlbUrl === 'string' && json.fallbackGlbUrl.trim()) {
          fallbackUrl = json.fallbackGlbUrl.trim();
        }
        if (typeof json.calibration?.targetLengthMeters === 'number') {
          targetLengthMeters = json.calibration.targetLengthMeters;
        }
        if (typeof json.attribution?.source === 'string') {
          sourceLabel = json.attribution.source;
        }
      }
    }
  } catch {
    // Fallback to default local GLB path
  }

  if (externalUrl) {
    const extScene = await loadCyberPickupGLB(externalUrl, signal);
    if (extScene) {
      return {
        scene: extScene,
        sourceLabel: `External GLB (${externalUrl})`,
        isExternalDcc: true,
        targetLengthMeters,
      };
    }
  }

  const fallbackScene = await loadCyberPickupGLB(fallbackUrl, signal);
  if (!fallbackScene) return null;

  return {
    scene: fallbackScene,
    sourceLabel,
    isExternalDcc: false,
    targetLengthMeters,
  };
}
