# Phase 5: Turbulent Wind Physics - Research

**Researched:** 2026-03-22
**Domain:** GLSL vertex shader injection (onBeforeCompile), simplex noise FBM, React Three Fiber uniform management
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Displacement architecture — full GPU**
- D-01: All vertex displacement (sine wave, crease, turbulence noise) moves to a GLSL vertex shader injected via `onBeforeCompile` into `MeshPhysicalMaterial`
- D-02: `useFrame` no longer writes `pos.setZ()` on the CPU — it only updates shader uniforms (time, intensity, windSpeed, etc.)
- D-03: GLSL simplex noise function is inlined directly in the shader (no npm noise package)
- D-04: Seeding is a float uniform set once at init — deterministic per session

**Octave layering**
- D-05: 3+ octaves for a continuous turbulent feel (not just 2 discrete layers)
- D-06: Standard lacunarity/gain ratios: each octave doubles frequency and halves amplitude
- D-07: All octaves contribute simultaneously — the result is a smooth, organic, non-repeating displacement field

**Turbulence intensity and chaos**
- D-08: At `turbulenceIntensity = 0` the cloth shows a pure clean sine wave — noise amplitude scales from zero
- D-09: At `turbulenceIntensity = 1.0` the noise fully dominates and the sine contribution becomes barely perceptible
- D-10: The intensity slider extends beyond 1.0 into unclamped territory — this is the "chaos mode" (no separate toggle or button). Range 0–1 is the organic zone; beyond 1 is full chaos
- D-11: Within the 0–1 range the cloth holds its overall drape. Beyond 1.0 the displacement is unclamped

**Wind speed vs flutter speed**
- D-12: `windSpeed` controls the tempo of noise evolution (how fast the turbulence moves through the cloth) — independent of `flutterSpeed`
- D-13: `flutterSpeed` continues to control the sine wave oscillation rate — both sliders coexist and are fully independent

**Blending sine, crease, and noise**
- D-14: Displacement is fully additive: `Z = sine + crease + noise`. Crease applies on top of noise — no masking
- D-15: At high intensity, sine amplitude is present but noise amplitude is large enough to make sine visually secondary
- D-16: Left-edge pinning is enforced in the vertex shader: vertices at the left edge receive zero Z displacement regardless of noise or sine values

**Normals**
- D-17: `computeVertexNormals()` CPU call is removed. Normals are computed via GLSL derivatives (`dFdx`/`dFdy`) in the fragment shader, or via finite-difference displacement sampling in the vertex shader — Claude's discretion

**New UI — Wind section**
- D-18: A new "Wind" section is added to `ControlPanel`, separate from the existing Motion section
- D-19: Wind section contains: Turbulence Intensity slider (range 0–2+) and Wind Speed slider
- D-20: Subtle/organic feel at intensity=1.0 — amplitude ceiling reads as "gusty breeze" not "hurricane"

### Claude's Discretion

- Exact octave count (3 minimum), specific frequency ratios and amplitude weights per octave
- Specific GLSL simplex noise implementation (3D or 4D — 4D allows seeded variation without spatial tiling artifacts)
- Normal computation strategy: fragment shader derivatives vs. vertex shader finite difference
- Exact default values for turbulenceIntensity and windSpeed
- Visual presentation of the "chaos zone" on the intensity slider

### Deferred Ideas (OUT OF SCOPE)

- URL persistence of turbulenceIntensity and windSpeed — Phase 8
- Fabric-type-specific turbulence profiles (silk vs canvas) — Phase 6
- Wind direction affecting noise advection direction — backlog
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| WIND-01 | User sees fabric move with organic, unpredictable motion — not a uniform repeating wave | FBM 3-octave simplex noise layered additively over sine. Time-evolving 3D noise input `(x, y, t*windSpeed)` breaks any cycle |
| WIND-02 | User can control turbulence intensity (how chaotic/random the motion is) via slider | `uTurbulenceIntensity` uniform scales total noise amplitude. Range 0–2+. At 0 = pure sine; at 1 = organic; beyond 1 = chaos |
| WIND-03 | User can control wind speed (tempo of turbulent motion) via slider | `uWindSpeed` uniform scales the time component fed into the noise function's third dimension |
| WIND-04 | User sees layered wind behavior — large slow gusts and fine fast flutter simultaneously | Multi-octave FBM: octave 1 = large low-freq gust; octaves 2-3 add progressively finer ripples. Perceptible without explanation |
</phase_requirements>

