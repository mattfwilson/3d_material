# Pitfalls Research

**Domain:** Browser-based 3D cloth/flag simulation editor — v1.1 Fabric Realism milestone
**Researched:** 2026-03-22
**Confidence:** HIGH (existing codebase read; Three.js official docs; R3F official docs; confirmed against live source)

> This file replaces the v1.0 pitfalls document. It retains all prior pitfalls and adds milestone-specific
> pitfalls for the v1.1 features: turbulent wind (noise-based), fabric physics presets, per-fabric shader
> realism, and the integration risks of adding these to the existing system.

---

## Critical Pitfalls

Mistakes that cause rewrites, broken core features, or unshippable states.

---

### Pitfall 1: Per-Vertex Simplex Noise Evaluation Collapses the CPU Physics Budget

**What goes wrong:**
The current `useFrame` loop in `ClothMesh.tsx` evaluates a single `Math.sin(...)` per vertex — a near-zero-cost operation. Replacing it with a 3D simplex noise call per vertex per frame (noise(x, y, t)) multiplies the per-vertex math cost by roughly 15-30x. At 30x30 = 900 vertices evaluated at 60fps, that is 54,000 noise calls per second. On low-end laptops, this single change pushes the JS physics loop past the 4ms frame budget.

**Why it happens:**
The sine-wave baseline is so cheap that developers assume adding noise is a free upgrade. The problem is invisible during development on a high-end machine (M2/M3 MacBook) and only shows on Intel/AMD mid-range machines or Windows laptops.

**How to avoid:**
- Evaluate noise at a coarser spatial grid than the render mesh. Use bilinear interpolation to fill vertex positions between noise samples. A 10x10 noise grid driving a 30x30 mesh reduces noise calls by 9x.
- Alternatively: evaluate noise for the wind *force field only* (a 2D grid of force vectors sampled at cloth resolution), then apply force vectors to the existing Verlet system. Decouple noise resolution from mesh resolution.
- Profile explicitly on a mid-range test machine before shipping. Target: physics loop under 2ms on an Intel Core i5 at 60fps.
- Do NOT replace the sine wave inline — add noise as a separate turbulence *layer* modulating the existing wave. This preserves the deterministic base motion and adds turbulence on top, avoiding a full rewrite of the physics loop.

**Warning signs:**
- `performance.now()` measured physics loop exceeds 3ms during development on any machine
- Frame time spike when noise octaves are increased from 1 to 2
- Users on Windows report lower framerate than macOS for the same settings

**Phase to address:** Wind turbulence phase. Profile before adding any octaves or fbm layering.

---

### Pitfall 2: Noise Produces a "Jolt" When the Existing Simulation Is Replaced Rather Than Extended

**What goes wrong:**
The existing simulation writes vertex Z positions directly from a sine wave on every frame. If turbulent noise is switched in as a *replacement* (overwriting Z with noise output), the first frame of the new simulation starts from a neutral position regardless of the previous frame's cloth shape. Users see a visible snap/jolt when turbulence is toggled on, and the cloth oscillates incorrectly until the Verlet system re-equilibrates.

**Why it happens:**
The current code sets `pos.setZ(i, wave + crease)` — a pure positional write, not a force applied to a Verlet system. If the underlying cloth simulation graduates to true Verlet (position + previousPosition particles), the physics history must be preserved across the transition. If it stays as a positional wave, noise must be *added to* the wave displacement, not substituted for it.

**How to avoid:**
- Treat turbulence as an additive perturbation on top of the existing wave: `pos.setZ(i, wave + crease + turbulence)` where turbulence is a noise sample bounded to a fraction of amplitude.
- If refactoring to full Verlet particles: initialize `prevPos` from the current geometry position before the first physics frame runs. Never initialize prevPos to zero or origin.
- Do not refactor the physics model and add turbulence in the same phase. Change one thing at a time.

**Warning signs:**
- Visible pop/flash when switching between "sine only" and "turbulent" mode in development
- Cloth suddenly becomes flat for 1-2 frames when turbulence is enabled

**Phase to address:** Wind turbulence phase. Separate "refactor physics model" from "add turbulence feature" if both are planned.

---

### Pitfall 3: URL Schema Breaks All Existing Shared Links When New Fabric Parameters Are Added

