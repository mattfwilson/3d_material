# Feature Research

**Domain:** Browser-based 3D cloth/fabric material editor — v1.2 Multi-Directional Wind milestone
**Researched:** 2026-03-22
**Confidence:** MEDIUM-HIGH overall. Multi-source wind superposition: HIGH (well-established in game/simulation literature — NVIDIA GPU Gems, Gerstner wave literature, Catlike Coding tutorials all confirm same pattern). Direction drift technique: MEDIUM (core approach confirmed; optimal noise-to-angle conversion requires in-sim tuning). Preset parameter values: LOW without empirical calibration in running simulation.

---

## Milestone Scope

This document covers ONLY the new feature areas for v1.2. The existing system — GPU vertex shader displacement via `onBeforeCompile`, single `uWindDir` vec2 uniform, 4-octave fBM turbulence, sine-wave base displacement — is validated and is a dependency, not new work.

**New feature areas under research:**
1. Wind direction that drifts organically over time (vs. static angle)
2. Multiple simultaneous wind sources (1–4) creating interference patterns
3. User controls: direction spread, shift speed, source count
4. Named presets: Calm Breeze, Crosswind, Storm
5. URL encoding of new wind parameters

---

## What Makes Cloth Feel Buffeted from Multiple Directions (Not Just One Messy Direction)

This is the central design question for v1.2. The answer from simulation literature and shader dev communities is consistent:

**Single source, even with heavy turbulence**: displacement always propagates along one dominant axis. The cloth wrinkles parallel to each other. The cloth bulges toward one side. Phase of the wave is coherent from left edge to right edge.

**Multiple sources at different angles**: each source creates wave fronts propagating at its own angle. Where fronts intersect, the surface shows additive constructive peaks (cloth "pops" outward suddenly) and destructive cancellation zones (cloth goes briefly flat). These interference cells are the visible signature of competing forces — they are spatially irregular, temporally unpredictable, and directionally incoherent. The cloth cannot settle into any repeating pattern because the pattern is the sum of several independent periodicities.

The perceptual difference: **single source = cloth moving with the wind; multiple sources = cloth fighting the wind.**

---

## Feature Landscape

### Table Stakes (Users Expect These)

Features that, if missing, make the milestone feel incomplete or unprofessional to a motion designer audience.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Wind direction that changes over time | Static wind direction is the primary thing that makes cloth simulation feel "set-and-forget" — motion designers immediately notice the angle never varies | MEDIUM | Approach: sample a slow-evolving 1D noise value at `(uTime * shiftSpeed)` to produce a smoothly wandering angle offset. Add this offset to the base wind direction before converting to `uWindDir` vec2. GPU-side: one additional `snoise` call, one `atan2`-equivalent rotation. CPU-side: can be computed per-frame in `useFrame` and written to existing `uWindDir` uniform — no new uniform type needed. |
| Multiple wind sources that visibly interfere | Two sources at 0° and 90° should produce visible crossing ripples and collision zones — not just "noisier cloth" | MEDIUM | Approach: replace single `uWindDir` with an array of 1–4 vec2 uniforms, or compute N displaced projections in the vertex shader and sum them. Displacement becomes `sum_i( sin(dot(pos.xy, windDir_i) * frequency_i + t * flutterSpeed_i) * amplitude_i / N )`. Division by N keeps total amplitude in range. This is directly analogous to Gerstner wave superposition (Catlike Coding confirmed). |
| Source count control (1–4) | Users need to understand they're adding sources, not just changing a "more wind" slider. Counts 1–4 cover calm to chaotic. | LOW | Uniform: `uWindCount int`. In GLSL, loop from 0 to `uWindCount` (GLSL requires constant loop bounds — use `for (int i=0; i<4; i++) { if (i >= uWindCount) break; ... }`). All 4 source uniforms are always declared; only the active ones contribute. |
| Named presets (Calm Breeze, Crosswind, Storm) | Motion designers work by reference feel, not parameter values. Named presets are the entry point; sliders are for dialing in from there. | LOW | Config objects: one per preset name. Each defines `sourceCount`, `spreadDegrees`, `shiftSpeed`, `windSpeed`, `turbulenceIntensity`, `amplitude`. Selecting a preset writes all fields simultaneously. UI flip to `custom` on any slider change. Pattern identical to fabric presets design in v1.1 FEATURES.md. |
| URL encoding of new parameters | Shareable URL is the product's persistence model. New wind params must round-trip through URL. | LOW | Extends existing `urlCodec.ts`. New fields: `windSourceCount`, `windSpread`, `windShiftSpeed`. Preset name token: `windPreset`. Follows the same compact-token + delta pattern established for fabric presets. Existing `windDirection`, `windSpeed`, `turbulenceIntensity` continue to encode unchanged. |

