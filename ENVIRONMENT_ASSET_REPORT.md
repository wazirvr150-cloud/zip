# ENVIRONMENT ASSET REPORT

## 1. Terrain & Frozen Lake (`src/world/Terrain.ts`)

- **Resolution & Extent**: `460m × 460m` continuous terrain mesh (`224 × 224` segments, ~50,176 grid vertices) generated from deterministic `groundHeightAt(x, z)`.
- **Alpine Valley & Massif**: Multi-octave snowdrift undulation inside the `WORLD_PLAYABLE_RADIUS = 92m` valley transitioning cleanly past `r > 74m` into steep couloir ridges and exposed alpine cliff peaks shaded via slope-based vertex colors (`#f1f5fa` packed snow, `#8c9cb3` shadow drift, `#4d5766` / `#39414d` granite ridge walls).
- **Frozen Lake Basin**: Centered at `(8, -4)` with radii `19m × 14m` at elevation `FROZEN_LAKE_Y = -0.35`. Post-pad basin carving ensures `lakeR2 <= 0.78` dips cleanly beneath `-0.35` (zero Z-fighting) while `0.78 < lakeR2 <= 0.94` rises into a snow shoreline berm (`-0.33 .. +0.13+`). Visual `lakeGeom` is scaled to `0.88` (`0.88^2 = 0.7744 <= 0.78`) so the rendered ice sheet aligns cleanly with physics traction boundaries.

---

## 2. Three Distinct Conifer Species (`src/world/Environment.ts`)

All `345` trees placed across the valley use alpha-cutout crossed pine-needle branch whorls (`alphaTest: 0.42`, `side: DoubleSide`), sculpted star-lobed snow-cap bough clusters (`buildSnowBoughClusterGeometry` with radial notches and tip droop—eliminating earlier flat umbrella cones), furrowed bark normal maps, and trunk-anchored wind sway (`uWindTime` injected via `onBeforeCompile` with `smoothstep(0.6, 5.2, position.y)` so bases stay planted).

1. **Subalpine Spruce (`maxCount: 150`)**: `6.4m` tapering trunk with 5 downward-pitched needle whorls (`radius 2.35m -> 0.72m`) and 3 scalloped snow tiers.
2. **Broad Alpine Cedar (`maxCount: 115`)**: Heavy `5.1m` trunk (`0.40m` base radius) with wide horizontal lacy frond shelves (`radius 2.68m -> 1.04m`) and heavy snow pillows.
3. **Windswept Ridge Pine (`maxCount: 110`)**: Exposed lower bark shaft (`6.2m` height) with tufted upper foliage crown starting above `2.95m`.

---

## 3. Granite Boulders, Roadside Snowbanks & Landmarks

- **Granite Rocks (`src/world/Environment.ts`)**: `4` seeded procedural irregular boulder archetypes (`buildSculptedGraniteGeometry` using subdivided dodecahedra displaced along ridge/shelf harmonics) with vertex-colored top snow accumulation placed (`InstancedMesh`) around ridges, clearings, and boulders.
- **Continuous 3D Plowed Snowbanks (`src/world/Roads.ts`)**: Extruded asymmetric 3D snowbank berms (`564`-point sampled main loop + `110`-point lakeside spur + driveway spurs) along both road shoulders (`MAIN_ROAD_HALF_WIDTH = 3.85m`, `SPUR_ROAD_HALF_WIDTH = 3.25m`). Berm height tapers smoothly to `0` at spur junctions and destination aprons so vehicles can pull smoothly off the road without passing through floating ridges.
- **Hobbies Lodge Exterior Fix (`src/world/WorldNavigation.ts`)**: Shifted `entryGlow` plane ahead of the rear doorway backing (`z = 1.47 -> 1.50`) and nudged the exterior pad (`(-17.6, -5.2)`), eliminating the striped z-fighting flicker seen on the Lodge door in V4/early V5 captures.

---

## 4. Walkable Interiors & Window Alpine Vistas (`src/world/InteriorScene.ts`)

Both walkable interiors (`07 Hobbies & Creative Lodge` and `08 Case Study Pavilion`) replace flat placeholder exterior planes and smooth cones with a genuine multi-layered 3D alpine diorama framed through dark wood/aluminum window mullions:
- **Exterior Window Vista**: Starry dusk gradient backdrop with crescent moonlight glow (`vistaSky`), multi-peak snow-dusted alpine mountain range tuned below `6.0m` crest elevation (so stars and night sky remain visible above peaks in `v5-fix-12` and `v5-qa-pavilion-vista`), recessed frozen lake shimmer, and `8` multi-tier frosted branched pine trees (`createSculptedVistaPineParts`).
- **07 Hobbies Lodge Interior**: Timber wainscoting + cap rails, left-wall stone fireplace with glowing embers + stacked logs, woven geometric Nordic kilim rug, dual-monitor **EchoCrafted** DAW workstation + spectrum analyzer + studio monitors + boom microphone, illuminated **Writings of WazirV** bookcase with brass sconces, and carved oak desk with open manuscript & brass lamp.
- **08 Case Study Pavilion Interior**: Slate tile floor with glowing cobalt centerline guide strip, concrete pilasters, coffered ceiling track spotlight beam, gallery visitor bench, and 3 multi-tiered Museum Vitrine Plinths with brushed steel monitor stanchions (**Featured Systems**, **Case Study Archive**, **Design Preservation**).
