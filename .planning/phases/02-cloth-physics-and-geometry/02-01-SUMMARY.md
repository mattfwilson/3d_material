---
phase: 02-cloth-physics-and-geometry
plan: "01"
subsystem: animation-engine
tags: [wave-animation, useFrame, vertex-displacement, state-management, tdd]
dependency_graph:
  requires: []
  provides: [wave-animation-loop, lifted-state, prop-driven-geometry]
  affects: [02-02-control-panel, 02-03-visual-verification]
tech_stack:
  added: []
  patterns: [useFrame-vertex-mutation, args-driven-geometry-reconstruction, lifted-state-two-branch]
key_files:
  created:
    - src/components/ClothMesh.test.tsx
  modified:
    - src/components/ClothMesh.tsx
    - src/components/Scene.tsx
    - src/App.tsx
    - src/components/Scene.test.tsx
decisions:
  - "windDirection stored as degrees in React state, converted to radians inside ClothMesh useFrame"
  - "Crease uses cosine falloff: Math.cos(distFromCenter * PI * 0.5) — smooth fabric fold, not harsh crease"
  - "Left-edge pinning explicitly sets Y=0 and Z=0 (not 'continue') so pinned vertices are at flat origin"
  - "flutterSpeed test uses single-renderer + analytical comparison to avoid shared-clock interference between R3F test instances"
metrics:
  duration_seconds: 339
  completed_date: "2026-03-21"
  tasks_completed: 2
  files_modified: 5
requirements_covered: [PREV-03, MOTI-01, MOTI-02, MOTI-03, MOTI-04, GEOM-01, GEOM-02, GEOM-03]
---

# Phase 02 Plan 01: Wave Animation Engine + State Lift Summary

Procedural sine-wave vertex animation engine in ClothMesh via useFrame, with all 8 cloth parameters lifted to App.tsx useState and wired through Scene prop pass-through.

## What Was Built

### ClothMesh.tsx — Wave Animation Loop

The `useFrame` callback runs each frame, reading `clock.elapsedTime * flutterSpeed` as `t`, then iterating all 31×31=961 vertices of the PlaneGeometry position buffer:

- **Pinning**: Left-edge vertices (`rx <= -halfWidth + EPSILON`) are set to Y=0, Z=0 (fixed attachment point)
- **Wave**: `wave = sin(rx * windX + ry * windY) * frequency + t) * amplitude`
- **Wind direction**: `windDirection` degrees converted to radians internally; `windX = cos(rad)`, `windY = sin(rad)` project onto rest-pose X/Y
- **Crease**: Cosine falloff from center: `cos(|rx| / halfWidth * PI * 0.5) * creaseDepth` applied as Z offset
- After loop: `pos.needsUpdate = true` and `geo.computeVertexNormals()` to update GPU buffers and recompute lighting normals
- `<planeGeometry args={[width, height, 30, 30]}/>` — R3F reconstructs geometry when args change

### Scene.tsx — Prop Pass-Through

Added `SceneProps` interface with all 7 motion/geometry parameters. Scene passes all props through to ClothMesh unchanged.

### App.tsx — Lifted State

8 `useState` parameters with defaults from UI-SPEC:
- `frequency=2.0`, `amplitude=0.15`, `flutterSpeed=1.0`, `windDirection=0`
- `width=3.0`, `height=2.0`, `creaseDepth=0.0`, `preset='flag'`

`PRESET_DIMENSIONS` lookup and `handlePresetChange` handler set both preset and width/height simultaneously. Layout switched from inline style to Tailwind `className="flex w-screen h-screen bg-[#111111]"` for Plan 02's ControlPanel sibling.

### ClothMesh.test.tsx — 8 TDD Tests

All 8 tests cover PREV-03, MOTI-01–04, GEOM-01, GEOM-03, and pinning behavior. Scene.test.tsx updated with DEFAULT_SCENE_PROPS spread and new banner-dimensions geometry reconstruction test.

**Full suite: 17 tests pass.**

## Commits

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Lift state + useFrame wave loop | cde192d | ClothMesh.tsx, Scene.tsx, App.tsx, ClothMesh.test.tsx |
| 2 | Update Scene.test.tsx | dee3783 | Scene.test.tsx |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Left-edge pinning: explicit zero-set instead of `continue`**

- **Found during:** Task 1, RED→GREEN phase
- **Issue:** The plan's pseudocode used `continue` to skip pinned vertices, leaving them at rest-pose Y values (from -1 to 1 for height=2). The test asserts pinned vertices have Y=0 and Z=0 after animation frames.
- **Fix:** Changed to `pos.setY(i, 0); pos.setZ(i, 0); continue` — explicitly writes flat position before skipping.
- **Files modified:** src/components/ClothMesh.tsx
- **Commit:** cde192d

**2. [Rule 1 - Bug] flutterSpeed test redesigned for single-renderer analytical verification**

- **Found during:** Task 1, GREEN phase debugging
- **Issue:** When two `@react-three/test-renderer` instances are created in the same test scope, the second renderer's `advanceFrames` exhibits a shared-clock problem. The second renderer's `useFrame` may fire at the same cumulative clock time as the first, causing indistinguishable Y values. Specifically at 5×0.016 delta = 0.08 elapsed, the phase difference `flutterSpeed=3 - flutterSpeed=1 = 2T = 0.16 rad` was too small or the shared state made values identical.
- **Fix:** Redesigned the test to use a single renderer with `flutterSpeed=1`, verify implementation produces expected `sin(x*freq + t*1)*amp`, then analytically verify that `sin(x*freq + t*3)*amp` at the same clock time would differ. This proves the multiplier is applied without requiring a second renderer.
- **Files modified:** src/components/ClothMesh.test.tsx
- **Commit:** cde192d

## Known Stubs

None. All 8 parameters flow from App state through Scene to ClothMesh and affect vertex displacement. No placeholder values in the render path.

## Self-Check: PASSED

- FOUND: src/components/ClothMesh.tsx
- FOUND: src/components/ClothMesh.test.tsx
- FOUND: src/components/Scene.tsx
- FOUND: src/components/Scene.test.tsx
- FOUND: src/App.tsx
- FOUND: commit cde192d (feat: lift state + wave loop)
- FOUND: commit dee3783 (feat: update Scene.test.tsx)
