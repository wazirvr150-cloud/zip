# KNOWN ISSUES & REMAINING LIMITATIONS

This document provides an unfiltered technical disclosure of what remains limited, procedurally generated, or unverified after V5 remediation.

---

## 1. Vehicle Model Remains Procedural Geometry (`High Disclosure`)
- `public/models/vehicles/cyber-pickup.glb` (`178,712 bytes`) was built entirely in Three.js (`src/world/CyberPickupModel.ts`) and exported via `GLTFExporter`.
- While seams, wheel-well voids, mirrors, fender flares, tires, interior cockpit screens, and PBR maps were substantially refined, **no licensed external CAD/Blender/DCC Cybertruck asset is included**.
- If production-grade photorealistic automotive bevels, curved glass shaders, or door panel stamping are required, drop a licensed external `.glb` into `public/models/vehicles/` and point `externalOverrideUrl` in `public/models/vehicles/manifest.json` to it.

## 2. Hardware GPU Rendering Features Blocked in Container CI
- Automated browser testing inside the container runs exclusively on headless **SwiftShader** software WebGL (`detectSoftwareWebGL() === true`).
- Consequently, `SnowWorld.tsx` disables:
  - `THREE.PCFSoftShadowMap` real-time directional shadows (trees, rocks, buildings, and vehicle shadow casting)
  - `SSAOPass` (screen-space ambient occlusion)
  - `UnrealBloomPass` (subtle emissive highlight bloom)
- While these passes compile cleanly and run when `!detectSoftwareWebGL()`, **they could not be visually screenshot-verified in this container** and require verification on a physical GPU machine.

## 3. Software WebGL Driving Cadence & Lake Center Manual Traversal
- Under SwiftShader CPU rendering (~4–5 fps, frame-step clamped to `dt = 0.05s`), simulated time runs ~4x slower than wall-clock time. Reversing slowly out of deep snow from `Hobbies Lodge` takes ~18–25s wall-clock time to carry the vehicle's **center pivot** past `FROZEN_LAKE_ICE_R2 = 0.78` (`ICE` telemetry verified mathematically in Unit Test #13, while `v5-qa-lake-ice.png` captures the truck overlapping the shoreline with rear axle over the `512x512` ice edge).

## 4. Portfolio Media Placeholders Remain User-Configurable
- **`07 Hobbies Lodge` (`src/data/hobbiesData.ts`)**: Real YouTube channel `https://www.youtube.com/@EchoCrafted_Music` is integrated and verified (`Test #11`), while additional standalone video/story links rely on the user adding real URLs rather than fabricating showcase pieces.
- **`08 Case Study Pavilion` (`src/data/caseStudiesData.ts`)**: Intentionally defaults to an empty array (`Test #12`) until real standalone HTML/PDF case study files are supplied by the portfolio owner, honoring the zero-fake-case-study rule.

## 5. Procedural Canvas Environment Textures vs. HDRI / Megascans
- All snow, asphalt, glacial ice, pine needles, bark, granite, and brushed steel maps (`256x256`–`512x512`) are deterministic procedural `<canvas>` textures alongside a generated `PMREMGenerator` dome (`Scene.environment`), rather than `2K/4K` photographic equirectangular HDRIs or Quixel Megascans assets. This keeps initial bundle size near zero and prevents network failures, at the cost of visible procedural tiling at extreme macro zoom.