---

## Summary

Phase 5 migrates all per-vertex cloth displacement from a CPU `useFrame` loop to a GLSL vertex shader injected into `MeshPhysicalMaterial` via `onBeforeCompile`. The noise is a multi-octave fractal Brownian motion (fBM) built on inlined 3D simplex noise — no npm dependency required. Time and control parameters are passed as shader uniforms updated each frame via `useFrame`, reading from refs per R3F best practice.

The critical implementation insight is the **uniform reference capture pattern**: because `onBeforeCompile` fires once at compile time, the callback must save a reference to `shader.uniforms` that `useFrame` can mutate each frame. This is the established community pattern and must be set up via `useMemo` + `useRef` rather than JSX inline material. The CPU displacement loop (`pos.setZ(i, ...)` and `geo.computeVertexNormals()`) is entirely removed; the mesh geometry itself becomes static.

For normals: the fragment shader `dFdx`/`dFdy` derivative approach is the recommended choice for this use case. It does not require geometry preprocessing (no `computeTangents()` needed), adapts automatically to any displacement function, and produces acceptable shading for cloth which has moderate curvature. The tradeoff — faceted appearance on very coarse geometry — is irrelevant here because the 30×30 grid is dense enough for smooth derivatives.

**Primary recommendation:** 3D simplex noise (xyz = worldPos.x, worldPos.y, time*windSpeed) inlined from the Ashima/Patricio Gonzalez Vivo public-domain implementation. fBM with 4 octaves (3 minimum per constraint, 4 gives richer layering without perceptible cost increase). Fragment shader `dFdx`/`dFdy` normals. `useMemo` material with `useRef` uniform capture. `useFrame` reads from `useRef`-wrapped props.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| three | 0.183.2 (project uses ^0.183.2) | `MeshPhysicalMaterial.onBeforeCompile`, shader injection | Already in project |
| @react-three/fiber | 9.5.0 | `useFrame` for per-frame uniform updates, Canvas | Already in project |
| @react-three/drei | 10.7.7 | No new Drei features needed in Phase 5 | Already in project |

### No New Dependencies Required

Phase 5 adds zero npm packages. The simplex noise GLSL function is inlined as a string constant in the shader source. This satisfies D-03.

**Installation:**
```bash
# No new packages — everything needed is already installed
```

**Version verification (confirmed 2026-03-22):**
- `three@0.183.2` — current in project, ≥ r154 (has `anisotropy`), `onBeforeCompile` stable since r86
- `@react-three/fiber@9.5.0` — current, `useFrame` API unchanged
- `vitest@4.1.0`, `@react-three/test-renderer@9.1.0` — test infrastructure in place

---

## Architecture Patterns

### Recommended Project Structure

No new files required. Changes are contained in:
```
src/
├── components/
│   ├── ClothMesh.tsx      # Full rewrite: remove useFrame CPU loop, add onBeforeCompile
│   └── ControlPanel.tsx   # Additive: new Wind section (2 sliders)
├── App.tsx                # Additive: 2 new state fields, 2 new DEFAULTS, pass to Scene/ClothMesh
└── components/Scene.tsx   # Additive: pass turbulenceIntensity and windSpeed to ClothMesh
```

### Pattern 1: Material Creation with onBeforeCompile

The material **cannot be declared inline in JSX** (as it is today) when `onBeforeCompile` needs to capture a ref to `shader.uniforms`. It must be created imperatively with `useMemo`.

