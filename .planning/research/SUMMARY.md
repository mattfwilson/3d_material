# Project Research Summary

**Project:** 3D Material Editor — Cloth/Flag Simulation
**Domain:** Browser-based GPU cloth simulation editor — v1.2 Multi-Directional Wind milestone
**Researched:** 2026-03-22
**Confidence:** HIGH

## Executive Summary

This is a browser-based GPU-accelerated cloth/flag simulation editor targeting motion designers. The existing system (Phases 1–5) is fully implemented and validated: React 19 + React Three Fiber + Three.js r0.183, GPU vertex shader displacement via `onBeforeCompile` patching `MeshPhysicalMaterial`, 4-octave fBM turbulence, CPU Verlet-style per-frame uniform writes via `shaderUniformsRef`, and binary URL state serialization. The v1.2 milestone adds multi-directional wind — 1–4 simultaneous wind sources with organic direction drift, angular spread, named presets (Calm Breeze, Crosswind, Storm), and URL codec v2.

The recommended approach for v1.2 requires no new runtime dependencies. The GLSL uniform migration (single `uWindDir vec2` → `uWindDirs[4]` array) is the highest-risk structural change because it modifies shader strings that are frozen inside an empty-deps `useMemo`. This migration must be designed completely upfront and landed in one atomic commit — there is no safe incremental path. After that structural gate is cleared, the remaining work (CPU Lissajous drift computation, preset config objects, URL codec version bump) is straightforward additive change following already-proven patterns.

The primary risks are: (1) the GLSL array declaration must use a compile-time literal `4`, not a variable; (2) the `urlCodec.ts` version byte is currently discarded and must be honored before any new fields are added; and (3) preset click handlers must write refs directly to avoid one-frame stale uniform reads in `useFrame`. All three are avoidable with the mitigation strategies documented in PITFALLS.md. Overall confidence in the research findings is HIGH — all core patterns were verified against the live codebase and official Three.js/WebGL2 documentation.

---

## Key Findings

### Recommended Stack

The v1.0 stack (React 19, R3F ^9.5, Three.js ^0.183.2, Tailwind 4, Vite 8, TypeScript 5.9) is fully validated through Phase 5 implementation. No new runtime dependencies are needed for v1.2. Multi-directional wind is implemented entirely via GLSL uniform arrays, CPU `useFrame` arithmetic, and a URL codec version bump — the project's existing three packages cover everything.

**Core technologies for v1.2 (no new installs):**
- Three.js ^0.183.2 (WebGL2/GLSL 300 es) — required for dynamic loop `break` on uniform comparison in GLSL; project already satisfies this
- `onBeforeCompile` + `shaderUniformsRef` pattern — frozen at material creation, per-frame mutations via ref; the established GPU update path, unchanged for v1.2
- CPU Lissajous phase offset drift — `angle = baseAngle + spread * t + drift * Math.sin(elapsedTime * shiftSpeed + i * 1.618)` per source; pure arithmetic, no library needed
- `urlCodec.ts` binary Float32Array — version byte + N x float32; extend to fields 19–22, bump version byte to `2`

**Critical version constraint:** WebGL2 (Three.js default since r118) is required for the GLSL `for` loop with `break` on a uniform integer comparison. The project's `^0.183.2` satisfies this with margin.

See `.planning/research/STACK.md` for the full patterns reference and alternatives considered.

### Expected Features

**Must have (table stakes — v1.2 P1):**
- Wind direction drift — slow sine/noise-driven angle evolution per source in CPU `useFrame`; removes the "set-and-forget" static angle tell
- Multiple wind sources (1–4) — `uWindDirs[4]` uniform array + GLSL weighted summation loop producing visible interference cells
- Angular spread control — CPU-side auto-distribution of N sources around base angle; one spread slider drives the geometry
- Source count control — `uniform int uWindCount` gates the GLSL loop; fixed-size array of 4 avoids any shader recompile
- Phase offset per source — golden ratio phase offset (`1.618`) baked into the displacement loop; zero cost, high organic payoff
- Named presets (Calm Breeze, Crosswind, Storm) — TypeScript config objects each writing all wind params atomically
- URL encoding — 4 new float fields at indices 19–22 in `urlCodec.ts` v2 with version-gated fallback decode

**Should have (differentiators — v1.2 P2):**
- Per-source amplitude envelope — CPU-side `float[4]` uniform modulated by slow noise per source so sources wax/wane independently; highest organic feel payoff
- Small per-source random offset in spread distribution — 30% random perturbation of spread per source breaks the mechanical symmetry of evenly-spaced sources
- Asymmetric drift rates — multiply each source's `shiftSpeed` by an irrational constant (1.0, 1.17, 0.83, 1.31) to prevent synchronized gusting

