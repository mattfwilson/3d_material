# Feature Research

**Domain:** Browser-based 3D cloth/fabric material editor — v1.1 Fabric Realism milestone
**Researched:** 2026-03-22
**Confidence:** MEDIUM-HIGH overall. Physics parameters: MEDIUM (qualitative direction from Marvelous Designer + Blender docs; specific numeric tuning requires in-sim calibration). Shader capabilities: HIGH (Three.js docs confirmed). Wind technique: HIGH (well-documented in cloth sim literature). Numeric presets: LOW without empirical validation in the running sim.

---

## Milestone Scope

This document covers ONLY the four new feature areas for v1.1. Existing features (real-time 3D preview, sine-wave cloth physics, motion/geometry/visual/lighting controls, shareable URL) are already validated and are dependencies, not new work.

**New feature areas under research:**
1. Turbulent wind physics (noise-based, replacing deterministic sine waves)
2. Fabric-specific physics properties (stiffness, weight, damping per fabric type)
3. Named fabric presets (Silk / Denim / Canvas / Velvet)
4. Per-fabric shader realism (silk anisotropy, velvet sheen, denim/canvas weave)

---

## Feature Landscape

### Table Stakes (Users Expect These)

Features that, if missing, make the milestone feel incomplete or half-done.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Wind that looks non-mechanical | Sine waves are visually obvious as "fake" to motion designers; turbulence is the baseline for convincing cloth motion in any DCC tool | MEDIUM | Simplex/Perlin 3D noise sampled at `(x * scale, y * scale, time * speed)` applied as per-particle force in the existing CPU Verlet loop. Replaces the sine force generator; same integration path. |
| Silk feels physically different from Denim | Users expect preset-switching to produce instantly visible, physically different behavior — not just color changes | MEDIUM | Requires surfacing at least three Verlet parameters per preset: structural spring stiffness (ks), particle mass, and damping coefficient. These already exist as constants in the current sim; work is exposing and binding them to per-fabric defaults. |
| Velvet looks recognizably like velvet | MeshPhysicalMaterial sheen layer exists specifically for this. Motion designers will immediately know if it looks like plastic with a color change vs actual velvet nap. | LOW | Three.js `sheen`, `sheenRoughness`, `sheenColor` on MeshPhysicalMaterial. No custom shader. Uses Charlie BRDF (velvet retroreflective behavior at grazing angles). |
| Silk shows fabric-like elongated specular | Silk's fiber-direction highlight is its visual identity. Generic roughness alone reads as matte plastic. | LOW-MEDIUM | Three.js `anisotropy` (0–1) + `anisotropyRotation` on MeshPhysicalMaterial. Built-in, no custom shader. |
| Preset names are recognizable fabric words | "Preset A / Preset B" is disorienting. "Silk / Denim / Canvas / Velvet" immediately sets user expectations. | LOW | UI label only; no implementation complexity. Value is entirely in naming. |
| Wind controls remain exposed | Users who had sine-wave controls need equivalent turbulence controls. Removing all controls in favor of "auto" turbulence removes user agency. | LOW | Replace or extend existing motion controls panel. Minimum viable: turbulence intensity + wind speed. Existing wind direction control continues to work as a bias vector. |

### Differentiators (Competitive Advantage)

