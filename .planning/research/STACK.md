# Technology Stack

**Project:** 3D Material Editor (Cloth/Flag Simulation)
**Researched:** 2026-03-19 (v1.0) / 2026-03-22 (v1.1 additions) / 2026-03-22 (v1.2 additions)
**Research mode:** v1.2 section verified with Three.js official docs, WebFetch on forum threads, direct file reads of ClothMesh.tsx and urlCodec.ts.

---

## v1.2 Multi-Directional Wind — New Dependencies and GLSL Patterns

> The existing stack is validated and unchanged. This section documents only what is **added or changed** for v1.2.
> Existing runtime: React 19, React Three Fiber ^9.5, Three.js ^0.183.2, @react-three/drei ^10.7.7, Tailwind 4.
> Existing GPU shader: `onBeforeCompile` patching `MeshPhysicalMaterial` vertex shader, uniforms captured via `shaderUniformsRef`, updated per-frame in `useFrame`.

### No New Runtime Dependencies Required

| Feature | Why No New Dependency |
|---------|----------------------|
| Multiple wind source directions | GLSL uniform arrays (`uniform vec2 uWindDirs[4]`) — no library needed |
| Organic direction drift over time | The existing 3D simplex noise (`snoise`) already in `ClothMesh.tsx` is sampled on the time axis — no new noise library needed |
| Named wind presets (Calm Breeze, Crosswind, Storm) | TypeScript `const` maps bundled as data, same pattern as geometry presets |
| Direction shift speed / spread controls | New `float` uniforms written by `useFrame` — code-only change |
| URL encoding of new parameters | `urlCodec.ts` version bump + additional float fields — code-only change |

**Confidence: HIGH** — confirmed by direct reads of `ClothMesh.tsx` (already has snoise + fBM GLSL), `urlCodec.ts` (float32 append pattern), Three.js uniform array docs.

---

### GLSL Patterns for v1.2

#### Pattern 1: Fixed-Size Uniform Arrays for Multiple Wind Sources

GLSL requires compile-time constant array sizes. The correct approach is declare at maximum capacity (4) and control active count with a uniform int.

**GLSL declaration** (prepended in `CLOTH_UNIFORMS_GLSL`):

```glsl
#define MAX_WIND_SOURCES 4
uniform vec2  uWindDirs[MAX_WIND_SOURCES];      // normalized direction vectors
uniform float uWindStrengths[MAX_WIND_SOURCES]; // per-source weight 0.0-1.0
uniform int   uWindCount;                       // active sources: 1-4
```

**Three.js JavaScript side** (in `onBeforeCompile`):

```typescript
shader.uniforms.uWindDirs = {
  value: [
    new THREE.Vector2(1, 0),
    new THREE.Vector2(0, 1),
    new THREE.Vector2(-1, 0),
    new THREE.Vector2(0, -1),
  ]
}
shader.uniforms.uWindStrengths = { value: [1.0, 0.0, 0.0, 0.0] }
shader.uniforms.uWindCount = { value: 1 }
```

**Per-frame mutation** (in `useFrame` — mutate in-place, not replace):

```typescript
const dirs = u.uWindDirs.value as THREE.Vector2[]
dirs[0].set(Math.cos(angle0), Math.sin(angle0))
dirs[1].set(Math.cos(angle1), Math.sin(angle1))
u.uWindCount.value = activeCount
```

Mutating `.set()` on existing `Vector2` instances — not replacing the array reference — is the correct pattern. Three.js reads `.value` by reference each frame; replacing the array breaks the uniform binding.

**Confidence: HIGH** — confirmed via Three.js uniform-types docs and discourse.threejs.org thread on vector array uniforms.

---

#### Pattern 2: Wind Force Superposition in the Vertex Shader

Multiple wind directions are combined by summing their directional projections before passing to the existing sine + fBM displacement. This is the pattern used by Crysis vegetation (GPU Gems 3) and is the standard additive approach.

**GLSL displacement logic** (replaces the single `windProj` line in `CLOTH_DISPLACEMENT_GLSL`):

```glsl
// Sum contributions from all active wind sources
float windProj = 0.0;
for (int i = 0; i < MAX_WIND_SOURCES; i++) {
  if (i >= uWindCount) break;
  windProj += (position.x * uWindDirs[i].x + position.y * uWindDirs[i].y)
              * uWindStrengths[i];
}
float sineDisp = sin(windProj * uFrequency + t) * uAmplitude;
```