```typescript
// Source: community pattern verified against discourse.threejs.org/t/how-do-you-set-utime-inside-useframe-in-r3f-for-a-shader/54400
// and pmndrs/react-three-fiber#819

const shaderUniformsRef = useRef<Record<string, { value: unknown }> | null>(null)

const material = useMemo(() => {
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0,
    sheen,
    sheenColor: new THREE.Color('#ffffff'),
    sheenRoughness: 0.3,
    side: THREE.DoubleSide,
  })

  mat.onBeforeCompile = (shader) => {
    // Inject custom uniforms into the shader
    shader.uniforms.uTime = { value: 0 }
    shader.uniforms.uWindSpeed = { value: 1.0 }
    shader.uniforms.uTurbulenceIntensity = { value: 0.5 }
    shader.uniforms.uAmplitude = { value: amplitude }
    shader.uniforms.uFrequency = { value: frequency }
    shader.uniforms.uFlutterSpeed = { value: flutterSpeed }
    shader.uniforms.uWindDir = { value: new THREE.Vector2(1, 0) }
    shader.uniforms.uCreaseDepth = { value: creaseDepth }
    shader.uniforms.uHalfWidth = { value: width / 2 }
    shader.uniforms.uSeed = { value: Math.random() * 100.0 }

    // Capture ref so useFrame can update each tick
    shaderUniformsRef.current = shader.uniforms

    // Inject vertex shader
    shader.vertexShader = SIMPLEX_NOISE_GLSL + CLOTH_UNIFORMS_GLSL +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        CLOTH_DISPLACEMENT_GLSL
      )

    // Inject fragment shader for derivative normals
    shader.fragmentShader = shader.fragmentShader.replace(
      'void main() {',
      DERIVATIVE_NORMAL_GLSL + '\nvoid main() {'
    )
  }

  return mat
}, []) // Empty deps — uniforms are updated via ref, not remount
```

**Critical:** `useMemo` deps array is intentionally empty (or contains only truly static init values like `seed`). Dynamic values (time, intensity, windSpeed) are pushed through `shaderUniformsRef.current` in `useFrame`, not by recreating the material. Recreating triggers a full shader recompile stall.

### Pattern 2: useFrame Uniform Updates via Refs

```typescript
// Source: R3F pattern — props read via refs, not reactive values
// Avoids stale closure problem in useFrame

const turbulenceIntensityRef = useRef(turbulenceIntensity)
const windSpeedRef = useRef(windSpeed)
// ... other prop refs

// Keep refs in sync
useEffect(() => { turbulenceIntensityRef.current = turbulenceIntensity }, [turbulenceIntensity])
useEffect(() => { windSpeedRef.current = windSpeed }, [windSpeed])

useFrame(({ clock }) => {
  const u = shaderUniformsRef.current
  if (!u) return

  u.uTime.value = clock.elapsedTime
  u.uWindSpeed.value = windSpeedRef.current
  u.uTurbulenceIntensity.value = turbulenceIntensityRef.current
  u.uFlutterSpeed.value = flutterSpeedRef.current
  // ... update remaining uniforms from refs
})
```

### Pattern 3: FBM Simplex Noise GLSL (Inline String)

The GLSL is stored as a TypeScript string constant, injected via `onBeforeCompile`. 3D simplex noise (Ashima/Patricio implementation, public domain) feeds a 4-octave fBM loop.

```glsl
// Source: gist.github.com/patriciogonzalezvivo/670c22f3966e662d2f83 — public domain
// 3D simplex noise: snoise(vec3 v) -> float in [-1, 1]

vec4 permute(vec4 x){ return mod(((x*34.0)+1.0)*x, 289.0); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 =   v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + 2.0*C.xxx;
  vec3 x3 = x0 - D.yyy;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0*x_);
  vec4 x = x_*ns.x + ns.yyyy;
  vec4 y = y_*ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}

// fBM: 4 octaves, lacunarity=2, gain=0.5
float fbm(vec3 p) {
  float value = 0.0;
  float amplitude = 0.5;
  float frequency = 1.0;
  for (int i = 0; i < 4; i++) {
    value += amplitude * snoise(p * frequency);
    frequency *= 2.0;
    amplitude *= 0.5;
  }
  return value;
}
```

### Pattern 4: Vertex Displacement GLSL

This replaces `#include <project_vertex>` in Three.js's built-in vertex shader. It must call `#include <project_vertex>` itself to preserve the rest of the pipeline, then add displacement on top.