**What goes wrong:**
The current `urlCodec.ts` encodes exactly 19 float32 values at fixed offsets. Adding fabric-type physics parameters (stiffness, weight, damping per preset; or a fabricType enum index) requires adding floats at positions 19+. The version byte is already present (version = 1) but the decoder ignores the version value (`void _version`). Any URL shared before this milestone decodes with the new decoder and gets garbage physics values for the new floats (NaN or 0) rather than safe defaults.

**Why it happens:**
The version byte is written but the decoder does not branch on it. Developers assume "we have a version byte so we're safe" without actually implementing version-aware decoding. Old URLs are 77 bytes total; new URLs are longer. The decoder reads floats[19+] from a buffer that only has 19 floats — resulting in `undefined` reads that silently resolve to `0` or `NaN`.

**How to avoid:**
- Before adding any new float fields: implement version branching in the decoder. If `version === 1`, decode 19 fields and apply new-field defaults programmatically. If `version === 2`, decode 19 + N new fields.
- New fields must append to the end of the float array — never insert in the middle.
- Add a test: "decode a v1 URL and verify all new fields receive correct defaults."
- Increment the version byte to 2 when adding the first new field.

**Warning signs:**
- The decoder's `void _version` comment — the version byte is being read and discarded
- No test exists that decodes a URL produced by the previous build
- New parameters are inserted at indices before 19 rather than appended after

**Phase to address:** Fabric preset phase (when physics params are added to AppState). Version migration must be implemented before the first new parameter is added.

---

### Pitfall 4: Shader Recompilation Stall on Fabric Preset Switch

**What goes wrong:**
`MeshPhysicalMaterial` compiles a shader variant on first use. When a user switches from Denim to Velvet and Velvet requires enabling `sheenColorMap` (a texture map that was null before), Three.js detects a structural change in the material and triggers shader recompilation. This causes a single-frame freeze of 50-200ms on slow machines — visually obvious as a flash or stutter.

This is confirmed behavior from Three.js GitHub issues: enabling or disabling texture maps (`map`, `normalMap`, `sheenColorMap`, etc.) on an existing material after first render forces a new shader program compilation.

**Why it happens:**
Three.js shader programs are keyed on which features are enabled (texture maps, sheen, anisotropy, etc.). Toggling a map from `null` to a texture changes the shader program key. The GPU must compile and link a new GLSL program, which blocks the render thread.

**How to avoid:**
- Pre-create one `MeshPhysicalMaterial` instance per fabric type at app startup. Store all four materials (silk, denim, canvas, velvet) in a map.
- On fabric preset switch, assign `mesh.material = fabricMaterials[type]` rather than mutating the existing material's properties.
- Alternatively: pre-warm the shader by rendering all four material variants off-screen during the initial loading phase (`renderer.compile(scene, camera)` or `renderer.initMaterial(mat, scene)`).
- Use `renderer.compile()` (Three.js official API) to pre-compile all materials before the first interactive frame.

**Warning signs:**
- Noticeable frame freeze when switching fabric presets during development
- Chrome DevTools Performance panel shows a GPU program compilation event on preset change
- Material variants are being constructed inside event handlers or `useEffect` rather than at initialization

**Phase to address:** Fabric shader phase. Materials must be pre-created before UI wiring.

---

### Pitfall 5: Fabric Physics Parameters Are Not Isolated From the Global Physics Loop

**What goes wrong:**
Adding per-fabric stiffness, weight, and damping as new React `useState` values and passing them as props into the physics loop (via `Scene → ClothMesh`) creates a prop-drilling chain that already has 18 props. Adding 3-5 more reaches the point where the component signature becomes unmanageable and where React re-renders the entire `ClothMesh` subtree when any single fabric parameter changes — including parameters unrelated to the current preset.

**Why it happens:**
The existing architecture (App.tsx stores all state as flat `useState` values, passes them individually as props) was appropriate for 19 parameters. At 24+ parameters it becomes unwieldy and prone to render cascade. The risk is specifically that each slider drag triggers a re-render of `ClothMesh` even when the changed parameter doesn't affect the 3D scene.

**How to avoid:**
- Group fabric physics parameters into a `fabricPreset` object rather than adding 5 individual `useState` hooks. Pass one `fabricPreset` prop instead of five.
- Use `useMemo` to memoize the preset object so it only changes reference when its contents actually change.
- Read physics parameters inside `useFrame` from a ref (not from props) to avoid re-render cascade from slider drags. Pattern: `const presetRef = useRef(preset); useEffect(() => { presetRef.current = preset }, [preset])`.
- The R3F performance docs explicitly state: "avoid reactive fast state" — fetch state in `useFrame` from refs, not from React state.

