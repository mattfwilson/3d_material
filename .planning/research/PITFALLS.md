# Pitfalls Research

**Domain:** Browser-based 3D cloth/flag simulation editor — v1.2 Multi-Directional Wind milestone
**Researched:** 2026-03-22
**Confidence:** HIGH (existing codebase read; Three.js/GLSL official references; confirmed against live source)

> This file extends the v1.1 pitfalls document. It retains all prior pitfalls and adds milestone-specific
> pitfalls for the v1.2 features: multiple simultaneous wind sources via GLSL uniform arrays, direction
> drift over time, direction spread, named wind presets, and the URL codec v2 extension.

---

## Critical Pitfalls

Mistakes that cause rewrites, broken core features, or unshippable states.

---

### Pitfall 1: GLSL Uniform Arrays Must Be Declared With a Compile-Time Constant Size

**What goes wrong:**
Adding N simultaneous wind sources (1–4) requires passing an array of direction vectors and phase offsets to the shader — e.g., `uniform vec2 uWindDirs[4]`. If the GLSL declaration uses a variable size (`uniform vec2 uWindDirs[uNumSources]`) the shader fails to compile. GLSL does not allow runtime-variable array lengths; array sizes must be literal integer constants in the shader source. Additionally, if the number of sources is exposed as a user control (1–4), naively wanting to "only declare as many uniforms as needed" is a trap — the declaration size is fixed at shader compile time, not set-per-frame.

**Why it happens:**
The existing shader injection pattern (`onBeforeCompile` with CLOTH_UNIFORMS_GLSL as a prepended string) works perfectly for scalar uniforms. Arrays feel like a natural extension, but the GLSL spec and GPU driver both require the array length to be a compile-time constant literal. Developers familiar with CPU code expect `N` to be flexible at runtime.

**How to avoid:**
- Declare the array at the **maximum possible size** (4 sources) as a literal constant: `uniform vec2 uWindDirs[4]`.
- Pass a `uniform int uNumSources` that controls the loop iteration count in GLSL.
- In the GLSL loop, gate source contribution on `i < uNumSources` — sources beyond the active count contribute zero effect.
- The `uWindDirs[4]` Three.js uniform value is `[v2_0, v2_1, v2_2, v2_3]` (four `THREE.Vector2` objects); unused slots are zeroed out.
- Because the array size is compile-time-fixed, no shader recompile is needed when the user changes the number of sources — only the `uNumSources` uniform changes.

**Warning signs:**
- WebGL console error: "array size must be a constant expression" or similar driver message
- Shader silently fails to compile (Three.js logs `"THREE.WebGLProgram: Shader Error..."` to console)
- Attempting to use a `for (int i = 0; i < uNumSources; i++)` loop where `uNumSources` is a `uniform int` — this works in GLSL ES 3.0 but fails in GLSL ES 1.0 (which Three.js targets for compatibility)

**Phase to address:** Shader phase (wind source uniform array declaration)

---

### Pitfall 2: Changing the Uniform Array Declaration Requires the Material to Recompile — But useMemo Has Empty Deps

**What goes wrong:**
The existing `ClothMesh.tsx` creates the material in `useMemo(() => { ... }, [])` with empty deps to prevent costly shader recompiles on every re-render. The `onBeforeCompile` callback runs once at compile time and captures `shader.uniforms`. If a future iteration needs to change the *structure* of the uniform declarations (e.g., switching from `uniform vec2 uWindDir` to `uniform vec2 uWindDirs[4]`), the material object is never recreated, so the old shader program with the old declarations is used indefinitely.

**Why it happens:**
This is the correct `useMemo` pattern for per-frame uniform updates, but it creates a trap when the shader's *structural* declarations need to change. The distinction between "structural change requiring recompile" and "value change updatable via uniform writes" is easy to conflate during development.

**How to avoid:**
- For v1.2, design the uniform declarations from the start to support the **maximum** configuration (4 sources, drift enabled, spread enabled). Declare `uWindDirs[4]`, `uWindPhases[4]`, `uNumSources`, `uDriftSpeed`, `uSpread` in the initial CLOTH_UNIFORMS_GLSL string.
- Never add a new uniform declaration incrementally by changing the GLSL string without also invalidating (recreating) the material.
- If a material declaration change is unavoidable mid-development, trigger material recreation by adding a key to the `<primitive object={material}>` JSX — a key change forces React to unmount and remount, which recreates the material and re-runs `onBeforeCompile`.
- Export `CLOTH_UNIFORMS_GLSL` (already done) — write tests that assert the string contains all expected declarations so a developer notices if a declaration is accidentally removed.

