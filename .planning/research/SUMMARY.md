# Project Research Summary

**Project:** 3D Material Editor — Cloth/Flag Simulation (v1.1 Fabric Realism Milestone)
**Domain:** Browser-based 3D cloth physics and material rendering tool
**Researched:** 2026-03-22
**Confidence:** HIGH (existing codebase read directly; all new libraries verified against official sources)

## Executive Summary

This is a v1.1 milestone on top of a fully-validated, working v1.0 codebase (Phases 1-4 complete). The existing stack — React 19, React Three Fiber 9.5, Three.js 0.183, Tailwind 4, Vite 8, CPU wave-displacement model, and base64url URL persistence — needs surgical extension, not rearchitecture. Two new npm packages are required: `simplex-noise` ^4.0.3 for turbulent wind physics and `three-custom-shader-material` ^6.4.0 as a conditional upgrade for velvet nap rendering if `MeshPhysicalMaterial.sheen` alone proves visually insufficient. Everything else — silk anisotropy, velvet sheen, denim roughness, fabric physics — is achievable through existing Three.js `MeshPhysicalMaterial` properties and config objects with no new dependencies.

The recommended build order is: turbulent wind first (zero new state, one formula swap, immediate visual win), then fabric preset state plus physics parameters, then per-fabric shader tuning, then URL codec v2. This ordering minimizes blast radius at each step — each phase is independently testable before the next adds complexity. The most important architectural decision is consolidating `weavePreset` (currently controls texture only) and the new `fabricPreset` (physics + shader) into a single unified concept with a URL codec version bump. Failing to do this creates two overlapping preset systems that confuse both users and developers.

The two highest-risk pitfalls are CPU budget from per-vertex noise evaluation (profile early on mid-range hardware — noise is 15-30x more expensive than the current `Math.sin`) and URL schema breakage (the existing version byte is written but silently discarded during decode — this must be fixed before any new parameters are added). Both are preventable with preparation and must be addressed at the start of their respective phases, not after.

---

## Key Findings

### Recommended Stack

The v1.0 stack is fully validated through implementation in Phases 1-4. V1.1 adds exactly two runtime dependencies. `simplex-noise` v4 is a 2KB ESM-native TypeScript library yielding ~73M 2D samples/sec — the correct choice over the Three.js bundled `SimplexNoise` addon (which is class-based, unseeded, lacks TypeScript types) and over `noisejs` (CommonJS-only, abandoned). `three-custom-shader-material` v6 wraps `MeshPhysicalMaterial` to accept GLSL fragment hooks without the fragility of `onBeforeCompile` regex-patching. It is only needed if the velvet nap effect cannot be achieved with the built-in `sheen` properties — treat it as a conditional upgrade applied only after validating the no-custom-shader path.

**Core technologies (new for v1.1):**
- `simplex-noise` ^4.0.3: turbulent wind force sampling — ESM-native, zero-dep, 2KB, TypeScript
- `three-custom-shader-material` ^6.4.0: conditional velvet GLSL — extends MeshPhysicalMaterial without replacing its PBR pipeline

**Core technologies (existing, validated):**
- Three.js ^0.183 / React Three Fiber ^9.5: 3D rendering and declarative scene graph
- Custom CPU wave-displacement model: per-vertex cloth displacement in `useFrame` — no physics engine overhead
- base64url binary codec (`urlCodec.ts`): all state persisted as a single `?s=` URL parameter
- React 19 / Vite 8 / TypeScript 5.9 / Tailwind 4: application framework

See `.planning/research/STACK.md` for full alternatives considered and installation details.

### Expected Features

The four new feature areas for v1.1 are orthogonal systems. Turbulent wind (noise replaces sine) and fabric presets (physics + shader bundled per type) are independent but both required for the milestone to feel complete. All table-stakes features use existing Three.js capabilities — no experimental APIs.

**Must have (table stakes — v1.1 P1):**
- Noise-based turbulent wind — simplex noise replaces sine wave; controls for turbulence intensity, wind speed, spatial scale
- Four named fabric presets: Silk, Denim, Canvas, Velvet — each with a distinct physics profile AND distinct shader profile, applied atomically
- Per-fabric physics — stiffness, weight, damping applied from preset config (existing wave-model constants promoted to configurable)
- Per-fabric shader — Silk (anisotropy), Velvet (sheen + sheenRoughness), Denim (high roughness), Canvas (max roughness)
- URL persistence updated to carry `fabricType` as a compact index field (v2 codec, backwards-compatible with v1 links)