**Warning signs:**
- More than 20 individual props on `ClothMesh` or `Scene`
- Slider drag on any unrelated param causes visible frame drop
- React DevTools shows `ClothMesh` re-rendering on every state change

**Phase to address:** Fabric preset phase (when stiffness/weight/damping parameters are added).

---

## Moderate Pitfalls

Issues that cause visible quality degradation or rework, but not rewrites.

---

### Pitfall 6: Silk Sheen Looks Overblown Without `sheenRoughness` Tuning

**What goes wrong:**
Silk is implemented by setting `sheen = 1.0` but leaving `sheenRoughness` at the current hardcoded `0.3`. Silk's character comes from a *low* sheen roughness (tight specular lobe, sharp highlight) while velvet requires *high* sheen roughness (diffuse, wide highlight). Using a shared `sheenRoughness` value across fabric types produces a silk that looks plastic and a velvet that looks like silk.

**Why it happens:**
The current `ClothMesh.tsx` has `sheenRoughness={0.3}` hardcoded, not exposed as a prop. Developers add a `sheen` prop for the preset but forget `sheenRoughness` is equally important to the fabric character.

**How to avoid:**
- Each fabric preset must define at minimum three material properties: `sheen`, `sheenRoughness`, and `roughness`.
- Silk: sheen=0.8, sheenRoughness=0.1, roughness=0.2 (tight specular, low surface roughness)
- Velvet: sheen=1.0, sheenRoughness=0.9, roughness=0.9 (wide lobe, high surface roughness)
- Canvas: sheen=0.0, roughness=0.85 (no sheen, matte)
- Denim: sheen=0.1, sheenRoughness=0.7, roughness=0.7
- Expose `sheenRoughness` as a controllable prop from the fabric preset, not as a hardcoded constant.

**Warning signs:**
- Silk and velvet look similar in the preview despite different settings
- `sheenRoughness` appears as a hardcoded literal in `ClothMesh.tsx` while adding fabric preset support

**Phase to address:** Fabric shader phase.

---

### Pitfall 7: Velvet Nap Requires Anisotropy, Not Just Sheen

**What goes wrong:**
Velvet's visual character comes from nap — directional microfibers that catch light along one axis. Implementing velvet by increasing `sheen` and `sheenRoughness` produces a fuzzy look but misses the directional highlight that makes velvet recognizable. Without `anisotropy` and an `anisotropyRotation`, velvet looks like suede or felt — similar but incorrect.

**Why it happens:**
`anisotropy` is a less-known `MeshPhysicalMaterial` property. Most cloth tutorials cover `sheen` but not `anisotropy`. The property was added to Three.js in r154 — developers using documentation from before that release don't know it exists.

**How to avoid:**
- For the Velvet preset, enable `anisotropy` (strength 0.5-0.8) with `anisotropyRotation` set to the cloth's weft direction (perpendicular to the fold axis).
- Note: `anisotropy` requires `anisotropyMap` to be null or a compatible texture — enabling it without a map still works and adds directional highlight.
- Verify the Three.js version in use supports `anisotropy` on `MeshPhysicalMaterial` (added r154+).
- MEDIUM confidence: anisotropy is well-documented in current Three.js docs but r154 requirement must be confirmed against the project's installed Three.js version.

**Warning signs:**
- Velvet preset looks identical to a high-sheen canvas
- `anisotropy` property is not in the fabric preset configuration object

**Phase to address:** Fabric shader phase.

---

### Pitfall 8: Noise Wind Produces Teleportation at Slow Time Scales

**What goes wrong:**
When `flutterSpeed` is set very low (near 0), the noise field changes almost imperceptibly but the cloth position is still derived directly from the noise value at the current time. A small numerical drift in the noise sample causes visible "teleportation" of cloth vertices — instead of a smooth slow flutter, the cloth appears to snap between positions.

**Why it happens:**
The existing positional wave (`pos.setZ(i, wave)`) has a sine function that is smooth and bounded. Naive noise implementation that samples a 3D noise field at `(x, y, t * flutterSpeed)` can produce gradient discontinuities at low `t` values if the noise implementation has poor temporal coherence at near-zero time deltas. This is particularly true of Perlin noise (known directional bias near grid axes) and less true of simplex noise.

