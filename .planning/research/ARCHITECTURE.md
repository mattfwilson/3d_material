# Architecture Research

**Domain:** Browser-based 3D cloth material editor — v1.2 Multi-Directional Wind milestone
**Researched:** 2026-03-22
**Confidence:** HIGH (existing codebase read directly; Three.js uniform docs verified; prior v1.1 architecture retained with addendum)

> This file extends the v1.1 architecture document. All v1.1 content is retained below the horizontal
> rule. The new section above the rule covers v1.2 multi-directional wind architecture exclusively.

---

## V1.2 ADDENDUM: Multi-Directional Wind Architecture

### What Already Exists (From Phase 05-01)

The displacement engine is now entirely on the GPU. This is the load-bearing fact for all v1.2 decisions.

| What Exists | Location | Implication for v1.2 |
|-------------|----------|----------------------|
| `uWindDir: vec2` uniform | `CLOTH_UNIFORMS_GLSL` string in `ClothMesh.tsx` | Must be replaced or extended — the string is concatenated at compile time |
| Wind projection: `position.x * uWindDir.x + position.y * uWindDir.y` | `CLOTH_DISPLACEMENT_GLSL` | This is the one line that must become a summation over N source directions |
| `shaderUniformsRef.current` pattern | `ClothMesh.tsx` `useFrame` | Per-frame uniform writes are already established — new uniforms use the same pattern |
| `useMemo([], [])` empty deps | `ClothMesh.tsx` | Cannot change. Any new GLSL must be injected at the same `onBeforeCompile` call. |
| `CLOTH_UNIFORMS_GLSL` exported string | `ClothMesh.tsx` | To add new uniforms, modify this exported string — shader tests import it directly |
| `CLOTH_DISPLACEMENT_GLSL` exported string | `ClothMesh.tsx` | To change displacement logic, modify this exported string |

The constraint that drives every decision below: **the GLSL uniform declarations and displacement formula exist as template strings that are frozen at material creation time.** Adding new uniforms means modifying those strings, which happens inside the empty-deps `useMemo`. New uniform values are still written per-frame via `shaderUniformsRef.current`.

---

### Decision 1: Uniform Strategy — Flat Arrays Over Structs

**Verdict: Use flat uniform arrays. Specifically: `uniform vec2 uWindDirs[4]` and `uniform float uWindWeights[4]`, with a separate `uniform int uWindCount` for the active source count.**

**Why not structs:**
GLSL structs as uniform arrays (`uniform WindSource sources[4]`) are valid GLSL ES 3.0 / WebGL 2 syntax and Three.js supports them via `shader.uniforms.sources = { value: [{ dir: new THREE.Vector2(), weight: 1.0 }, ...] }`. However, the JavaScript-side uniform update pattern using `shaderUniformsRef.current` is already built around named scalar/vector uniforms. Struct array updates require indexing into a JavaScript array of plain objects and calling `.set()` on nested `Vector2` properties — it is more verbose with no benefit for 1–4 sources.

**Why not N separate uniforms (`uWindDir0`, `uWindDir1`, ...):**
Separate uniforms work but require writing the displacement summation loop in GLSL by hand using if-else branches instead of a for loop over the array. GLSL ES does not allow variable loop bounds unless the compiler can statically unroll — but `for (int i = 0; i < uWindCount; i++)` is legal in GLSL ES 3.0 (WebGL 2) because `uWindCount` is a uniform, not a loop-variable-bound from a non-uniform expression. The loop form is cleaner and exactly what the displacement code needs.

**Concrete uniform declarations (replace `CLOTH_UNIFORMS_GLSL` additions):**

```glsl
// Replace:
uniform vec2 uWindDir;

// With:
uniform vec2 uWindDirs[4];    // pre-normalized direction vectors, one per source
uniform float uWindWeights[4]; // relative strength per source, sums to 1.0
uniform int uWindCount;        // active source count: 1-4
uniform float uDirDrift;       // how far each source's angle drifts (radians amplitude)
uniform float uShiftSpeed;     // how fast drift oscillates (time scale)
```

**Why `uWindCount` as int not float:** GLSL ES 3.0 allows `uniform int`. Three.js passes JavaScript integers as `{ value: 2 }` — the renderer maps to `uniform1i`. No issues with this approach (HIGH confidence, Three.js uniform type docs confirmed).

**JavaScript-side uniform values (in `onBeforeCompile`):**

```typescript
shader.uniforms.uWindDirs = {
  value: [
    new THREE.Vector2(1, 0),
    new THREE.Vector2(0, 1),
    new THREE.Vector2(-1, 0),
    new THREE.Vector2(0, -1),
  ]
}
shader.uniforms.uWindWeights = { value: [1.0, 0.0, 0.0, 0.0] }
shader.uniforms.uWindCount = { value: 1 }
shader.uniforms.uDirDrift = { value: 0.0 }
shader.uniforms.uShiftSpeed = { value: 0.5 }
```