**Should have (differentiators — v1.1 P2, after user validation):**
- Layered wind: two noise octaves (gust envelope + ripple detail) — if single-layer turbulence feels too uniform
- Denim/Canvas weave normal map — if roughness alone is insufficient to distinguish from generic cloth
- Wind turbulence spatial scale control — user control over gust size vs. flutter frequency

**Defer (v2+):**
- Per-fabric physics override sliders — validate that preset defaults meet user needs first
- Additional fabric types (Linen, Satin, Leather) — after preset paradigm is validated
- Custom shader editor — explicitly deferred in PROJECT.md

See `.planning/research/FEATURES.md` for full dependency tree, competitor analysis, and prioritization matrix.

### Architecture Approach

The architecture is eight targeted file changes to the existing six-component tree, plus two new pure-function modules. The flat `useState` model in `App.tsx` continues to work at 23 params (up from 19) — no state management library should be introduced. The critical structural decision is that fabric physics params must be passed as a grouped object prop rather than individually to avoid prop explosion and render cascade in the `ClothMesh` `useFrame` loop. Physics parameters read inside `useFrame` should be accessed via refs, not reactive props, per R3F performance docs.

**Modified components:**
1. `App.tsx` — 4 new state values; `handleFabricTypeChange` handler; URL encode dependency array
2. `ClothMesh.tsx` — wind formula swap (sine → noise); stiffness/weight/damping terms in loop; conditional material
3. `ControlPanel.tsx` — fabric preset picker buttons; stiffness/weight/damping sliders
4. `Scene.tsx` — props pass-through for new params
5. `useWeaveTexture.ts` — `fabricType` param; velvet noise-based normal map case
6. `urlCodec.ts` — v2 format (append 4 floats at positions 19-22); version-aware decoder with v1 fallback

**New pure modules:**
1. `src/physics/windNoise.ts` — two-octave simplex turbulence, pure function, no React coupling
2. `src/presets/fabricPresets.ts` — `FabricType` union type + `FABRIC_PRESETS` constant

See `.planning/research/ARCHITECTURE.md` for full data flow diagrams, anti-patterns, and scaling analysis.

### Critical Pitfalls

1. **Per-vertex noise blows the CPU physics budget** — Simplex noise is 15-30x more expensive than `Math.sin`. At 961 vertices at 60fps this is 54,000 calls/second — invisible on an M2 dev machine, painful on mid-range Intel laptops. Mitigation: evaluate noise at a coarser spatial grid and interpolate to fill mesh vertices; cap at one noise call per grid cell, not one per vertex.

2. **URL schema break from adding new floats** — The version byte in `urlCodec.ts` is currently read and discarded (`void _version`). Adding new floats without implementing version-aware decoding makes all existing v1 shared URLs decode garbage into physics parameters. Implement version branching before adding any new field; append at positions 19+ only, never reorder.

3. **Shader recompile stall on preset switch** — Enabling a texture map that was previously null forces Three.js to recompile the shader program, causing a 50-200ms frame freeze. Pre-create one `MeshPhysicalMaterial` instance per fabric type at app startup; assign by reference on switch, never mutate.

4. **Noise as a replacement jolts the simulation** — The current code writes vertex positions directly (`pos.setZ(i, wave)`). Replacing the sine with noise loses positional history and causes a visible snap. Add noise as an additive turbulence layer on top of the existing wave: `wave + crease + turbulence`.

5. **`weavePreset` / `fabricPreset` naming collision** — The existing `weavePreset` (texture-only) and the new fabric preset (physics + shader) overlap in scope. Consolidate into a single `fabricType` field before adding any new parameters; the old URL field becomes a fallback decode path only.

See `.planning/research/PITFALLS.md` for the full catalog including moderate pitfalls, UX pitfalls, and a phase-to-pitfall mapping table.

---

## Implications for Roadmap

The architecture research defines a four-phase build order with clean, independently-testable deliverables at each step.

### Phase 1: Turbulent Wind Physics

**Rationale:** Zero new state, zero URL changes, zero UI changes. The blast radius is one formula line in `ClothMesh.tsx`. Delivers the most visually impactful change immediately and validates the noise approach before any other system depends on it.

**Delivers:** Noise-based turbulent cloth motion that replaces the visibly mechanical sine-wave flutter. Users can control turbulence intensity and speed with existing slider infrastructure.

**Addresses:** Turbulent wind (P1 table stakes), wind controls preserved (P1 table stakes)