**Defer to v2+:**
- Per-source individual UI sliders — validate that spread abstraction is insufficient before adding 12 new controls
- Wind visualization arrows — requires a second render pass; preset names carry semantic meaning instead
- Mesh rotation to face wind — geometry architecture change that separates pole from cloth transform; out of scope for this milestone

**Anti-features confirmed by research:**
- GPU-side direction drift (angle evolved in GLSL) — makes current angle opaque to React state and URL codec; CPU drift is the correct approach
- `material.needsUpdate = true` to change uniform structure mid-session — causes a visible shader recompile stall; fixed-size arrays with `uWindCount` are the solution
- Physics engines (cannon-es, rapier) — incompatible with the GPU vertex shader displacement model

See `.planning/research/FEATURES.md` for the full dependency tree, interference pattern analysis, and competitor feature comparison.

### Architecture Approach

v1.2 modifies four existing files and adds one new pure module. The data flow is unchanged: App.tsx owns state, props flow through Scene.tsx to ClothMesh.tsx, `useFrame` writes uniforms via `shaderUniformsRef`. The structural change is confined to the two GLSL string constants in `ClothMesh.tsx` and the `onBeforeCompile` initialization block. All direction angle computation happens CPU-side in `useFrame`.

**Major components:**
1. `ClothMesh.tsx` (MODIFIED) — GLSL string migration (`uWindDir` → `uWindDirs[4]`), displacement loop, per-source drift angle computation in `useFrame`
2. `App.tsx` (MODIFIED) — 4 new `useState` fields (`windSourceCount`, `directionSpread`, `shiftSpeed`, `driftAmplitude`, `windPreset`); `handleWindPresetChange` writes refs AND state atomically to avoid stale uniform reads
3. `ControlPanel.tsx` (MODIFIED) — Wind section extension: source count selector, spread slider, shift speed slider, preset buttons
4. `urlCodec.ts` (MODIFIED) — version 2 encoder/decoder; version-gated decode with non-zero defaults for v1 payloads (`numSources: 1`, `driftSpeed: 0`, `spread: 0`)
5. `src/presets/windPresets.ts` (NEW) — `WindPreset` type + `WIND_PRESETS` constant (calm/crosswind/storm); no React coupling

**Key constraint to preserve:** `useMemo(() => material, [])` with empty deps is non-negotiable. All new GLSL declarations (`uWindDirs[4]`, `uWindWeights[4]`, `uWindCount`, `uDirDrift`, `uShiftSpeed`) must be present in the original `CLOTH_UNIFORMS_GLSL` string from the first commit. There is no incremental path.

See `.planning/research/ARCHITECTURE.md` for the full system diagram, exact GLSL diff, and `useFrame` code shape.

### Critical Pitfalls

1. **GLSL array size must be a compile-time literal** — declare `uniform vec2 uWindDirs[4]` with literal `4`, never a variable. Use `uniform int uWindCount` to gate loop iterations. Failure mode: silent shader compile error or wrong uniform type. (PITFALLS.md Pitfall 1)

2. **All new uniform declarations must land in one atomic migration** — `CLOTH_UNIFORMS_GLSL` is frozen at material creation inside the empty-deps `useMemo`. Adding uniforms incrementally without recreating the material means the old shader program silently ignores them. Design the complete declaration set before touching any GLSL string. (PITFALLS.md Pitfall 2)

3. **URL codec version byte must be honored before adding any new field** — the current decoder does `void _version`. Adding fields 19–22 without version branching causes v1 URLs to decode `numSources = 0` (visually broken — cloth disappears). Implement version branching first: v1 payload → `numSources: 1`, `driftSpeed: 0`, `spread: 0`. (PITFALLS.md Pitfall 5)

4. **Preset click handler must write refs directly, not just call setState** — when a preset fires 5 simultaneous setState calls, R3F's `useFrame` can read stale refs for one frame before effects run. Pattern: `handlePresetApply` writes all refs immediately then calls all state setters. (PITFALLS.md Pitfall 4)

5. **Displacement amplitude must be normalized by source count** — summing N sources at full amplitude produces N× total displacement. Each source contributes `uAmplitude * uWindWeights[i]` where weights sum to 1.0 (or divide total by `float(uWindCount)`). Without this, adding sources makes the cloth look broken rather than more complex. (PITFALLS.md Pitfall 6)