Always allocate all 4 entries in both arrays even when `uWindCount < 4`. GLSL array declarations with a fixed size of 4 must have 4 entries in the JavaScript value — the shader simply ignores entries above `uWindCount`.

---

### Decision 2: Direction Drift — CPU Angle Evolution, GPU Projection

**Verdict: Compute drifted angle vectors on the CPU in `useFrame`, write updated `Vector2` values into `uWindDirs` per frame. Do NOT animate angles in GLSL.**

**Why not GPU-side drift (animating angles inside the vertex shader):**
Animating the direction vector inside the vertex shader is tempting — `uTime` is already available. The approach would be: `float driftedAngle = baseAngle + uDirDrift * sin(uTime * uShiftSpeed + sourceIndex * 1.3)`. This works visually but creates a hard decoupling problem: the CPU cannot know what direction the cloth is "currently" experiencing because the angle computation is opaque inside the shader. When the user adjusts `directionSpread` or changes source count, the CPU has no way to set a consistent starting angle for the new configuration. The visual snap would be noticeable.

**Why CPU angle evolution wins:**
- Angles are computed in `useFrame` from `clock.elapsedTime` — same value the shader already sees in `uTime`
- CPU writes updated `Vector2` direction values into `uWindDirs` per frame via `shaderUniformsRef.current`
- Full control over spread, count, and preset transitions — CPU can lerp between configurations smoothly
- Zero additional GLSL complexity — the shader just uses whatever direction vectors it receives

**CPU drift computation shape (in `useFrame`):**

```typescript
// Per source i (0 to windSourceCount-1):
const baseAngle = baseAngleRef.current + i * spreadRef.current
const drift = driftRef.current * Math.sin(clock.elapsedTime * shiftSpeedRef.current + i * 1.618)
const angle = baseAngle + drift
;(u.uWindDirs.value as THREE.Vector2[])[i].set(Math.cos(angle), Math.sin(angle))
```

The golden ratio offset (1.618) between sources ensures the drift oscillations of different sources are phase-offset and feel independent rather than synchronized.

**Spreading sources:** `directionSpread` (radians) is divided evenly between sources centered on the base `windDirection`. For 2 sources with spread π/4: source 0 at `baseAngle - π/8`, source 1 at `baseAngle + π/8`.

---

### Decision 3: GLSL Displacement — Weighted Summation Loop

**The existing single-source wind projection:**

```glsl
float windProj = position.x * uWindDir.x + position.y * uWindDir.y;
float sineDisp = sin(windProj * uFrequency + t) * uAmplitude;
```

**Replace with a weighted sum over active sources:**

```glsl
float sineDisp = 0.0;
for (int i = 0; i < 4; i++) {
  if (i >= uWindCount) break;
  float windProj = position.x * uWindDirs[i].x + position.y * uWindDirs[i].y;
  sineDisp += sin(windProj * uFrequency + t) * uAmplitude * uWindWeights[i];
}
```

The `break` on `i >= uWindCount` is legal in GLSL ES 3.0. The loop runs at most 4 times — static maximum enables GPU compiler to unroll it.

**Interference:** When 2+ sources with different angles contribute to `sineDisp`, their sine waves add coherently where phases align and cancel where phases oppose. This produces natural-looking interference patterns with no additional math.

**fBM turbulence remains unchanged.** The `noiseDisp` calculation (`fbm(noiseCoord) * uTurbulenceIntensity * 0.3`) is already direction-agnostic — it adds organic variation on top of the directional sine regardless of source count.

---

### Decision 4: Named Presets — Parameter Mappings

Presets set the following CPU-side state values, which flow through to uniform writes in `useFrame`:

| Preset | windSourceCount | directionSpread (rad) | shiftSpeed | driftAmplitude | Visual Character |
|--------|----------------|----------------------|------------|----------------|-----------------|
| Calm Breeze | 1 | 0 | 0.1 | 0.15 | Single slow drift, barely shifting |
| Crosswind | 2 | π/3 (60°) | 0.4 | 0.35 | Two competing streams, crossing ripples |
| Storm | 4 | π (180°) | 1.2 | 0.8 | All four sources, chaotic interference |

These values are suggestions for tuning — final values require visual review. They are defined as constants in a new `windPresets.ts` module (not inside `ClothMesh.tsx`).

---

### System Overview (v1.2)