**Warning signs:**
- Adding a uniform to `shader.uniforms` in `onBeforeCompile` but forgetting to add the corresponding `uniform float uFoo;` declaration to `CLOTH_UNIFORMS_GLSL` → the uniform is undefined in the shader and does nothing silently
- New shader uniform has no visible effect despite being updated in `useFrame`

**Phase to address:** Shader phase (first phase that adds multi-source support — design declarations completely before building)

---

### Pitfall 3: Direction Drift Aliasing — Angle Representation Causes Discontinuity at 0°/360°

**What goes wrong:**
Wind direction drift is most naturally implemented by evolving a scalar angle over time (e.g., `uDriftAngle += driftSpeed * deltaTime`). If direction is stored as a raw degree or radian scalar and noise-based drift pushes the angle across the 0°/360° boundary (or -π/+π boundary), two failure modes occur:
1. **Interpolation snap:** If the drift is computed as `sin(noiseValue * 2π)` added to a base direction, the cloth appears to snap 360° when the angle crosses the wrap boundary.
2. **vec2 direction instability:** If direction is passed as `vec2(cos(θ), sin(θ))` to the shader, the transition is smooth — but if drift is computed on the CPU as a raw angle and then the angle is incremented carelessly, the user sees brief glitches when the degree value wraps.

**Why it happens:**
The existing system stores `windDirection` as degrees and converts to a `vec2` in `useFrame`. For a single static direction this is fine. Animating drift on the raw degree scalar causes the wrap problem. The real fix is to store and evolve direction as a unit `vec2` (or as two components separately) rather than as an angle, then compute the drift in terms of `cos`/`sin` increments.

**How to avoid:**
- Represent drift as a time-evolving 2D rotation in the *shader* rather than on the CPU. Pass `uDriftSpeed` and `uTime` as uniforms; compute the final per-source direction in GLSL as `baseDir rotated by (snoise(vec3(sourceIndex, 0, uTime * uDriftSpeed)) * π * uSpread)`.
- If drift is computed on the CPU, store direction as a `THREE.Vector2` unit vector and apply rotation via `v.rotateAround(ORIGIN, angleDelta)` — never accumulate raw degrees across frames.
- In GLSL, the rotation-by-angle approach is naturally discontinuity-free because `cos`/`sin` are continuous everywhere. Avoid computing `atan2(y,x)` to recover an angle inside the shader and then re-applying `cos`/`sin` — the round-trip through atan2 has the discontinuity at ±π that can re-introduce artifacts.

**Warning signs:**
- Cloth visibly snaps or jumps direction during continuous drift playback
- Drift appears to "reverse" momentarily near cardinal angles (0°, 90°, 180°, 270°)
- Console warning or NaN displacement values (indicates an atan2 or inverse trig edge case)

**Phase to address:** Shader phase (drift implementation) — design the drift math in GLSL from the start, not on the CPU

---

### Pitfall 4: Named Presets That Set Multiple Sliders Must Not Race With Individual Slider useEffect Handlers

**What goes wrong:**
A named preset ("Calm Breeze", "Crosswind", "Storm") sets several state values simultaneously: numSources, driftSpeed, spread, turbulenceIntensity, windSpeed. In React, `setState` calls inside an event handler are batched (React 18+), so all values update in one render. However, if each slider value also has a `useEffect` that writes to a ref (the R3F performance pattern already in use), and a preset also writes those same refs, there is a brief moment where the refs reflect the old values and the new state values haven't propagated yet. The shader uniform update in `useFrame` then reads stale refs for one or more frames.

