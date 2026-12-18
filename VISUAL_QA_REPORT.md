# VISUAL QA REPORT

All visual inspections were performed against the running Vite + Three.js application on `http://localhost:3000` using headless Chromium (`playwright-cli`) under SwiftShader software WebGL. Every image was read and inspected directly.

---

## 1. Console & Runtime Health

- **Errors**: `0`
- **Warnings**: `0` (`THREE.WARNING: Multiple instances of Three.js` eliminated after adding `resolve.dedupe: ['three']` in `vite.config.ts`)
- **Verified Asset Load**: `/models/vehicles/cyber-pickup.glb` (`178,712 bytes`) loaded cleanly with no HTTP/JSON fallback errors.

---

## 2. Screenshot Inspection Matrix

| Capture File | Scene / View | Visual Verification Verdict |
| :--- | :--- | :--- |
| `.playwright-cli/v5-fix-01-front.png` | Garage — **Front** preset | PASS — Full-width DRL bar, matte lower fog pods, titanium recovery tow hooks, dark visible cabin interior + infotainment screen + yoke steering wheel, aerodynamic teardrop mirrors on stalks. |
| `.playwright-cli/v5-fix-02-side.png` | Garage — **Side** preset | PASS — Wedge exoskeleton profile, single-piece beveled trapezoidal fender flares + wheel-well liners (zero see-through voids), 10-spoke recessed alloys, sealed cantrail/windshield corner. |
| `.playwright-cli/v5-fix-03-rear.png` | Garage — **Rear** preset | PASS — Full-width red taillight bar, horizontal brushed stainless tailgate map, ribbed vault tonneau cover, crisp tow hitch & rear bumper clearance. |
| `.playwright-cli/v5-fix-04-garage.png` | Garage — **3/4 Reset** preset | PASS — Spherical camera orbit resolved cabin clipping; full truck framed cleanly over studio turntable ring. |
| `.playwright-cli/v5-06-driving-moonlight.png` | Open World — **Moonlit** driving | PASS — Crisp tail-light contrast, starry night sky, moonlight rim highlights, illuminated road dashes, atmospheric depth fog. |
| `.playwright-cli/v5-qa-daylight-drive.png` | Open World — **Daylight** driving on curved road | PASS — Matte weathered asphalt (`roughness: 0.86`) free of wet-plastic sheen, continuous 3D plowed snowbanks flanking both shoulders, 3 conifer species with alpha-cutout needles & star-lobed scalloped snow boughs (`buildSnowBoughClusterGeometry`), irregular granite boulders, jagged alpine ridges. |
| `.playwright-cli/v5-07-forest-closeup.png` | Open World — Close-up forest & snowdrifts | PASS — Distinct Spruce, Cedar, and Ridge Pine crown silhouettes with furrowed bark trunks planted cleanly on slopes. |
| `.playwright-cli/v5-08-mountain-panorama.png` | Open World — Alpine mountain rim | PASS — Layered couloir mountain silhouette with granite/snow vertex color separation under aerial fog haze. |
| `.playwright-cli/v5-qa-lake-ice.png` | **07 Hobbies Lodge** shoreline & Frozen Lake transition | PASS — Lodge doorway Z-fighting completely eliminated; timber deck, snow ring, and shoreline stay strictly dry (`SNOW` telemetry); `512x512` seamless glacial ice sheet shows crisp hairline fractures strictly inside the basin (`0.88` scale). Note: HUD center reads `SNOW` until vehicle midpoint crosses `-8.78m` into the ice basin. |
| `.playwright-cli/v5-fix-12-hobbies-lodge-int.png` | **07 Hobbies Lodge · Interior** | PASS — Dark mullioned windows reveal starry alpine night sky and lowered snow-capped peaks above horizon; Nordic kilim rug, stone fireplace hearth glow, dual-monitor EchoCrafted DAW + spectrum analyzer + condenser boom mic, Writings of WazirV bookcase with sconces. |
| `.playwright-cli/v5-qa-pavilion-vista.png` | **08 Case Study Pavilion · Interior** | PASS — Slate tile gallery with cobalt centerline inlay, pilasters, track spotlights, 3 museum vitrine plinths (**Featured Systems**, **Case Study Archive**, **Design Preservation**), and clear starry alpine mountain + pine window vista behind dark curtain-wall mullions. |

---

## 3. Defects Caught & Repaired During Visual QA Loop

1. **Garage Camera Clipping**: Early shots (`v5-02-side.png`, `v5-03-rear.png`) stalled inside the truck cabin because linear `camera.position.lerp` sliced across the center. Fixed with spherical `THREE.Spherical` orbital interpolation (`v5-fix-01..04`).
2. **Hobbies Lodge Doorway Z-Fighting**: (`v5-09-frozen-lake-ice.png`) Fixed by offsetting `entryGlow.position.z` to `1.50` (`WorldNavigation.ts`).
3. **Coarse Low-Frequency Ice Cracks & Lake Edge Overlap**: Upgraded `createFrozenIceTextures` to `512x512` `repeat(6, 6)` hairline fractures and tucked `lakeGeom` scale to `0.88` strictly inside `FROZEN_LAKE_ICE_R2 = 0.78` (`Terrain.ts`).
4. **Uniform Conical Tree Snow Caps**: Replaced umbrella cones seen in early passes with star-notched drooping snow-bough clusters (`buildSnowBoughClusterGeometry` in `Environment.ts`).
5. **Interior Window Mountain Occlusion**: Lowered alpine ridge peak heights in `InteriorScene.ts` (`<= 6.0m`) so night stars and horizon moonlight remain clearly visible above mountain crests.
