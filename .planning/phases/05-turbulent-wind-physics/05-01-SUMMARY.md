---
phase: 05-turbulent-wind-physics
plan: 01
subsystem: ui
tags: [three.js, glsl, webgl, vertex-shader, simplex-noise, fbm, react-three-fiber]

# Dependency graph
requires:
  - phase: 04-url-persistence
    provides: ClothMesh with CPU displacement loop, App/Scene prop threading pattern, MeshPhysicalMaterial inline JSX

provides:
  - GPU vertex shader displacement via MeshPhysicalMaterial.onBeforeCompile
  - 4-octave fBM simplex noise (SIMPLEX_NOISE_GLSL, FBM_GLSL exported constants)
  - CLOTH_DISPLACEMENT_GLSL and CLOTH_UNIFORMS_GLSL exported for test inspection
  - turbulenceIntensity and windSpeed state in App.tsx with defaults 0.3 and 1.0
  - Props threaded: App -> Scene -> ClothMesh for both new params
  - Shader inspection test suite (9 tests replacing CPU geometry Z tests)

affects: [05-02-control-panel-wind-section, 06-fabric-presets, 07-fabric-shading, 08-url-persistence-v2]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "onBeforeCompile + shaderUniformsRef capture: material created with useMemo([]), onBeforeCompile saves ref to shader.uniforms, useFrame reads ref to update each tick — prevents shader recompile stall"
    - "Prop refs pattern: each prop gets a useRef + useEffect sync, useFrame reads ref not reactive prop — avoids stale closure in animation loop"
    - "GLSL string constants exported from component file for test inspection"

key-files:
  created: []
  modified:
    - src/App.tsx
    - src/components/Scene.tsx
    - src/components/ClothMesh.tsx
    - src/components/ClothMesh.test.tsx

key-decisions:
  - "useMemo deps are empty [] — dynamic props flow through shaderUniformsRef.current in useFrame, never trigger material remount"
  - "Fragment dFdx/dFdy derivative normals replace computeVertexNormals() — no preprocessing, adapts to any displacement"
  - "Noise amplitude scaled by 0.3 — keeps intensity=1.0 as gusty breeze (noise output [-1,1] → max ~0.3 world units vs 0.15 amplitude default)"
  - "Left-edge pinning reads position.x (rest-pose attribute), writes transformed.z = 0.0 — matches CPU logic exactly"
  - "uSeed uniform set once at material creation (Math.random() * 100) — deterministic per session, adds spatial variation"

patterns-established:
  - "Pattern: GPU shader injection via onBeforeCompile with captured uniform ref for per-frame updates"
  - "Pattern: Export GLSL string constants for shader inspection in tests (no WebGL needed)"

requirements-completed: [WIND-01, WIND-02, WIND-03, WIND-04]

# Metrics
duration: 2min
completed: 2026-03-22
---

# Phase 5 Plan 01: GPU Cloth Displacement with fBM Turbulence Summary

**GPU vertex shader displacement replacing CPU pos.setZ loop — 4-octave simplex fBM noise via onBeforeCompile with turbulenceIntensity/windSpeed uniform control**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-22T18:28:11Z
- **Completed:** 2026-03-22T18:30:11Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments

- Migrated all cloth vertex displacement from CPU useFrame loop to GLSL vertex shader injected via `MeshPhysicalMaterial.onBeforeCompile` — zero JS per-vertex cost
- Implemented 4-octave fractal Brownian motion (fBM) on inlined Ashima/Patricio 3D simplex noise — organic, non-repeating turbulent motion (WIND-01, WIND-04)
- Wired `turbulenceIntensity` (0=pure sine, >1=chaos) and `windSpeed` (noise tempo) through App -> Scene -> ClothMesh with defaults 0.3 and 1.0 (WIND-02, WIND-03)
- Replaced 7 CPU geometry Z-displacement tests with 9 shader inspection tests — no WebGL required, tests import exported GLSL string constants directly

## Task Commits

Each task was committed atomically:

1. **Task 1: Wire turbulenceIntensity and windSpeed state through App and Scene** - `00d2a40` (feat)
2. **Task 2: Rewrite ClothMesh to GPU vertex shader displacement with fBM turbulence** - `5b40cd7` (feat)

## Files Created/Modified

- `src/App.tsx` - Added turbulenceIntensity: 0.3 and windSpeed: 1.0 to DEFAULTS; useState hooks; handleReset; passed to Scene and ControlPanel
- `src/components/Scene.tsx` - Added turbulenceIntensity/windSpeed to SceneProps; destructured and forwarded to ClothMesh
- `src/components/ClothMesh.tsx` - Full rewrite: CPU loop removed, onBeforeCompile with SIMPLEX_NOISE_GLSL + FBM_GLSL + CLOTH_UNIFORMS_GLSL + CLOTH_DISPLACEMENT_GLSL; fragment DERIVATIVE_NORMAL_GLSL; prop refs + useFrame uniform updates; GLSL constants exported
- `src/components/ClothMesh.test.tsx` - Full rewrite: 9 shader inspection tests covering onBeforeCompile injection, uniform init values, 4-octave fBM, left-edge pinning, additive displacement, geometry params, material type, frame smoke test

## Decisions Made

- `useMemo([], [])` — empty deps array is intentional and critical. Listing turbulenceIntensity/windSpeed/etc in deps would trigger shader recompile on every slider drag (visible stall). All dynamic values flow through `shaderUniformsRef.current` in useFrame.
- Fragment `dFdx`/`dFdy` derivative normals chosen over vertex shader finite-difference — simpler, no geometry preprocessing, adequate for 30x30 cloth mesh.
- Noise amplitude scaled by `* 0.3` — at intensity=1.0 max noise displacement ~0.3 world units (gusty breeze range). Intensity >1.0 grows unclamped (chaos mode per D-10/D-11).
- `position.x` used for left-edge pinning check (not `transformed.x`) — matches CPU `pos.getX(i)` rest-pose attribute semantics per Pitfall 3 in research.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- GPU displacement engine complete — ClothMesh now accepts turbulenceIntensity and windSpeed props
- Plan 02 (ControlPanel Wind section) can add sliders for these two new params — ControlPanel currently has TypeScript errors on these props as expected (plan noted this)
- All 9 tests pass, TypeScript compiles clean, production build succeeds

---
*Phase: 05-turbulent-wind-physics*
*Completed: 2026-03-22*

## Self-Check: PASSED

- FOUND: src/components/ClothMesh.tsx
- FOUND: src/components/ClothMesh.test.tsx
- FOUND: src/App.tsx
- FOUND: src/components/Scene.tsx
- FOUND: .planning/phases/05-turbulent-wind-physics/05-01-SUMMARY.md
- FOUND: commit 00d2a40 (Task 1)
- FOUND: commit 5b40cd7 (Task 2)