WebGL2 (GLSL 300 es, which Three.js r183 targets by default) supports dynamic loop termination via `break` on a uniform comparison — no unrolling restriction.

**Confidence: HIGH** — WebGL2 fundamentals docs confirm dynamic indexing and loop break on uniform; Three.js r0.183 uses WebGL2 renderer.

---

#### Pattern 3: Organic Direction Drift via CPU-Side Noise

Wind direction drift is computed **on the CPU in `useFrame`** by sampling the existing `snoise`-equivalent using `Math.sin` + slow time offsets, then writing updated `uWindDirs` uniform values. This avoids adding GPU-side angle rotation logic and keeps all direction state visible and URL-serializable.

The pattern is a 2D Lissajous-style slow drift: each source's angle evolves as:

```typescript
// angle for source i drifts using offset sine waves at different phases
const angle = baseAngle
  + Math.sin(t * shiftSpeed + i * 2.094) * (spreadRadians / 2)
```

`2.094` is `2π/3` — evenly phases apart 3 sources. For 4 sources use `π/2` (`1.571`). The `shiftSpeed` uniform controls tempo; `spreadRadians` is `spreadDegrees * π / 180`.

This is pure arithmetic — no new noise library call, deterministic, immediately URL-serializable by storing `baseAngle`, `spreadDegrees`, and `shiftSpeed`.

**Confidence: MEDIUM** — pattern is derived from standard procedural animation technique (Lissajous phase offset); exact formula is this project's design decision, not an external specification.

---

#### Pattern 4: Preserving the onBeforeCompile Ref Pattern

The existing `shaderUniformsRef` captures `shader.uniforms` at compile time. Array uniforms follow the same pattern — the ref holds the same `shader.uniforms` object, which contains `uWindDirs.value` as the `Vector2[]` array. Mutating elements of that array in `useFrame` propagates automatically.

New prop refs needed (following the existing `windDirectionRef`, `turbulenceIntensityRef` pattern):

```typescript
const windCountRef = useRef(windCount)
const windSpreadRef = useRef(windSpread)
const windShiftSpeedRef = useRef(windShiftSpeed)
```

No changes to `useMemo(() => ..., [])` empty-deps material creation. New uniforms are initialized in `onBeforeCompile` with initial values; all per-frame updates go through `useFrame`.

**Confidence: HIGH** — pattern confirmed by direct read of `ClothMesh.tsx` lines 171-191.

---

### URL Codec Extension for v1.2

The existing `urlCodec.ts` uses a binary Float32Array (version byte + N × float32) pattern. Extension approach:

1. Bump version byte from `1` to `2`
2. Append new float fields after the existing 19:

| Field Index | Field | Notes |
|-------------|-------|-------|
| 19 | `windCount` | Stored as float, read back with `Math.round()` |
| 20 | `windSpread` | Degrees, 0–180 |
| 21 | `windShiftSpeed` | Normalized 0–1 |
| 22 | `windPreset` | Index into `['calm', 'crosswind', 'storm', 'custom']` |

Decoder remains backward compatible: `if (floats.length > 19)` guard, same as existing pattern. Old URLs (version 1) decode to defaults for new fields.

Buffer size: `1 + 23 × 4 = 93 bytes` → ~124 base64url chars (was ~103).

**Confidence: HIGH** — confirmed by direct read of `urlCodec.ts` encode/decode pattern.

---

### What NOT to Use (v1.2)

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| WebGPU compute shaders for wind direction evolution | Massive overkill — direction drift is 4 `Math.sin` calls per frame; WebGPU also requires async adapter init and Safari compatibility risk | CPU `useFrame` arithmetic |
| Physics engines (cannon-es, rapier, ammo) | Designed for rigid bodies + constraints, not procedural displacement shaders; would require replacing the entire GPU vertex shader approach with CPU Verlet position data | Existing fBM vertex shader + per-frame uniform writes |
| `dat.gui` / Leva for wind source controls | Incompatible with the custom Tailwind slider UI already established in the project | Existing ControlPanel slider pattern |
| Dynamic GLSL recompilation to change array size | `material.needsUpdate = true` triggers full shader recompile (expensive stall, visible frame drop); fixed-size array with `uWindCount` avoids this entirely | Fixed `MAX_WIND_SOURCES 4` with `uWindCount` uniform |
| Replacing `uWindDir vec2` with separate `uWindDirs[4]` via shader recompile | onBeforeCompile runs once at material creation; adding new uniforms later requires material destruction + recreation causing a visible stall | Initialize all 4 slots in the original `onBeforeCompile`, use `uWindCount` to activate |
| TSL (Three.js Shading Language) | Still experimental in r0.183; not compatible with `onBeforeCompile` pattern; would require rewriting the entire cloth shader | Existing `onBeforeCompile` string injection |

