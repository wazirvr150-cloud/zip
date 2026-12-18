# VEHICLE PHYSICS FIX REPORT

## 1. Root-Cause Diagnosis: Frozen Lake vs. Hobbies Lodge Shoreline Mismatch

### Previous Defect
- In earlier builds, `isInsideFrozenLake()` used normalized ellipse radius `r^2 <= 1.04`, which overlapped `Hobbies Lodge` (`(-16, -5)`), causing HUD surface telemetry to report **`ICE`** while parked on snowy shore beside the Lodge doorway and producing jagged terrain/water Z-fighting triangles along the west shore.

### Exact Fixes Applied (`src/world/Terrain.ts` & `src/world/Surface.ts`)
1. **Separated Exposed Ice Zone from Shoreline Slope (`Terrain.ts`)**:
   - Defined `FROZEN_LAKE_ICE_R2 = 0.78` as the single authoritative exposed-ice normalized radius boundary.
   - Moved `07 Hobbies Lodge` plateau pad center cleanly west to `(-17.6, -5.2)` (`radius: 6.4`, `blendRadius: 4.2`).
   - Ordered frozen lake basin carving **after** plateau pad flattening so:
     - `lakeR2 <= 0.78` drops strictly below `FROZEN_LAKE_Y = -0.35` (`-1.11 .. -0.39`), guaranteeing zero coplanar terrain/ice Z-fighting.
     - `0.78 < lakeR2 <= 0.94` climbs monotonically (`-0.33 .. +0.13+`) into a dry snowy shoreline rim.
   - Scaled the visible `lakeGeom` circle to `0.88` (`0.88^2 = 0.7744 < 0.78`) so exposed dark glacial ice never extends outside `isOnFrozenLakeIce()`.
2. **Unified Physics Surface Classification (`Surface.ts`)**:
   - `isOnFrozenLakeIce(x, z)` checks `getFrozenLakeNormalizedRadiusSq(x, z) <= FROZEN_LAKE_ICE_R2` (`0.78`).
   - `surfaceHeightAt(x, z)` clamps `Math.max(baseH, FROZEN_LAKE_Y + 0.015)` on ice while following `ROAD_DECK_OFFSET = 0.11` over asphalt.
3. **Behavioral Nuance Observed in Visual QA (`v5-qa-lake-ice.png`)**:
   - Because HUD surface detection samples the **vehicle center**, backing slightly onto the edge (`x = -9.0`, center `0.28m` west of `lakeMesh` border `-8.72`) can place the **rear axle** over glacial ice while center HUD reads `SNOW` until center crosses `-8.78`. Each tire's track decal, however, samples its own exact wheel contact (`computeFourWheelContacts`).

---

## 2. Four-Wheel Slope-Conforming Tire Track System (`src/world/Surface.ts` & `src/world/Vehicle.ts`)

1. **Per-Wheel Contact Computation (`computeFourWheelContacts`)**:
   - Transforms all 4 wheels (`FL`, `FR`, `RL`, `RR` at `lx = ±0.98m`, `lz = ±1.42m`) into world coordinates using vehicle `heading`.
   - Applies front wheel steer angle (`heading + steerAngle`) exclusively to `FL` and `FR` decals while `RL` and `RR` follow chassis `heading`.
   - Computes local surface slope normal (`nx`, `ny`, `nz`) via central finite differences (`eps = 0.28m`) around each wheel's exact `(wx, wz)` point.
2. **Chevron Tread Decal Rendering (`Vehicle.ts`)**:
   - Uses an instanced/ring-buffered 420-decal chevron mud-terrain tread pool (`TrackBuffer`).
   - Aligns each stamp to `(up -> sampled surface normal)` multiplied by `wheelYaw` quaternion so tracks sit flush on sloped snow drifts, flat lake ice, and curved road shoulders without clipping or floating.
   - Surface-modulated track opacity (`snow` crisp compressed rut, `ice` crisp pale frost score, faint residue when braking/slipping on `asphalt`).

---

## 3. Physics & Determinism Verification (`npm test`)

Executed `tsx --test src/world/VehiclePhysics.test.ts` — **14/14 tests passed** (`0` failures):

| Test # | Verified Behavior | Status |
| :--- | :--- | :--- |
| 1–5 | Initial Park gear, forward/reverse acceleration, steering rotation, handbrake deceleration | PASS |
| 6 | Distinct traction, lateral grip, drag, and acceleration across `asphalt`, `ice`, and `snow` | PASS |
| 7 | Circle & OBB building collision push-out and `collisionImpact` signal | PASS |
| 8–10 | All 8 destinations finite heights, interior AABB collision sliding, `saveProgress` sanitization | PASS |
| 11–12 | YouTube `@EchoCrafted_Music` embed validation & real-only case study archive gating | PASS |
| **13** | **Frozen lake `ICE` classification strictly inside depressed basin (`r^2 <= 0.78`), `SNOW` along Hobbies Lodge shore (`-10.5`, `-16`)** | **PASS** |
| **14** | **`computeFourWheelContacts()` returns 4 valid contacts (`FL`, `FR`, `RL`, `RR`), distinct steered front yaw, and unit terrain normals** | **PASS** |
