---
phase: 03-material-and-lighting-controls
plan: 02
subsystem: ui
tags: [react, tailwind, vitest, testing-library, control-panel, material, lighting, hsl, hdri]

# Dependency graph
requires:
  - phase: 03-01
    provides: ControlPanelProps interface with all Phase 3 props, DEFAULTS const, handleReset in App.tsx, App.tsx state for hue/saturation/lightness/roughness/sheen/weave*/hdriPreset/envIntensity

provides:
  - Generic ButtonGroup<T extends string> component replacing PresetSelector
  - Material section with HSL sliders, color swatch, roughness, sheen, weave preset ButtonGroup, weave sliders
  - Lighting section with HDRI preset ButtonGroup (custom labels) and Env Intensity slider
  - Reset All Parameters button at top of panel (red, calls onResetAll)
  - 11 new Phase 3 ControlPanel tests in Phase 3 rendering describe block
  - Full test suite at 50 tests passing

affects: [03-03-url-state-encoding, any future ControlPanel changes]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "ButtonGroup<T extends string> generic component pattern for all preset selector use cases"
    - "HDRI_LABELS record for decoupling display labels from value strings"
    - "jsdom normalizes hsl() to rgb() in style.backgroundColor — test assertions use rgb() equivalent"

key-files:
  created: []
  modified:
    - src/components/ControlPanel.tsx
    - src/components/ControlPanel.test.tsx

key-decisions:
  - "jsdom normalizes hsl() to rgb() — test for color swatch asserts rgb(51, 153, 204) as the hsl(200, 60%, 50%) equivalent"
  - "ButtonGroup accepts optional labels prop (Record<string, string>) to support custom display labels (HDRI: sunset->Warm, city->Cool)"
  - "Reset button calls onResetAll directly — window.confirm dialog is handled upstream in App.tsx handleReset (established in Plan 01)"

patterns-established:
  - "Generic ButtonGroup<T extends string> for all preset selectors — reused for geometry, weave, and HDRI presets"
  - "HDRI_LABELS constant maps internal values to display labels before passing to ButtonGroup"

requirements-completed: [VISU-01, VISU-02, VISU-03, VISU-04, LGHT-02, UX-03, UX-04]

# Metrics
duration: 2min
completed: 2026-03-22
---

# Phase 03 Plan 02: Material and Lighting Controls UI Summary

**Generic ButtonGroup<T> component, Material section (HSL + swatch + roughness + sheen + weave presets + weave sliders), Lighting section (HDRI presets with custom labels + env intensity), and Reset button — 50 tests passing**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-22T04:35:45Z
- **Completed:** 2026-03-22T04:37:46Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- Replaced PresetSelector with generic `ButtonGroup<T extends string>` that accepts optional `labels` map for custom display text
- Added Material section: Hue/Saturation/Lightness sliders, live color swatch, Roughness/Sheen sliders, Weave preset buttons (Silk/Denim/Canvas), Weave Scale/Depth/Angle sliders
- Added Lighting section: HDRI preset buttons (Studio/Warm/Cool/Night via HDRI_LABELS), Env Intensity slider
- Added Reset All Parameters button (red, full-width, top of panel)
- Expanded test suite from 10 to 50 tests — all Phase 2 tests updated with complete Phase 3 props, 11 new Phase 3 rendering tests added

## Task Commits

Each task was committed atomically:

1. **Task 1: Build Material section, Lighting section, Reset button, and ButtonGroup** - `d65a8c8` (feat)
2. **Task 2: Update ControlPanel tests for Phase 3 UI elements** - `8b400ec` (test)

## Files Created/Modified

- `src/components/ControlPanel.tsx` - Added ButtonGroup<T>, HDRI_LABELS, Reset button, Material section, Lighting section; removed PresetSelector
- `src/components/ControlPanel.test.tsx` - Updated DEFAULT_PANEL_PROPS with all Phase 3 props; updated slider count to 16; added Phase 3 rendering describe block with 11 new tests

## Decisions Made

- jsdom normalizes `hsl()` to `rgb()` when reading `style.backgroundColor` and even `getAttribute('style')` — color swatch test asserts `rgb(51, 153, 204)` as the `hsl(200, 60%, 50%)` equivalent
- ButtonGroup accepts optional `labels?: Record<string, string>` prop so HDRI preset buttons can show "Warm" and "Cool" while the underlying values remain 'sunset' and 'city'
- Reset button calls `props.onResetAll` directly — the `window.confirm` dialog is handled upstream in `App.tsx handleReset` (as established in Plan 01)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed color swatch test assertion for jsdom HSL normalization**
- **Found during:** Task 2 (ControlPanel test update)
- **Issue:** Plan specified `expect(swatch.style.backgroundColor).toBe('hsl(200, 60%, 50%)')` but jsdom normalizes HSL to RGB. `getAttribute('style')` also returns the rgb form. Test would have failed permanently.
- **Fix:** Changed assertion to `expect(swatch.style.backgroundColor).toBe('rgb(51, 153, 204)')` with a comment explaining the normalization. The color swatch component's template string `hsl(${props.hue}, ${props.saturation}%, ${props.lightness}%)` is still correct — only the assertion had to adapt to jsdom behavior.
- **Files modified:** src/components/ControlPanel.test.tsx
- **Verification:** All 50 tests pass green
- **Committed in:** 8b400ec (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 — bug in test assertion caused by jsdom normalization)
**Impact on plan:** Necessary correctness fix. No scope creep.

## Issues Encountered

None beyond the jsdom HSL normalization issue documented above.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- ControlPanel now exposes all Phase 3 props via callbacks — App.tsx (wired in Plan 01) receives all events
- ButtonGroup is generic and reusable for any future preset selector needs
- Plan 03 (URL state encoding) can proceed — all parameters are exposed in ControlPanel and tracked in App.tsx DEFAULTS

## Known Stubs

None — all props are fully wired through to callbacks. The color swatch renders live HSL from actual prop values.

---
*Phase: 03-material-and-lighting-controls*
*Completed: 2026-03-22*