### Differentiators (Competitive Advantage)

Features that advance quality meaningfully beyond the minimum.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Phase-offset noise per source | Each wind source drifts independently in time — they don't gust and lull in unison. Without this, multiple sources still feel like a single source just louder. | LOW | Per-source seed: pass `uSeed` as an array `float uWindSeed[4]` (already exists for single source in the current shader). In the displacement loop, offset each source's noise coordinate by its seed. One float per source added to existing uniform block. |
| Angular spread auto-computed from user slider | The user controls one "spread" slider (e.g. 0–180°), and the N sources are distributed evenly within that arc centered on the base direction. Deterministic, reproducible, URL-encodable. | LOW | CPU-side only: in `useFrame`, compute per-source angles as `baseAngle + spread * (i / (N-1) - 0.5)` for N sources. Convert each to a vec2 and write to the `uWindDir[i]` array. No new GLSL needed beyond the multi-source loop. |
| Amplitude modulation per source via slow noise | Give each source a slowly-evolving amplitude envelope so sources wax and wane independently — cloth goes quiet from one direction, loud from another, then switches. Produces the "gusts from changing directions" feel without any new controls. | MEDIUM | One low-frequency `snoise` call per source, time-offset by source seed, output remapped to `[0.5, 1.5]` and multiplied into that source's amplitude. Adds 4 noise evaluations per vertex. Profile for perf — at 100×100 mesh this is 40,000 extra noise calls per frame. May need to run at half-res and interpolate, or do amplitude envelope on CPU and pass as a uniform float[4]. |
| "Crosswind" interference visualization clarity | At exactly 2 sources at 90°, the interference cells form a visible grid of crossing ripples — the most dramatic and readable multi-source state. The Crosswind preset should target this configuration specifically. | LOW | Preset definition only: `sourceCount: 2, spreadDegrees: 90, shiftSpeed: 0.05`. No new code — this is parameter selection. |
| Shift speed control | Controls how fast the slow-noise drift moves through angle space. Very slow = barely perceptible drift over seconds. Fast = continuous rotation. Motion designers need this to distinguish a gentle meandering breeze from a spiraling gust. | LOW | Exposed slider: `windShiftSpeed` uniform. Multiplied into the time argument of the noise-angle computation. Already architecturally present as a float in the drift calculation. |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Cloth rotation to face wind | "The flag should turn to face the wind as direction changes" — intuitive request from anyone who's watched a real flag | This confuses displacement wave direction with object orientation. The existing system displaces the cloth surface in-place; rotating the mesh requires separating the pole/anchor logic from the mesh transform, which is a geometry architecture change, not a shader change. Out of scope. | The drift in wave propagation direction within the existing shader is visually convincing without rotating the mesh. Real flags don't snap to face wind — they undulate. |
| Per-source individual sliders in UI | Power users will want to tune each of the 4 sources independently — direction, amplitude, frequency | Explodes UI surface area (4 sources × 3 sliders = 12 new controls) without validating demand. Clutters the "no-code" design principle. | Expose the spread slider (controls relative angular distribution) and let the preset system handle archetypal configurations. Per-source overrides are v2. |
| Physics-accurate Navier-Stokes wind field | "Real wind is a fluid simulation" — technically accurate | WebGL vertex shaders cannot run iterative pressure-solve algorithms. Full fluid simulation in the browser at flag mesh resolution would drop below 60fps immediately. | Superposed noise + sine wave displacement is perceptually indistinguishable from fluid simulation for flag/banner viewing distances. Industry standard for real-time. |
| Wind visualization arrows | "Show me where the wind is coming from" as a UI overlay | Requires a second render pass or canvas overlay. Scope creep for this milestone. The motion designer audience judges by the cloth motion, not by debug arrows. | Preset names carry the semantic meaning (Crosswind, Storm). A small static direction glyph in the UI panel is sufficient if needed — no second render pass. |
| GPU-side direction drift (varying uniform in GLSL) | Compute the angle drift entirely on the GPU without CPU involvement | GLSL `uTime` is available, but the drift formula requires a `snoise` or `sin` call whose output modifies what is effectively a control parameter. Doing this on GPU means the angle value is no longer readable by the URL codec or the React state — the UI no longer knows what the current wind direction is. | Compute drift on CPU in `useFrame`, write the result to the `uWindDir` uniform as usual. The React state holds the base angle + shift speed; the computed current angle is ephemeral (not URL-encoded, which is correct — the drift is a behavior, not a state). |
| Wind turbulence spatial variation (non-uniform force field) | "Wind should be stronger in some areas and weaker in others across the cloth" | The existing fBM already creates spatial variation in the displacement. Adding a separate spatial strength envelope is redundant and adds noise calls that may harm performance at higher mesh resolutions. | The existing 4-octave fBM handles spatial variation. Amplitude envelope per source (differentiator above) adds the cross-source temporal variation. |

