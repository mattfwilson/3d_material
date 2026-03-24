---
gsd_state_version: 1.0
milestone: v1.1
milestone_name: milestone
status: Phase complete — ready for verification
stopped_at: Phase 6 Plan 01 - paused at Task 4 human-verify checkpoint
last_updated: "2026-03-24T19:13:01.875Z"
progress:
  total_phases: 12
  completed_phases: 5
  total_plans: 14
  completed_plans: 13
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-22)

**Core value:** A motion designer can dial in a convincing animated cloth material with no code and instantly share it via link.
**Current focus:** Phase 06 — fabric-preset-state-and-physics

## Current Position

Phase: 06 (fabric-preset-state-and-physics) — EXECUTING
Plan: 1 of 1

## Performance Metrics

**Velocity:**

- Total plans completed: 0
- Average duration: -
- Total execution time: 0 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| - | - | - | - |

**Recent Trend:**

- Last 5 plans: -
- Trend: -

*Updated after each plan completion*

**v1.0 Historical (for calibration):**

| Phase | Tool Calls | Tasks | Files |
|-------|-----------|-------|-------|
| Phase 01-renderer-foundation P01 | 45 | 3 | 9 |
| Phase 02-cloth-physics-and-geometry P01 | 339 | 2 | 5 |
| Phase 02-cloth-physics-and-geometry P02 | 3 | 2 | 6 |
| Phase 02-cloth-physics-and-geometry P03 | 1 | 1 | 0 |
| Phase 02-cloth-physics-and-geometry P04 | 5 | 1 | 1 |
| Phase 03-material-and-lighting-controls P01 | 312 | 3 | 8 |
| Phase 03-material-and-lighting-controls P02 | 2 | 2 | 2 |
| Phase 03-material-and-lighting-controls P03 | 1 | 1 | 0 |
| Phase 04-url-persistence P01 | 2 | 1 | 2 |
| Phase 04-url-persistence P02 | 157 | 3 | 4 |
| Phase 04-url-persistence P03 | 0 | 1 | 0 |
| Phase 05 P01 | 2 | 2 tasks | 4 files |
| Phase 05 P02 | 724 | 2 tasks | 5 files |
| Phase 06 P01 | 10 | 3 tasks | 8 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [Phase 1]: Set `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` on day one — HiDPI screens are the target audience
- [Phase 1]: Set `outputColorSpace = THREE.SRGBColorSpace` and `toneMapping = THREE.ACESFilmicToneMapping` at renderer init — wrong defaults produce unreliable cloth appearance
- [Phase 2]: Simulation substrate decision (GPU vs CPU Verlet) must be committed here — retrofitting GPU compute later is a rewrite
- [Phase 4]: URL state must be binary float32 + base64url + version byte — design before first parameter touches the URL
- [Phase 01-renderer-foundation]: R3F default outputColorSpace (sRGB) and toneMapping used — do not override in gl prop
- [Phase 01-renderer-foundation]: React 19 ref passed as plain prop to ClothMesh (no forwardRef needed)
- [Phase 01-renderer-foundation]: OrbitControls makeDefault=true so useThree().controls resolves in Phase 3
- [Phase 01-renderer-foundation]: Geometry ref exposed from ClothMesh as React.Ref<BufferGeometry> ready for Phase 2 physics
- [Phase 02-cloth-physics-and-geometry]: windDirection stored as degrees in React state, converted to radians inside ClothMesh useFrame
- [Phase 02-cloth-physics-and-geometry]: Left-edge pinning explicitly sets Y=0 and Z=0 to ensure vertices are flat at origin (not left at rest-pose Y)
- [Phase 02-cloth-physics-and-geometry]: Crease uses cosine falloff: Math.cos(distFromCenter * PI * 0.5) for smooth fabric fold appearance
- [Phase 02-cloth-physics-and-geometry]: Unicode unit chars (° and ×) must use JSX expressions not string attributes to render correctly
- [Phase 02-cloth-physics-and-geometry]: jest-dom setupFiles required in vitest.config.ts for @testing-library/react DOM matchers
- [Phase 02-cloth-physics-and-geometry]: Phase 2 complete — all 6 must-have truths verified by user in browser
- [Phase 02-cloth-physics-and-geometry]: ClothMesh tests assert pos.getZ(i) for displacement; Y is rest-pose height (never overwritten), Z is wave+crease axis; pinning test checks Z only; crease test uses amplitude=0 for deterministic isolation
- [Phase 03-material-and-lighting-controls]: Export DEFAULTS const from App.tsx for Plan 02 reset handler and test reuse
- [Phase 03-material-and-lighting-controls]: Mock @react-three/drei Environment in Scene tests to prevent HDRI Suspense suspension in test renderer
- [Phase 03-material-and-lighting-controls]: Scene owns normalMap disposal via useEffect cleanup to prevent GPU memory leak
- [Phase 03-material-and-lighting-controls]: jsdom normalizes hsl() to rgb() in style.backgroundColor — test assertions use rgb() equivalent
- [Phase 03-material-and-lighting-controls]: ButtonGroup accepts optional labels prop (Record<string, string>) to support custom display labels (HDRI: sunset->Warm, city->Cool)
- [Phase 03-material-and-lighting-controls]: Phase 3 complete — all 5 success criteria verified by user in browser
- [Phase 04-url-persistence]: urlCodec: Float32Array at offset 1 violates 4-byte alignment — use separate Float32Array and copy bytes via Uint8Array.set() into the buffer
- [Phase 04-url-persistence]: urlCodec: decode('') needs explicit bytes.length < 5 guard since atob('') succeeds in jsdom and would return zeroed state instead of null
- [Phase 04-url-persistence]: history.replaceState used (not pushState) to avoid back-button accumulation; mount effect populates URL immediately on fresh load (D-08)
- [Phase 04-url-persistence]: ControlPanel Share button reads window.location.href at click time (not passed as prop from App), avoiding stale URL pitfall
- [Phase 04-url-persistence]: Phase 4 URL persistence feature verified by human in real browser — all 6 tests passed
- [Phase 05-01]: useMemo empty deps [] for onBeforeCompile material — dynamic props update via shaderUniformsRef.current in useFrame to prevent shader recompile stall
- [Phase 05-01]: Fragment dFdx/dFdy derivative normals replace computeVertexNormals() — simpler, adapts automatically to GPU displacement, adequate for 30x30 mesh
- [Phase 05-01]: Noise amplitude scaled by 0.3 factor — intensity=1.0 reads as gusty breeze (~0.3 world units), intensity>1.0 unclamped (chaos mode per D-10)
- [Phase 05-02]: valueClassName prop on Slider uses CSS inheritance for default color — span inherits text-neutral-400 from parent div, overrides only when prop is provided
- [Phase 05-02]: Slider count updated to 19 (not 18) — Plan 01 added Resolution slider not counted in Plan 02 spec; always run full suite before updating count expectations
- [Phase 06]: Physics params grouped as PhysicsProps object on ClothMesh/Scene (D-11) — enables batch preset application, avoids render cascade
- [Phase 06]: FABRIC_PRESETS exported const drives 4 fabric types (silk/denim/canvas/velvet) with 5 physics + 3 texture values each; canvas values anchor to DEFAULTS
- [Phase 06]: Weave sliders removed from ControlPanel (D-10); weavePreset consolidated to fabricType; handleFabricTypeChange sets 8 state values atomically