```glsl
// Uniforms declared before main():
uniform float uTime;
uniform float uFlutterSpeed;
uniform float uWindSpeed;
uniform float uTurbulenceIntensity;
uniform float uFrequency;
uniform float uAmplitude;
uniform vec2 uWindDir;
uniform float uCreaseDepth;
uniform float uHalfWidth;
uniform float uSeed;

// Inside vertex displacement (replaces #include <project_vertex>):
#include <project_vertex>

// Left-edge pinning: position.x is rest-pose X (unchanged by prior transforms at this stage)
// Use a small epsilon = halfWidth/30 * 0.1 matching CPU logic
float EPSILON = uHalfWidth / 30.0 * 0.1;
if (position.x <= -uHalfWidth + EPSILON) {
  // Zero out Z — transformed.z is the cloth depth axis
  transformed.z = 0.0;
} else {
  // Sine wave (existing behavior, now in GLSL)
  float t = uTime * uFlutterSpeed;
  float sample = position.x * uWindDir.x + position.y * uWindDir.y;
  float sineDisp = sin(sample * uFrequency + t) * uAmplitude;

  // Crease: cosine falloff from center
  float distFromCenter = abs(position.x) / uHalfWidth;
  float creaseProfile = cos(distFromCenter * 3.14159265 * 0.5);
  float creaseDisp = creaseProfile * uCreaseDepth;

  // Turbulence: fBM on (x, y, time*windSpeed + seed)
  vec3 noiseCoord = vec3(
    position.x * 0.8,
    position.y * 0.8,
    uTime * uWindSpeed + uSeed
  );
  float noiseDisp = fbm(noiseCoord) * uTurbulenceIntensity * 0.3;

  // Additive displacement: Z = sine + crease + noise
  transformed.z = sineDisp + creaseDisp + noiseDisp;
}
```

**Note on `transformed`**: Three.js uses `transformed` (not `position`) as the working vertex position variable inside `#include <project_vertex>`. After `#include <project_vertex>` runs, `transformed` holds the world-space vertex. Writing to `transformed.z` before the projection step moves the vertex correctly.

**Amplitude scaling for the chaos zone**: The `* 0.3` factor on noise keeps `intensity=1.0` within a "gusty breeze" range (noise output is [-1, 1], so max noise disp ≈ 0.3 world units at intensity=1.0 vs amplitude default of 0.15). Above intensity=1.0 the factor is simply `* 0.3 * uTurbulenceIntensity`, growing unclamped per D-10/D-11.

### Pattern 5: Fragment Shader Derivative Normals

Replace the CPU `computeVertexNormals()` call. In the fragment shader, `vViewPosition` is already a built-in Three.js varying (world-space position). Use `dFdx`/`dFdy` to recompute the surface normal from actual displaced geometry.

```glsl
// Injected before void main() in fragment shader:
// (Three.js already has vViewPosition varying from its standard shader)
// This overrides the normal used in lighting calculations

// GLSL ES 1.0 / WebGL 1 requires OES_standard_derivatives extension.
// Three.js r100+ enables it automatically on WebGL 1; WebGL 2 has it natively.
// No manual extension declaration needed in Three.js onBeforeCompile context.
```

The override pattern replaces `#include <normal_fragment_begin>`:

```glsl
// Replace #include <normal_fragment_begin> with:
vec3 fdx = dFdx(vViewPosition);
vec3 fdy = dFdy(vViewPosition);
vec3 normal = normalize(cross(fdx, fdy));
// Three.js lighting chunks then use 'normal' from this point
```

**Tradeoff vs finite-difference vertex normals:** Fragment derivatives produce flat (faceted) appearance per-triangle. For a 30×30 plane (961 vertices, ~1800 triangles) with cloth-scale displacements (max 0.5 world units), the per-face normal variation is visually acceptable and significantly simpler to implement than finite-difference. No tangent computation, no extra geometry pass.

**Recommendation: Use fragment shader `dFdx`/`dFdy`.** Rationale: simpler code, no dependency on geometry preprocessing, adequate quality for 30×30 cloth mesh.

### Anti-Patterns to Avoid