6. **Direction drift aliasing at 0°/360° boundary** — if drift is accumulated on a raw degree scalar, angle wrap causes a visible cloth snap. Compute drift as `cos`/`sin` vectors directly; never recover an angle via `atan2` in the shader. (PITFALLS.md Pitfall 3)

---

## Implications for Roadmap

The dependency graph in FEATURES.md and the explicit build order in ARCHITECTURE.md together define a clear four-phase structure. Each phase has a single gate requirement and is independently testable.

### Phase 1: GLSL and Uniform Migration

**Rationale:** Everything else in v1.2 depends on the GLSL array uniform being in place. This is the structural gate. It must be done completely and atomically — design the full declaration set, implement it, verify single-source behavior is preserved.

**Delivers:** `uWindDirs[4]` + `uWindWeights[4]` + `uWindCount` + `uDirDrift` + `uShiftSpeed` declared and initialized in `CLOTH_UNIFORMS_GLSL`; displacement loop converted from single `windProj` to weighted summation; existing single-source cloth behavior is visually unchanged at `count=1`.

**Addresses:** Multi-source infrastructure (table stakes prerequisite)

**Avoids:** Pitfalls 1 and 2 — compile-time literal array size, atomic GLSL migration

**Research flag:** Standard pattern. Three.js uniform array declaration is HIGH confidence from official docs and live codebase read. No additional research needed.

---

### Phase 2: CPU Drift and Multi-Source useFrame Logic

**Rationale:** With the GLSL in place, CPU-side angle computation is pure TypeScript arithmetic with no structural risk. Direction drift on a single source can be validated visually before wiring multi-source spread.

**Delivers:** Per-source Lissajous drift computation in `useFrame`; new props (`windSourceCount`, `directionSpread`, `shiftSpeed`, `driftAmplitude`) threaded App → Scene → ClothMesh; sliders wired in ControlPanel. Visible interference cells when count > 1.

**Uses:** Lissajous phase offset pattern (1.618 golden ratio per-source phase offset, `i * spread / (count - 1) - 0.5` spread distribution)

**Avoids:** Pitfalls 3 and 8 — drift aliasing via `cos`/`sin` vector approach; per-source independent drift rates prevent synchronized gusting

**Research flag:** Standard pattern. The exact Lissajous formula is this project's design decision (confirmed MEDIUM confidence) — budget a short visual tuning step, not additional research.

---

### Phase 3: Named Wind Presets

**Rationale:** Presets are pure config objects with no GLSL dependency beyond the sliders from Phase 2. They are the motion designer entry point and gate the feature feeling complete. Named presets must be present for the milestone to feel professional.

**Delivers:** `src/presets/windPresets.ts` module with `WIND_PRESETS` constant; Calm Breeze, Crosswind, Storm preset buttons in ControlPanel; `handleWindPresetChange` in App with the atomic ref+state write pattern.

**Avoids:** Pitfall 4 (stale refs on preset apply), Pitfall 10 (no setState inside useFrame on tween)

**Research flag:** Standard pattern. Identical to v1.1 fabric preset implementation. Preset numeric values (shiftSpeed, driftAmplitude, spreadDegrees) are LOW confidence and require visual calibration against the running simulation — budget tuning time, not research time.

---

### Phase 4: URL Codec v2

**Rationale:** URL persistence is the product's sharing mechanism. Codec changes are always last so all new parameters are stable before encoding. The version byte branching must be fully correct before any URL with new fields is shipped.

**Delivers:** `urlCodec.ts` version 2 with fields 19–22 (`windSourceCount`, `windSpread`, `windShiftSpeed`, `windPreset`); v1 fallback decode with non-zero defaults; round-trip tests for all three wind preset names.

**Avoids:** Pitfall 5 (version byte branching), Pitfall 11 (preset enum index ordering — use fixed lookup array, never reorder)

**Research flag:** Standard pattern. The version-byte mechanism already exists; extension approach confirmed by direct file read.

---

### Phase Ordering Rationale

- Phase 1 is the structural gate: Phases 2, 3, and 4 are all blocked on the GLSL migration being complete and tested
- Phase 2 is the engine that brings the feature to life visually; all slider-observable behavior lands here
- Phase 3 is a pure content/UX layer with no GLSL dependency — could overlap with late Phase 2 work if needed, but preset values need Phase 2 sliders to tune against
- Phase 4 is always last for codec changes: all new params must be stable before a codec version migration; doing it once is cleaner than incremental appends

### Research Flags