### Critical Decisions for v1.1 (from research)

- [v1.1 arch]: Add noise as an additive turbulence layer on top of the existing wave — do NOT replace sine with noise (would lose positional history and cause visible snap)
- [v1.1 arch]: Consolidate existing `weavePreset` (texture-only) into unified `fabricType` field at Phase 6 start — do not extend both in parallel
- [v1.1 arch]: Physics params must be passed as a grouped object prop to ClothMesh, not individually — avoids prop explosion and render cascade in useFrame loop
- [v1.1 arch]: Physics parameters read inside useFrame must use refs, not reactive props (R3F performance pattern)
- [v1.1 arch]: Pre-create one MeshPhysicalMaterial instance per fabric type at app startup — assign by reference on switch, never mutate (prevents shader recompile stall)
- [v1.1 arch]: URL codec v2 appends new floats at positions 19+ only — never reorder existing fields; implement version-aware decode with v1 fallback at Phase 8
- [v1.1 arch]: Evaluate simplex noise at a coarser spatial grid and interpolate to fill mesh vertices — one noise call per grid cell, not one per vertex (CPU budget)
- [v1.1 risk]: Profile noise evaluation on mid-range hardware before adding octaves — target < 2ms physics loop

### Critical Decisions for v1.2 (from research)

- [v1.2 arch]: Replace uWindDir vec2 with uWindDirs[4] array uniform — Phase 9 is a breaking GLSL change that must land atomically (shader + CPU uniform upload together)
- [v1.2 arch]: Displacement loop sums contributions from all active sources weighted by 1/sourceCount — prevents amplitude explosion as source count increases
- [v1.2 arch]: Direction drift runs on CPU in useFrame; each source accumulates an angle offset via Perlin/simplex drift; only the resulting vec2 array is uploaded to GPU each frame
- [v1.2 arch]: URL codec v3 appends new wind fields at positions after v2 payload — never reorder existing fields; implement three-way version decode (v1/v2/v3 fallback)
- [v1.2 risk]: GLSL array uniform upload must be validated across WebGL1 fallback targets — three.js handles most cases but array stride behavior differs between drivers

### Pending Todos

None.

### Blockers/Concerns

- [Phase 5]: Profile simplex noise cost on a mid-range Windows laptop before finalizing octave count. If physics loop exceeds 2ms, apply spatial grid + interpolation mitigation.
- [Phase 7]: Validate velvet sheen via built-in MeshPhysicalMaterial sheen properties before installing three-custom-shader-material. CSM is a conditional upgrade only.
- [Phase 7]: Verify MeshPhysicalMaterial.anisotropy is wired in existing ClothMesh.tsx before relying on it for silk — property added in Three.js r154, project uses ^0.183.
- [Phase 9]: Validate GLSL array uniform (uWindDirs[4]) upload behavior across target WebGL implementations before finalizing Phase 9 plan — array stride edge cases differ by driver.

## Session Continuity

Last session: 2026-03-24T19:13:01.870Z
Stopped at: Phase 6 Plan 01 - paused at Task 4 human-verify checkpoint
Resume file: None
Next action: `/gsd:plan-phase 5`
