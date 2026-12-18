import * as THREE from 'three';
import { WORLD_DESTINATIONS } from '../data/portfolioData';
import { groundHeightAt } from './Terrain';
import type { ObstacleBox, ObstacleCircle } from './VehiclePhysics';

export interface WorldNavigationSystem {
  obstacles: ObstacleCircle[];
  boxObstacles: ObstacleBox[];
  dispose: () => void;
}

export function buildWorldDestinations(
  scene: THREE.Scene,
  isSoftwareGl: boolean
): WorldNavigationSystem {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const obstacles: ObstacleCircle[] = [];
  const boxObstacles: ObstacleBox[] = [];

  const regGeom = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Shared Architectural Materials
  const darkTimberMat = regMat(
    new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.86, metalness: 0.05 })
  );
  const warmCedarMat = regMat(
    new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.8, metalness: 0.05 })
  );
  const darkSteelMat = regMat(
    new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.42, metalness: 0.72 })
  );
  const stoneMat = regMat(
    new THREE.MeshStandardMaterial({ color: 0x3b424e, roughness: 0.92, metalness: 0.06 })
  );
  const snowRoofMat = regMat(
    new THREE.MeshStandardMaterial({ color: 0xeef1f7, roughness: 0.82, metalness: 0.04 })
  );
  const warmWindowMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4e4c1,
      emissive: 0xe8b96a,
      emissiveIntensity: 1.55,
      roughness: 0.25,
    })
  );
  const cobaltAccentMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x2f5bea,
      emissive: 0x2f5bea,
      emissiveIntensity: 1.25,
      roughness: 0.3,
      metalness: 0.5,
    })
  );
  const warmIvoryGlowMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f1ea,
      emissive: 0xf4e6c8,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    })
  );
  const smokedGlassMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x141d29,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.58,
    })
  );

  const placeCircleStructure = (
    x: number,
    z: number,
    rotY: number,
    collisionRadius: number
  ): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, groundHeightAt(x, z), z);
    g.rotation.y = rotY;
    scene.add(g);
    obstacles.push({ x, z, radius: collisionRadius });
    return g;
  };

  const placeBoxStructure = (
    x: number,
    z: number,
    rotY: number,
    halfW: number,
    halfD: number
  ): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, groundHeightAt(x, z), z);
    g.rotation.y = rotY;
    scene.add(g);
    boxObstacles.push({ x, z, halfW, halfD, rotY });
    return g;
  };

  // =========================================================================
  // 01. IDENTITY CABIN — Mountain Observation Timber Cabin (-24, 16)
  // =========================================================================
  {
    const d = WORLD_DESTINATIONS[0];
    const cabin = placeBoxStructure(d.x - 2.5, d.z - 2.5, 0.55, 3.65, 3.05);

    const plinth = new THREE.Mesh(regGeom(new THREE.BoxGeometry(7.2, 0.7, 5.6)), stoneMat);
    plinth.position.y = 0.35;
    plinth.receiveShadow = true;
    plinth.castShadow = !isSoftwareGl;
    cabin.add(plinth);

    const body = new THREE.Mesh(regGeom(new THREE.BoxGeometry(6.2, 3.0, 4.6)), darkTimberMat);
    body.position.y = 2.2;
    body.castShadow = !isSoftwareGl;
    body.receiveShadow = true;
    cabin.add(body);

    const roof = new THREE.Mesh(regGeom(new THREE.ConeGeometry(4.9, 2.2, 4)), darkSteelMat);
    roof.position.y = 4.7;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = !isSoftwareGl;
    cabin.add(roof);

    const roofSnow = new THREE.Mesh(regGeom(new THREE.ConeGeometry(4.75, 1.85, 4)), snowRoofMat);
    roofSnow.position.y = 4.92;
    roofSnow.rotation.y = Math.PI / 4;
    roofSnow.receiveShadow = true;
    cabin.add(roofSnow);

    const chimney = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.85, 2.6, 0.85)), stoneMat);
    chimney.position.set(-1.9, 4.5, -1.2);
    chimney.castShadow = !isSoftwareGl;
    cabin.add(chimney);

    const winFront = new THREE.Mesh(regGeom(new THREE.BoxGeometry(3.4, 1.35, 0.14)), warmWindowMat);
    winFront.position.set(0, 2.25, 2.32);
    cabin.add(winFront);

    const deck = new THREE.Mesh(regGeom(new THREE.BoxGeometry(6.8, 0.25, 2.2)), darkTimberMat);
    deck.position.set(0, 0.65, 3.1);
    deck.receiveShadow = true;
    cabin.add(deck);

    const porchLight = new THREE.PointLight(0xf2bd74, 12, 18, 1.6);
    porchLight.position.set(0, 2.8, 3.6);
    cabin.add(porchLight);
  }

  // =========================================================================
  // 02. SKILL WORKSHOP — Engineering Garage & Steel Bay (-38, -16)
  // =========================================================================
  {
    const d = WORLD_DESTINATIONS[1];
    const workshop = placeBoxStructure(d.x - 2.5, d.z, 1.15, 4.25, 3.15);

    const pad = new THREE.Mesh(regGeom(new THREE.BoxGeometry(8.4, 0.45, 6.2)), stoneMat);
    pad.position.y = 0.22;
    pad.receiveShadow = true;
    workshop.add(pad);

    const hall = new THREE.Mesh(regGeom(new THREE.BoxGeometry(7.6, 3.4, 5.4)), darkSteelMat);
    hall.position.y = 2.15;
    hall.castShadow = !isSoftwareGl;
    hall.receiveShadow = true;
    workshop.add(hall);

    const roof = new THREE.Mesh(regGeom(new THREE.BoxGeometry(8.6, 0.35, 6.4)), darkSteelMat);
    roof.position.y = 3.95;
    roof.rotation.z = -0.06;
    roof.castShadow = !isSoftwareGl;
    workshop.add(roof);

    const snowTop = new THREE.Mesh(regGeom(new THREE.BoxGeometry(8.4, 0.22, 6.2)), snowRoofMat);
    snowTop.position.y = 4.18;
    snowTop.rotation.z = -0.06;
    snowTop.receiveShadow = true;
    workshop.add(snowTop);

    for (const bx of [-1.8, 1.8]) {
      const bay = new THREE.Mesh(regGeom(new THREE.BoxGeometry(2.6, 2.2, 0.14)), warmWindowMat);
      bay.position.set(bx, 1.65, 2.72);
      workshop.add(bay);
    }

    const trim = new THREE.Mesh(regGeom(new THREE.BoxGeometry(7.7, 0.14, 0.18)), cobaltAccentMat);
    trim.position.set(0, 3.35, 2.72);
    workshop.add(trim);

    const bayLight = new THREE.PointLight(0x5280ff, 11, 18, 1.6);
    bayLight.position.set(0, 3.2, 3.9);
    workshop.add(bayLight);
  }

  // =========================================================================
  // 03. EXPERIENCE STATION — Alpine Research Outpost (-12, -42)
  // =========================================================================
  {
    const d = WORLD_DESTINATIONS[2];
    const station = placeBoxStructure(d.x, d.z - 2.5, 0.1, 3.75, 2.65);

    const deck = new THREE.Mesh(regGeom(new THREE.BoxGeometry(7.4, 0.65, 5.2)), stoneMat);
    deck.position.y = 0.32;
    deck.receiveShadow = true;
    station.add(deck);

    const pod = new THREE.Mesh(regGeom(new THREE.BoxGeometry(5.6, 2.8, 4.2)), darkSteelMat);
    pod.position.set(-0.4, 2.0, 0);
    pod.castShadow = !isSoftwareGl;
    pod.receiveShadow = true;
    station.add(pod);

    const podSnow = new THREE.Mesh(regGeom(new THREE.BoxGeometry(5.8, 0.25, 4.4)), snowRoofMat);
    podSnow.position.set(-0.4, 3.5, 0);
    podSnow.receiveShadow = true;
    station.add(podSnow);

    const win = new THREE.Mesh(regGeom(new THREE.BoxGeometry(4.2, 0.9, 0.15)), warmWindowMat);
    win.position.set(-0.4, 2.2, 2.12);
    station.add(win);

    const mast = new THREE.Mesh(regGeom(new THREE.CylinderGeometry(0.12, 0.18, 6.2, 10)), darkSteelMat);
    mast.position.set(2.4, 3.4, -0.6);
    mast.castShadow = !isSoftwareGl;
    station.add(mast);

    const dish = new THREE.Mesh(regGeom(new THREE.SphereGeometry(0.95, 16, 10, 0, Math.PI * 2, 0, 1.1)), stoneMat);
    dish.position.set(2.4, 6.1, -0.3);
    dish.rotation.x = 0.9;
    station.add(dish);

    const beaconTip = new THREE.Mesh(regGeom(new THREE.SphereGeometry(0.16, 10, 10)), cobaltAccentMat);
    beaconTip.position.set(2.4, 6.7, -0.6);
    station.add(beaconTip);
  }

  // =========================================================================
  // 04. PROJECT DISCOVERY ZONE — NEON PULSE & INNER ROOT (28, -32)
  // =========================================================================
  {
    const d = WORLD_DESTINATIONS[3];

    const plazaY = groundHeightAt(d.x, d.z);
    const plaza = new THREE.Mesh(regGeom(new THREE.CylinderGeometry(13.2, 13.8, 0.22, 32)), stoneMat);
    plaza.position.set(d.x, plazaY + 0.08, d.z);
    plaza.receiveShadow = true;
    scene.add(plaza);

    // Exhibition A — NEON PULSE: ARCHITECT (Basalt & Cobalt Arcade Monolith)
    const exA = placeBoxStructure(d.x - 5.2, d.z - 5.6, 0.35, 2.2, 1.6);
    const monolith = new THREE.Mesh(regGeom(new THREE.BoxGeometry(4.2, 5.6, 3.0)), darkSteelMat);
    monolith.position.y = 2.8;
    monolith.castShadow = !isSoftwareGl;
    monolith.receiveShadow = true;
    exA.add(monolith);
    const monSnow = new THREE.Mesh(regGeom(new THREE.BoxGeometry(4.4, 0.22, 3.2)), snowRoofMat);
    monSnow.position.y = 5.65;
    monSnow.receiveShadow = true;
    exA.add(monSnow);
    const gridBar1 = new THREE.Mesh(regGeom(new THREE.BoxGeometry(3.0, 0.16, 0.16)), cobaltAccentMat);
    gridBar1.position.set(0, 4.1, 1.54);
    const gridBar2 = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.16, 3.4, 0.16)), cobaltAccentMat);
    gridBar2.position.set(0, 2.5, 1.54);
    const gridFrame = new THREE.Mesh(regGeom(new THREE.BoxGeometry(2.6, 2.3, 0.1)), warmIvoryGlowMat);
    gridFrame.position.set(0, 2.4, 1.48);
    exA.add(gridBar1, gridBar2, gridFrame);

    // Exhibition B — INNER ROOT (Stepped Stone & Timber Sanctuary Pavilion)
    const exB = placeCircleStructure(d.x + 5.2, d.z - 5.6, -0.35, 3.6);
    const step1 = new THREE.Mesh(regGeom(new THREE.CylinderGeometry(3.5, 3.9, 0.5, 8)), stoneMat);
    step1.position.y = 0.25;
    step1.receiveShadow = true;
    const sanctum = new THREE.Mesh(regGeom(new THREE.CylinderGeometry(2.3, 2.5, 3.4, 8)), darkTimberMat);
    sanctum.position.y = 2.1;
    sanctum.castShadow = !isSoftwareGl;
    sanctum.receiveShadow = true;
    const tierRoof = new THREE.Mesh(regGeom(new THREE.ConeGeometry(3.6, 1.7, 8)), darkSteelMat);
    tierRoof.position.y = 4.45;
    tierRoof.castShadow = !isSoftwareGl;
    const tierSnow = new THREE.Mesh(regGeom(new THREE.ConeGeometry(3.45, 1.4, 8)), snowRoofMat);
    tierSnow.position.y = 4.7;
    const portalGlow = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.25, 2.25, 0.22)), warmWindowMat);
    portalGlow.position.set(0, 1.6, 2.35);
    exB.add(step1, sanctum, tierRoof, tierSnow, portalGlow);

    const plazaLight = new THREE.PointLight(0xf3dfb9, 14, 26, 1.5);
    plazaLight.position.set(d.x, plazaY + 5.5, d.z - 2);
    scene.add(plazaLight);
  }

  // =========================================================================
  // 05. CREDENTIALS OBSERVATORY — Mountain Dome Archive (42, 6)
  // =========================================================================
  {
    const d = WORLD_DESTINATIONS[4];
    const obs = placeCircleStructure(d.x + 2.8, d.z + 1.5, -1.35, 4.1);

    const base = new THREE.Mesh(regGeom(new THREE.CylinderGeometry(3.4, 3.8, 3.2, 8)), stoneMat);
    base.position.y = 1.6;
    base.castShadow = !isSoftwareGl;
    base.receiveShadow = true;
    obs.add(base);

    const dome = new THREE.Mesh(
      regGeom(new THREE.SphereGeometry(3.15, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      darkSteelMat
    );
    dome.position.y = 3.1;
    dome.castShadow = !isSoftwareGl;
    obs.add(dome);

    const scope = new THREE.Mesh(regGeom(new THREE.CylinderGeometry(0.32, 0.42, 3.2, 12)), cobaltAccentMat);
    scope.position.set(0, 4.65, 2.1);
    scope.rotation.x = 0.95;
    obs.add(scope);

    const archDoor = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.3, 2.1, 0.25)), warmWindowMat);
    archDoor.position.set(0, 1.1, 3.45);
    obs.add(archDoor);
  }

  // =========================================================================
  // 06. CONTACT SUMMIT — Mountain Overlook & Signal Arch (18, 36)
  // =========================================================================
  {
    const d = WORLD_DESTINATIONS[5];
    const summit = placeCircleStructure(d.x + 2.2, d.z + 2.2, -2.35, 4.6);

    const terrace = new THREE.Mesh(regGeom(new THREE.CylinderGeometry(4.4, 4.8, 0.65, 16)), stoneMat);
    terrace.position.y = 0.32;
    terrace.receiveShadow = true;
    summit.add(terrace);

    const pillarL = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.65, 4.8, 0.65)), darkSteelMat);
    pillarL.position.set(-2.1, 2.7, 0);
    pillarL.castShadow = !isSoftwareGl;
    const pillarR = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.65, 4.8, 0.65)), darkSteelMat);
    pillarR.position.set(2.1, 2.7, 0);
    pillarR.castShadow = !isSoftwareGl;
    const lintel = new THREE.Mesh(regGeom(new THREE.BoxGeometry(5.2, 0.55, 0.85)), darkTimberMat);
    lintel.position.set(0, 5.2, 0);
    lintel.castShadow = !isSoftwareGl;
    const lintelSnow = new THREE.Mesh(regGeom(new THREE.BoxGeometry(5.3, 0.2, 0.92)), snowRoofMat);
    lintelSnow.position.set(0, 5.55, 0);
    const signalBar = new THREE.Mesh(regGeom(new THREE.BoxGeometry(3.5, 0.14, 0.16)), cobaltAccentMat);
    signalBar.position.set(0, 4.65, 0);

    summit.add(pillarL, pillarR, lintel, lintelSnow, signalBar);

    const summitLight = new THREE.PointLight(0x5280ff, 12, 20, 1.5);
    summitLight.position.set(0, 4.2, 0.8);
    summit.add(summitLight);
  }

  // =========================================================================
  // 07. HOBBIES LODGE — Lakeside Creative Retreat (-16, -5)
  //     Walkable 3D Interior: Writings of WazirV + Music Studio + Story Desk
  // =========================================================================
  {
    const d = WORLD_DESTINATIONS[6];
    const lodge = placeBoxStructure(d.x - 4.2, d.z - 1.2, Math.PI / 2, 5.35, 3.85);

    const deckBase = new THREE.Mesh(regGeom(new THREE.BoxGeometry(10.6, 0.65, 7.6)), stoneMat);
    deckBase.position.y = 0.32;
    deckBase.receiveShadow = true;
    deckBase.castShadow = !isSoftwareGl;
    lodge.add(deckBase);

    const woodDeck = new THREE.Mesh(regGeom(new THREE.BoxGeometry(10.2, 0.18, 2.8)), warmCedarMat);
    woodDeck.position.set(0, 0.72, 2.55);
    woodDeck.receiveShadow = true;
    lodge.add(woodDeck);

    const mainHall = new THREE.Mesh(regGeom(new THREE.BoxGeometry(8.8, 3.2, 4.4)), darkTimberMat);
    mainHall.position.set(0, 2.25, -0.8);
    mainHall.castShadow = !isSoftwareGl;
    mainHall.receiveShadow = true;
    lodge.add(mainHall);

    const lodgeRoof = new THREE.Mesh(regGeom(new THREE.ConeGeometry(6.8, 2.4, 4)), darkSteelMat);
    lodgeRoof.position.set(0, 5.0, -0.8);
    lodgeRoof.rotation.y = Math.PI / 4;
    lodgeRoof.scale.set(1.2, 1, 0.78);
    lodgeRoof.castShadow = !isSoftwareGl;
    lodge.add(lodgeRoof);

    const lodgeSnow = new THREE.Mesh(regGeom(new THREE.ConeGeometry(6.6, 2.05, 4)), snowRoofMat);
    lodgeSnow.position.set(0, 5.22, -0.8);
    lodgeSnow.rotation.y = Math.PI / 4;
    lodgeSnow.scale.set(1.2, 1, 0.78);
    lodgeSnow.receiveShadow = true;
    lodge.add(lodgeSnow);

    const chimney = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.95, 3.2, 0.95)), stoneMat);
    chimney.position.set(-2.9, 4.7, -1.6);
    chimney.castShadow = !isSoftwareGl;
    lodge.add(chimney);

    // Center Double Entry Portal (signals walkable interior)
    const entryFrame = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.5, 2.35, 0.2)), darkSteelMat);
    entryFrame.position.set(0, 1.85, 1.44);
    const entryGlow = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.18, 2.1, 0.14)), warmIvoryGlowMat);
    entryGlow.position.set(0, 1.8, 1.50);
    lodge.add(entryFrame, entryGlow);

    // Left Glass Bay: MUSIC CREATION STUDIO
    const musicGlass = new THREE.Mesh(regGeom(new THREE.BoxGeometry(3.0, 2.1, 0.12)), smokedGlassMat);
    musicGlass.position.set(-2.6, 1.9, 1.44);
    const studioBackdrop = new THREE.Mesh(regGeom(new THREE.BoxGeometry(2.8, 2.0, 0.1)), warmWindowMat);
    studioBackdrop.position.set(-2.6, 1.9, 1.32);
    const studioDesk = new THREE.Mesh(regGeom(new THREE.BoxGeometry(2.0, 0.12, 0.8)), warmCedarMat);
    studioDesk.position.set(-2.6, 1.35, 1.82);
    const monitorL = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.55, 0.36, 0.06)), cobaltAccentMat);
    monitorL.position.set(-2.92, 1.65, 1.65);
    const monitorR = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.55, 0.36, 0.06)), cobaltAccentMat);
    monitorR.position.set(-2.28, 1.65, 1.65);
    const speakerL = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.24, 0.42, 0.24)), darkSteelMat);
    speakerL.position.set(-3.36, 1.64, 1.72);
    const speakerR = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.24, 0.42, 0.24)), darkSteelMat);
    speakerR.position.set(-1.84, 1.64, 1.72);
    const midiKeys = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.1, 0.06, 0.32)), warmIvoryGlowMat);
    midiKeys.position.set(-2.6, 1.45, 1.95);
    lodge.add(musicGlass, studioBackdrop, studioDesk, monitorL, monitorR, speakerL, speakerR, midiKeys);

    // Right Glass Bay: STORY WRITING CORNER & WRITINGS OF WAZIRV PAVILION
    const writingGlass = new THREE.Mesh(regGeom(new THREE.BoxGeometry(3.0, 2.1, 0.12)), smokedGlassMat);
    writingGlass.position.set(2.6, 1.9, 1.44);
    const writingBackdrop = new THREE.Mesh(regGeom(new THREE.BoxGeometry(2.8, 2.0, 0.1)), warmWindowMat);
    writingBackdrop.position.set(2.6, 1.9, 1.32);
    const writingDesk = new THREE.Mesh(regGeom(new THREE.BoxGeometry(1.8, 0.12, 0.85)), warmCedarMat);
    writingDesk.position.set(2.6, 1.35, 1.82);
    const journalBook = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.52, 0.06, 0.38)), warmIvoryGlowMat);
    journalBook.position.set(2.45, 1.44, 1.9);
    const lampShade = new THREE.Mesh(regGeom(new THREE.ConeGeometry(0.18, 0.22, 10)), warmIvoryGlowMat);
    lampShade.position.set(3.15, 1.78, 1.75);
    lodge.add(writingGlass, writingBackdrop, writingDesk, journalBook, lampShade);

    const lecternBase = new THREE.Mesh(regGeom(new THREE.CylinderGeometry(0.18, 0.24, 1.15, 8)), stoneMat);
    lecternBase.position.set(0, 1.3, 3.35);
    const lecternBook = new THREE.Mesh(regGeom(new THREE.BoxGeometry(0.75, 0.08, 0.52)), warmIvoryGlowMat);
    lecternBook.position.set(0, 1.92, 3.35);
    lecternBook.rotation.x = 0.35;
    lodge.add(lecternBase, lecternBook);

    const lodgeLight = new THREE.PointLight(0xf3c67d, 15, 24, 1.45);
    lodgeLight.position.set(0, 3.4, 3.6);
    lodge.add(lodgeLight);
  }

  // =========================================================================
  // 08. CASE STUDY PAVILION — Walkable Exhibition Gallery (-26, 40)
  // =========================================================================
  {
    const d = WORLD_DESTINATIONS[7];
    const pavilion = placeBoxStructure(d.x - 3.6, d.z + 2.8, 2.35, 5.4, 4.1);

    const stepBase = new THREE.Mesh(regGeom(new THREE.BoxGeometry(10.4, 0.55, 7.2)), stoneMat);
    stepBase.position.y = 0.27;
    stepBase.receiveShadow = true;
    stepBase.castShadow = !isSoftwareGl;
    pavilion.add(stepBase);

    const core = new THREE.Mesh(regGeom(new THREE.BoxGeometry(7.8, 3.4, 4.6)), darkSteelMat);
    core.position.y = 2.2;
    core.castShadow = !isSoftwareGl;
    core.receiveShadow = true;
    pavilion.add(core);

    const glassCurtain = new THREE.Mesh(regGeom(new THREE.BoxGeometry(6.4, 2.35, 0.14)), warmIvoryGlowMat);
    glassCurtain.position.set(0, 2.0, 2.34);
    pavilion.add(glassCurtain);

    const pillarGeom = regGeom(new THREE.BoxGeometry(0.42, 3.7, 0.42));
    for (const px of [-4.2, -1.4, 1.4, 4.2]) {
      const p = new THREE.Mesh(pillarGeom, stoneMat);
      p.position.set(px, 2.35, 3.05);
      p.castShadow = !isSoftwareGl;
      pavilion.add(p);
    }

    const canopy = new THREE.Mesh(regGeom(new THREE.BoxGeometry(11.2, 0.36, 7.8)), darkSteelMat);
    canopy.position.set(0, 4.22, 0.45);
    canopy.castShadow = !isSoftwareGl;
    const canopySnow = new THREE.Mesh(regGeom(new THREE.BoxGeometry(11.0, 0.24, 7.6)), snowRoofMat);
    canopySnow.position.set(0, 4.5, 0.45);
    canopySnow.receiveShadow = true;
    const cobaltFascia = new THREE.Mesh(regGeom(new THREE.BoxGeometry(11.25, 0.12, 0.14)), cobaltAccentMat);
    cobaltFascia.position.set(0, 4.06, 4.35);
    pavilion.add(canopy, canopySnow, cobaltFascia);

    const plinthGeom = regGeom(new THREE.BoxGeometry(0.9, 1.1, 0.9));
    const capGeom = regGeom(new THREE.BoxGeometry(0.75, 0.08, 0.75));
    for (const exX of [-2.4, 0, 2.4]) {
      const ped = new THREE.Mesh(plinthGeom, stoneMat);
      ped.position.set(exX, 0.95, 4.45);
      const cap = new THREE.Mesh(capGeom, cobaltAccentMat);
      cap.position.set(exX, 1.54, 4.45);
      pavilion.add(ped, cap);
    }

    const galleryLight = new THREE.PointLight(0xeef2fa, 13, 24, 1.5);
    galleryLight.position.set(0, 3.8, 4.2);
    pavilion.add(galleryLight);
  }

  return {
    obstacles,
    boxObstacles,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