---

### Alternatives Considered (v1.2)

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Fixed `MAX_WIND_SOURCES 4` array + `uWindCount` | Separate uniforms `uWindDir0`, `uWindDir1` etc. | Never for this project — 4 separate uniforms vs. array is worse in every dimension: verbose GLSL declaration, ugly JS loop logic, harder to add sources dynamically |
| CPU-side angle drift (Lissajous phase offset) | GPU-side angle drift in vertex shader using snoise on angle | Only if direction needs to vary per-vertex (e.g. swirling vortex); for uniform directional wind with whole-cloth drift, CPU is correct — keeps drift state URL-serializable |
| Single `urlCodec.ts` binary format extension | Separate URL param for wind state | Only if you need human-readable URL params; binary base64 is already established and more compact |

---

### Version Compatibility (v1.2)

| Pattern / API | Three.js Version | Notes |
|---------------|-----------------|-------|
| `uniform vec2 uWindDirs[4]` + dynamic loop | `^0.183.2` (WebGL2 / GLSL 300 es) | Dynamic loop indexing requires WebGL2; Three.js uses WebGL2 by default since r118 |
| Mutating `Vector2[]` array elements in `useFrame` | All Three.js versions | Mutation via `.set()` — does not replace array reference |
| `uniform int uWindCount` in vertex shader | `^0.183.2` | Integer uniforms supported in GLSL 300 es; Three.js uniform type inference handles `int` automatically |

---

### Integration Points (v1.2)

**ClothMesh.tsx — `CLOTH_UNIFORMS_GLSL` constant:**
Add `#define MAX_WIND_SOURCES 4` and the three new uniform declarations. Remove the existing `uniform vec2 uWindDir` (replaced by array).

**ClothMesh.tsx — `CLOTH_DISPLACEMENT_GLSL` constant:**
Replace the single `windProj` line with the summation loop.

**ClothMesh.tsx — `onBeforeCompile`:**
Remove `shader.uniforms.uWindDir = ...`. Add `uWindDirs`, `uWindStrengths`, `uWindCount` initialization.

**ClothMesh.tsx — `useFrame`:**
Replace `u.uWindDir.value` mutation with array element mutation + Lissajous drift computation.

**ClothMesh.tsx — props:**
Remove `windDirection: number`. Add `windCount: number`, `windSpread: number`, `windShiftSpeed: number`, `windPreset: WindPresetKey`.

**urlCodec.ts:**
Add `windCount`, `windSpread`, `windShiftSpeed`, `windPreset` to `AppState`. Extend `encode()` / `decode()` with 4 new float fields at indices 19–22. Bump version byte to `2`.

**App.tsx / Scene.tsx:**
Add 4 new state fields threaded down to `ClothMesh` and `ControlPanel`. ControlPanel gets a Wind Sources section alongside the existing Wind section.

---

### Sources (v1.2)

- Project `src/components/ClothMesh.tsx` — direct read confirming existing GLSL constants, uniform names, `shaderUniformsRef` pattern, `useFrame` mutation approach (HIGH)
- Project `src/utils/urlCodec.ts` — direct read confirming binary float32 append/version-bump extension pattern (HIGH)
- Project `package.json` — confirmed Three.js `^0.183.2`, no existing physics engine dependency (HIGH)
- https://threejs.org/manual/en/uniform-types.html — confirmed `uniform vec2 arr[4]` uses `{ value: [new Vector2(), ...] }`, mutation by element `.set()` (HIGH)
- https://discourse.threejs.org/t/passing-in-array-of-vectors-as-a-uniform/14007 — confirmed array-of-Vector2 pattern and `.value` wrapper requirement (HIGH)
- https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis — Crysis additive wind summation pattern (MEDIUM — 2007, but the additive superposition math is foundational)
- https://webgl2fundamentals.org/webgl/lessons/webgl2-whats-new.html — confirmed WebGL2 removes loop restriction, supports dynamic uniform array indexing (HIGH)
- https://www.khronos.org/opengl/wiki/Uniform_(GLSL) — uniform array sizing rules, compile-time constant requirement (HIGH)