**Avoids:** Pitfall 1 (CPU budget — profile before adding octaves), Pitfall 2 (jolt from replacement — additive layer pattern), Pitfall 8 (teleportation at low speed — temporal smoothing)

**Research flag:** Standard pattern. Noise-based cloth wind is well-documented in cloth simulation literature, Codrops, and Three.js examples. No additional research phase needed.

---

### Phase 2: Fabric Preset State and Physics

**Rationale:** Physics parameters must exist in React state before the URL codec can encode them. Must precede Phase 3 because `fabricType` state is required by the shader/texture system. The `weavePreset` → `fabricType` consolidation must happen at the start of this phase — not at Phase 4 — because it is a state model decision, not a codec extension.

**Delivers:** Four named preset buttons (Silk/Denim/Canvas/Velvet) that each apply a complete physics profile. Stiffness, weight, and damping produce visibly different cloth behavior per fabric type by mapping to wave-model parameters — no physics engine changes required.

**Addresses:** Fabric presets (P1 table stakes), per-fabric physics (P1 table stakes)

**Avoids:** Pitfall 3 (URL schema break — consolidate `weavePreset` into `fabricType` before adding any fields), Pitfall 5 (prop drilling — group physics params into one object), Pitfall 10 (naming collision — replace `weavePreset`, not extend it), Pitfall 12 (stiffness instability — normalize sliders to validated 0-1 range)

**Research flag:** Standard patterns. The decision to map stiffness/weight/damping to wave-model parameters rather than introducing a Verlet constraint rewrite is resolved by research — do not revisit.

---

### Phase 3: Per-Fabric Shader Realism

**Rationale:** Depends on `fabricType` state from Phase 2. `MeshPhysicalMaterial` properties are the correct starting point — silk anisotropy and velvet sheen are built-in, not experimental. CSM (custom GLSL) is a conditional escalation for velvet nap only, placed last to minimize risk while prior phases are validated.

**Delivers:** Visually distinct fabric appearances at default settings: silk has a tight directional specular (anisotropy), velvet has a wide retroreflective sheen (Charlie BRDF), denim reads as stiff matte, canvas as maximum matte. Each fabric type is visually distinguishable by a first-time user.

**Addresses:** Per-fabric shader realism (P1 table stakes), fabric visual identity

**Avoids:** Pitfall 4 (shader recompile — pre-create all material instances before UI wiring), Pitfall 6 (silk sheen misconfigured — expose `sheenRoughness` per preset, not hardcoded), Pitfall 7 (velvet needs anisotropy in addition to sheen — verify r154+ compatibility), Pitfall 9 (DataTexture not disposed — confirm cleanup on rapid preset switching)

**Research flag:** MeshPhysicalMaterial path is high-confidence standard patterns. If CSM is needed for velvet, allow a 1-2 hour technical spike to validate the GLSL hook approach before committing — not a full research phase.

---

### Phase 4: URL Codec v2 and Backwards Compatibility

**Rationale:** Codec changes affect all shared URLs. Done last so all new parameters are stable in state before encoding. One clean v2 migration is preferable to incremental float appends per prior phase.

**Delivers:** Shareable URLs that encode the complete v1.1 state (fabricType + physics overrides). Existing v1 shared links load correctly with canvas preset defaults for new fields.

**Addresses:** URL persistence updated to carry preset (P1 table stakes)

**Avoids:** Pitfall 3 (URL schema break — implement version-aware decode before writing new fields), Pitfall 11 (noise seed not persisted — document in release notes that wind pattern is procedural and not URL-preserved)

**Research flag:** Standard pattern. The version-byte mechanism already exists; this is implementation, not research.

---

### Phase Ordering Rationale

- Wind turbulence first: no state, URL, or UI dependencies — maximum visual impact, minimum blast radius
- Fabric preset state second: physics params must exist in state before shader or URL phases can use them; consolidation of `weavePreset` is a state model decision that must precede all subsequent phases
- Shader realism third: depends on `fabricType` state; CSM risk is contained to the end where prior phases are validated
- URL codec last: all new params must be stable before a codec version migration — doing it once is cleaner than incremental changes per phase

### Research Flags

Phases with standard patterns (no research-phase needed):
- **Phase 1 (Wind):** Noise-based cloth wind is well-documented across academic literature, Codrops, and Three.js examples.
- **Phase 2 (Presets/Physics):** Config object pattern, flat state extension, wave-model parameter mapping are all established.
- **Phase 4 (URL Codec):** Version-byte migration is mechanical; the existing codec is fully understood from direct source read.

