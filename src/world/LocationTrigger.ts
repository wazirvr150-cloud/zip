import * as THREE from 'three';
import { WORLD_DESTINATIONS, type DestinationId, type WorldDestination } from '../data/portfolioData';
import { groundHeightAt } from './Terrain';
import { findNearestDestination } from './VehiclePhysics';

export interface TriggerRing {
  id: DestinationId;
  ringMesh: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  beaconMat: THREE.MeshBasicMaterial;
}

export interface LocationTriggerSystem {
  update: (
    vehicleX: number,
    vehicleZ: number,
    visitedIds: ReadonlySet<DestinationId>,
    elapsed: number
  ) => {
    nearest: WorldDestination;
    distance: number;
    activeTrigger: WorldDestination | null;
  };
  dispose: () => void;
}

export function buildLocationTriggers(scene: THREE.Scene): LocationTriggerSystem {
  const rings: TriggerRing[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  for (const dest of WORLD_DESTINATIONS) {
    const y = groundHeightAt(dest.x, dest.z) + 0.08;

    const ringGeom = new THREE.RingGeometry(dest.triggerRadius - 0.35, dest.triggerRadius, 48);
    ringGeom.rotateX(-Math.PI / 2);
    geometries.push(ringGeom);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x2f5bea,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    materials.push(ringMat);

    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    ringMesh.position.set(dest.x, y, dest.z);
    scene.add(ringMesh);

    // Subtle vertical light guide column
    const beaconGeom = new THREE.CylinderGeometry(0.06, 0.22, 9, 12, 1, true);
    beaconGeom.translate(0, 4.5, 0);
    geometries.push(beaconGeom);

    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0x2f5bea,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    materials.push(beaconMat);

    const beaconMesh = new THREE.Mesh(beaconGeom, beaconMat);
    beaconMesh.position.set(dest.x, y, dest.z);
    scene.add(beaconMesh);

    rings.push({
      id: dest.id,
      ringMesh,
      beaconMesh,
      ringMat,
      beaconMat,
    });
  }

  const update = (
    vehicleX: number,
    vehicleZ: number,
    visitedIds: ReadonlySet<DestinationId>,
    elapsed: number
  ) => {
    const result = findNearestDestination(vehicleX, vehicleZ, WORLD_DESTINATIONS)!;
    const activeId = result.inTriggerZone ? result.destination.id : null;

    for (const r of rings) {
      const isInside = r.id === activeId;
      const isVisited = visitedIds.has(r.id);

      if (isInside) {
        r.ringMat.color.setHex(0xf4f1ea);
        r.ringMat.opacity = 0.72 + Math.sin(elapsed * 3) * 0.12;
        r.beaconMat.color.setHex(0xf4f1ea);
        r.beaconMat.opacity = 0.22;
      } else if (isVisited) {
        r.ringMat.color.setHex(0x8b8f96);
        r.ringMat.opacity = 0.22;
        r.beaconMat.color.setHex(0x8b8f96);
        r.beaconMat.opacity = 0.06;
      } else {
        r.ringMat.color.setHex(0x2f5bea);
        r.ringMat.opacity = 0.36;
        r.beaconMat.color.setHex(0x2f5bea);
        r.beaconMat.opacity = 0.14;
      }
    }

    return {
      nearest: result.destination,
      distance: result.distance,
      activeTrigger: result.inTriggerZone ? result.destination : null,
    };
  };

  return {
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