---

## v1.1 Fabric Realism — New Dependencies Only

> The existing stack is validated. This section documents only what is **added** for v1.1.
> Existing: React 19, React Three Fiber ^9.5, Three.js ^0.183, @react-three/drei ^10.7.7, Tailwind 4, Vite 8, Vitest 4.

### New Runtime Dependencies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `simplex-noise` | ^4.0.3 | Turbulent wind physics — supplies 2D noise values for per-vertex displacement in the CPU Verlet loop | Zero dependencies, 2KB gzipped, native ESM + TypeScript, ~73M 2D samples/sec. Tree-shakeable: only `createNoise2D` is imported. v4 functional API (`createNoise2D()`) is idiomatic with the project's ESM-first Vite setup. Last release July 2024. |
| `three-custom-shader-material` | ^6.4.0 | Inject per-fabric GLSL fragments into MeshPhysicalMaterial without replacing its PBR lighting | Peer dep `three >= 0.159` — fully compatible with project's `^0.183`. v6 has negligible init cost. Exposes `csm_DiffuseColor`, `csm_Roughness`, vertex position hooks. Works as JSX material in R3F identically to `<meshPhysicalMaterial>`. |

### No New Dependencies Required For

| Feature | Reason |
|---------|--------|
| Fabric physics (stiffness / damping / weight) | Plain numeric multipliers in the existing CPU Verlet loop — code-only change |
| Named fabric presets (Silk / Denim / Canvas / Velvet) | TypeScript `const` maps bundled as data; slots into existing `urlCodec.ts` |
| Silk shader | `sheen`, `sheenColor`, `sheenRoughness` already wired in `ClothMesh.tsx` — tuning only |
| Denim shader | `roughness` + `normalMap` already wired in `ClothMesh.tsx` — tuning only |
| Canvas shader | Same as denim, different normalScale and roughness values |
| Velvet shader | Needs CSM (above) for rim-darkening GLSL term; base sheen properties alone are insufficient for nap effect |

### Installation (v1.1 additions only)

```bash
npm install simplex-noise three-custom-shader-material
```

No new dev dependencies. `three-custom-shader-material` ships its own TypeScript declarations. `@types/three` already covers all Three.js types.

---

### Alternatives Considered (v1.1)

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| `simplex-noise` ^4.0.3 | `three/addons/math/SimplexNoise.js` (bundled) | Only if zero new packages is a hard constraint; trade-offs: class-based API, no seeding support, no TypeScript types, 2005-era implementation |
| `three-custom-shader-material` ^6.4.0 | `material.onBeforeCompile` | Never for this project — onBeforeCompile requires regex-patching compiled shader strings, fragile across Three.js minor versions, incompatible with Vite HMR |
| `three-custom-shader-material` ^6.4.0 | Full custom `ShaderMaterial` | Only if PBR lighting were being replaced entirely; not applicable here — the goal is to extend, not replace |

### What NOT to Use (v1.1)

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `noisejs` (josephg) | CommonJS only, no TypeScript, last commit 2013 | `simplex-noise` ^4 |
| `@react-three/drei` `shaderMaterial` for fabric effects | Replaces the entire material — loses PBR sheen/roughness pipeline already wired in ClothMesh.tsx | `three-custom-shader-material` wrapping `MeshPhysicalMaterial` |
| GPU compute / WebGL noise textures | Overkill — simulation is CPU-side Verlet; switching to GPU requires full architecture change | CPU-side `simplex-noise` sampling in `useFrame` |
| `lamina` (pmndrs) | Archived/unmaintained since 2023; CSM is the maintained successor | `three-custom-shader-material` |
| `open-simplex-noise` | Less maintained, larger bundle, no practical advantage for 2D wind sampling | `simplex-noise` |

### Version Compatibility (v1.1 additions)

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| `simplex-noise` ^4.0.3 | Vite 8, native ESM | No configuration needed; tree-shakeable |
| `three-custom-shader-material` ^6.4.0 | `three >= 0.159` | Project uses `^0.183` — fully in range |
| `three-custom-shader-material` ^6.4.0 | `react-three-fiber` ^9.x | No direct R3F peer dep; used as a JSX material value |

---

### Integration Points