- **Recreating material on every prop change:** The `useMemo` must NOT list dynamic props (turbulenceIntensity, windSpeed, flutterSpeed, etc.) as deps. Shader recompile causes a visible frame drop. Update via `shaderUniformsRef.current` only.
- **Writing `position` directly:** In Three.js's built-in vertex shader, after `#include <project_vertex>`, use `transformed` (the mutable copy), not the read-only `position` attribute.
- **Calling `pos.needsUpdate = true`:** The geometry is now static. Removing the CPU loop means the `BufferAttribute` is never written — this flag is no longer needed.
- **Forgetting `customProgramCacheKey`:** If multiple meshes share the same `onBeforeCompile` function reference, Three.js may cache-collide them. For a single cloth mesh this is not an issue, but it's worth noting for future multi-instance use.
- **Normal map + derivative normals conflict:** Three.js's normal map chunk (`normalMap`) applies perturbation on top of `normal`. With derivative normals replacing the geometry normal, the normal map still applies correctly. Do not remove `normalMap` from the material — it's passed as a prop and used for weave texture detail.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Simplex noise | Custom hash / gradient noise | Inline Ashima/Patricio 3D simplex (public domain, ~50 lines) | Battle-tested, no tiling artifacts at cloth scales, runs on all WebGL hardware |
| Shader uniform update loop | Object.entries iteration over all uniforms | Direct named property writes (`u.uTime.value = ...`) | Named access is ~10x faster, less fragile than key enumeration |
| Per-frame prop diffing | Re-check all props in useFrame and conditionally set | Always-write pattern — just set all uniforms every frame | GPU uniform upload is cheap; conditional branching in JS is slower |
| Normal map generation | CPU normal computation from noise gradient | Fragment `dFdx`/`dFdy` — free from GPU rasterizer | Automatic, correct, zero extra work |

**Key insight:** The GPU displacement pattern is simple once the material creation / uniform capture pattern is understood correctly. The only trap is the "ref capture timing" problem — the `onBeforeCompile` callback runs once, and all subsequent updates must go through the captured ref, not through React re-renders.

---

## Common Pitfalls

### Pitfall 1: Stale Uniforms (Material Remount)

**What goes wrong:** Dynamic props (frequency, amplitude, windSpeed, etc.) are listed in `useMemo` deps. On any slider change, the material is recreated, `onBeforeCompile` fires again, the shader recompiles, and there is a visible 100-300ms stall.

**Why it happens:** Developers think "if props change, recreate the material" mirrors the React mental model.

**How to avoid:** `useMemo(createMaterial, [])` — empty deps. All dynamic values flow through `shaderUniformsRef.current.uFoo.value = refValue` in `useFrame`. Static-at-construction values (halfWidth, initial seed) can be deps.

**Warning signs:** Lag spike every time a slider is dragged.

### Pitfall 2: `transformed` vs `position` in Vertex Shader

**What goes wrong:** Writing displacement to `position` (the attribute) instead of `transformed` (the local variable Three.js creates). `position` is read-only in GLSL; writing to it silently fails or causes GL errors.

**Why it happens:** The CPU code used `pos.setZ(i, ...)` which directly modifies the buffer attribute. In GLSL, the equivalent is `transformed.z`.

**How to avoid:** Inspect Three.js's built-in vertex shader source (available via `THREE.ShaderLib.physical.vertexShader`). `transformed` is the mutable variable. Always write `transformed.z` after `#include <project_vertex>`.

**Warning signs:** Cloth shows no displacement despite shader compiling cleanly.

### Pitfall 3: Left-Edge Pinning Coordinate Space

**What goes wrong:** Left-edge check uses `transformed.x` (post-projection) instead of `position.x` (rest-pose object-space X). After Three.js transforms, the X value may differ.

**Why it happens:** The CPU code used `pos.getX(i)` which is the rest-pose attribute value — equivalent to `position.x` in the vertex shader, not `transformed.x`.

**How to avoid:** The pinning condition must read `position.x` (the raw attribute), not `transformed.x`. The check `position.x <= -uHalfWidth + EPSILON` is correct.

**Warning signs:** Left edge flutters instead of staying flat; pinning fails entirely.

### Pitfall 4: `vViewPosition` Not Available for Fragment Derivatives

**What goes wrong:** `vViewPosition` is only emitted by Three.js's standard material shader when certain material flags are enabled (lights, normal maps). If the varying is not written by the vertex shader, the fragment access is undefined.

**Why it happens:** Assuming built-in varyings are always present regardless of material configuration.

**How to avoid:** Three.js's `MeshPhysicalMaterial` always uses the full lighting pipeline, which writes `vViewPosition`. Additionally, since this material has `normalMap` and `sheen`, the full lighting branch is guaranteed active. Verify by checking `THREE.ShaderLib.physical.fragmentShader` for `vViewPosition` usage.

**Alternative mitigation:** Add a custom `vWorldPosition` varying in the vertex shader as a reliable alternative: set `vWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz` and use that in the fragment shader.

**Warning signs:** Fragment shader GLSL compile error mentioning undefined `vViewPosition`.

### Pitfall 5: FBM Amplitude Calibration

