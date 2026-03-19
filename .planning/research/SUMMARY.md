# Project Research Summary

**Project:** 3D Material Editor (Cloth/Flag Simulation)
**Domain:** Browser-based real-time 3D cloth material editor for motion designers
**Researched:** 2026-03-19
**Confidence:** HIGH

## Executive Summary

This is a no-backend, client-only SPA that lets motion designers tune cloth/flag materials in real time and share results via URL. The expert approach is: Three.js + React Three Fiber for the render layer, a custom vertex shader or CPU-side Verlet integration for cloth motion, Leva for the parameter control panel, and URL hash encoding for shareable state — all assembled with React 18 + Vite 5 + TypeScript. The product is fundamentally a shader/physics parameter editor with a 3D canvas at its center; everything else (UI, persistence, export) exists to serve that core loop.

The most important architectural decision is the simulation substrate. A JavaScript Verlet particle system is the obvious starting point and is well-documented, but it hits a performance ceiling at moderate mesh resolutions and cannot be incrementally upgraded to a GPU path later. For a mesh up to 30x20 vertices (~600 particles) running at 60fps the JS path is viable; any ambition beyond that requires a GPU ping-pong texture approach from the outset. Choose explicitly in Phase 1 and do not defer the decision. Everything downstream — constraint solver tuning, parameter schema, export quality — depends on it.

The second most important decision is URL state encoding format. Parameters must be binary-packed (not key=value query strings), stored as a single base64url fragment, and versioned from byte 0. This must be designed before any sliders are wired to state. Retrofitting a versioned binary format onto an existing key=value scheme breaks every previously shared link. Both of these decisions are Phase 1 constraints, not Phase 2 cleanup tasks.

## Key Findings

### Recommended Stack

Three.js (r168+) with React Three Fiber 8.x is the dominant pattern for browser 3D creative tools as of 2025. R3F turns the Three.js scene graph into declarative React components, which makes parameter binding from sliders to shader uniforms idiomatic. The `@react-three/drei` package supplies ready-made camera controls, environment lighting, and shader material helpers that eliminate boilerplate. Leva 0.9.x is the community-standard parameter panel for R3F projects. For the URL state layer, the browser-native `URLSearchParams` / `location.hash` API is sufficient — no third-party URL state library is needed. Vite 5 + TypeScript 5 round out the toolchain.

**Core technologies:**
- **Three.js r168+ + React Three Fiber 8.x**: 3D rendering — the de facto standard for browser creative tools; R3F makes state-to-uniform binding idiomatic
- **@react-three/drei 9.x**: Scene helpers (OrbitControls, Environment, shaderMaterial) — eliminates boilerplate for lighting rigs and camera setup
- **Custom GLSL vertex shader (or Verlet JS)**: Cloth motion — procedural wave math via shader uniforms is deterministic and URL-serializable; Verlet JS is simpler but has a hard performance ceiling
- **MeshPhysicalMaterial**: Cloth appearance — the only Three.js material that exposes `sheen` and `sheenRoughness`, which are essential for fabric rendering
- **Leva 0.9.x**: Parameter control panel — purpose-built for R3F projects, requires minimal wiring
- **location.hash + binary base64url encoding**: URL persistence — fragment-based, serverless, immune to server-side URL length enforcement
- **React 18 + Vite 5 + TypeScript 5**: Application framework — standard 2024-2025 browser app stack

See `.planning/research/STACK.md` for full alternatives considered and package install commands.

### Expected Features

The product is only meaningful with a continuously animated cloth preview — motion is the core differentiator vs. a static material editor. Every other control exists to tune that motion or the material's appearance.

**Must have (table stakes):**
- Real-time animated cloth preview at 60fps — the product doesn't exist without this
- Wave/flutter controls (frequency, amplitude, speed) — minimum viable motion identity
- Color controls — without color the tool looks like a demo
- Camera orbit (rotate/zoom) — universal 3D UI expectation
- Shareable URL — stated core requirement; break this and the product is dead on arrival
- Reset to defaults — trivial to build, prevents user frustration
- Visible parameter labels — sliders without labels are unusable
- Wind direction control — easy differentiator with high perceived value; treat as v1 table stakes