---

## How Direction Drift Should Work (Organic vs. Calculated)

The specific question: **what makes a drifting wind direction feel organic rather than computed?**

Findings from NVIDIA GPU Gems 3, interference pattern literature (jessekaukonen.net), and game dev discussions converge on three properties:

1. **Asymmetric timing.** If all sources drift at the same rate, the multi-source pattern just rotates in sync — it reads as one calculated thing. Each source must drift at a slightly different rate, achieved by multiplying `shiftSpeed` by a per-source constant (e.g. 1.0, 1.17, 0.83, 1.31) baked into the shader. The user controls the overall speed; the ratios are fixed irrational-ish constants that prevent periodicity.

2. **Non-linear path through angle space.** `angle = baseAngle + sin(time * shiftSpeed)` creates smooth oscillation but it's obviously periodic — the direction returns to origin on a fixed cycle. `angle = baseAngle + snoise(time * shiftSpeed)` wanders without a fixed period. The noise output remapped from `[-1, 1]` to `[-maxDrift, +maxDrift]` degrees is the correct approach. Using the same fBM already in the shader keeps the implementation consistent.

3. **Amplitude and direction co-varying.** Real wind doesn't come from a new direction at constant speed — it shifts direction AND changes strength simultaneously. Tying amplitude modulation to the same noise function that drives direction (offset by a constant, so they're correlated but not identical) produces the signature behavior of a gust arriving from a new quarter.

What makes it feel **calculated** instead:
- Perfect sinusoidal direction cycling (obviously periodic, predicts itself)
- All sources in phase (they gust together and lull together)
- Direction changes at constant rate (like a rotating fan)
- Interference cells that are perfectly regular (grid-like = visually computed)
- No amplitude variation accompanying direction change

---

## What Makes Interference Look Real (Not Just "More Turbulent")

The perceptual signal of true multi-source interference vs. high-turbulence single source:

| Behavior | Single source (high turbulence) | Multiple sources (2+) |
|----------|----------------------------------|----------------------|
| Wrinkle orientation | Mostly parallel to one axis | Wrinkles in multiple orientations simultaneously visible |
| Displacement extremes | Peaks on one side, troughs consistent | Random peaks and pockets across the surface |
| Wave propagation | Uniform left-to-right or right-to-left | Visible diagonal and cross-hatching motion |
| Interference cells | None — continuous gradient | Visible "beat frequency" zones where sources cancel then amplify |
| Cloth settling behavior | Cloth leans one direction | Cloth can't lean — it puckers and flaps without net lean |