**What goes wrong:** With 4 octaves, total fBM output range is not [-1, 1] — it's approximately [-0.9375, 0.9375] for standard gain=0.5 (sum of 0.5 + 0.25 + 0.125 + 0.0625). After multiplying by `turbulenceIntensity * 0.3`, at intensity=1.0 max displacement is ~0.28 world units. This is correct for "gusty breeze." At intensity=2.0 it's ~0.56 world units — clearly chaotic.

**Why it happens:** Naive copy-paste from tutorial assumes different default amplitude scale.

**How to avoid:** Calibrate the `0.3` multiplier empirically in the browser. The rule: at intensity=1.0, the peak noise displacement should be roughly 2× the default sine amplitude (0.15 * 2 = 0.30). This makes noise "dominant but not violent."

**Warning signs:** At intensity=1.0, cloth looks like a hurricane (multiplier too high) or barely moves differently from sine (too low).

### Pitfall 6: Test Strategy — GPU Shader Not Testable via test-renderer

**What goes wrong:** Existing `ClothMesh.test.tsx` tests assert `pos.getZ(i)` values. After migrating to GPU displacement, the geometry's Z buffer is never written by JavaScript — the GPU moves vertices. The test renderer does not execute WebGL shaders.

**Why it happens:** Tests were written against the CPU displacement pattern.

**How to avoid:** The existing `pos.getZ(i)` tests will all return 0 after migration (geometry is static). Tests must be rewritten to assert on:
  1. Shader source content (does `onBeforeCompile` inject the expected GLSL tokens?)
  2. Uniform presence and initial values (are `uTurbulenceIntensity`, `uWindSpeed` defined at correct defaults?)
  3. ControlPanel Wind section rendering (does the Wind section appear with correct sliders?)
  4. Uniform update (does advancing frames update `uTime.value`?)

The existing geometry-Z assertion tests will be removed or replaced.

---

## Code Examples

### Verified Pattern: onBeforeCompile + useFrame in R3F

```typescript
// Source: discourse.threejs.org/t/how-do-you-set-utime-inside-useframe-in-r3f-for-a-shader/54400
// and pmndrs/react-three-fiber/discussions/819

const shaderRef = useRef<Record<string, THREE.IUniform> | null>(null)

const material = useMemo(() => {
  const mat = new THREE.MeshPhysicalMaterial({ /* static props */ })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 }
    shaderRef.current = shader.uniforms  // ← capture here
    shader.vertexShader = shader.vertexShader.replace(/* ... */)
  }
  return mat
}, [])

useFrame(({ clock }) => {
  if (shaderRef.current) {
    shaderRef.current.uTime.value = clock.elapsedTime
  }
})
```

### Verified Pattern: fBM Octave Loop

```glsl
// Source: thebookofshaders.com/13/ and iquilezles.org/articles/fbm/
// Standard lacunarity=2, gain=0.5 (D-06 compliant)

float fbm(vec3 p) {
  float value = 0.0;
  float amplitude = 0.5;   // First octave contributes 0.5
  float frequency = 1.0;
  for (int i = 0; i < 4; i++) {  // 4 octaves (>= 3 per D-05)
    value += amplitude * snoise(p * frequency);
    frequency *= 2.0;   // lacunarity = 2 (D-06)
    amplitude *= 0.5;   // gain = 0.5 (D-06)
  }
  return value;  // range approx [-0.9375, 0.9375]
}
```

### Verified Pattern: Fragment Derivative Normals

```glsl
// Source: enkisoftware.com/devlogpost-20150131-1-Normal-generation-in-the-pixel-shader
// and community.khronos.org/t/getting-the-normal-with-dfdx-and-dfdy/70177
// Replace #include <normal_fragment_begin>:

vec3 fdx = dFdx(vViewPosition);
vec3 fdy = dFdy(vViewPosition);
vec3 normal = normalize(cross(fdx, fdy));
// sign convention: Three.js expects normals pointing toward viewer
// if lighting looks inverted, negate: normal = normalize(cross(fdy, fdx))
```

### Existing Pattern: Section Layout in ControlPanel (for Wind section)