Features that go beyond the minimum, meaningfully advancing quality.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Layered wind (steady drift + turbulent gusts) | Single-layer noise produces uniform flutter. Layering low-frequency large-scale gusts + high-frequency rapid ripple produces cinematic "natural wind" behavior that DCC tools like Cinema 4D and Blender require field stacking to achieve | MEDIUM | Sum two independently timed simplex noise samples: one at low frequency/high amplitude (gust envelope), one at high frequency/low amplitude (ripple detail). Three controls: gust strength, ripple strength, gust speed. |
| Denim procedural weave normal | Without weave texture, denim reads as generic stiff matte cloth. The warp/weft grid is denim's visual signature. | HIGH | Two options: (a) baked normal map as data URI (no asset files, fast), (b) `onBeforeCompile` GLSL injection synthesizing warp/weft normals via `fract(uv * scale)` in fragment shader. Option (a) is more robust (no shader version fragility). Option (b) is fully procedural. Start with (a). |
| Canvas procedural weave normal | Same rationale as denim — coarser, rougher weave scale communicates "utilitarian/heavy." | HIGH | Same approach as denim; different UV repeat scale and roughness values. |
| Fabric gust direction as art direction | Wind coming from a specific angle reads as intentional (flag in a storm, banner in a breeze). The existing wind direction control provides the base; it needs to feed the turbulence offset vector, not just the constant force. | LOW | Wire existing wind direction angle into the noise offset vector so turbulence is directionally biased, not uniform. |
| Per-preset URL encoding (preset name + delta overrides) | Lets users share "Velvet in deep teal" as a short URL rather than encoding every raw physics float. | MEDIUM | URL schema stores `preset=velvet` plus only parameters that deviate from preset defaults. Extends existing URL persistence without breaking existing links. |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Custom GLSL injection for silk anisotropic shader via `onBeforeCompile` | Silk "should" have true KHR-spec fiber-direction anisotropic BRDF beyond the built-in property | `onBeforeCompile` patches Three.js shader chunks that change between releases; breaks silently on Three.js upgrades. Maintenance burden is disproportionate for the marginal visual gain at flag-viewing distances. | Use `MeshPhysicalMaterial.anisotropy` + `anisotropyRotation` — the built-in implementation uses the same KHR_materials_anisotropy spec. 90% of the visual result with zero fragility. |
| GPU-side Verlet integration (WebGPU compute shaders) | Correct "high-performance" solution for large cloth meshes | WebGPU browser support is still partial as of 2026. The CPU Verlet loop already performs adequately for flag/banner mesh sizes (50×50 to 100×100 particles). | Keep CPU Verlet. If perf becomes a bottleneck, profile first — the bottleneck is more likely to be noise function frequency than integration cost. |
| Velvet subsurface scattering | Velvet has a slight SSS quality in real life | MeshPhysicalMaterial's `thickness` + `transmission` is designed for glass/water, not fiber scattering. SSS adds significant per-pixel cost and requires transmission geometry setup. | `sheen: 1.0` + `sheenRoughness: 0.3–0.5` + matching `sheenColor` is exactly what Three.js sheen was designed for (Charlie distribution). This is the correct model for velvet, not SSS. |
| Tearing / cloth destruction | Visually dramatic | Out of scope per PROJECT.md; requires constraint-removal logic in the Verlet sim and complicates URL persistence. Irrelevant to flag/banner use case. | Omit entirely. |
| Wind visualization overlay (arrows showing force field) | Helps users understand turbulence direction | Adds a second render pass; scope creep for this milestone. | Convey wind behavior through fabric motion. Add a subtle wind direction indicator (arrow glyph) in UI if needed. |
| Exposing all physics sliders per preset | Power users will want to fine-tune | For v1.1, per-fabric physics are bundled into presets. Exposing 3+ sliders per fabric type multiplies UI surface area without validating that users want that control. | Ship presets with defaults. Add override sliders in v1.2 after validating demand. |

---

## Feature Dependencies

