# MATERIAL AND LIGHTING REPORT

## 1. Procedural PBR Texture Pipeline

Because no external texture packs are bundled, all PBR maps are synthesized deterministically via seeded HTML Canvas generators at startup with mipmapping and hardware `maxAnisotropy` applied:

| Surface | Maps Generated | Roughness / Physical Behavior | Source File |
| :--- | :--- | :--- | :--- |
| **Brushed 30X Steel (`stainless`, `obsidian`, `glacier`)** | Directional horizontal brushed `normalMap`, `roughnessMap`, `metalnessMap`, panel seam `aoMap` | `MeshPhysicalMaterial` (`metalness: 0.92`, `roughness: 0.25`, `clearcoat: 0.28`, `envMapIntensity: 1.2` for Stainless) | `src/world/CyberPickupModel.ts` |
| **Vehicle Glass** | Physical tint (`#0e1520`) | `MeshPhysicalMaterial` (`roughness: 0.08`, `clearcoat: 1.0`, `transparent: true`, `opacity: 0.62`) | `src/world/CyberPickupModel.ts` |
| **Tires & Alloy Wheels** | Mud-terrain radial lug `bumpMap` | `roughness: 0.88` tire rubber vs `roughness: 0.36`, `metalness: 0.82` recessed alloy spokes | `src/world/CyberPickupModel.ts` |
| **Alpine Snow Terrain** | `256x256` seamless dune heightfield -> albedo `map`, tangent `normalMap`, packed `roughnessMap` (`repeat 34x34`) | `MeshStandardMaterial` (`vertexColors: true`, `roughness: 0.88`, `metalness: 0.03`) | `src/world/Terrain.ts` |
| **Glacial Frozen Lake** | `512x512` seamless glacial slate albedo, hairline subsurface fracture `normalMap`, wind-polished `roughnessMap` (`repeat 6x6`) | `MeshPhysicalMaterial` (`roughness: 0.32`, `clearcoat: 0.94`, `clearcoatRoughness: 0.08`, `reflectivity: 0.92`) | `src/world/Terrain.ts` |
| **Winter Asphalt Road** | Weathered aggregate asphalt + center dashed striping + worn shoulder grit | `roughness: 0.86` (raised to eliminate artificial wet-plastic highlight sheen under low key angles) | `src/world/Roads.ts` |
| **Pine Needles & Furrowed Bark** | `128x128` deep-green branching spruce frond `map` + alpha cutout (`alphaTest: 0.42`), bark ridge `normalMap` | `DoubleSide` opaque alpha-cutout needles (`roughness: 0.84`) | `src/world/Environment.ts` |

---

## 2. Atmosphere Presets & Outdoor IBL (`src/world/Environment.ts`)

Every preset regenerates an outdoor gradient + directional glow dome captured into a `PMREMGenerator` environment cubemap (`scene.environment`) so metallic stainless panels reflect alpine sky and snow bounce instead of black studio voids:

| Preset | Fog Density | Hemisphere Fill | Directional Key | Exposure |
| :--- | :--- | :--- | :--- | :--- |
| **Moonlit** | `0.0076` (`#0e1522`) | Sky `#95b6ea` / Ground `#222d3e` (`0.96`) | `#fff4e2` (`1.55`) at `[-42, 68, -56]` | `1.12` |
| **Daylight** | `0.0044` (`#c2d5e9`) | Sky `#dcebff` / Ground `#9eb2c7` (`1.44`) | `#fff5e4` (`2.28`) at `[58, 76, -42]` | `1.04` |
| **Overcast** | `0.0095` (`#566477`) | Sky `#b6c4d8` / Ground `#566274` (`1.24`) | `#e4ebf6` (`1.15`) at `[-25, 82, 20]` | `1.05` |

- **3D Lunar Sphere**: Moonlit mode displays a shaded `36x28` sphere at `(-76, 108, -198)` textured with procedural mare craters + crater-rim `bumpMap` + subtle `emissive: 0x161f30` earthshine and an additive soft corona halo (`fog: false`).
- **Renderer Pipeline (`src/components/SnowWorld.tsx`)**: `ACESFilmicToneMapping`, `SRGBColorSpace`, and `vite.config.ts` `resolve.dedupe: ['three']` (resolving duplicate Three.js module warning during post-processing imports).

---

## 3. Hardware vs Software WebGL Verification Status

- On **Hardware GPU (`!isSoftwareGl`)**, `SnowWorld.tsx` enables:
  - `THREE.PCFSoftShadowMap` (`1536x1536` High / `1024x1024` Medium) for vehicle, buildings, rocks, and instanced conifers.
  - `EffectComposer` with `RenderPass`, `SSAOPass` (`High` preset only, `kernelRadius: 6`, `maxDistance: 0.08`), `UnrealBloomPass` (`strength: 0.26`, `radius: 0.35`, high threshold `0.92`), and `OutputPass`.
- On **Headless SwiftShader Software WebGL (`isSoftwareGl === true`)** used inside this verification container:
  - Real-time directional shadows, `SSAOPass`, and `UnrealBloomPass` are intentionally disabled (`renderer.shadowMap.enabled = false`, `composer = null`) to keep frame execution within interactive budgets.
  - **Honest Status**: Shadows, SSAO contact darkening, and Bloom remain **unverified visually on hardware GPU** in this environment.