Phases that may benefit from a focused technical spike (not a full research-phase):
- **Phase 3, CSM sub-task:** If velvet sheen requires `three-custom-shader-material`, validate the GLSL hook approach in isolation before integrating. 1-2 hours, not a day.
- **Phase 1, performance validation:** Profile noise evaluation on a mid-range Windows laptop before shipping. If the physics loop exceeds 2ms, apply the spatial grid + interpolation mitigation before adding octaves.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All packages verified against official repos and project package.json. Peer dep compatibility confirmed. `three-custom-shader-material` v6 confirmed against project's Three.js ^0.183. |
| Features | MEDIUM-HIGH | Shader capabilities HIGH (Three.js docs confirmed). Physics direction MEDIUM — qualitative correctness is high, but specific numeric preset values require empirical calibration in the running simulation. Treat all numbers in `FABRIC_PRESETS` as first-pass estimates. |
| Architecture | HIGH | Existing codebase read directly. All component integration points confirmed. Data flow patterns verified against R3F official pitfalls docs. |
| Pitfalls | HIGH | 10 of 12 pitfalls confirmed directly against codebase reads or official Three.js GitHub issues. 2 pitfalls (noise teleportation, stiffness instability) are MEDIUM — known patterns, not yet codebase-confirmed because the feature is not yet built. |

**Overall confidence:** HIGH

### Gaps to Address

- **Fabric physics numeric values require empirical calibration:** Research provides qualitative direction (silk = low stiffness, denim = high stiffness) but specific numbers for wave-model parameters require iteration in the running simulation. Treat all numeric preset values as first-pass estimates requiring visual review. LOW confidence for specific numbers.

- **Velvet anisotropy requires version check:** Three.js `anisotropy` on `MeshPhysicalMaterial` was added in r154. The project uses ^0.183 (well above that threshold) but confirm the property is wired correctly in the existing `ClothMesh.tsx` before relying on it. Verify at the start of Phase 3.

- **CSM necessity unknown until visual review:** Whether `three-custom-shader-material` is needed for velvet nap depends on how built-in `sheen` values look in the actual HDRI lighting environment. Do not install CSM speculatively — validate the no-custom-shader path first.

- **CPU noise performance on non-dev hardware:** Simplex noise per-vertex cost is theoretically within budget (~0.1ms/frame at 961 vertices) but must be confirmed with `performance.now()` on a mid-range Windows laptop before finalizing the implementation. Profile in Phase 1 before adding octaves.

---

## Sources

### Primary (HIGH confidence)
- `src/components/ClothMesh.tsx`, `src/App.tsx`, `src/utils/urlCodec.ts`, `src/components/Scene.tsx`, `src/hooks/useWeaveTexture.ts` — direct codebase reads; all integration specifics derived from these
- https://github.com/jwagner/simplex-noise.js — v4.0.3 API, TypeScript declarations, performance benchmarks
- https://raw.githubusercontent.com/FarazzShaikh/THREE-CustomShaderMaterial/master/package/package.json — v6.4.0 peer deps confirmed against project's three ^0.183
- https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial — sheen, sheenRoughness, anisotropy, anisotropyRotation confirmed stable
- https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_sheen/README.md — sheen spec compliance
- https://r3f.docs.pmnd.rs/advanced/pitfalls — R3F performance patterns, ref-in-useFrame pattern
- Three.js GitHub issues #11341, #1782 — shader recompile stall on texture map toggle confirmed

### Secondary (MEDIUM confidence)
- https://knarkowicz.wordpress.com/2018/01/04/cloth-shading/ — Charlie distribution for velvet BRDF
- https://tympanus.net/codrops/2020/02/11/how-to-create-a-physics-based-3d-cloth-with-cannon-js-and-three-js/ — noise3D wind pattern in cloth simulation
- https://support.marvelousdesigner.com/hc/en-us/articles/47358432358809 — fabric physical properties (qualitative direction for preset tuning)
- https://www.researchgate.net/publication/287591096 — garment wind field simulation via Perlin noise

### Tertiary (LOW confidence — requires empirical validation)
- Numeric preset values for stiffness/weight/damping — inferred from Blender/Marvelous Designer qualitative descriptions; must be calibrated in-browser against visual reference
- Specific shader value starting points (silk anisotropy 0.7-1.0, velvet sheenRoughness 0.3-0.5) — derived from Three.js docs and reference implementations; treat as starting points for tuning, not final values

---
*Research completed: 2026-03-22*
*Ready for roadmap: yes*