The beat frequency between two sources is the most distinctive visual: when source A has a 15° offset and source B has a 75° offset, the dot product of their directions differs from the dot product of either with the position vector, creating a spatial modulation at the sum and difference frequencies. This shows up as visible "cells" of 3–8cm-scale (in world-space) ripple zones moving across the cloth.

At 2 sources: cells are elongated — ripple lanes crossing each other diagonally. At 3+ sources: cells become more circular and irregular — fabric appears to "bubble."

---

## Feature Dependencies

```
[Wind Direction Drift]
    └──modifies──> [uWindDir uniform (existing)]
    └──requires──> [per-frame CPU computation in useFrame (existing pattern)]
    └──uses──> [snoise already in GLSL + slow time parameter]
    └──no new GLSL required for basic version]

[Multiple Wind Sources]
    └──replaces──> [single uWindDir vec2 with uWindDir[4] vec2 array]
    └──requires──> [GLSL uniform array + loop in displacement code]
    └──requires──> [Angular Spread Computation — to populate the array]
    └──existing dep──> [GPU fBM displacement (Phase 5, validated)]

[Angular Spread Computation]
    └──CPU-side only in useFrame]
    └──requires──> [Base wind direction (existing windDirection prop)]
    └──requires──> [Source count (new uWindCount int)]
    └──requires──> [Spread degrees (new uWindSpread float)]

[Named Wind Presets]
    └──bundles──> [sourceCount + spreadDegrees + shiftSpeed + windSpeed + turbulenceIntensity]
    └──enhances──> [URL persistence — preset token approach]
    └──existing dep──> [URL persistence (Phase 4, validated)]

[Phase-Offset Per Source — differentiator]
    └──requires──> [Multiple Wind Sources]
    └──extends──> [existing uSeed pattern with float[4] array]

[Amplitude Envelope Per Source — differentiator]
    └──requires──> [Multiple Wind Sources]
    └──choice: CPU or GPU computation]
    └──conflict: GPU-side removes amplitude from React state visibility]
    └──recommended: CPU-side float[4] uniform written per frame]
```

### Dependency Notes

- **Multi-source is the prerequisite for everything else.** Direction drift can be added to the single-source case as a warm-up, but interference patterns require the array uniform change. Consider shipping drift (single-source) first as Phase 1, then multi-source in Phase 2.
- **The GLSL uniform change is the highest-risk structural change.** Changing `uWindDir` from a `vec2` to `vec2[4]` requires updating `CLOTH_UNIFORMS_GLSL`, `CLOTH_DISPLACEMENT_GLSL`, the `onBeforeCompile` uniform initialization, and the `useFrame` write path simultaneously. All four must land in one phase.
- **URL codec is a clean extension.** New fields are additive. Existing links without the new fields fall back to single-source defaults. No breaking change.
- **Named presets have no implementation dependency.** They are config objects that write to existing + new state fields. They can be implemented after all sliders are wired, as a final phase.

---

## MVP Definition for v1.2

### Launch With (v1.2 core — P1)

- [ ] Wind direction drift — slow noise-driven angle wandering applied CPU-side per frame; controls: shift speed slider. Works with single source (extends existing system with one new float parameter).
- [ ] Multiple wind sources (1–4) — `vec2[4]` uniform array, GLSL loop, source count int. Angular spread auto-distributes sources around base angle.
- [ ] User controls: source count (1–4 selector or slider), spread angle (0–180°), shift speed (slow/fast).
- [ ] Phase offset per source — per-source seed in displacement loop so sources drift independently (LOW complexity, HIGH organic payoff).
- [ ] Named presets: Calm Breeze, Crosswind, Storm — each a config object, UI as preset buttons.
- [ ] URL encoding — `windPreset`, `windSourceCount`, `windSpread`, `windShiftSpeed` added to `urlCodec.ts`.