**Should have (competitive differentiators):**
- Specularity/sheen controls — distinguishes cloth from plastic; medium complexity
- Normal-map-style surface detail — micro-wrinkle depth without geometry cost
- Fabric pattern/weave controls — procedural GLSL noise; enables silk/denim/canvas variation
- Geometry shape presets (flag, banner, draped panel) — lowers barrier to entry significantly
- Preset library (named parameter sets stored as URL) — reduces time-to-first-result
- Multiple light sources (key + ambient baseline) — single directional light looks flat
- Environment map/HDRI lighting — photorealistic cloth reflections matching studio setups

**Defer to v2+:**
- Animated GIF/video loop export — high browser compatibility complexity
- Subsurface scattering approximation — expensive; can fake cheaply and upgrade later
- Crease/fold controls — requires geometry manipulation; high complexity
- Embed code/iframe snippet — falls out naturally once URL sharing is stable

**Anti-features (never build):**
- Code/shader editor, node graph, file export (GLTF/OBJ), user accounts, mobile optimization, collaborative editing, raster texture upload

See `.planning/research/FEATURES.md` for full feature dependency tree and complexity estimates.

### Architecture Approach

The application is four layers communicating through a single flat `MaterialState` object: Control UI writes parameters to state; Render Engine reads state every frame to drive physics and material uniforms; URL Manager serializes state to the hash fragment on change and deserializes on load. This flat-state pattern eliminates circular dependencies and keeps the 60fps render loop decoupled from React's reconciliation cycle. Material State must be a plain mutable JS object — not React state — so the render loop can read it synchronously without waiting for a re-render.

**Major components:**
1. **Material State** — single source of truth: flat typed JS object with physics, visual, geometry, and lighting parameter groups
2. **Render Engine** — owns Three.js scene, camera, renderer, animation loop; reads Material State every frame; calls physics step before render
3. **Cloth Mesh** — subdivided PlaneGeometry with DynamicDrawUsage; vertex positions written each frame by physics simulation
4. **Physics Simulation** — Verlet particle system (or GPU shader path); runs inside render loop tick; reads wind/frequency/amplitude from Material State
5. **Control UI** — Leva panel; writes parameter changes directly to Material State object
6. **URL Manager** — serializes Material State to `#state=<base64url>` on change (debounced 300ms); deserializes on page load with schema version check

**Key patterns:**
- Use `MeshPhysicalMaterial` (not `MeshStandardMaterial`) to get `sheen` + `sheenRoughness` for fabric appearance
- Fixed-step physics accumulator (`FIXED_STEP = 1/60`) to keep simulation stable across 30fps to 144fps hardware
- `DynamicDrawUsage` on position BufferAttribute; call `computeVertexNormals()` + set `needsUpdate = true` every frame after physics
- Binary float32 array packed into base64url for URL state; version byte at index 0

See `.planning/research/ARCHITECTURE.md` for full component boundary table, data flow diagrams, and build order.

### Critical Pitfalls

1. **CPU physics performance ceiling** — JS Verlet hits a wall at moderate mesh resolution; decide GPU vs CPU simulation substrate in Phase 1 before writing any simulation code. Retrofitting GPU compute later is a rewrite.
2. **GPU memory leaks from missing disposal** — Three.js does not garbage-collect GPU objects; every geometry/material/texture replacement must call `.dispose()` on the old resource. Build a `ResourceManager` wrapper before wiring any UI control.
3. **Canvas DPI blurriness** — Set `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` on day one. Motion designers use HiDPI screens and judge tool quality immediately on first render.
4. **URL state encoding breaks shared links** — Design a binary float32 + base64url + version-byte format before the first parameter is stored in the URL. Key=value query params will hit length limits and cannot be versioned cleanly.
5. **Color space and tone mapping** — Set `renderer.outputColorSpace = THREE.SRGBColorSpace` and `renderer.toneMapping = THREE.ACESFilmicToneMapping` at renderer initialization. Wrong defaults produce washed-out or blown-out cloth that looks unreliable across monitors.

See `.planning/research/PITFALLS.md` for full pitfall catalog including moderate pitfalls (stale normals, fixed-step timestep, slider debounce, schema versioning) and minor pitfalls.

## Implications for Roadmap

The architecture research explicitly defines a 4-phase build order with hard dependencies between phases. The roadmap should follow this structure closely. Deviating from the order — specifically attempting to wire UI controls before the renderer and physics are stable — will produce integration debt that is expensive to unwind.