Phases with standard patterns (no additional research-phase needed):
- **Phase 1:** THREE.js uniform array pattern is HIGH confidence from official docs and live codebase read
- **Phase 2:** CPU angle drift math is established procedural animation technique; live codebase integration points are confirmed
- **Phase 3:** Config object preset pattern is identical to v1.1 fabric preset implementation — fully proven
- **Phase 4:** `urlCodec.ts` extension pattern is HIGH confidence from direct file read

Phases needing a tuning step (not research, just visual calibration):
- **Phase 2, drift formula:** The specific Lissajous constants and drift amplitude defaults require visual review in the running simulation. Not a research gap — a tuning gap.
- **Phase 3, preset parameter values:** All numeric values in the ARCHITECTURE.md Decision 4 table are suggested starting points (LOW confidence). Plan a dedicated tuning pass before marking Phase 3 complete.
- **Phase 1, flat shading faceting check (Pitfall 9):** After multi-source displacement is live, visually inspect for faceting at 3+ sources. If visible, increase mesh resolution from 30×30 to 50×60 — a single constant change.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All patterns verified against live codebase (ClothMesh.tsx, urlCodec.ts) and Three.js official uniform docs; no new dependencies required |
| Features | MEDIUM-HIGH | Core feature design (array uniform, interference superposition) HIGH from GPU Gems + official docs; preset parameter numeric values LOW — require empirical tuning in-simulation |
| Architecture | HIGH | Build order and component boundaries derived directly from live code reads; exact GLSL diff and useFrame code shape documented |
| Pitfalls | HIGH | All critical pitfalls sourced from direct analysis of the actual failure modes in the existing codebase; not theoretical |

**Overall confidence:** HIGH

### Gaps to Address

- **Preset parameter calibration (LOW confidence):** The numeric values for Calm Breeze, Crosswind, Storm (shiftSpeed, driftAmplitude, spreadDegrees) are research-suggested starting points from ARCHITECTURE.md Decision 4. Treat them as first-pass estimates; plan a visual tuning pass within Phase 3.

- **Flat shading faceting at multi-source interference:** Pitfall 9 flags that 3+ sources may produce visible polygon-scale faceting at the current 30×30 mesh resolution. This is a post-implementation visual check, not a blocker. The fix (single mesh resolution constant) takes minutes once the problem is observed.

- **Amplitude envelope per source (P2 feature):** Deferred from v1.2 core. If multi-source still feels like "noisier single direction" after launch, this is the next lever — CPU-side `float[4]` amplitude uniform driven by per-source slow noise. ARCHITECTURE.md documents the implementation shape.

---

## Sources

### Primary (HIGH confidence)
- Project `src/components/ClothMesh.tsx` — direct read confirming GLSL constants, uniform names, `shaderUniformsRef` pattern, `useFrame` mutation approach
- Project `src/utils/urlCodec.ts` — direct read confirming binary float32 append/version-bump extension pattern
- Project `package.json` — confirmed Three.js ^0.183.2, no physics engine dependency
- https://threejs.org/manual/en/uniform-types.html — `uniform vec2 arr[4]` uses `{ value: [new Vector2(), ...] }`, mutation by `.set()` element
- https://discourse.threejs.org/t/passing-in-array-of-vectors-as-a-uniform/14007 — array-of-Vector2 pattern and `.value` wrapper requirement confirmed
- https://webgl2fundamentals.org/webgl/lessons/webgl2-whats-new.html — WebGL2 dynamic uniform array indexing and loop `break` on uniform confirmed
- https://www.khronos.org/opengl/wiki/Uniform_(GLSL) — uniform array sizing rules, compile-time constant requirement

### Secondary (MEDIUM confidence)
- https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis — Crysis additive wind summation pattern (2007; additive superposition math is foundational)
- https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-6-gpu-generated-procedural-wind-animations-trees — GPU-generated procedural wind superposition
- https://catlikecoding.com/unity/tutorials/flow/waves/ — Gerstner wave superposition, direction parameters, organic interference
- https://jessekaukonen.net/blog_interference.html — wave interference visual behavior in GLSL

### Tertiary (LOW confidence — requires empirical validation)
- Forum discussions (Unity, GameDev.tv, WickedEngine) — used only for confirming perceptual design goals of organic vs. computed wind feel; not implementation details
- Preset numeric values (shiftSpeed, driftAmplitude, spreadDegrees per preset) — inferred from literature and simulation patterns; must be calibrated visually in the browser

---
*Research completed: 2026-03-22*
*Ready for roadmap: yes*