```
┌─────────────────────────────────────────────────────────────────────┐
│                      App.tsx  (State Owner)                          │
│  Adds: windSourceCount, directionSpread, shiftSpeed, driftAmplitude  │
│  Adds: windPreset ('calm' | 'crosswind' | 'storm' | 'custom')        │
│  handleWindPresetChange → sets all 4 wind params atomically           │
│  URL codec update deferred to Phase (URL Codec v2)                   │
└────────────────────────┬─────────────────────────────────────────────┘
                         │ props
                         ▼
┌──────────────────────────────────────────────────────────────────────┐
│  ControlPanel.tsx                                                     │
│  Wind section extended: add source count, spread, shift speed sliders │
│  Add preset buttons: Calm Breeze / Crosswind / Storm                  │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│  Canvas (R3F)                                                         │
│  ┌──────────────────────────────────────────────────────────────┐    │
│  │  Scene.tsx (props pass-through — adds new wind params)        │    │
│  └─────────────────────────┬────────────────────────────────────┘    │
│                             │                                         │
│  ┌──────────────────────────▼────────────────────────────────────┐   │
│  │  ClothMesh.tsx                                                  │   │
│  │  MODIFIED: CLOTH_UNIFORMS_GLSL — replace uWindDir with array   │   │
│  │  MODIFIED: CLOTH_DISPLACEMENT_GLSL — single proj → sum loop    │   │
│  │  NEW props: windSourceCount, directionSpread, shiftSpeed,      │   │
│  │             driftAmplitude (all refs, all read in useFrame)    │   │
│  │  useFrame: angle drift computed per source, writes uWindDirs   │   │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│  New Pure Modules (no React)                                          │
│  src/presets/windPresets.ts — WindPreset type + WIND_PRESETS constant │
└──────────────────────────────────────────────────────────────────────┘
```

---

### Component Responsibilities: New vs Modified

| Component | Change Type | What Changes |
|-----------|------------|--------------|
| `src/presets/windPresets.ts` | NEW | WindPreset type, WIND_PRESETS constant (calm/crosswind/storm) |
| `src/components/ClothMesh.tsx` | MODIFIED | CLOTH_UNIFORMS_GLSL: uWindDir → uWindDirs[4] + uWindWeights[4] + uWindCount + uDirDrift + uShiftSpeed. CLOTH_DISPLACEMENT_GLSL: single projection → for-loop summation. New props + refs. useFrame: drift angle computation per source. |
| `src/components/ControlPanel.tsx` | MODIFIED | Wind section: add source count selector, spread slider, shift speed slider, preset buttons |
| `src/components/Scene.tsx` | MODIFIED | Props pass-through for new wind params |
| `src/App.tsx` | MODIFIED | New useState for windSourceCount, directionSpread, shiftSpeed, driftAmplitude, windPreset; handleWindPresetChange handler |
| `src/utils/urlCodec.ts` | NOT YET — URL codec update is a separate phase | v1 codec unchanged in this milestone |

---

### Integration Points: Exact Uniform Changes

**Removed uniforms (from `CLOTH_UNIFORMS_GLSL`):**

```glsl
uniform vec2 uWindDir;   // ← REMOVE this line
```

**Added uniforms (to `CLOTH_UNIFORMS_GLSL`):**

```glsl
uniform vec2 uWindDirs[4];
uniform float uWindWeights[4];
uniform int uWindCount;
uniform float uDirDrift;
uniform float uShiftSpeed;
```

**Removed initialization (from `onBeforeCompile` in `ClothMesh.tsx`):**

```typescript
shader.uniforms.uWindDir = { value: new THREE.Vector2(...) }
```

**Added initialization (in `onBeforeCompile`):**

```typescript
shader.uniforms.uWindDirs    = { value: [new THREE.Vector2(1,0), new THREE.Vector2(0,1), new THREE.Vector2(-1,0), new THREE.Vector2(0,-1)] }
shader.uniforms.uWindWeights = { value: [1.0, 0.0, 0.0, 0.0] }
shader.uniforms.uWindCount   = { value: 1 }
shader.uniforms.uDirDrift    = { value: 0.0 }
shader.uniforms.uShiftSpeed  = { value: 0.5 }
```

**Removed from `useFrame`:**

```typescript
const windAngleRad = windDirectionRef.current * Math.PI / 180
;(u.uWindDir.value as THREE.Vector2).set(Math.cos(windAngleRad), Math.sin(windAngleRad))
```

**Added to `useFrame` (replaces wind direction update):**