### Add After Validation (v1.2.x — P2)

- [ ] Amplitude envelope per source — if users report that multi-source "still feels like one direction with more noise." CPU-side float[4] amplitude uniform written from slow noise per frame.
- [ ] Fourth preset: "Squall" or "Gale" — after the three launch presets are validated against actual use.

### Future Consideration (v2+)

- [ ] Per-source individual controls in UI — after validating that angular spread abstraction is insufficient for power users.
- [ ] Wind visualization indicator — subtle arrow glyph in UI panel if spatial direction is confusing to new users.
- [ ] Mesh rotation to face wind — only if geometry architecture is refactored to separate pole from cloth mesh.

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Wind direction drift (single source) | HIGH — removes the single biggest "computer-generated" tell | LOW — CPU-side float + snoise remapping | P1 |
| Multiple wind sources (array uniform + GLSL loop) | HIGH — produces visually distinct interference patterns | MEDIUM — structural GLSL change | P1 |
| Angular spread control | HIGH — makes source distribution intuitive | LOW — CPU-side math only | P1 |
| Phase offset per source (per-source seed) | MEDIUM-HIGH — prevents synchronized sources | LOW — extend existing uSeed pattern | P1 |
| Named presets | HIGH — motion designer workflow entry point | LOW — config objects | P1 |
| URL encoding | HIGH — core product feature | LOW — additive to urlCodec | P1 |
| Amplitude envelope per source | MEDIUM — further organic feel | MEDIUM — 4 additional noise calls or CPU float[4] | P2 |
| Shift speed slider | MEDIUM — gives control over drift cadence | LOW — single float uniform | P1 |

---

## Competitor Feature Analysis

| Feature | Cinema 4D (Stacked Fields) | Blender (Wind Force Field) | Marvelous Designer | Our Approach (v1.2) |
|---------|---------------------------|---------------------------|--------------------|--------------------|
| Multiple wind directions | Stack multiple Wind field objects, each with own direction vector and strength | Multiple Force Field objects, each independently placed | Single wind direction, turbulence layered on top | 1–4 sources in array uniform; spread slider distributes them around base angle |
| Direction drift | Turbulence modifier on Wind field creates apparent drift; Brownian sub-field option | Noise texture option on Wind field type | Not exposed directly | Slow noise-to-angle mapping per source, driven by shift speed uniform |
| Interference visualization | Visible in Cloth Tag simulation | Visible in real-time NLA/physics | Not directly visible | Visible in GPU vertex displacement — interference cells emerge from wave superposition |
| Presets | No dedicated wind presets; users save scenes | No dedicated presets | Not applicable | Named presets: Calm Breeze, Crosswind, Storm |
| Performance | CPU sim, O(particles²) for interaction | CPU force field, configurable resolution | CPU garment sim | GPU vertex shader — O(vertices) per frame, 60fps at 100×100 |

---

## Implementation Notes for v1.2

### GLSL Uniform Array Change

The single largest structural change in v1.2 is updating `CLOTH_UNIFORMS_GLSL` from:

```glsl
uniform vec2 uWindDir;
```

to:

```glsl
uniform vec2 uWindDir[4];
uniform int uWindCount;
```

And `CLOTH_DISPLACEMENT_GLSL` from a single `windProj` computation to a summed loop:

```glsl
float totalDisp = 0.0;
for (int i = 0; i < 4; i++) {
  if (i >= uWindCount) break;
  float windProj = position.x * uWindDir[i].x + position.y * uWindDir[i].y;
  totalDisp += sin(windProj * uFrequency + t + float(i) * 1.618) * uAmplitude;
}
totalDisp /= float(uWindCount);
float sineDisp = totalDisp;
```

The `1.618` (golden ratio) as per-source phase offset is the zero-cost version of phase differentiation before the per-source seed array is wired.

### CPU-Side Direction Array Population (useFrame)