### Phase 1: Renderer Foundation

**Rationale:** Every other feature depends on a working WebGL canvas. The renderer, DPI scaling, color space, tone mapping, camera controls, and resource disposal pattern must all be correct before anything else is built. Architecture research identifies 4 of the 5 critical pitfalls as Phase 1 concerns.

**Delivers:** A working Three.js canvas displaying a static cloth mesh with correct lighting, correct DPI rendering, proper color space, OrbitControls, and a ResourceManager abstraction.

**Addresses:** Real-time preview (table stakes), camera orbit (table stakes)

**Avoids:** Pitfall 3 (DPI blurriness), Pitfall 5 (color space errors), Pitfall 2 (GPU leaks — ResourceManager established here), Pitfall 11 (rAF cancellation)

**Stack:** Vite 5, React 18, TypeScript 5, Three.js r168+, React Three Fiber 8.x, @react-three/drei (OrbitControls, Environment)

**No deeper research needed** — Three.js renderer setup is well-documented with official sources.

### Phase 2: Cloth Physics Simulation

**Rationale:** Motion is the core product differentiator. Physics must run correctly before any parameter controls are meaningful. The simulation substrate decision (GPU vs CPU Verlet) must be made and committed here.

**Delivers:** Continuously animated cloth responding to hardcoded wind/wave parameters. Fixed-step accumulator loop. Stale normal recomputation each frame.

**Addresses:** Animated cloth motion (table stakes), wave/flutter motion identity

**Avoids:** Pitfall 1 (CPU physics ceiling — substrate decision made here), Pitfall 7 (fixed-step timestep instability), Pitfall 6 (stale vertex normals)

**Stack:** Custom GLSL vertex shader OR Verlet JS particle system; `DynamicDrawUsage` BufferAttribute; Three.js `Clock`

**Research flag:** The GPU vs CPU substrate decision warrants a brief spike if target mesh resolution exceeds 30x20 vertices. The JS path is safe at low resolution; if higher quality is a goal, verify GPU ping-pong texture approach before committing.

### Phase 3: Material State + Control UI

**Rationale:** With a stable renderer and physics loop, parameter controls can be wired without risking the render loop. The Material State schema must be finalized here because URL encoding in Phase 4 depends on it being stable.

**Delivers:** Interactive cloth editor — all sliders connected, live updates, Leva panel, reset to defaults. Full visual parameter set: color, roughness, sheen, wind direction, frequency, amplitude, flutter speed.

**Addresses:** All v1 table stakes (color, sliders, labels, reset, wind direction, specularity/sheen)

**Avoids:** Pitfall 8 (slider-triggered geometry rebuilds — categorize uniform params vs structural params before wiring), Anti-Pattern 3 (reactive framework for Material State — keep state as plain mutable object)

**Stack:** Leva 0.9.x, `MeshPhysicalMaterial` with sheen/sheenRoughness, plain TypeScript `materialState` object

**No deeper research needed** — Leva API and MeshPhysicalMaterial are well-documented.

### Phase 4: URL Persistence

**Rationale:** URL sharing is a stated core requirement. It must come last because the Material State schema (Phase 3) must be stable before the encoding format is designed. Encoding format changes break existing links.

**Delivers:** Shareable URL that fully restores cloth configuration. Copy-paste link opens exact same material. Schema versioned from byte 0.

**Addresses:** Shareable URL (table stakes), preset library foundation (presets are named URLs)

**Avoids:** Pitfall 4 (URL length limits — binary float32 + base64url keeps payload under 300 chars for 40 parameters), Pitfall 9 (schema versioning — version byte at index 0 from day one)

**Stack:** `location.hash`, `btoa`/`atob`, typed array binary packing; optional `lz-string` only if payload exceeds 512 bytes

**No deeper research needed** — URL hash persistence is a well-established pattern; the binary packing approach is straightforward to implement.

### Phase 5: Differentiators and Polish (v1.1 / v2)

**Rationale:** Once the core loop (animate → tune → share) is working, add the features that move the tool from functional to compelling.

**Delivers:** Fabric pattern/weave controls, normal map surface detail, geometry shape presets, preset library, HDRI environment lighting, multiple light sources.

**Addresses:** Competitive differentiators from FEATURES.md