```typescript
const baseAngle = windDirectionRef.current * Math.PI / 180
const count = windSourceCountRef.current
const spread = directionSpreadRef.current
const drift = driftAmplitudeRef.current
const shiftSpd = shiftSpeedRef.current
const dirs = u.uWindDirs.value as THREE.Vector2[]
const weights = u.uWindWeights.value as number[]

for (let i = 0; i < 4; i++) {
  if (i < count) {
    const spreadOffset = count > 1 ? spread * (i / (count - 1) - 0.5) : 0
    const driftOffset = drift * Math.sin(clock.elapsedTime * shiftSpd + i * 1.618)
    const angle = baseAngle + spreadOffset + driftOffset
    dirs[i].set(Math.cos(angle), Math.sin(angle))
    weights[i] = 1.0 / count  // equal weights; could be art-directed
  } else {
    dirs[i].set(0, 0)
    weights[i] = 0.0
  }
}
u.uWindCount.value = count
u.uDirDrift.value = drift
u.uShiftSpeed.value = shiftSpd
```

---

### Build Order

Dependencies drive this order. Each step is independently testable.

#### Step 1: GLSL and Uniform Migration (no new state, no new UI)

1. Modify `CLOTH_UNIFORMS_GLSL` in `ClothMesh.tsx`: remove `uWindDir`, add the 5 new uniforms
2. Modify `CLOTH_DISPLACEMENT_GLSL`: replace single-projection line with for-loop summation
3. Modify `onBeforeCompile` initialization: swap `uWindDir` for the 5 new uniforms
4. Modify `useFrame`: swap wind angle computation for drift-loop computation
5. Add new props and refs for the 4 new params; update `useEffect` syncs

**Validation gate:** At this step, the cloth still works with 1 source (same as before). Set `windSourceCount=1, directionSpread=0, driftAmplitude=0, shiftSpeed=0` and verify the cloth motion is identical to Phase 05-02. The GLSL tests (`ClothMesh.test.tsx`) must all pass with updated GLSL string content.

**Why first:** Zero new UI, zero new state in App.tsx. If the GLSL change breaks something, the blast radius is one component. This is the highest-risk change (GLSL surgery on a working shader) and must be isolated.

#### Step 2: App State + Preset Data

1. Create `src/presets/windPresets.ts` with `WindPreset` type and `WIND_PRESETS` constant
2. Add `windSourceCount`, `directionSpread`, `shiftSpeed`, `driftAmplitude`, `windPreset` to `App.tsx` state
3. Add `handleWindPresetChange` handler in `App.tsx`
4. Wire props through `Scene.tsx`

**Why second:** Shader must be correct before wiring state to it. State is cheap to add; shader bugs are expensive to debug if state is also changing.

#### Step 3: ControlPanel UI

1. Extend Wind section in `ControlPanel.tsx` with 3 new sliders (source count, spread, shift speed)
2. Add Calm Breeze / Crosswind / Storm preset buttons
3. Update tests for new slider count and preset button presence

**Why third:** UI is the last layer to add. It cannot break the GLSL or the state model.

#### Step 4: Visual Review and Preset Tuning

1. Run dev server, exercise all presets and slider combinations
2. Tune `WIND_PRESETS` constant values for visual quality
3. Verify interference patterns at Crosswind and Storm presets are visually compelling

**Note: URL encoding is explicitly out of scope for this milestone.** New wind params are not URL-persisted until a URL Codec v2 phase. Users who share URLs from v1.2 will get the default wind configuration when recipients open the link. This is acceptable and documented behavior.

---

### Data Flow: Direction Drift

```
User drags "Shift Speed" slider
    ↓
App.tsx setState(shiftSpeed)
    ↓
useEffect syncs shiftSpeedRef.current = shiftSpeed
    ↓
useFrame (each frame):
  baseAngle = windDirectionRef.current * π/180
  for i in 0..windSourceCount:
    driftOffset = driftAmplitude * sin(clock.elapsedTime * shiftSpeed + i * 1.618)
    angle = baseAngle + spreadOffset + driftOffset
    uWindDirs[i].set(cos(angle), sin(angle))
    ↓
GPU receives updated uWindDirs[4] via uniform upload
    ↓
Vertex shader: sineDisp = Σ sin(pos · uWindDirs[i] * uFrequency + t) * uAmplitude * uWindWeights[i]
    ↓
Displaced vertices → flat-shaded normals via dFdx/dFdy → rendered frame
```

### Data Flow: Preset Selection

```
User clicks "Crosswind" button
    ↓
ControlPanel calls onWindPresetChange('crosswind')
    ↓
App.tsx handleWindPresetChange('crosswind'):
  setWindPreset('crosswind')
  setWindSourceCount(WIND_PRESETS.crosswind.sourceCount)      // 2
  setDirectionSpread(WIND_PRESETS.crosswind.directionSpread)  // π/3
  setShiftSpeed(WIND_PRESETS.crosswind.shiftSpeed)            // 0.4
  setDriftAmplitude(WIND_PRESETS.crosswind.driftAmplitude)    // 0.35
    ↓
useEffect syncs all 4 refs on next tick
    ↓
useFrame: drift loop uses new param values → uWindDirs updated
    ↓
Cloth transitions smoothly to crosswind pattern within 1-2 seconds of drift
```

