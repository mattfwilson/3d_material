---
gsd_state_version: 1.0
milestone: v1.1
milestone_name: Fabric Realism
status: defining_requirements
stopped_at: Milestone v1.1 started — defining requirements
last_updated: "2026-03-22T00:00:00.000Z"
progress:
  total_phases: 0
  completed_phases: 0
  total_plans: 0
  completed_plans: 0
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-20)

**Core value:** A motion designer can dial in a convincing animated cloth material with no code and instantly share it via link.
**Current focus:** Phase 04 — url-persistence

## Current Position

Phase: Not started (defining requirements)
Plan: —
Status: Defining requirements
Last activity: 2026-03-22 — Milestone v1.1 Fabric Realism started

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
| Phase 01-renderer-foundation P01 | 45 | 3 tasks | 9 files |
| Phase 02-cloth-physics-and-geometry P01 | 339 | 2 tasks | 5 files |
| Phase 02-cloth-physics-and-geometry P02 | 3 | 2 tasks | 6 files |
| Phase 02-cloth-physics-and-geometry P03 | 1 | 1 tasks | 0 files |
| Phase 02-cloth-physics-and-geometry P04 | 5 | 1 tasks | 1 files |
| Phase 03-material-and-lighting-controls P01 | 312 | 3 tasks | 8 files |
| Phase 03-material-and-lighting-controls P02 | 2 | 2 tasks | 2 files |
| Phase 03-material-and-lighting-controls P03 | 1 | 1 tasks | 0 files |
| Phase 04-url-persistence P01 | 2 | 1 tasks | 2 files |
| Phase 04-url-persistence P02 | 157 | 3 tasks | 4 files |
| Phase 04-url-persistence P03 | 0 | 1 tasks | 0 files |
| Phase 04-url-persistence P03 | 0 | 1 tasks | 0 files |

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
- [Phase 04-url-persistence]: Phase 4 URL persistence feature verified by human in real browser — all 6 tests passed

### Pending Todos

None yet.

### Blockers/Concerns

- [Phase 2]: Profile JS Verlet at 30x20 vertices early. If physics loop exceeds 4ms, switch to GPU path before wiring any UI controls.
- [Phase 3]: Verify Leva 0.9.x currency before starting (`npm info leva version`). Fallback is Tweakpane with a thin React binding layer.

## Session Continuity

Last session: 2026-03-22T06:38:41.233Z
Stopped at: Completed 04-url-persistence plan 03 — Phase 4 complete
Resume file: None