```
[Turbulent Wind Physics]
    └──replaces──> [Existing sine-wave force generator in Verlet loop]
    └──requires──> [Simplex/Perlin noise function — can use simplex-noise npm or inline JS implementation]
    └──existing dep──> [CPU Verlet simulation (validated, Phase 2)]

[Layered Wind — differentiator]
    └──extends──> [Turbulent Wind Physics]
    └──adds──> [Second noise sample at different frequency/amplitude]

[Fabric Presets]
    └──bundles──> [Fabric Physics Properties] (preset = physics config object)
    └──bundles──> [Per-Fabric Shader Config] (preset = material config object)
    └──enhances──> [URL Persistence] (preset name as compact token)
    └──existing dep──> [URL persistence (validated, Phase 4)]

[Fabric Physics Properties]
    └──existing dep──> [CPU Verlet simulation (validated, Phase 2)]
    └──exposes──> [stiffness ks, particle mass, damping coefficient — already exist as constants]

[Per-Fabric Shader Realism]
    └──silk──> [MeshPhysicalMaterial: anisotropy + anisotropyRotation]
    └──velvet──> [MeshPhysicalMaterial: sheen + sheenRoughness + sheenColor]
    └──denim──> [MeshPhysicalMaterial: high roughness + weave normal map or procedural]
    └──canvas──> [MeshPhysicalMaterial: max roughness + coarser weave normal]
    └──all require──> [MeshPhysicalMaterial (validated, Phase 3)]
```

### Dependency Notes

- **Fabric Presets require both physics and shader features simultaneously.** A preset that only changes physics without changing shading (or vice versa) will feel half-built. Both must land in the same phase.
- **Turbulent Wind is independent of Fabric Presets.** These are orthogonal systems (physics force generator vs. material appearance). Either can be implemented first, but both must land for the milestone to feel complete.
- **Verlet simulation already has the physics knobs as constants.** No new simulation architecture is needed — stiffness, mass, and damping exist. The work is (1) refactoring them from hardcoded constants to per-fabric config, (2) defining per-fabric default values, (3) binding to preset selection.
- **MeshPhysicalMaterial sheen and anisotropy are confirmed stable.** Three.js docs confirm both `sheen` (Charlie distribution) and `anisotropy` (KHR_materials_anisotropy spec) are current built-in features. No custom shader extensions needed for Silk or Velvet. (Confidence: MEDIUM — verified against Three.js docs; exact version cutoff for stable anisotropy not confirmed, verify against the runtime version in use.)

---

## MVP Definition for v1.1

### Launch With (v1.1 core — P1)

- [ ] Noise-based turbulent wind — 3D simplex noise force replacing sine wave; minimum controls: turbulence intensity, wind speed, existing wind direction continues to work
- [ ] Four named fabric presets: Silk, Denim, Canvas, Velvet — each with a distinct physics config and a distinct material config bundled as a single object
- [ ] Per-fabric physics — structural stiffness, particle mass, damping applied from preset config (not necessarily exposed individually in UI for v1.1)
- [ ] Per-fabric shader — Silk (anisotropy), Velvet (sheen), Denim (high roughness + optional weave normal), Canvas (max roughness)
- [ ] URL persistence updated to carry preset name as a compact token

### Add After Validation (v1.1.x — P2)

- [ ] Layered wind (gust + ripple) — if single-layer turbulence feels too uniform after user feedback
- [ ] Denim/Canvas weave normal map — if roughness alone is insufficient to distinguish from generic cloth
- [ ] Wind turbulence spatial scale control — if users want to tune between "fine flutter" and "large billowing"

### Future Consideration (v2+)

- [ ] Per-fabric physics override sliders — after validating that preset defaults meet most user needs
- [ ] Additional fabric types (Linen, Satin, Leather) — after preset paradigm is validated
- [ ] Custom shader editor — PROJECT.md explicitly defers this

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Noise-based turbulent wind | HIGH — visibly transforms realism | MEDIUM | P1 |
| Silk shader (anisotropy) | HIGH — sine-wave cloth with anisotropic specular is instantly convincing | LOW — built-in Three.js property | P1 |
| Velvet shader (sheen) | HIGH — sheen is velvet's defining visual | LOW — built-in Three.js property | P1 |
| Fabric presets (named, bundled physics + shader) | HIGH — core UX of milestone | LOW — config objects, no new rendering code | P1 |
| Fabric physics per preset (stiffness, mass, damping) | HIGH — stiff denim vs. flowing silk is the point | MEDIUM — refactoring existing constants | P1 |
| Denim weave normal (baked texture) | MEDIUM — adds tactile identity to otherwise plain matte | MEDIUM — asset or procedural | P2 |
| Canvas weave normal | MEDIUM — same rationale as denim | MEDIUM | P2 |
| Layered wind (gust + ripple) | MEDIUM — noticeably better than single layer | MEDIUM — two noise samples | P2 |
| Gust direction wired to turbulence offset | LOW-MEDIUM — existing direction control extended | LOW | P2 |
| Per-fabric override sliders in UI | LOW for v1.1 | MEDIUM | P3 |