**Research flag:** HDRI/environment map loading with Three.js PMREMGenerator has gotchas around format support and loading pipeline. Worth a research spike before implementing. Procedural fabric pattern GLSL may also benefit from a research spike on noise function options.

### Phase Ordering Rationale

- Renderer before physics: Three.js scene must exist before cloth vertices can be written to it
- Physics before UI: sliders that drive parameters that don't yet exist produce no feedback and mislead development
- UI before URL: the URL encoding schema must match the final parameter set; changing the schema after encoding is deployed breaks links
- Core loop before differentiators: shipping a working animate→tune→share loop is more valuable than shipping half the differentiator list

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 2 (Physics Simulation):** GPU vs CPU substrate decision — if mesh resolution target exceeds 30x20 vertices, verify GPU ping-pong texture approach before starting
- **Phase 5 (HDRI / Environment):** PMREMGenerator pipeline and equirectangular format loading has known gotchas; brief research spike recommended
- **Phase 5 (Fabric Patterns):** Procedural noise function selection for weave patterns (Perlin, Worley, FBM) warrants a short research spike to avoid visual artifacts

Phases with standard patterns (skip research):
- **Phase 1 (Renderer):** Three.js renderer setup, OrbitControls, ResizeObserver — all have official documentation and established patterns
- **Phase 3 (UI):** Leva + React Three Fiber integration is well-documented in the pmndrs ecosystem
- **Phase 4 (URL):** Hash-based state persistence with typed array binary encoding is a standard pattern

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Core choices (Three.js, R3F, Vite, TypeScript) are the dominant 2024-2025 pattern; verified against official docs. Leva rated MEDIUM due to slow release cadence — verify version currency before starting. |
| Features | HIGH | Table stakes are universal interactive 3D tool expectations. Differentiators rated MEDIUM individually (inferred from comparable tools); overall feature map is reliable. |
| Architecture | HIGH | Three.js official docs confirm all patterns: DynamicDrawUsage, MeshPhysicalMaterial sheen, Clock + fixed-step loop, disposal API. |
| Pitfalls | HIGH | 8 of 12 pitfalls sourced from official Three.js or MDN docs. 4 rated MEDIUM (URL limits, color space defaults, slider debounce, schema versioning) — community consensus with no single official source. |

**Overall confidence:** HIGH

### Gaps to Address

- **Leva version currency:** Verify Leva 0.9.x is still the current and maintained release before starting Phase 3. Fallback is Tweakpane with a thin React binding layer.
- **Three.js TSL/NodeMaterial stability:** STACK.md recommends raw GLSL over TSL for v1 given instability as of mid-2025. Recheck TSL docs before starting Phase 5 differentiators — if stable, it could simplify fabric pattern implementation.
- **GPU physics threshold:** No hard benchmark data on where JS Verlet performance fails on a mid-range laptop. Profile early in Phase 2 at 30x20 vertices and measure frame budget. If physics loop exceeds 4ms, switch to GPU path before wiring UI controls.
- **Browser URL length limits:** Pitfall 4 documents IE/proxy limits at ~2000 chars but notes these are not officially specified. The binary float32 approach keeps payload well under 300 chars for v1 parameter sets, so this gap is mitigated by design.

## Sources

### Primary (HIGH confidence)
- Three.js official docs (https://threejs.org/docs/) — Scene, Camera, WebGLRenderer, BufferGeometry, MeshPhysicalMaterial, DynamicDrawUsage, disposal API, Clock, OrbitControls, RoomEnvironment
- MDN Web Docs — Canvas element DPI scaling, URLSearchParams, requestAnimationFrame, ResizeObserver, WebGL best practices

### Secondary (MEDIUM confidence)
- React Three Fiber docs (https://docs.pmnd.rs/react-three-fiber) — R3F + Three.js integration patterns
- @react-three/drei GitHub (https://github.com/pmndrs/drei) — helper primitives
- Leva GitHub (https://github.com/pmndrs/leva) — parameter panel API and React integration
- Training knowledge through August 2025 — motion designer workflow norms, comparable tools (Spline, Substance, Cinema4D), cloth simulation patterns

### Tertiary (training data only — verify before relying on)
- Three.js TSL/NodeMaterial stability status in r168+ — check current docs before Phase 5
- Leva 0.9.x as current release — verify with `npm info leva version` before starting

---
*Research completed: 2026-03-19*
*Ready for roadmap: yes*