**How to avoid:**
- Use simplex noise, not Perlin noise. Three.js includes `SimplexNoise` as an addon (`three/addons/math/SimplexNoise.js`) — use this rather than a third-party implementation to stay in-bundle.
- Add a temporal smoothing: blend noise output with the previous frame's noise output at low `flutterSpeed`. `smoothedNoise = lerp(prevNoise, rawNoise, min(flutterSpeed * 2, 1.0))`.
- Cap the maximum per-frame positional change to `amplitude * 0.1` to prevent large snaps.

**Warning signs:**
- Visible position snapping at `flutterSpeed < 0.1`
- Disabling and re-enabling animation shows the cloth in a radically different position

**Phase to address:** Wind turbulence phase.

---

### Pitfall 9: `useWeaveTexture` DataTexture Is Not Disposed When Fabric Preset Changes

**What goes wrong:**
`useWeaveTexture` returns a `THREE.DataTexture` memoized on `[scale, depth, angle]`. The current `Scene.tsx` disposes the texture in a `useEffect` cleanup. When adding fabric presets, each preset change may trigger new `scale`/`depth`/`angle` values from the preset definition — generating a new DataTexture and potentially skipping the cleanup if the component re-renders before the previous cleanup fires.

**Why it happens:**
React's `useEffect` cleanup runs before the next effect, but in React 18 concurrent mode, cleanup timing is not always synchronous. If the fabric preset selector triggers multiple rapid state updates (e.g., the user clicks through presets quickly), intermediate textures may not be disposed before new ones are created.

**How to avoid:**
- The current `return () => { normalMap?.dispose() }` cleanup is correct but should be confirmed as the only disposal path.
- Do not create texture objects inside event handlers or preset-change callbacks — let `useWeaveTexture` remain the single creation point, and confirm the `useMemo` dependency array correctly reflects all inputs.
- Add a test: change weave preset 5 times in rapid succession and verify GPU texture count (inspectable via Three.js `renderer.info.memory.textures`) does not grow unboundedly.

**Warning signs:**
- `renderer.info.memory.textures` count increases by 1 on each preset change and never decreases
- Chrome Task Manager shows growing GPU memory during rapid preset switching

**Phase to address:** Fabric preset phase (weave texture assignment).

---

### Pitfall 10: Existing `weavePreset` (silk/denim/canvas) Naming Collides With New `fabricPreset` (Silk/Denim/Canvas/Velvet)

**What goes wrong:**
The current system has `weavePreset` (silk, denim, canvas) which controls visual weave texture parameters only. The new milestone adds `fabricPreset` (or reuses `weavePreset`) to control physics parameters AND shader properties. If these two concepts are merged into the same preset selector without distinguishing their roles, users get confused: "why does changing fabric type change my weave scale?" and developers have a single enum controlling two independent concern groups.

**Why it happens:**
The existing `weavePreset` seems like the natural extension point. The temptation is to add physics params to the existing `WEAVE_PRESETS` object rather than creating a separate concept. This conflates the visual weave pattern with the physical behavior.

**How to avoid:**
- Define a single `fabricPreset` type that owns both physics properties and shader defaults: `{ stiffness, weight, damping, sheen, sheenRoughness, roughness, weaveScale, weaveDepth, weaveAngle }`.
- Remove the separate `weavePreset` selector from the UI; it becomes a property of the fabric preset.
- The URL codec then encodes `fabricPreset` as one index value (replacing both `weavePreset` index and the new physics values) with individual slider overrides for fine-tuning.
- In `urlCodec.ts`, add `velvet` to the `IDX_TO_WEAVE` array (currently `['silk', 'denim', 'canvas']`) and rename it to `IDX_TO_FABRIC`. This is a schema change requiring a version bump.

**Warning signs:**
- Both `weavePreset` and `fabricPreset` exist as separate AppState fields
- The UI has two separate preset selectors that partially overlap
- `WEAVE_PRESETS` object is extended with physics properties instead of being replaced

**Phase to address:** Fabric preset phase (state model design, before UI wiring).

---

## Minor Pitfalls

Issues that are annoying but don't cause rework.

---

### Pitfall 11: Noise Seed Is Not Persisted in the URL

**What goes wrong:**
Turbulent wind simulation using `clock.elapsedTime` as the noise time dimension means two users loading the same URL see identical cloth physics parameters but different wind patterns (because the clock starts at 0 on each load). If a user shares a URL to show a specific cloth behavior, the recipient sees the same cloth but with different wind at the same apparent time.