---

### Anti-Patterns

#### Anti-Pattern 1: Animating Angle Drift Inside the GLSL Vertex Shader

**What people do:** Compute drifted direction as `baseAngle + uDirDrift * sin(uTime * uShiftSpeed + float(i) * 1.618)` entirely within the vertex shader, passing only a static `uBaseAngle` from the CPU.

**Why it's wrong:** The CPU loses visibility into current direction state. On preset change, the CPU cannot lerp from "current" to "target" angles because it doesn't know what the current angle is (it's inside the GPU). Visual snaps occur on preset switch. Debugging wind behavior requires shader inspection tools rather than console logging.

**Do this instead:** Compute all angle arithmetic on CPU in `useFrame`. Write normalized `vec2` direction vectors to `uWindDirs` per frame. The shader only receives pre-baked direction vectors and does not compute angles itself.

#### Anti-Pattern 2: Adding `windSourceCount` to the `useMemo` Dependencies Array

**What people do:** Pass `windSourceCount` as a prop, notice the GLSL loop limit has changed, and add it to `useMemo`'s deps to "make it reactive."

**Why it's wrong:** Adding any value to `useMemo([], [deps])` triggers a complete shader recompile when that value changes. The GLSL loop bound is a static `4` (always loops up to 4, breaking early via `uWindCount`). The active count is controlled by the `uWindCount` uniform, not the GLSL loop bound. No recompile is needed for source count changes.

**Do this instead:** Keep `useMemo([], [])` with empty deps. Write `u.uWindCount.value = count` in `useFrame`. The for-loop in GLSL always iterates up to 4 and breaks early based on the uniform value.

#### Anti-Pattern 3: Using Variable Loop Bounds in GLSL

**What people do:** Write `for (int i = 0; i < uWindCount; i++)` treating `uWindCount` as a loop terminator.

**Why it's wrong:** GLSL ES 2.0 (WebGL 1) does not allow loop bounds that depend on uniforms — requires constant or constant-expression bounds. However, this codebase uses Three.js r153+ which targets WebGL 2 / GLSL ES 3.0 by default, and GLSL ES 3.0 does allow this. The safe pattern regardless of WebGL version is `for (int i = 0; i < 4; i++) { if (i >= uWindCount) break; ... }` — this is the recommended form above and is broadly compatible.

**Do this instead:** Use `for (int i = 0; i < 4; i++) { if (i >= uWindCount) break; ... }` — static upper bound, runtime exit condition.

#### Anti-Pattern 4: Equal Weight Distribution at All Times

**What people do:** Fix weights as `1.0 / windSourceCount` for equal contribution from all sources.

**Why it's fine for MVP but limiting later:** Equal weights produce symmetric interference. For a richer Storm preset, slightly unequal weights (e.g., one dominant source + three weaker ones) produce more natural asymmetric turbulence. The `uWindWeights` array exists precisely to allow this without code changes. For v1.2, equal weights are correct. If presets need tuning, adjust `WIND_PRESETS` weight definitions without touching the GLSL.

---

### Pitfalls Specific to v1.2 (New, Extends PITFALLS.md)

#### Pitfall A: GLSL String Tests Break on Uniform Rename

**What goes wrong:** `ClothMesh.test.tsx` imports `CLOTH_UNIFORMS_GLSL` and asserts it contains `'uWindDir'`. After replacing `uWindDir` with `uWindDirs[4]`, these tests fail immediately.

**Prevention:** Before modifying the GLSL strings, update the test assertions first (TDD order). The tests become the specification: update assertions to expect `uWindDirs` and `uWindCount`, run tests to confirm failure, then modify the GLSL strings to pass.

#### Pitfall B: Three.js Array Uniform Value Must Be Pre-allocated to Fixed Size

**What goes wrong:** Initializing `uWindDirs` with only `windSourceCount` entries (e.g., 2 for Crosswind) rather than always 4. When `windSourceCount` later increases to 4, the `value` array has only 2 `Vector2` objects. The GPU uniform upload attempts to write 4 vectors but only 2 exist in the JavaScript array — Three.js silently uploads garbage or zeros for the missing entries.

**Prevention:** Always allocate all 4 `Vector2` objects in `onBeforeCompile`. The `useFrame` loop writes to all 4 indices on every frame, zeroing out the inactive ones (`dirs[i].set(0,0), weights[i] = 0.0`). The GLSL ignores them because `i >= uWindCount` breaks early.

#### Pitfall C: `windDirection` (Existing Prop) Must Remain as the Base Angle

**What goes wrong:** The existing `windDirection` prop (degrees, used to compute base wind angle) is a pre-existing user control wired through App → Scene → ClothMesh. The v1.2 drift system centers all sources around this base angle. If the existing `windDirection` slider is removed or its URL encoding changed, existing shared URLs break.

**Prevention:** Keep `windDirection` exactly as-is. The new `directionSpread` param is additive on top of it. In `useFrame`, the existing `windDirectionRef.current * Math.PI / 180` becomes the `baseAngle` that all sources are spread around. Do not rename or remove `windDirection`.

#### Pitfall D: Interference Amplitude Can Exceed `uAmplitude` Limit

**What goes wrong:** With 4 equal-weight sources each contributing `uAmplitude * 0.25`, the maximum constructive interference is `uAmplitude` (same as 1 source). However, if weights are tuned unevenly (e.g., `[0.6, 0.2, 0.1, 0.1]`), the dominant source alone contributes `0.6 * uAmplitude`. Combined with the fBM noise displacement (`fbm * turbulenceIntensity * 0.3`), total displacement can exceed the left-pinning assumption and look like the cloth is stretching rather than waving.

**Prevention:** At equal weights (`1/N`), total sine amplitude is bounded by `uAmplitude` — this is correct and identical to 1-source behavior at maximum constructive interference. Document that unequal weight tuning in `WIND_PRESETS` should keep `sum(weights) == 1.0` for amplitude consistency.

---

### Scaling Considerations

This is a single-user browser tool. The v1.2 multi-source additions are negligible in cost.

| Concern | 1 Source (Current) | 4 Sources (v1.2 Storm) |
|---------|-------------------|------------------------|
| GPU vertex shader cost | 1 sine + fBM | 4 sines + fBM — ~3× sine math; still negligible vs fBM |
| CPU `useFrame` angle math | 1 trig call | 4 trig calls — ~0.002ms total |
| Uniform upload bandwidth | 1 vec2 per frame | 5 uniforms per frame (vec2[4] + float[4] + int) — still sub-microsecond |
| GLSL compile time | Baseline | Same shader program — loop is static; no recompile on source count change |

The 4-source fBM noise dominates the GPU vertex cost by approximately 20:1 compared to the additional sine evaluations. Multi-source wind is effectively free.

---

## Sources

- Three.js uniform types manual — https://threejs.org/docs/index.html#api/en/core/Uniform (HIGH confidence — official docs)
- Three.js forum: Passing arrays of vectors as uniforms — https://discourse.threejs.org/t/passing-in-array-of-vectors-as-a-uniform/14007 (HIGH confidence — confirmed against official docs)
- Three.js uniform types reference — https://threejs.org/manual/en/uniform-types.html (HIGH confidence — official manual)
- GLSL ES 3.0 loop control flow — https://www.khronos.org/registry/OpenGL/specs/es/3.0/GLSL_ES_Specification_3.00.pdf (HIGH confidence — Khronos spec)
- NVIDIA GPU Gems 3 Ch.6: GPU-Generated Procedural Wind Animations — https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-6-gpu-generated-procedural-wind-animations-trees (MEDIUM confidence — patterns applicable, no multi-source specifics)
- Existing codebase: `src/components/ClothMesh.tsx` (05-01 GPU shader migration), `.planning/phases/05-turbulent-wind-physics/05-01-SUMMARY.md`, `.planning/research/PITFALLS.md` — read directly (HIGH confidence)

---

---

## V1.1 CONTENT (Fabric Realism Milestone) — Retained Below

**Domain:** Browser-based 3D cloth material editor — fabric realism milestone (v1.1)
**Researched:** 2026-03-22
**Confidence:** HIGH (existing codebase read directly; all libraries verified via official sources)

---

## Context: What Already Exists

The existing architecture is well-understood from source inspection. These facts drive all integration decisions.

| Component | Current State | Integration Touch Points |
|-----------|--------------|--------------------------|
| `App.tsx` | Owns all state as 19 flat `useState` calls; writes URL on every change (400ms debounce) | Add fabricType + 3 physics params as new state; extend URL codec |
| `ClothMesh.tsx` | GPU shader displacement via `onBeforeCompile`; wind formula: `sin(windProj * uFrequency + t) * uAmplitude + fBM turbulence` | The uniform injection and displacement GLSL are the surgical points for v1.1 physics |
| `useWeaveTexture.ts` | Returns `DataTexture` via `useMemo`; sine warp+weft normal map | Extended with per-fabric cases; velvet needs noise-based normal generation |
| `urlCodec.ts` | Binary float32 base64url; version byte at offset 0; currently v1, 19 floats | Increment version byte to v2; append 4 new float slots |
| `Scene.tsx` | Wires geometryRef + material to ClothMesh; sets up HDRI environment | Receives new props; passes fabricType + physics params through |
| `ControlPanel.tsx` | Flat slider list, one section per domain | Add fabric preset picker section + 3 physics sliders |

---

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                      App.tsx  (State Owner)                          │
│  useState x23: physics, geometry, visual, fabricType, fabricPhysics  │
│  URL codec read/write (debounced 400ms)                              │
└────────────┬──────────────────────────────┬─────────────────────────┘
             │ props                         │ props
             ▼                              ▼
┌──────────────────────┐     ┌───────────────────────────────────────┐
│  ControlPanel.tsx    │     │           Canvas (R3F)                 │
│  All sliders         │     │  ┌─────────────────────────────────┐  │
│                      │     │  │         Scene.tsx                │  │
│  NEW: FabricPreset   │     │  │  HDRI, Camera, ClothMesh         │  │
│       picker         │     │  └──────────┬──────────────────────┘  │
│  NEW: Stiffness /    │     │             │                          │
│       Weight /       │     │  ┌──────────▼──────────────────────┐  │
│       Damping sliders│     │  │       ClothMesh.tsx              │  │
└──────────────────────┘     │  │                                  │  │
                             │  │  MODIFIED: noise wind formula    │  │
                             │  │  NEW: stiffness/weight/damping   │  │
                             │  │  NEW: conditional material       │  │
                             │  └──────────┬──────────────────────┘  │
                             │             │                          │
                             │  ┌──────────▼──────────────────────┐  │
                             │  │  useWeaveTexture.ts (extended)   │  │
                             │  │  Silk/Denim/Canvas/Velvet cases  │  │
                             │  └─────────────────────────────────┘  │
                             └───────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                  New Pure Modules (no React)                          │
│  src/presets/fabricPresets.ts — typed preset definitions              │
└─────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | New vs Modified |
|-----------|---------------|-----------------|
| `App.tsx` | State owner; URL encode/decode; preset handlers | MODIFIED — add fabricType + 3 physics params |
| `ControlPanel.tsx` | All user controls; fabric preset picker | MODIFIED — new fabric section |
| `Scene.tsx` | R3F scene graph; props pass-through | MODIFIED — new props forwarded |
| `ClothMesh.tsx` | GPU shader displacement; material assignment | MODIFIED — physics + material switch |
| `useWeaveTexture.ts` | Per-fabric normal map DataTexture | MODIFIED — add velvet + refine silk case |
| `fabricPresets.ts` | Typed definitions: physics + shader params per fabric | NEW |
| `urlCodec.ts` | Binary encode/decode of all serializable params | MODIFIED — v2 format |

---

## Recommended Project Structure

```
src/
├── components/
│   ├── ClothMesh.tsx        # MODIFIED
│   ├── ControlPanel.tsx     # MODIFIED
│   └── Scene.tsx            # MODIFIED
├── hooks/
│   └── useWeaveTexture.ts   # MODIFIED — add velvet case
├── presets/
│   ├── fabricPresets.ts     # NEW — FabricType + FABRIC_PRESETS constant
│   └── windPresets.ts       # NEW (v1.2) — WindPreset + WIND_PRESETS constant
├── utils/
│   └── urlCodec.ts          # MODIFIED — v2 codec
└── App.tsx                  # MODIFIED
```

### Structure Rationale

- **presets/**: Single source of truth for all preset definitions; both App.tsx (handler) and ControlPanel.tsx (UI display) import from here — no duplication
- **hooks/**: Keeps texture generation out of ClothMesh; `useMemo` re-runs only when fabricType or texture params change

---

## Architectural Patterns

### Pattern 1: Surgical Replacement Inside Exported GLSL String Constants

**What:** The displacement and uniform GLSL exist as exported string constants (`CLOTH_UNIFORMS_GLSL`, `CLOTH_DISPLACEMENT_GLSL`). Modifications to wind behavior are made by editing these strings. Tests import the strings directly for assertion without running WebGL.

**When to use:** Any time the shader must be extended — new uniforms, changed formula, new noise function. The pattern is already established; follow it.

**Trade-offs:** Concatenated GLSL strings are harder to syntax-check than .glsl files. Accepted tradeoff for the existing codebase — changing to .glsl files with vite-plugin-glsl is a future enhancement.

### Pattern 2: Typed Preset Object

**What:** A single constant object per preset type containing all parameter defaults. When a preset is selected, App.tsx dispatches all values simultaneously.

**When to use:** Multiple params need to change atomically when the user picks a preset type. Applies equally to fabric presets (v1.1) and wind presets (v1.2).

**Trade-offs:** Keeps the flat state model intact (no refactoring needed). The preset object is the only coupling point between UI and values.

### Pattern 3: Physics Props Mapped to Wave-Model Knobs

**What:** For fabric physics (v1.1), stiffness/weight/damping map to wave-model behaviors rather than constraint physics. Not physically rigorous, but visually distinct per fabric type.

**When to use:** When the physics model is wave-based and a full Verlet constraint rewrite is out of scope.

### Pattern 4: Per-Fabric Shader Realism via MeshPhysicalMaterial

**What:** Velvet and silk visual character achieved via `MeshPhysicalMaterial` properties (sheen, sheenRoughness, roughness, anisotropy) combined with fabric-specific normal maps. Custom GLSL via three-custom-shader-material is a conditional upgrade only if standard PBR proves insufficient.

---

## Data Flow

### Wind Direction Drift (v1.2)

```
User adjusts "Direction Spread" or "Shift Speed" slider
    ↓
App.tsx setState → useEffect syncs ref
    ↓
useFrame: drift angle computed per source, uWindDirs[i].set() called for each
    ↓
GPU receives updated uniform vec2 array each frame
    ↓
Vertex shader: weighted sum of sine projections over active sources
    ↓
Displaced vertices → flat-shaded dFdx/dFdy normals → rendered frame
```

### URL Codec: v2 Extension (v1.1)

```
Current v1: 1 version byte + 19 float32s = 77 bytes
New v2:     1 version byte + 23 float32s = 93 bytes

New float slots (appended at end):
  [19] fabricType index (silk=0, denim=1, canvas=2, velvet=3)
  [20] stiffness (0.0-1.0)
  [21] weight (0.0-1.0)
  [22] damping (0.0-1.0)

Note: v1.2 wind params NOT in URL yet — deferred to URL Codec v2 phase
```

---

## Integration Points

### New vs Modified: Explicit Summary (v1.2 additions)

| File | Change Type | What Changes |
|------|------------|--------------|
| `src/presets/windPresets.ts` | NEW | WindPreset type + WIND_PRESETS constant (calm/crosswind/storm) |
| `src/components/ClothMesh.tsx` | MODIFIED | CLOTH_UNIFORMS_GLSL: uWindDir → array uniforms. CLOTH_DISPLACEMENT_GLSL: for-loop summation. New props/refs. useFrame drift loop. |
| `src/components/ControlPanel.tsx` | MODIFIED | Wind section: 3 new sliders + 3 preset buttons |
| `src/components/Scene.tsx` | MODIFIED | Pass-through for 4 new wind params |
| `src/App.tsx` | MODIFIED | 5 new useState; handleWindPresetChange |
| `src/utils/urlCodec.ts` | NOT CHANGED in v1.2 | Wind params deferred to URL Codec v2 phase |

---

## Anti-Patterns

### Anti-Pattern 1: Introducing a Global State Store

**What people do:** Add Zustand/Jotai/Context because "there are a lot of params now."
**Why it's wrong:** Flat `useState` in `App.tsx` works cleanly at this param count. A store adds indirection and makes the URL codec sync harder.
**Do this instead:** Continue flat `useState`. If unmanageable, use `useReducer` with a typed state object — but that is a refactor milestone, not this one.

### Anti-Pattern 2: Adding `useMemo` Dependencies for Shader Params

**What people do:** Add `windSourceCount` or any new wind param to the `useMemo` deps array.
**Why it's wrong:** Triggers a complete shader recompile on every preset change or slider drag.
**Do this instead:** Keep `useMemo([], [])` empty. All dynamic values flow through uniform writes in `useFrame`.

### Anti-Pattern 3: Reordering URL Codec Float Slots

**What people do:** Clean up the float layout when extending — swapping positions for "logical" ordering.
**Why it's wrong:** Existing shared v1 URLs decode garbage values.
**Do this instead:** Only append new floats at positions 19+. Never reorder existing slots.

---

## Sources

- Three.js uniform types manual — https://threejs.org/manual/en/uniform-types.html (HIGH confidence — official)
- Three.js forum: vector array uniforms — https://discourse.threejs.org/t/passing-in-array-of-vectors-as-a-uniform/14007 (HIGH confidence — confirmed against docs)
- THREE-CustomShaderMaterial — https://github.com/FarazzShaikh/THREE-CustomShaderMaterial (HIGH confidence — official)
- KHR_materials_sheen spec — https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_sheen/README.md (HIGH confidence — Khronos)
- Existing codebase: ClothMesh.tsx, App.tsx, urlCodec.ts, Scene.tsx, useWeaveTexture.ts, 05-01-SUMMARY.md (HIGH confidence — read directly)

---

*Architecture research for: 3D cloth material editor — multi-directional wind milestone (v1.2), extending v1.1 fabric realism*
*Researched: 2026-03-22*