**Why it happens:**
The existing pattern (`useEffect(() => { someRef.current = someValue }, [someValue])`) runs effects *after* the render, not synchronously. For normal slider drags this is fine — one param changes at a time and the one-frame stale ref is imperceptible. When a preset fires 5 simultaneous state updates, all 5 effects run after the same render, but if `useFrame` runs before any of the effects fire (which can happen in R3F's rendering pipeline), the shader reads the prior values for one frame.

**How to avoid:**
- For preset application, update the refs *directly and immediately* inside the preset click handler, in addition to calling the React state setters. This ensures `useFrame` never reads stale values for the preset params.
- Pattern: `handlePresetApply(preset) { numSourcesRef.current = preset.numSources; driftSpeedRef.current = preset.driftSpeed; /* ...all preset refs... */ setNumSources(preset.numSources); setDriftSpeed(preset.driftSpeed); /* ... */ }`
- The state setters are still needed for React UI reactivity (slider values must reflect the preset). The ref writes are for immediate uniform correctness.
- Do not add the preset fields to the `useMemo([])` material deps — the material does not need to recompile when a preset changes.

**Warning signs:**
- One-frame visual "flash" or incorrect cloth position immediately after clicking a preset button
- React DevTools shows 5 separate renders instead of 1 on preset click (indicates unbatched updates — should not happen in React 18, but if `setters` are called from async context, batching breaks down)

**Phase to address:** Preset phase (named wind presets implementation)

---

### Pitfall 5: URL Codec Version Bump — The Version Byte Is Already Being Read and Discarded

**What goes wrong:**
The existing `urlCodec.ts` reads the version byte at offset 0 but then executes `void _version` — the version value is explicitly thrown away. Adding new fields (numSources, driftSpeed, spread, and a windPreset index) at positions 19–22 requires the decoder to know which version it is reading. A v1 URL is 77 bytes (1 + 19×4). A v2 URL is 89 bytes (1 + 22×4). When a v2 decoder receives a v1 URL, `floatBytes.subarray(1, 1 + 22*4)` reads beyond the 77-byte buffer — the extra bytes are zeros (TypedArray fill behavior), which means new fields decode to `0.0` rather than their safe defaults.

Zero is **not** a safe default for all new fields:
- `numSources = 0` → no wind sources visible (broken appearance)
- `windPreset = 0` (or whatever index maps to) → may be fine, but could map to wrong preset name

**Why it happens:**
The version byte pattern was designed to handle this, but the current decoder does not branch on it. "Load what we can" is the stated strategy (D-17), but when new field defaults are critical for correct appearance, loading zeros for new fields is not "loading what we can" — it is silently producing a broken state.

**How to avoid:**
- Before encoding any new field, implement version branching in the decoder: `if (version === 1) { /* decode 19 fields, apply non-zero defaults for fields 19-22 */ } else { /* decode all fields */ }`.
- v1 fallback defaults must be non-zero for any field where 0 would produce a broken appearance:
  - `numSources` default: `1` (single wind source — matches current behavior)
  - `driftSpeed` default: `0.0` (no drift — matches current static behavior)
  - `spread` default: `0.0` (no spread — matches current single-direction behavior)
  - `windPreset` default: `null` (no preset selected — user sees sliders at v1 values)
- Increment the version byte to `2` in the encoder *at the same commit* that the decoder gains the v1 branch. Never ship a decoder that reads v2 fields without the v1 fallback path.
- Add a test: encode a v1 payload (77 bytes, version=1), pass it to the v2 decode function, and assert all new fields receive their correct non-zero defaults.
- The encode function must compute `1 + numFields * 4` dynamically based on version to avoid encoding an undersized buffer.

**Warning signs:**
- `void _version` comment still present in decoder after adding new fields — the version is being read and thrown away
- No test exists that decodes a URL produced by the prior build version
- New field default in decoder is `0` for a param where `0` is visually broken (e.g., numSources)
- `floatBytes.subarray(1, 1 + 22*4)` without checking `bytes.length` first — will silently zero-fill

**Phase to address:** URL codec phase (must be the first thing implemented before any new field is added)

---

### Pitfall 6: Additive Multi-Source Wind Amplitudes Sum to Excessive Displacement

**What goes wrong:**
The existing displacement is: `Z = sine + crease + noise`. Adding 4 simultaneous wind sources where each source contributes a full `sine` and `noise` displacement produces 4× the total displacement amplitude. At `numSources = 4`, the cloth waves wildly even at moderate settings, looking broken rather than dramatic.

**Why it happens:**
Summing contributions from N sources without normalizing treats each source as an independent full-strength wind. Real wind physics are more complex, but the perceptual expectation is that more sources creates more *interesting* interference, not more total amplitude.

**How to avoid:**
- Normalize total displacement by source count: each source contributes `1.0 / numSources` of its amplitude weight.
- Formula: `totalDisp += sourceDisp / float(uNumSources)` inside the source loop.
- Alternatively: keep each source at full amplitude but scale the total at the end — `transformed.z = totalDisp / float(uNumSources)`.
- The `uAmplitude` uniform already controls overall scale; normalized summing means `uAmplitude` retains its meaning regardless of source count.

**Warning signs:**
- Cloth displacement obviously larger with 2 sources than with 1 at the same amplitude setting
- User feedback: "adding more sources makes the cloth look broken"
- `uAmplitude` slider must be turned down significantly when using 4 sources to get an acceptable appearance

**Phase to address:** Shader phase (multi-source loop implementation)

---

## Moderate Pitfalls

Issues that cause visible quality degradation or rework but not rewrites.

---

### Pitfall 7: Direction Spread Distribution — Evenly Spaced vs. Noise-Offset Sources Feel Different

**What goes wrong:**
"Direction spread distributing N sources around a mean angle" can be implemented two ways: (a) evenly space N sources at `meanAngle + spread * (i / N - 0.5)` offsets, or (b) use per-source noise to scatter directions within the spread cone. Evenly spaced sources at 2–4 produce regular interference patterns with obvious symmetry that look mechanical, not organic. This is a quality issue, not a correctness issue, but it undermines the "wind feels alive" goal.

**Why it happens:**
Even spacing is the natural mathematical implementation. The organic feel requires a small per-source random offset that breaks the symmetry.

**How to avoid:**
- Add a per-source phase offset derived from a fixed random seed (stored as `uWindPhases[4]` uniform, initialized once at component mount with `Math.random()`).
- The spread contribution per source: `baseAngle + spread * (float(i) / float(uNumSources) - 0.5) + uWindPhases[i] * spread * 0.3`.
- The phase offsets are small random perturbations (30% of spread) that break symmetry without destroying the spread distribution intent.
- Phase offsets do not need to be persisted in the URL — they are set once at load time from a deterministic seed (the existing `uSeed` uniform can serve this role).

**Warning signs:**
- At `numSources = 2` and `spread = 60°`, the cloth shows a regular symmetric interference pattern rather than a complex organic one
- Setting `numSources = 4` looks obviously like 4 separate waves rather than turbulent wind

**Phase to address:** Shader phase (spread distribution implementation)

---

### Pitfall 8: Drift Speed in GLSL Creates Discontinuity if Computed on Mean Angle vs. Per-Source Angle

**What goes wrong:**
If drift is applied to the *mean* wind direction and all sources move together, the "multiple competing forces" goal is not achieved — all sources drift as one synchronized unit. If drift is applied independently per source, sources can drift away from each other and create chaotic interference, which is the intended effect. The pitfall is implementing the mean-angle drift first (because it is simpler) and shipping it, then discovering it does not fulfill the feature goal.

**How to avoid:**
- Design per-source drift from the start. Each source `i` gets an independent drift offset: `driftOffset_i = snoise(vec3(float(i) * 7.3, 0.0, uTime * uDriftSpeed)) * π * uSpread`.
- The `7.3` constant separates source `i`'s noise lookup in the spatial domain so each source drifts independently. Any irrational-ish constant works; the goal is to avoid sampling the same noise region for different sources at the same time.
- Mean direction (`uBaseWindDir`) sets where the center of the spread cone points. Per-source drift rotates each source within and occasionally outside that cone, creating competition.

**Warning signs:**
- All sources rotate together when `driftSpeed` increases — no relative motion between sources
- Interference patterns change slowly in unison rather than chaotically shifting

**Phase to address:** Shader phase (drift per-source design)

---

### Pitfall 9: Fragment Normal Derivatives (dFdx/dFdy) Become Visually Incorrect if Displacement Varies Too Rapidly Across Sources

**What goes wrong:**
The existing shader uses `flatShading = true` on the material, which enables Three.js's `FLAT_SHADED` path that computes normals via `dFdx`/`dFdy` in the fragment shader. This works because the current single-direction sine wave produces smooth, slowly varying displacement. With 4 wind sources creating interference patterns, the displacement field can vary rapidly — adjacent fragments have very different Z values — producing faceted shading artifacts that look like visible polygon edges even on a 30x30 mesh.

**Why it happens:**
`dFdx`/`dFdy` derivatives compute the difference between a fragment's value and its screen-space neighbor. Fine-grained displacement interference creates large per-fragment differences, making the flat-shaded normals appear faceted. The existing single-wave cloth is smooth enough that this isn't visible.

**How to avoid:**
- First, test with the multi-source displacement enabled and visually inspect the shading. If faceting is not visually objectionable on the 30×30 mesh, no action needed.
- If faceting is visible: increase mesh resolution to 50×50 or 60×60 in the default preset. The `planeGeometry` already accepts `meshResolution` as a prop (`args={[width, height, meshResolution, meshResolution]}`), so this is a single constant change.
- Do NOT change the normal computation strategy (remove `flatShading`) without checking that the downstream `dFdx`/`dFdy`-dependent code (Three.js `FLAT_SHADED` path generates `tbn`, `nonPerturbedNormal`, `faceDirection`) still functions correctly with the weave normal map. The v1.1 research explicitly decided against custom `#include <normal_fragment_begin>` replacement to avoid breaking these downstream variables.

**Warning signs:**
- Cloth looks faceted at visible polygon scale when 3+ sources are active
- Shading appears "crystalline" or like angular reflections from flat polygon faces rather than smooth cloth

**Phase to address:** Shader phase (post-implementation visual check)

---

### Pitfall 10: Preset Click Handler Must Not Call setState Inside useFrame

**What goes wrong:**
If the preset button click handler triggers an async operation (e.g., a fade transition or tween between old and new preset values) and that tween calls `setState` on each frame to smoothly update slider values, it will cause React re-renders at 60fps — the exact anti-pattern R3F documentation warns against. Each setState call causes a React tree reconciliation that can stall the render loop.

**Why it happens:**
Smooth tween-on-preset-click feels like a natural UX improvement. The implementation using `useFrame` to lerp slider values toward a target is the obvious R3F approach. But lerp-to-target implemented with `setState` each frame is a 60-calls-per-second React update storm.

**How to avoid:**
- If presets snap instantly (no tween): no issue. The current UI uses instant slider updates; keep the same pattern for wind presets.
- If a tween is added later: implement it as ref-only — lerp the refs toward target values in `useFrame` without calling `setState`. Accept that sliders will show a lag in visual value display vs. actual shader behavior, OR update slider display with a throttled setState (e.g., every 100ms, not every frame).
- For v1.2, instant snap is the correct UX. Wind presets are "mode switches", not smooth transitions.

**Warning signs:**
- React DevTools shows 60+ re-renders per second while a preset transition is animating
- Slider UI stutters or the 3D viewport drops frames during preset application

**Phase to address:** Preset phase (preset button handler implementation)

---

## Minor Pitfalls

Issues that are annoying but don't cause rework.

---

### Pitfall 11: Wind Preset Index Added to URL Codec as an Enum Float Must Use a Named Array for Round-Trip Safety

**What goes wrong:**
If a wind preset ("Calm Breeze", "Crosswind", "Storm") is stored as a named string in AppState and encoded as a float index (0, 1, 2) in the URL, the same round-trip safety concern applies as for existing `preset`, `weavePreset`, and `hdriPreset` fields. If the preset list order changes (e.g., "Storm" moves from index 2 to index 3 in a future version), all previously shared "Storm" URLs decode to the wrong preset.

**How to avoid:**
- Use the same pattern as existing enum fields: fixed `IDX_TO_WIND_PRESET` and `WIND_PRESET_TO_IDX` lookup arrays.
- Never reorder entries — always append new presets to the end of the array.
- If a preset is removed: leave a tombstone placeholder (`null`) at its index and map it to the default preset on decode.
- Add a round-trip test for all three wind preset names in `urlCodec.test.ts`.

**Phase to address:** URL codec phase

---

### Pitfall 12: useMemo Empty Deps Means Initial Uniform Values Are Stale Closure Captures

**What goes wrong:**
In `onBeforeCompile`, scalar uniforms like `uWindSpeed` are initialized with the closure values at the time the material was created (e.g., `shader.uniforms.uWindSpeed = { value: windSpeed }`). Because the material is created once (`useMemo([], [])`), the closure captures the *initial* prop values. `useFrame` overwrites these every frame from refs, so the initial stale value only persists for the first one or two frames after load. For most props this is invisible. However, for a `uWindDirs[4]` array uniform initialized from the closure, the initial value must be a valid `THREE.Vector2` array — if the closure captured `undefined` wind directions (because state wasn't initialized yet), the first frame will have corrupt uniform data.

**How to avoid:**
- Initialize all uniform array values to safe, non-null defaults directly in `onBeforeCompile`, regardless of the closure state:
  ```javascript
  shader.uniforms.uWindDirs = { value: [
    new THREE.Vector2(1, 0),
    new THREE.Vector2(1, 0),
    new THREE.Vector2(1, 0),
    new THREE.Vector2(1, 0),
  ]}
  ```
- `useFrame` will overwrite these on the first tick with the actual computed values. The first-frame defaults should produce valid (if not perfect) cloth behavior.
- Never initialize an array uniform with `null` or an empty array — Three.js will fail to upload the uniform and log a silent error.

**Phase to address:** Shader phase (uniform initialization in onBeforeCompile)

---

### Pitfall 13: GLSL ES 1.0 Loop Index Constraint — Cannot Use uniform int as Loop Bound

**What goes wrong:**
In GLSL ES 1.0 (WebGL 1 target), `for` loop bounds must be compile-time deterministic. `for (int i = 0; i < uNumSources; i++)` is **not** valid in GLSL ES 1.0 because `uNumSources` is a uniform. Three.js targets WebGL 1 compatibility by default on `MeshPhysicalMaterial` vertex shaders. The loop compiles on some drivers but fails on others (particularly mobile WebGL implementations and some Windows drivers).

**How to avoid:**
- Write the loop with a compile-time constant bound and gate on `uNumSources`:
  ```glsl
  for (int i = 0; i < 4; i++) {
    if (i >= uNumSources) break;
    // ... source contribution
  }
  ```
- This is valid GLSL ES 1.0 because the loop bound `4` is a literal constant. The `break` on `uNumSources` is also valid.
- Alternatively, fully unroll the 4-source loop with if-blocks. This is verbose but guaranteed portable.
- Do not add `#version 300 es` to resolve this — prepending a version directive to Three.js's built-in shader will conflict with Three.js's own version pragma.

**Warning signs:**
- Cloth displacement appears correct in Chrome (V8/ANGLE) but broken in Firefox or on Windows with integrated graphics
- GLSL compile error logged in console on some hardware but not others

**Phase to address:** Shader phase (multi-source loop implementation)

---

## Technical Debt Patterns

Shortcuts that seem reasonable now but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Declaring uniform array for fewer than 4 sources and growing it later | Simpler initial code | Every size change requires shader recompile (material recreate) | Never — declare max size once |
| Computing drift on the CPU as a degree angle instead of in GLSL as a vec2 | Simpler CPU math | Wrap-around discontinuity, extra CPU→GPU upload each frame | Never — do it in GLSL |
| Implementing drift on the mean direction only (all sources move together) | Half the GLSL code | Feature goal not met; "competing forces" doesn't happen | Only for initial prototype, not ship |
| Skipping version branching in URL decoder until after new fields are shipped | Faster to ship | All v1 URLs produce zero-defaults for new fields; numSources=0 is broken | Never — version branch before first new field |
| Preset button that calls setState for each field separately outside React batching | Simpler handler code | Multiple renders per preset click; potential stale ref race | Never in React 18 (batching is automatic in event handlers) |

---

## Integration Gotchas

Common mistakes when connecting the new features to the existing system.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Adding multi-source uniform to existing CLOTH_UNIFORMS_GLSL | Append array declaration without planning all v1.2 uniforms at once | Declare all v1.2 uniforms (uWindDirs[4], uWindPhases[4], uNumSources, uDriftSpeed, uSpread, uBaseWindDir) in one pass before any shader logic references them |
| Extending useFrame to update uWindDirs array | Write `u.uWindDirs.value = [...]` (creates a new array each frame) | Write into existing elements: `(u.uWindDirs.value as THREE.Vector2[])[i].set(x, y)` to avoid GC pressure |
| Wiring wind preset buttons to App.tsx state | Add windPreset to AppState as an enum string and build a separate selector | Wind preset is a "write-only" applier — it sets numSources, driftSpeed, spread, windSpeed to fixed values; there is no "current wind preset" state unless the user hasn't changed sliders since applying it |
| Adding windPreset to URL codec | Add as the 20th float immediately after the existing 19 | Implement version branching in the decoder first, then add new float fields at position 19+ |
| Connecting drift speed and spread sliders to ClothMesh | Pass as individual props (increases prop count from 11 to 13+) | Group new v1.2 wind params into a `windConfig` object prop alongside the existing individual props |

---

## Performance Traps

Patterns that work during development but degrade in production.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Creating new `THREE.Vector2[]` inside `useFrame` each tick for `uWindDirs.value` | GC pauses; memory allocations visible in Chrome DevTools Memory panel | Pre-allocate the array in the useMemo block; mutate in-place each frame | Immediately — every frame allocates 4 Vector2 objects |
| Computing wind source direction vectors in JS each frame with full trig | Redundant CPU math per source per frame | Move drift computation to GLSL; pass only `uTime`, `uDriftSpeed`, `uBaseWindDir`, and source phases as uniforms | Scales poorly with source count; 4 sources × 2 trig calls = 8 extra CPU trig ops per frame |
| Calling `material.needsUpdate = true` each frame during wind parameter changes | Forces full Three.js material pipeline flush every frame | Only call `needsUpdate = true` when structural material properties (normalMap, etc.) actually change, never for uniform-only updates | Immediately visible — noticeable CPU overhead per frame |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Wind preset applies all params including turbulence intensity, overwriting user's manual tuning | User loses careful turbulence setting when clicking "Storm" to test wind directions | Decide explicitly which params a wind preset owns — if turbulence intensity is in the Wind section, presets can own it; if it is separately tunable, presets should not overwrite it |
| Spread slider has no effect when numSources = 1 | User moves spread and nothing happens; thinks it is broken | Disable (grey out) the spread slider when numSources = 1; add a tooltip explaining spread requires 2+ sources |
| Drift speed at maximum makes cloth appear to randomly flicker direction | Disorienting rather than dramatic | Cap drift speed at a value where the human eye can track the direction change; document the intended range |
| "Storm" preset produces cloth motion that obscures the cloth shape entirely | User cannot evaluate the material when wind is too aggressive | Ensure even the Storm preset keeps overall Z displacement within ±amplitude bounds; use uAmplitude as the absolute cap |

---

## "Looks Done But Isn't" Checklist

- [ ] **Multi-source displacement:** Displacement is normalized by source count — verify that 4 sources at the same amplitude setting produce similar Z range to 1 source, not 4× the range
- [ ] **Direction drift:** Drift is discontinuity-free — play drift at max speed for 30 seconds and verify no visible direction snap or reversal
- [ ] **GLSL loop portability:** Test on a Windows machine or use Firefox — verify the source loop works with `i < 4; if (i >= uNumSources) break` on a non-Chrome/ANGLE driver
- [ ] **URL version bump:** A URL encoded with the v1 build (`#state=...` with 77 bytes) loads in the v2 build and produces correct defaults for all new fields — specifically `numSources = 1`, not `numSources = 0`
- [ ] **Uniform array initialization:** At app startup before `useFrame` first fires, `uWindDirs` contains valid `THREE.Vector2` objects — not null or undefined
- [ ] **Named presets:** Applying a preset and then modifying a slider results in the slider value being reflected correctly — the preset did not lock any slider in read-only state
- [ ] **Spread with 1 source:** Spread slider is visually disabled or clearly non-functional when numSources = 1, so users do not think the feature is broken
- [ ] **Fragment normals intact:** With 4 sources active, the cloth's shading does not show faceted polygon artifacts under the Studio or Sunset HDRI — verify with the existing weave normal map enabled

---

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| GLSL uniform array size mismatch (shader compile error) | LOW | Update CLOTH_UNIFORMS_GLSL constant with correct declaration; material recreates on next mount (dev reload) |
| Direction drift discontinuity ships | LOW | Replace CPU angle accumulation with GLSL vec2 rotation in the shader; no React state changes required |
| URL codec shipped v2 fields without version branching | HIGH | Deploy hotfix: add v1 branch to decoder with non-zero defaults; v2 URLs already in the wild are fine; only old v1 URLs were affected |
| Multi-source amplitude overload visible in production | LOW | Add `/ float(uNumSources)` normalization to GLSL loop; single shader string change |
| GLSL loop fails on non-ANGLE driver | MEDIUM | Replace uniform-bounded loop with constant-bound + break pattern; test on Firefox before shipping |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Uniform array compile-time size (Pitfall 1) | Shader phase — declare before first shader test | No GLSL compile error in browser console on load |
| useMemo empty deps + array declarations (Pitfall 2) | Shader phase — design all declarations at once | Adding a new source count produces no shader recompile (no frame freeze) |
| Direction drift aliasing at 0°/360° (Pitfall 3) | Shader phase — drift math in GLSL from the start | 30-second drift test at max speed shows no snap |
| Preset → ref race (Pitfall 4) | Preset phase — direct ref writes in handler | One-frame visual test: click preset and observe first rendered frame |
| URL version byte not branched (Pitfall 5) | URL codec phase — first thing, before any new field | Decode a hand-crafted v1 payload (77 bytes) and assert numSources defaults to 1 |
| Additive amplitude overload (Pitfall 6) | Shader phase — normalization in loop | A/B visual at numSources 1 vs 4 with same amplitude setting |
| Even-spaced sources look mechanical (Pitfall 7) | Shader phase — phase offset design | Visual check: 4 sources produces complex interference, not symmetric waves |
| Drift on mean angle only (Pitfall 8) | Shader phase — per-source drift from start | Sources visibly drift relative to each other, not only relative to zero |
| Fragment normal faceting (Pitfall 9) | Post-shader visual check | Shading appears smooth under all 4 HDRIs with 4 sources active |
| setState in tween inside useFrame (Pitfall 10) | Preset phase — instant-snap design decision | React DevTools: zero additional renders per second during preset transition |
| Wind preset enum ordering (Pitfall 11) | URL codec phase — IDX_TO_WIND_PRESET array | Round-trip test for all 3 preset names in urlCodec.test.ts |
| stale closure array uniform init (Pitfall 12) | Shader phase — explicit safe defaults in onBeforeCompile | First frame after mount: cloth has valid displacement, no NaN artifacts |
| GLSL ES 1.0 loop bound (Pitfall 13) | Shader phase — constant-bound loop with break | Test in Firefox or on WebGL 1 target before shipping |

---

## Confidence Assessment

| Pitfall | Confidence | Source |
|---------|------------|--------|
| Uniform array compile-time size (Pitfall 1) | HIGH | GLSL ES spec; Three.js forum discourse.threejs.org/t/14007; Khronos OpenGL Wiki on Uniform (GLSL) |
| useMemo empty deps structural change trap (Pitfall 2) | HIGH | Confirmed: material is created in `useMemo([], [])` in ClothMesh.tsx (read directly) |
| Direction drift aliasing (Pitfall 3) | HIGH | atan2 discontinuity at ±π is a documented GLSL behavior; standard directional animation pattern |
| Preset ref race (Pitfall 4) | HIGH | Confirmed: R3F performance pitfalls docs; existing ref pattern in ClothMesh.tsx (read directly) |
| URL version byte not branched (Pitfall 5) | HIGH | Confirmed: `void _version` in urlCodec.ts (read directly); behavior when reading past buffer end is deterministic (zeros) |
| Additive amplitude overload (Pitfall 6) | HIGH | Direct math: N sources × full amplitude = N× displacement unless normalized |
| Even-spaced mechanical interference (Pitfall 7) | MEDIUM | Known game dev / shader art pattern; not specific to this codebase |
| Drift on mean angle only (Pitfall 8) | HIGH | Feature requirement states "competing forces" — mean-angle drift contradicts this by design |
| Fragment normal faceting with complex displacement (Pitfall 9) | MEDIUM | Known tradeoff of dFdx/dFdy approach; severity depends on mesh resolution and displacement magnitude |
| setState in tween (Pitfall 10) | HIGH | R3F official pitfalls documentation explicitly warns against this pattern |
| Wind preset enum ordering (Pitfall 11) | HIGH | Same pattern as existing preset, weavePreset, hdriPreset — existing codebase already handles this correctly; must be extended |
| Stale closure array uniform init (Pitfall 12) | HIGH | Confirmed: all existing uniforms are initialized from closure captures in onBeforeCompile (read directly) |
| GLSL ES 1.0 loop bound (Pitfall 13) | MEDIUM | Known GLSL ES 1.0 restriction; Three.js default shader target; may work on ANGLE (Chrome/Edge) but fail elsewhere |

---

## Sources

- Three.js Uniform Types manual: https://threejs.org/docs/#api/en/core/Uniform
- Three.js forum — uniform array declaration: https://discourse.threejs.org/t/passing-in-array-of-vectors-as-a-uniform/14007
- Khronos OpenGL Wiki — Uniform (GLSL): https://www.khronos.org/opengl/wiki/Uniform_(GLSL)
- Three.js GitHub — uniform array issue #389: https://github.com/mrdoob/three.js/issues/389
- Three.js forum — onBeforeCompile madness (compile-once semantics): https://discourse.threejs.org/t/onbeforecompile-madness/10860
- React Three Fiber — Performance Pitfalls (official): https://r3f.docs.pmnd.rs/advanced/pitfalls
- Ben Golus — Distinctive Derivative Differences (dFdx/dFdy artifacts): https://bgolus.medium.com/distinctive-derivative-differences-cce38d36797b
- GLSL ATAN2 documentation (atan2 discontinuity): https://github.com/Yaazarai/GLSL-ATAN2-DOC
- Khronos OpenGL Reference — atan: https://registry.khronos.org/OpenGL-Refpages/gl4/html/atan.xhtml
- Existing codebase: `src/components/ClothMesh.tsx`, `src/utils/urlCodec.ts` (read directly — HIGH confidence for integration-specific pitfalls)
- Prior PITFALLS.md (v1.1, 2026-03-22) — retained pitfalls 1–12 inform context for this milestone

---
*Pitfalls research for: Browser cloth/flag editor — v1.2 Multi-Directional Wind milestone*
*Researched: 2026-03-22*
