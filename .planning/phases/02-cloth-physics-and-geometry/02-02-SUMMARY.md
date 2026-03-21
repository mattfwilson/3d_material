---
phase: 02-cloth-physics-and-geometry
plan: "02"
subsystem: control-panel
tags: [control-panel, sliders, preset-selector, testing-library, tdd, tailwind]
dependency_graph:
  requires: [02-01-wave-animation]
  provides: [control-panel-component, interactive-parameter-control]
  affects: [02-03-visual-verification]
tech_stack:
  added: ["@testing-library/jest-dom"]
  patterns: [controlled-component-pattern, tdd-red-green, lifted-state-two-branch, jsx-expression-for-unicode]
key_files:
  created:
    - src/components/ControlPanel.tsx
    - src/components/ControlPanel.test.tsx
    - src/test-setup.ts
  modified:
    - src/App.tsx
    - vitest.config.ts
    - package.json
decisions:
  - "Unicode unit chars (°, ×) must use JSX expressions {''} not JSX string attributes to avoid literal escape rendering"
  - "jest-dom setupFiles added to vitest.config.ts for DOM assertion matchers"
metrics:
  duration: "3 minutes"
  completed: "2026-03-21"
  tasks: 2
  files: 6
---

# Phase 02 Plan 02: Control Panel Summary

**One-liner:** Right-side control panel with 7 Tailwind-styled range sliders and a 3-button preset selector, fully wired to App state via value+onChange props.

## What Was Built

A `ControlPanel` component exported from `src/components/ControlPanel.tsx` containing:

- **Slider sub-component** (internal, not exported): label row with left-aligned parameter name and right-aligned formatted value+unit, plus a native `<input type="range">` with full Tailwind thumb styling
- **PresetSelector sub-component** (internal, not exported): three buttons (Flag/Banner/Draped) with `data-active` attribute tracking active selection
- **ControlPanel main component**: two sections (Motion, Geometry) with 4+3 sliders and the preset selector

The component was integrated into `App.tsx` as a flex sibling after `<Canvas>`, with all 8 parameters (frequency, amplitude, flutterSpeed, windDirection, width, height, creaseDepth, preset) wired bidirectionally via value props and onChange callbacks.

## Slider Parameter Configuration

| Parameter | Min | Max | Step | Format | Unit |
|-----------|-----|-----|------|--------|------|
| Frequency | 0.5 | 8 | 0.1 | toFixed(1) | — |
| Amplitude | 0 | 0.5 | 0.01 | toFixed(2) | — |
| Flutter Speed | 0.1 | 5 | 0.1 | toFixed(1) | × |
| Wind Direction | -180 | 180 | 1 | toFixed(0) | ° |
| Width | 0.5 | 6 | 0.1 | toFixed(1) | u |
| Height | 0.5 | 6 | 0.1 | toFixed(1) | u |
| Crease Depth | -0.5 | 0.5 | 0.01 | toFixed(2) | — |

## Decisions Made

1. **Unicode unit chars as JSX expressions** — `unit="\u00b0"` in JSX string attributes is NOT a unicode escape; it renders as the literal 6-char sequence `\u00b0`. Changed to `unit={'°'}` (JSX expression with actual glyph) to render correctly. Same fix applied to `×`.

2. **jest-dom setup for DOM matchers** — `@testing-library/react` requires `@testing-library/jest-dom` for `toBeInTheDocument()` and `toHaveAttribute()`. Installed the package and added `src/test-setup.ts` to `vitest.config.ts` `setupFiles`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Missing @testing-library/jest-dom dependency**
- **Found during:** Task 1 — RED phase test run
- **Issue:** `toBeInTheDocument` and `toHaveAttribute` matchers not available; vitest config lacked setupFiles entry
- **Fix:** Installed `@testing-library/jest-dom`, created `src/test-setup.ts` importing it, added `setupFiles: ['src/test-setup.ts']` to `vitest.config.ts`
- **Files modified:** `vitest.config.ts`, `src/test-setup.ts`, `package.json`
- **Commit:** 54b1185

**2. [Rule 1 - Bug] JSX string attributes don't process unicode escapes**
- **Found during:** Task 1 — GREEN phase, 1 test failing for wind direction value "0°"
- **Issue:** `unit="\u00b0"` in a JSX attribute string is literal characters, not the degree symbol. The rendered text was `"0\u00b0"` not `"0°"`.
- **Fix:** Changed `unit="\u00b0"` → `unit={'°'}` and `unit="\u00d7"` → `unit={'×'}` to use actual Unicode glyphs via JSX expressions. Also used template literal `${format(value)}${unit}` to ensure single text node in the value span.
- **Files modified:** `src/components/ControlPanel.tsx`
- **Commit:** 54b1185

## Test Results

```
Test Files  3 passed (3)
Tests       27 passed (27)
```

All test files: `ClothMesh.test.tsx`, `Scene.test.tsx`, `ControlPanel.test.tsx`

## Known Stubs

None — all sliders are wired to real App state that drives the cloth animation. No placeholder data.

## Self-Check: PASSED