---

## Competitor Feature Analysis

| Feature | Marvelous Designer | Blender Cloth Sim | Cinema 4D Cloth | Our Approach (v1.1) |
|---------|--------------------|-------------------|-----------------|---------------------|
| Wind turbulence | Wind + Turbulence force; Strength, Scale, Frequency exposed | Force field object, noise option | Stacked field objects: Wind + Turbulence + Drag | Single noise function; 2–3 controls; simpler but sufficient for flag use case |
| Fabric presets | Silk, Cotton, Denim, Wool, etc. with full physics | Named presets in Cloth Properties panel | Property bundles as presets | 4 named presets; physics + shader bundled per preset as config object |
| Per-fabric physics | Stretch, Shear, Bending (weft/warp), Damping, Density — all exposed | Mass, Stiffness, Damping, Bending stiffness | Full sim params | Structural stiffness, particle mass, damping — minimum distinguishing set for flag behavior |
| Velvet rendering | Not primary focus | Sheen BSDF node | Anisotropic shader | MeshPhysicalMaterial sheen (Charlie BRDF) — correct for velvet |
| Silk rendering | Unity HDRP equivalent; anisotropic fabric shader | Anisotropic BSDF | Anisotropic options | MeshPhysicalMaterial anisotropy — sufficient for flag-scale viewing |
| Denim texture | PBR texture maps (baked) | Normal map + procedural | Texture-based | Start with roughness + stiffness; weave normal as P2 |

---

## Implementation Notes

### Turbulent Wind Physics

Standard approach: sample 3D simplex noise at `(particle.x * noiseScale, particle.y * noiseScale, time * windSpeed)` per frame to get a per-particle force vector. This is documented in cloth simulation literature and is directly applicable to the existing CPU Verlet loop.

The existing `windDirection` angle control becomes a bias vector added to the noise output — steady directional drift plus turbulent variation. No changes to the Verlet integration step itself.

Key controls to surface:
- `turbulenceIntensity` — noise amplitude (force magnitude)
- `windSpeed` — rate of time progression through noise field (how fast gusts evolve)
- `windScale` — spatial frequency of noise field (large = billowing gusts; small = rapid flutter)

Confidence: HIGH — pattern used in academic cloth simulation (ResearchGate: Perlin noise garment wind field), Three.js cloth demos, and game engine wind implementations.

### Fabric Physics — Qualitative Direction for Preset Tuning

Numeric values require empirical calibration in the running simulation. The following is qualitative direction from cross-referencing Marvelous Designer and Blender documentation:

| Parameter | Silk | Denim | Canvas | Velvet |
|-----------|------|-------|--------|--------|
| Structural stiffness (ks) | LOW — loose, flowing | HIGH — rigid, minimal stretch | MEDIUM-HIGH — stiff but lighter | MEDIUM-LOW — soft pile, some give |
| Particle mass | LOW — light | HIGH — heavy | MEDIUM-HIGH — substantial weight | MEDIUM — moderate drape |
| Damping | MEDIUM-HIGH — settles fast, drapes smoothly | LOW-MEDIUM — holds creases, slow settle | LOW — retains shape, resists motion | HIGH — absorbs energy, muffled flutter |

Confidence: MEDIUM for direction. LOW for specific numbers. Calibrate against visual reference in-browser.

### Per-Fabric Shader Realism

