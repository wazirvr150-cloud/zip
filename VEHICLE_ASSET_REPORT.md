# VEHICLE ASSET REPORT

## 1. Asset Provenance & Honesty Disclosure

| Property | Current State |
| :--- | :--- |
| **Primary Runtime Model** | Procedural Three.js geometry (`src/world/CyberPickupModel.ts`) serialized via `GLTFExporter` |
| **GLB Binary Artifact** | `public/models/vehicles/cyber-pickup.glb` (**178,712 bytes**, exported via `scripts/exportCyberPickup.ts`) |
| **External DCC Asset Bundled?** | **No** (`externalDccAssetIntegrated: false` in `public/models/vehicles/manifest.json`) |
| **External Asset Drop-In Ready?** | **Yes** — `loadPreferredVehicleGLB()` reads `manifest.json`, normalizes scale to `4.65m`, binds wheels/headlights/taillights/finish, and falls back gracefully |

Per strict honesty rules, **`cyber-pickup.glb` is an upgraded original procedural model**, not an external Maya/Blender-sculpted vehicle. Its visual quality reflects procedural extrusion (`ExtrudeGeometry`), beveling, multi-material separation, and synthesized PBR maps rather than high-poly CAD surfacing.

---

## 2. Geometry & Seam Repairs Implemented (`src/world/CyberPickupModel.ts`)

1. **Wing Mirrors**: Replaced primitive `ConeGeometry` blocks with extruded beveled aerodynamic teardrop mirror housings mounted on swept structural stalks.
2. **Wheel Arches & Wheelhouse Cavities**: Replaced flat thin arch strips with continuous single-piece beveled trapezoidal fender flares (`ExtrudeGeometry`) paired with dark interior cylindrical wheel-well liners so diagonal camera angles cannot see hollow voids behind the tires.
3. **Windshield & Cantrail Sealing**: Adjusted roof ridge, A/B/C pillars, smoked panoramic windshield, and upper door headers so all upper cabin joints meet cleanly without dark gaps.
4. **Track Width & Stance**: Widened `CYBER_WHEEL_DEFS` lateral offset from `±0.98m` to `±1.00m` with recessed 10-spoke dark alloy wheels, mud-terrain tire tread bump maps, disk rotors, and calipers so tires fill the flared arches without protruding unnaturally or looking inset.
5. **Front & Rear Bumpers / Underride Details**: Slimmed the front skid bumper overhang (`y: 0.54`, `z: -2.21`, `depth: 0.2`), refined titanium recovery tow hooks (`titaniumChassisMat`), retained full-width front DRL bar and lower fog pods, rear full-width red LED bar, and multi-slat ribbed vault tonneau cover.
6. **Visible Cabin Interior**: Includes sloped dashboard cowl, blue illuminated infotainment screen, angular yoke steering wheel, center console, and dual sculpted front/rear headrests/seats visible through tinted side/front glass (`MeshPhysicalMaterial` with `clearcoat: 1.0`).

---

## 3. External GLB Integration Pipeline (`public/models/vehicles/manifest.json`)

The loader architecture in `src/world/CyberPickupModel.ts` and `src/world/Vehicle.ts` supports dropping in a licensed third-party Cybertruck `.glb` without rewriting physics or HUD code:

1. Place any external GLB (e.g. `public/models/vehicles/external-cybertruck.glb`) into `public/models/vehicles/`.
2. Update `public/models/vehicles/manifest.json`:
   ```json
   {
     "externalOverrideUrl": "/models/vehicles/external-cybertruck.glb",
     "calibration": {
       "targetLengthMeters": 4.65,
       "forwardAxis": "-Z",
       "preserveMaterials": true
     }
   }
   ```
3. `normalizeAndBindExternalGLB()` automatically computes `Box3` dimensions, centers X/Z and aligns wheel-bottom to `Y = 0`, scales the model proportionally to `4.65m`, binds named wheel nodes (`FL`, `FR`, `RL`, `RR` heuristic matching) for speed rotation and front steering yaw, and optionally applies the user's selected finish (`Brushed Stainless`, `Stealth Obsidian`, `Glacier Titanium`).

---

## 4. Garage Inspection Camera Fix (`src/components/GarageView.tsx`)

- **Defect Fixed**: Earlier Garage camera preset transitions (`Front`, `Side`, `Rear`, `Reset 3/4`) used straight-line `camera.position.lerp(...)`, which sliced straight through the truck cabin and stalled mid-transition under SwiftShader frame timing.
- **Remediation**: Replaced linear position lerping with **spherical orbital interpolation (`THREE.Spherical`)** around `controls.target` with shortest-arc azimuth wrapping (`atan2(sin(d), cos(d))`) and fast adaptive damping (`k = 0.55` in SwiftShader mode).
- **Verified Angles**: `v5-fix-01-front.png`, `v5-fix-02-side.png`, `v5-fix-03-rear.png`, `v5-fix-04-garage.png`.