**Noise in ClothMesh.tsx `useFrame` loop:**
`createNoise2D()` is called once outside the render loop (in a `useMemo` or module scope). Inside `useFrame`, per-vertex displacement samples `noise2D(rx * scale + t * turbulenceSpeed, ry * scale)` in place of `Math.sin(...)`. Multiple octaves (fBm — fractional Brownian motion) are composed with a simple hand-written loop adding `0.5 * noise2D(rx * 2 + t, ry * 2)` etc. No additional library needed.

**CSM in ClothMesh.tsx material JSX:**
When the active fabric preset is Velvet, replace `<meshPhysicalMaterial>` with `<CustomShaderMaterial baseMaterial={THREE.MeshPhysicalMaterial} fragmentShader={velvetNapGLSL} ...>`. All existing props (`sheen`, `sheenColor`, `roughness`, `normalMap`) pass through unchanged. The fragment shader only overrides `csm_DiffuseColor` with a rim-darkening/micro-fiber term.

**Presets in urlCodec.ts:**
A `fabricPreset` field (`'silk' | 'denim' | 'canvas' | 'velvet' | 'custom'`) is added to the serialized state. Selecting a preset writes physics profile + shader profile fields. Subsequent slider edits flip the field to `'custom'`.

---

### Sources (v1.1)

- https://github.com/jwagner/simplex-noise.js — v4.0.3, API, TypeScript support (HIGH — official repo, direct read)
- https://threejs.org/docs/pages/SimplexNoise.html — Three.js built-in SimplexNoise addon API (HIGH — official docs)
- https://raw.githubusercontent.com/FarazzShaikh/THREE-CustomShaderMaterial/master/package/package.json — v6.4.0, `peerDeps: three >= 0.159` (HIGH — direct package.json read)
- https://github.com/FarazzShaikh/THREE-CustomShaderMaterial — CSM capabilities for MeshPhysicalMaterial (HIGH — official repo)
- https://threejs.org/docs/api/en/materials/MeshPhysicalMaterial.html — sheen/sheenRoughness/sheenColor confirmed (HIGH — official docs)
- Project `package.json` — three ^0.183.2, R3F ^9.5.0, drei ^10.7.7 (HIGH — direct file read)
- Project `src/components/ClothMesh.tsx` — confirmed CPU Verlet sine-wave loop, MeshPhysicalMaterial with sheen wired (HIGH — direct file read)

---

## v1.0 Stack (validated)

> Original research from 2026-03-19. Preserved for reference. See phase completions for validation status.

**Confidence note:** v1.0 research was training-data only (no live verification). All v1.0 recommendations were subsequently validated through implementation in Phases 1-4.

### Core Rendering

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Three.js | ^0.183.2 | WebGL 3D rendering, mesh, shaders, lighting | De facto standard for browser 3D. Massive ecosystem, extensive cloth/geometry examples, active development. React Three Fiber wraps it cleanly. No install for end users. |
| React Three Fiber (R3F) | ^9.5.0 | Declarative Three.js in React | Turns Three.js scene graph into React components — makes cloth mesh + parameter binding idiomatic. State flows naturally from sliders into material uniforms. |
| @react-three/drei | ^10.7.7 | R3F helper primitives | Provides `<Environment>`, `<OrbitControls>`, postprocessing helpers out of the box. Eliminates boilerplate for lighting rigs and camera. |

### Physics / Cloth Simulation

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Custom CPU Verlet loop | — | Cloth/flag motion (wave, wind) | Procedural per-vertex displacement in `useFrame`. Deterministic, URL-serializable, visually controllable. No physics engine overhead. |

### UI Controls

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Custom Tailwind sliders | Tailwind ^4.2.2 | Parameter controls | Motion-designer-appropriate UI over Leva's dev-tool aesthetic. Built with Tailwind 4. |

### URL State Serialization

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| base64url + JSON | Browser built-in | Encode all state as a single `?s=` param | Implemented in `urlCodec.ts`. Compact, readable, no backend. |

### Application Framework

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| React | ^19.2.4 | Component model | R3F requires React. |
| Vite | ^8.0.1 | Build tooling | Fastest DX for browser-only tools. |
| TypeScript | ~5.9.3 | Type safety | Three.js full typings. Prevents uniform name typo silent failures. |

---

*Stack research for: 3D Material Editor — v1.2 Multi-Directional Wind additions*
*Researched: 2026-03-22*