**Silk:** `anisotropy: 0.7–1.0`, `anisotropyRotation: 0` (fiber direction along UV tangent), `roughness: 0.1–0.2`, `metalness: 0`. The Three.js anisotropy property uses KHR_materials_anisotropy — elongated GGX specular lobe aligned to fiber direction. No custom shader needed.

**Velvet:** `sheen: 1.0`, `sheenRoughness: 0.3–0.5`, `sheenColor` matching or slightly lighter/warmer than base color, `roughness: 0.8–1.0`. The Charlie sheen distribution (used internally by Three.js) produces the correct retroreflective behavior at grazing angles that defines velvet's visual character.

**Denim:** `roughness: 0.85–0.95`, `sheen: 0`, `anisotropy: 0`. Denim's identity is the warp/weft grid texture. Without a weave normal, it reads as generic stiff matte cloth. A small-scale (high UV repeat) normal map is the P2 addition that makes denim read as denim.

**Canvas:** `roughness: 0.95–1.0`, flat diffuse, coarser weave scale than denim if weave normal is added. Visual identity is "workwear utility" — maximum matte, no highlight, substantial mass.

Note: Three.js forum discussions from 2021 flagged sheen as unfinished at that time. Current Three.js documentation and the KHR_materials_sheen spec confirm it is now stable and glTF-compliant. Verify working values against the exact Three.js version in the project before finalizing. (Confidence: MEDIUM.)

---

## Sources

- [Three.js MeshPhysicalMaterial docs — sheen, anisotropy](https://threejs.org/docs/pages/MeshPhysicalMaterial.html)
- [Cloth Shading — Ashikhmin vs Charlie velvet BRDF (Narkowicz, 2018)](https://knarkowicz.wordpress.com/2018/01/04/cloth-shading/)
- [Garment movement simulation in random Perlin noise wind field (ResearchGate)](https://www.researchgate.net/publication/287591096_Garment_movement_simulation_in_random_wind_field_based_on_Perlin_noise_function)
- [Cloth Simulation with Three.js and Cannon.js — wind force field pattern (Codrops)](https://tympanus.net/codrops/2020/02/11/how-to-create-a-physics-based-3d-cloth-with-cannon-js-and-three-js/)
- [Marvelous Designer fabric physical properties: stiffness/bending/damping](https://support.marvelousdesigner.com/hc/en-us/articles/47358432358809-FABRIC-PHYSICAL-PROPERTIES-Adjust-Bending-Weft-Warp)
- [Cinema 4D wind + turbulence field parameters (Novedge)](https://novedge.com/blogs/design-news/cinema-4d-tip-field-driven-forces-wind-turbulence-gravity-for-art-directable-simulations)
- [Style3D fabric physics parameters — qualitative](https://www.style3d.com/blog/realistic-fabric-rendering-in-3d-the-science-of-drape-and-style3d-fabric-physics/)
- [KHR_materials_sheen glTF spec (Three.js compliance reference)](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_sheen/README.md)
- [Simple Cloth Simulation with Three.js and Compute Shaders (Feb 2026)](https://medium.com/@pablobandinopla/simple-cloth-simulation-with-three-js-and-compute-shaders-on-skeletal-animated-meshes-acb679a70d9f)
- [Principled Fabric Shader — silk anisotropic, velvet noisy anisotropic](https://whiterabbit-studio.com/article?art=19YL5Yn_Q2QNWjNuivFavsCFV0DcTtx5_mr7l6hoFl8s)
- [Three.js MeshPhysicalMaterial anisotropy property](https://threejs.org/docs/#api/materials/MeshPhysicalMaterial.anisotropy)
- [Unity HDRP Silk Shader — anisotropic fabric reference implementation](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@13.1/manual/silk-shader.html)
- Project context: `/Users/matt.wilson/Desktop/Plans/3d_material/.planning/PROJECT.md`

---
*Feature research for: 3D cloth/fabric material editor — v1.1 Fabric Realism milestone*
*Researched: 2026-03-22*