```tsx
// Source: src/components/ControlPanel.tsx — existing Motion/Material/Lighting sections
// Wind section follows identical structure

<section>
  <h2 className="text-base font-semibold text-white mb-4">Wind</h2>
  <div className="flex flex-col gap-2">
    <Slider label="Turbulence Intensity" value={props.turbulenceIntensity}
      min={0} max={2} step={0.01}
      format={v => v.toFixed(2)} onChange={props.onTurbulenceIntensityChange} />
    <Slider label="Wind Speed" value={props.windSpeed}
      min={0} max={5} step={0.05}
      format={v => v.toFixed(2)} unit="×" onChange={props.onWindSpeedChange} />
  </div>
</section>
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| CPU `useFrame` per-vertex loop with `pos.setZ()` | GPU vertex shader via `onBeforeCompile` | Phase 5 | Removes O(n) JS CPU work each frame; enables complex noise at no JS cost |
| `geo.computeVertexNormals()` every frame | Fragment shader `dFdx`/`dFdy` derivatives | Phase 5 | Eliminates CPU normal computation pass; normals always correct for any displacement |
| Sine-only wave (uniform wave pattern) | Additive sine + fBM noise (organic pattern) | Phase 5 | WIND-01 requirement; visible multi-scale texture in motion |
| Individual props to ClothMesh | Physics params as grouped object (v1.1 arch decision) | Phase 5 is right moment per CONTEXT.md | Reduces prop count, prevents render cascade |

**Deprecated/outdated:**
- `pos.setZ(i, ...)` pattern: retired in Phase 5 entirely
- `pos.needsUpdate = true`: no longer needed — geometry is static
- `geo.computeVertexNormals()`: replaced by fragment shader derivatives

---

## Open Questions

1. **`vViewPosition` availability in MeshPhysicalMaterial**
   - What we know: MeshPhysicalMaterial uses the full physical lighting pipeline; `vViewPosition` is emitted by the standard vertex shader when lights or specular features are active
   - What's unclear: Whether the exact Three.js r183 shader still emits `vViewPosition` with sheen-only materials (no roughness map, no specular)
   - Recommendation: Verify at implementation time by inspecting `THREE.ShaderLib.physical.vertexShader`. If `vViewPosition` is absent, declare `varying vec3 vClothPos` in vertex and use that instead.

2. **Fragment derivative sign convention**
   - What we know: `cross(dFdx(pos), dFdy(pos))` produces a normal but may point into or out of the surface depending on winding order and camera orientation
   - What's unclear: Whether `DoubleSide` material requires flipping the normal for back faces
   - Recommendation: The existing MeshPhysicalMaterial with `DoubleSide` already handles face orientation via `gl_FrontFacing` in Three.js shader chunks. Fragment derivative normals should work on both faces; if lighting looks inverted on back face, apply `normal *= gl_FrontFacing ? 1.0 : -1.0`.

3. **Props grouping timing**
   - What we know: v1.1 arch decision says physics params should be a grouped object. CONTEXT.md notes Phase 5 "may be the right moment."
   - What's unclear: Whether Phase 5 implements the grouped prop shape or defers to Phase 6
   - Recommendation: Introduce the grouped prop shape in Phase 5 since ClothMesh is being rewritten anyway. This avoids a second refactor in Phase 6.

---

## Validation Architecture

> `workflow.nyquist_validation` is `true` in `.planning/config.json` — section included.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.0 |
| Config file | `/Users/matt.wilson/Desktop/Plans/3d_material/vitest.config.ts` |
| Quick run command | `npx vitest run src/components/ClothMesh.test.tsx src/components/ControlPanel.test.tsx` |
| Full suite command | `npx vitest run` |

**Current state:** 73 tests passing across 6 test files. All green before Phase 5 begins.

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| WIND-01 | Organic motion — no uniform repeating wave | unit (shader source inspection) | `npx vitest run src/components/ClothMesh.test.tsx` | ✅ (needs new tests) |
| WIND-02 | Turbulence intensity slider present and fires callback | unit (DOM) | `npx vitest run src/components/ControlPanel.test.tsx` | ✅ (needs new tests) |
| WIND-03 | Wind speed slider present and fires callback | unit (DOM) | `npx vitest run src/components/ControlPanel.test.tsx` | ✅ (needs new tests) |
| WIND-04 | Layered complexity — multiple octaves in shader source | unit (shader source inspection) | `npx vitest run src/components/ClothMesh.test.tsx` | ✅ (needs new tests) |

**Strategy shift for GPU displacement:** Since `@react-three/test-renderer` does not execute WebGL shaders, ClothMesh tests must shift from geometry-Z assertions to:
- Shader source content: `expect(capturedVertexShader).toContain('fbm(')`, `expect(capturedVertexShader).toContain('uTurbulenceIntensity')`
- Uniform initial values: inspect `shaderRef.current` after `onBeforeCompile` fires
- ControlPanel DOM: assert Wind section heading, slider labels, slider count
- `useFrame` uniform update: use `renderer.advanceFrames(1, 0.016)` and assert `uTime.value > 0`

### Sampling Rate

- **Per task commit:** `npx vitest run src/components/ClothMesh.test.tsx src/components/ControlPanel.test.tsx`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `src/components/ClothMesh.test.tsx` — existing file needs existing Z-displacement tests replaced with shader inspection tests. Rewrite in Wave 0 (or Task 1).
- [ ] `src/components/ControlPanel.test.tsx` — existing file needs Wind section tests appended. The slider count assertion (`toHaveLength(16)`) must be updated to `18` (adding 2 new sliders).

*(Existing test infrastructure — vitest, test-renderer, testing-library, jsdom — all in place. No framework installation needed.)*

---

## Sources

### Primary (HIGH confidence)

- `src/components/ClothMesh.tsx` — Current CPU displacement implementation (direct read)
- `src/App.tsx` — DEFAULTS pattern, state shape, prop threading (direct read)
- `src/components/ControlPanel.tsx` — Section layout, Slider component, ButtonGroup (direct read)
- `package.json` — Confirmed Three.js 0.183.2, R3F 9.5.0, Drei 10.7.7, Vitest 4.1.0 (direct read)
- `.planning/phases/05-turbulent-wind-physics/05-CONTEXT.md` — All locked decisions (direct read)
- `.planning/STATE.md` — v1.1 arch decisions, accumulated lessons (direct read)

### Secondary (MEDIUM confidence)

- [Patricio Gonzalez Vivo — GLSL Noise Gist](https://gist.github.com/patriciogonzalezvivo/670c22f3966e662d2f83) — Verified 3D simplex noise GLSL implementation (public domain)
- [Codrops 2024: Animated Displaced Sphere](https://tympanus.net/codrops/2024/07/09/creating-an-animated-displaced-sphere-with-a-custom-three-js-material/) — onBeforeCompile + CSM pattern with uniform capture and vertex displacement
- [Three.js Forum: uTime in useFrame with onBeforeCompile](https://discourse.threejs.org/t/how-do-you-set-utime-inside-useframe-in-r3f-for-a-shader/54400) — Confirms ref-capture pattern for uniform updates
- [R3F Discussion #819: onBeforeCompile](https://github.com/pmndrs/react-three-fiber/discussions/819) — Confirms useMemo + uniformsRef pattern
- [The Book of Shaders: Fractal Brownian Motion](https://thebookofshaders.com/13/) — fBM octave loop structure, lacunarity/gain ratios
- [Inigo Quilez: fBM](https://iquilezles.org/articles/fbm/) — Authoritative fBM reference, wind turbulence patterns
- [Dave Pagurek: Realtime Deformation](https://www.davepagurek.com/blog/realtime-deformation/) — Fragment dFdx/dFdy vs vertex finite-difference normal analysis
- [Enkisoftware: Normal generation in pixel shader](https://www.enkisoftware.com/devlogpost-20150131-1-Normal-generation-in-the-pixel-shader) — Fragment derivative normal pattern

### Tertiary (LOW confidence)

- [Khronos Forums: Normals using dFdx/dFdy](https://community.khronos.org/t/normals-using-dfdx-and-dfdy/72287) — Cross product normal derivation (cross-verified with Enkisoftware source)

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages already in project, versions confirmed from package.json
- Architecture patterns: HIGH — onBeforeCompile uniform capture verified against two independent community sources; fBM code from canonical Book of Shaders / IQ references
- Pitfalls: HIGH for shader-specific traps (transformed vs position, uniform stale closure) — these are well-documented in Three.js ecosystem; MEDIUM for fragment normal sign convention (needs empirical verification at runtime)

**Research date:** 2026-03-22
**Valid until:** 2026-09-22 (Three.js shader chunk names are stable; onBeforeCompile pattern has been unchanged since r86)