```typescript
const baseRad = windDirectionRef.current * Math.PI / 180
const spreadRad = windSpreadRef.current * Math.PI / 180
const count = windCountRef.current
const driftOffset = /* snoise(time * shiftSpeed) * maxDrift */ 0 // to be computed

for (let i = 0; i < 4; i++) {
  const t = count === 1 ? 0 : (i / (count - 1) - 0.5)
  const angle = baseRad + spreadRad * t + driftOffset
  windDirArray[i * 2]     = Math.cos(angle)
  windDirArray[i * 2 + 1] = Math.sin(angle)
}
u.uWindDir.value = windDirArray
```

The `driftOffset` is the noise-derived angle delta computed from `simplex-noise` on the CPU, keeping the current angle value readable by React state and the URL codec.

### Preset Config Shape

```typescript
type WindPreset = {
  name: 'calm-breeze' | 'crosswind' | 'storm'
  sourceCount: number
  spreadDegrees: number
  shiftSpeed: number
  windSpeed: number
  turbulenceIntensity: number
  amplitude: number
}
```

Parameter guidance (LOW confidence — requires empirical calibration):

| Preset | sourceCount | spreadDegrees | shiftSpeed | windSpeed | turbulenceIntensity | amplitude |
|--------|-------------|---------------|------------|-----------|---------------------|-----------|
| Calm Breeze | 1 | 0 | 0.05 | 0.3 | 0.2 | 0.4 |
| Crosswind | 2 | 90 | 0.15 | 0.6 | 0.5 | 0.6 |
| Storm | 4 | 160 | 0.4 | 1.2 | 1.2 | 0.9 |

Numeric values require tuning against the running simulation. The qualitative targets are: Calm Breeze = barely perceptible drift, cloth nearly still; Crosswind = visible diagonal interference cells, moderate flutter; Storm = cloth appears unable to settle, rapid direction changes, high amplitude.

---

## Sources

- [NVIDIA GPU Gems 3 Ch.6 — GPU-Generated Procedural Wind Animations for Trees (superposition of frequency bands)](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-6-gpu-generated-procedural-wind-animations-trees) — HIGH confidence (official NVIDIA documentation)
- [Catlike Coding — Waves (Gerstner wave superposition, direction parameters, organic interference)](https://catlikecoding.com/unity/tutorials/flow/waves/) — HIGH confidence (tutorial with verified technique)
- [Jesse Kaukonen — Maths is fun! Interference with GLSL (wave interference visual behavior)](https://jessekaukonen.net/blog_interference.html) — MEDIUM confidence (blog post, manually verified)
- [WickedEngine Issue #246 — Advanced Wind Shader (noise vs. sine for organic motion)](https://github.com/turanszkij/WickedEngine/issues/246) — MEDIUM confidence (open source codebase discussion)
- [GameDev.tv Community — Advanced Wind Shader Wind Direction Misconception (object rotation vs. wave direction)](https://community.gamedev.tv/t/advanced-wind-shader-wind-direction-misconception/245962) — LOW confidence (forum discussion)
- [Unity Discussions — Natural Wave Effect on Cloth (multiple approaches, pseudo-random gusts pattern)](https://discussions.unity.com/t/natural-wave-effect-on-cloth-affected-by-wind/77884) — LOW confidence (forum discussion, unverified details)
- [Extra Ordinary — HDRP Shader Graph and Wind Zones (Unity wind zone direction+turbulence architecture)](https://extra-ordinary.tv/2022/08/20/hdrp-shader-graph-and-wind-zones/) — MEDIUM confidence (verified against Unity docs structure)
- Project context: `/Users/matt.wilson/Desktop/Plans/3d_material/.planning/PROJECT.md`
- Project code: `/Users/matt.wilson/Desktop/Plans/3d_material/src/components/ClothMesh.tsx` (direct read — HIGH confidence for existing uniform structure)
- Previous milestone research: `.planning/research/FEATURES.md` v1.1 (direct read — HIGH confidence for existing patterns)

---
*Feature research for: 3D cloth/fabric material editor — v1.2 Multi-Directional Wind milestone*
*Researched: 2026-03-22*
