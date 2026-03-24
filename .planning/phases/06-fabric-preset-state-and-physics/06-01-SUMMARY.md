---
phase: 06-fabric-preset-state-and-physics
plan: 01
subsystem: ui
tags: [react, three-js, fabric-presets, physics, typescript, vitest]

# Dependency graph
requires:
  - phase: 05-turbulence-and-controls
    provides: PhysicsProps interface, turbulenceIntensity/windSpeed state in App, ClothMesh shader uniforms
provides:
  - FabricType union type (silk | denim | canvas | velvet) exported from App.tsx
  - FABRIC_PRESETS config map with physics+texture values per fabric type
  - PhysicsProps interface exported from ClothMesh.tsx, grouped physics prop on ClothMesh and Scene
  - handleFabricTypeChange handler writing all 5 motion params + 3 texture params
  - Fabric ButtonGroup in ControlPanel Material section with 4 options (no weave sliders)
  - FABR-02 test coverage in App.test.tsx (6 tests)
affects: [07-fabric-shader-realism, 08-url-codec-v2]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Physics props grouped as PhysicsProps object on ClothMesh/Scene — avoids prop explosion and render cascade"
    - "FABRIC_PRESETS config map drives all five motion params + three texture params per fabric type"
    - "handleFabricTypeChange calls all eight setters atomically — single user gesture updates full physics profile"
    - "Canvas preset values anchor to DEFAULTS — canvas is the neutral baseline fabric"

key-files:
  created: []
  modified:
    - src/components/ClothMesh.tsx
    - src/components/Scene.tsx
    - src/components/ClothMesh.test.tsx
    - src/components/Scene.test.tsx
    - src/App.tsx
    - src/App.test.tsx
    - src/components/ControlPanel.tsx
    - src/components/ControlPanel.test.tsx

key-decisions:
  - "Physics params grouped as PhysicsProps object prop on ClothMesh and Scene (D-11) — avoids 5-prop explosion and enables batch updates"
  - "FABRIC_PRESETS exported const (not imported from config file) — test-accessible, single source of truth"
  - "fabricType state replaces weavePreset; handleFabricTypeChange calls 8 setters atomically including 3 texture params"
  - "Canvas preset physics match DEFAULTS exactly — canvas is the neutral/baseline fabric (D-01)"
  - "Silk: higher frequency/amplitude/flutterSpeed; Velvet: lower all three vs canvas baseline (D-02)"
  - "Weave Scale, Weave Depth, Weave Angle sliders removed from ControlPanel — driven by fabric preset only (D-10)"

patterns-established:
  - "PhysicsProps: group related motion props into a typed object at component boundaries"
  - "Fabric preset handler: one handler triggers all downstream setters atomically"
  - "DEFAULTS as source of truth: preset config values must match DEFAULTS for the default/baseline entry"

requirements-completed: [FABR-01, FABR-02]

# Metrics
duration: 10min
completed: 2026-03-24
---

# Phase 6 Plan 01: Fabric Preset State and Physics Summary

**Four fabric type presets (Silk, Denim, Canvas, Velvet) wired to grouped PhysicsProps, each driving 5 motion params + 3 texture params via handleFabricTypeChange, with FABR-02 test coverage in App.test.tsx**

## Performance

- **Duration:** ~10 min
- **Started:** 2026-03-24T19:10:04Z
- **Completed:** 2026-03-24T19:12:00Z
- **Tasks:** 3 of 4 (Task 4 is a human-verify checkpoint — paused, awaiting visual approval)
- **Files modified:** 8

## Accomplishments

- Refactored ClothMesh and Scene to accept physics as a grouped `PhysicsProps` object (D-11 arch decision)
- Added `FABRIC_PRESETS` config map with 4 presets, each containing 5 physics + 3 texture values
- Replaced weavePreset/WeavePreset with fabricType/FabricType + handleFabricTypeChange handler
- Replaced Weave ButtonGroup + 3 weave sliders with 4-button Fabric ButtonGroup (Silk, Denim, Canvas, Velvet)
- Added 6 FABR-02 data-level tests covering preset completeness, canvas-matches-defaults, silk lighter, velvet heavier, all distinct