**Why it happens:**
This is not a bug (it's expected behavior for procedural animation) but it surprises users who expect URL sharing to produce identical visual output — which is the stated goal of the shareable URL feature.

**How to avoid:**
- Document that the URL encodes material parameters, not the animation state. Wind turbulence is procedural and deterministic over time from load, not from share.
- If deterministic replay is needed: add a `seedOffset` parameter to the URL that offsets `clock.elapsedTime`. This is a deferred enhancement — not required for v1.1 but should be noted.
- Alternatively: seed the noise from a random offset that IS stored in the URL.

**Warning signs:**
- User feedback: "my colleague sees different wind when opening my shared link"
- No explicit documentation about what the URL does and does not preserve

**Phase to address:** Wind turbulence phase (documentation only unless seed is added).

---

### Pitfall 12: Fabric Stiffness Instability at Extreme Values (Inherited from Pitfall 1 in v1.0 Domain)

**What goes wrong:**
If stiffness is exposed as a slider and users can set it above the stability threshold for the current timestep, the cloth explodes (vertices fly to infinity). With the existing fixed-timestep `clock.elapsedTime` drive (no accumulator), the simulation is particularly vulnerable because there is no fixed-step physics loop to provide consistent constraint resolution.

**Why it happens:**
Stiffness in a spring constraint system must satisfy `k < 1/(dt^2)` approximately. At 60fps, dt ≈ 0.016s. Stiffness above ~3800 (in typical units) can cause instability. The exact threshold depends on constraint iteration count and the force application method. Denim and canvas presets use high stiffness — if slider range is unconstrained, users will find the instability threshold.

**How to avoid:**
- Clamp stiffness slider range to values validated as stable. Do not expose a raw stiffness float; expose a normalized 0-1 range that maps to a pre-validated stiffness range for each fabric type.
- For silk: stiffness 0.1-0.4. For canvas: stiffness 0.7-1.0 (normalized).
- If the physics model is upgraded to use Verlet with constraints, implement max-iterations-per-constraint to bound instability.

**Warning signs:**
- Cloth vertices fly off screen when dragging stiffness slider to maximum
- Simulation behaves differently at different frame rates (sign of non-fixed-step physics)

**Phase to address:** Fabric physics phase (slider range definition).

---

## Technical Debt Patterns

Shortcuts that seem reasonable now but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Adding individual `useState` per new fabric param (vs. grouped object) | Simpler initial wiring | 25+ props on `Scene`, cascading re-renders, unmaintainable | Never after v1.1 — group now |
| Reusing `weavePreset` concept for fabric physics presets | No schema migration | Two overlapping preset systems, confused UX | Never — clean break now |
| Hardcoding noise frequency/octaves in the physics loop | Fast to ship | Cannot be tuned per fabric type without a rewrite | Only if turbulence is not per-fabric |
| Inline noise evaluation per vertex without spatial caching | Simplest code | CPU budget exceeded on mid-range hardware | Only for prototyping, not ship |
| Skipping `renderer.compile()` pre-warm for new materials | Avoids startup cost | Per-preset frame stalls on first switch | Never — pre-warm is 1 line |

---

## Integration Gotchas

Common mistakes specific to adding these features to the existing system.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Adding noise to existing physics loop | Replace sine wave with noise (breaks positional history) | Add noise as additive turbulence layer on top of existing wave |
| Adding fabric physics params to AppState | Add 5 new `useState` hooks to App.tsx (prop explosion) | Group into one `fabricPreset` object, pass single prop |
| Adding Velvet to URL codec | Append `velvet` to `IDX_TO_WEAVE` without version bump | Increment schema version, implement v1 decoder fallback |
| Switching material properties per preset | Mutate existing material ref properties on preset change | Pre-create one material instance per fabric type at init |
| Adding per-fabric `weaveDepth`/`weaveScale` | Keep separate `weaveScale` slider alongside preset | Make per-fabric weave params the preset's defaults, sliders override |

---

## Performance Traps

Patterns that work during development but degrade at production conditions.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Per-vertex simplex noise in JS | Frame drops on mid-range machines; fine on M2 dev machine | Spatial caching or coarser noise grid | Any cloth > 20x20 with 2+ noise octaves |
| Creating `DataTexture` on every preset switch | Growing GPU memory; eventual context loss | `useMemo` with stable dependencies; dispose on change | After 10+ preset changes in a session |
| React state updates inside `useFrame` (for physics params) | Jank on slider drag; stale closure bugs | Read from refs in `useFrame`; update refs in `useEffect` | Immediately visible on any slider drag |
| `MeshPhysicalMaterial` with all features enabled on all presets | Unnecessary GPU shader cost | Enable only features needed per preset (sheen=0 for canvas) | Older integrated GPUs; low-end laptops |
| `computeVertexNormals()` called redundantly when cloth is static | ~1ms wasted per frame when flutterSpeed=0 | Guard with `if (flutterSpeed > 0)` before normal recompute | Visible only on very low-end hardware |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Fabric preset resets all custom slider values | User has tuned color, amplitude — preset change wipes their work | Preset sets *physics and shader defaults*; sliders override; switching preset does not reset unrelated params |
| "Turbulence" slider has no visible effect at low amplitude | Users think feature is broken | Show turbulence as a visible animated indicator; ensure minimum turbulence creates perceptible motion |
| Velvet looks the same as Canvas at default settings | Users doubt the preset system works | Ensure visible difference between all four fabric types at their defaults — check in lighting conditions users will actually use |
| Stiffness slider goes from "cloth" to "explosion" with no warning | Confusing; breaks the immersion | Map stiffness to fabric-appropriate ranges; use descriptive labels (Fluid / Medium / Stiff) not raw 0-1 float |

---

## "Looks Done But Isn't" Checklist

- [ ] **Turbulent wind:** Noise is additive, not a replacement — verify the cloth still shows the base wave motion while turbulence adds perturbation on top
- [ ] **Fabric presets:** All four presets (Silk, Denim, Canvas, Velvet) have *visibly different* appearance AND motion at their default settings — test with fresh eyes
- [ ] **Velvet preset:** Directional sheen or anisotropy is present — verify by rotating the cloth in the viewport; highlight direction should shift with view angle
- [ ] **Silk preset:** Sheen highlight is tight and specular, not diffuse — `sheenRoughness` must be < 0.3 for silk
- [ ] **URL codec migration:** A URL encoded with the v1.0 build loads correctly in the v1.1 build with all new fields set to safe defaults — not zero, not NaN
- [ ] **Shader pre-warm:** Switching between all four fabric presets rapidly produces no visible freeze — test preset switching at speed
- [ ] **Stiffness stability:** Dragging the stiffness slider to its maximum does not cause cloth explosion — test at `flutterSpeed = 2.0` and max stiffness simultaneously
- [ ] **GPU memory:** After switching through all four presets 10 times, `renderer.info.memory.textures` is not growing — verify in DevTools

---

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| CPU budget exceeded from noise evaluation | MEDIUM | Add spatial caching (compute noise at coarse grid, interpolate) — 1-2 day refactor |
| URL schema break (v1 links invalid) | HIGH | Deploy v2 decoder that reads v1 format; provide redirect tool; v1 links with corrupt physics fields degrade to defaults |
| Shader recompile stalls on preset switch | LOW | Pre-create all material instances at startup; assign by reference on switch — 1-2 hour fix |
| Fabric preset/weave preset naming collision in AppState | MEDIUM | Consolidate into single `fabricPreset` field; requires URL codec version bump |
| Cloth explosion from stiffness instability | LOW | Clamp stiffness input range; add `isFinite()` guard in physics loop to reset exploded vertices |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| CPU budget from noise (Pitfall 1) | Wind turbulence phase — before shipping | `performance.now()` physics loop < 2ms on Intel Core i5 |
| Jolt on noise integration (Pitfall 2) | Wind turbulence phase — integration approach | No visible pop when toggling turbulence in preview |
| URL schema break (Pitfall 3) | Fabric preset phase — state model design, before new fields added | Decode a v1 URL in v2 decoder; assert all new fields have non-zero defaults |
| Shader recompile stall (Pitfall 4) | Fabric shader phase — material initialization | Switch all four presets rapidly; no frame freeze visible |
| Prop drilling / re-render cascade (Pitfall 5) | Fabric preset phase — state model design | React DevTools: ClothMesh does not re-render on color slider drag |
| Silk sheen misconfigured (Pitfall 6) | Fabric shader phase | Silk and velvet look visually distinct at default settings |
| Velvet needs anisotropy (Pitfall 7) | Fabric shader phase | Velvet highlight shifts with view angle rotation |
| Noise teleportation at low speed (Pitfall 8) | Wind turbulence phase | Set flutterSpeed to 0.05; verify no visible snap |
| DataTexture not disposed (Pitfall 9) | Fabric preset phase — weave texture wiring | `renderer.info.memory.textures` stable after 10 preset switches |
| weavePreset/fabricPreset naming collision (Pitfall 10) | Fabric preset phase — state model design | Single `fabricPreset` field in AppState; no separate `weavePreset` field |
| Noise seed not persisted (Pitfall 11) | Wind turbulence phase — documentation | Release notes state wind pattern is not URL-preserved |
| Stiffness instability (Pitfall 12) | Fabric physics phase — slider range definition | Max stiffness value does not cause cloth explosion at any flutterSpeed |

---

## Confidence Assessment

| Pitfall | Confidence | Source |
|---------|------------|--------|
| CPU noise budget (Pitfall 1) | HIGH | Confirmed: current loop is positional write; noise cost well-documented; codebase read |
| Jolt from noise integration (Pitfall 2) | HIGH | Confirmed: current code uses `pos.setZ(i, wave)` direct write; no Verlet particle state |
| URL schema break (Pitfall 3) | HIGH | Confirmed: `urlCodec.ts` read; version byte present but `void _version` — not used in decoding |
| Shader recompile stall (Pitfall 4) | HIGH | Confirmed: Three.js GitHub issues #11341, #1782; official docs state MeshPhysicalMaterial has higher per-pixel cost |
| Prop drilling cascade (Pitfall 5) | HIGH | Confirmed: App.tsx has 19 individual useState + 18 props; R3F official pitfalls docs confirm pattern |
| Silk sheen misconfigured (Pitfall 6) | HIGH | Confirmed: `sheenRoughness={0.3}` hardcoded in ClothMesh.tsx |
| Velvet anisotropy (Pitfall 7) | MEDIUM | Confirmed in Three.js docs that anisotropy exists; r154+ requirement needs version check |
| Noise teleportation at low speed (Pitfall 8) | MEDIUM | Known simplex noise temporal coherence property; not confirmed in codebase (feature not yet built) |
| DataTexture disposal (Pitfall 9) | HIGH | Confirmed: disposal pattern in Scene.tsx; React 18 concurrent mode cleanup timing is a real concern |
| Preset naming collision (Pitfall 10) | HIGH | Confirmed: `weavePreset` exists in AppState; milestone adds overlapping `fabricPreset` concept |
| Noise seed not persisted (Pitfall 11) | HIGH | Inherent to procedural animation; no seed in URL codec (confirmed) |
| Stiffness instability (Pitfall 12) | MEDIUM | Standard cloth simulation constraint; specific threshold depends on integration method not yet designed |

---

## Sources

- Three.js official Memory Disposal: https://threejs.org/docs/#manual/en/introduction/How-to-dispose-of-objects
- Three.js MeshPhysicalMaterial docs: https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial
- Three.js SimplexNoise addon: https://threejs.org/docs/pages/SimplexNoise.html
- Three.js GitHub Issue #11341 — Avoid Recompiling Shaders: https://github.com/mrdoob/three.js/issues/11341
- Three.js GitHub Issue #1782 — Recompile Shaders: https://github.com/mrdoob/three.js/issues/1782
- React Three Fiber — Performance Pitfalls (official): https://r3f.docs.pmnd.rs/advanced/pitfalls
- Discover Three.js — Tips and Tricks: https://discoverthreejs.com/tips-and-tricks/
- Blender Cloth Physics — Physical Properties (damping/stiffness reference): https://docs.blender.org/manual/en/latest/physics/cloth/settings/physical_properties.html
- Stanford cloth simulation — stiffness instability: https://graphics.stanford.edu/~mdfisher/cloth.html
- Disney Animation — Wind Effects on Cloth and Hair: https://media.disneyanimation.com/uploads/production/publication_asset/115/asset/cloth_hair_wind.pdf
- Existing codebase: `src/components/ClothMesh.tsx`, `src/App.tsx`, `src/utils/urlCodec.ts`, `src/components/Scene.tsx`, `src/hooks/useWeaveTexture.ts` (read directly — HIGH confidence for integration-specific pitfalls)

---
*Pitfalls research for: Browser cloth/flag editor — v1.1 Fabric Realism milestone*
*Researched: 2026-03-22*