## Task Commits

Each task was committed atomically (Tasks 1 and 3 were completed by a prior agent run):

1. **Task 1: Refactor ClothMesh and Scene physics prop grouping** - `b11c093` + `e68ed26` (feat/fix)
2. **Task 2: Wave 0 FABR-02 App.test.tsx tests** - `ddebfd1` (test)
3. **Task 3: Consolidate weavePreset to fabricType, add FABRIC_PRESETS, wire handler** - `78e1610` (feat)
4. **Task 4: Visual verification** - PENDING (checkpoint:human-verify)

## Files Created/Modified

- `src/components/ClothMesh.tsx` - Added/exported `PhysicsProps` interface; ClothMeshProps uses `physics: PhysicsProps` grouped prop
- `src/components/Scene.tsx` - SceneProps uses `physics: PhysicsProps`; passes physics object to ClothMesh
- `src/components/ClothMesh.test.tsx` - DEFAULT_PROPS uses grouped `physics: { ... }` object
- `src/components/Scene.test.tsx` - DEFAULT_SCENE_PROPS uses grouped `physics: { ... }` object; added `hdriEnabled: true`
- `src/App.tsx` - `FabricType` union type, `FABRIC_PRESETS` export, `fabricType` state, `handleFabricTypeChange`, Scene JSX uses `physics={{ ... }}`
- `src/App.test.tsx` - Imports `FABRIC_PRESETS`; adds `describe('Fabric preset state (FABR-02)')` with 6 tests
- `src/components/ControlPanel.tsx` - `FabricType` type, `fabricType/onFabricTypeChange` props, `ButtonGroup<FabricType>` with 4 options, weave sliders removed
- `src/components/ControlPanel.test.tsx` - Updated for 17 sliders, fabric preset button tests, velvet active-state test

## Decisions Made

- Physics params grouped as `PhysicsProps` object (D-11): enables batch preset application, avoids render cascade from 5 individual prop changes
- `FABRIC_PRESETS` exported as a const (not in separate config file): test-importable, single source of truth
- Canvas preset values anchor to DEFAULTS: canvas is the neutral baseline fabric, no magic numbers
- Velvet: lower frequency (1.2 vs 2.0), amplitude (0.08 vs 0.15), flutterSpeed (0.5 vs 1.0) — noticeably heavier/slower
- Silk: higher frequency (3.5 vs 2.0), amplitude (0.22 vs 0.15), flutterSpeed (2.0 vs 1.0) — noticeably lighter/faster

## Deviations from Plan

### Task Sequencing

Task 3 was implemented by a prior agent run before Task 2 tests were written (inverted TDD order). Since FABRIC_PRESETS was already exported and correct, the Task 2 tests went GREEN immediately rather than starting RED. This is a sequencing artifact, not a correctness issue — all test assertions are valid and verified.

### Missing `hdriEnabled` in Scene.test.tsx DEFAULT_SCENE_PROPS

**Rule 1 - Bug (pre-existing, corrected in prior run):** Scene.test.tsx was missing `hdriEnabled: true` in DEFAULT_SCENE_PROPS. Added as part of Task 1 reconciliation commit (`e68ed26`).

---

**Total deviations:** 1 (pre-existing bug fix in prior run) + 1 task order note (no code impact)
**Impact on plan:** Minimal. All acceptance criteria met. Tests green. No scope creep.

## Issues Encountered

Prior agent run had already completed Tasks 1 and 3 before this execution started (commits `b11c093`, `78e1610`, `e68ed26`). This execution only needed to add Task 2 tests, which required importing `FABRIC_PRESETS` and appending the FABR-02 describe block to App.test.tsx. All 84 tests pass.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Task 4 checkpoint pending: user needs to visually verify four fabric preset buttons produce distinct, perceptible cloth physics in the browser
- Phase 7 (fabric shader realism) can begin after Task 4 approval — PhysicsProps interface and FABRIC_PRESETS config are stable
- Blockers still active: validate velvet sheen via MeshPhysicalMaterial before installing CSM; verify MeshPhysicalMaterial.anisotropy is wired

---
*Phase: 06-fabric-preset-state-and-physics*
*Completed: 2026-03-24*
