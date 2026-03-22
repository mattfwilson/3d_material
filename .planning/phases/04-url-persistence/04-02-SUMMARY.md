---
phase: 04-url-persistence
plan: "02"
subsystem: url-persistence
tags: [url, state-sync, clipboard, react-hooks, testing]
dependency_graph:
  requires: ["04-01"]
  provides: ["UX-01", "UX-02"]
  affects: ["src/App.tsx", "src/components/ControlPanel.tsx"]
tech_stack:
  added: []
  patterns:
    - "mount useEffect with empty [] dep array for one-time URL read"
    - "debounced write useEffect with 400ms setTimeout for URL update"
    - "URLSearchParams for hash fragment parsing"
    - "history.replaceState for non-navigating URL updates"
    - "navigator.clipboard.writeText for URL copy"
    - "useState(false) for transient 'Copied!' feedback with setTimeout revert"
key_files:
  created:
    - src/App.test.tsx
  modified:
    - src/App.tsx
    - src/components/ControlPanel.tsx
    - src/components/ControlPanel.test.tsx
decisions:
  - "Used history.replaceState (not pushState) to avoid back-button accumulation — satisfies D-07"
  - "Mount effect fires immediately (no debounce) then debounced write effect also fires at 400ms on initial render — URL always populated from moment of page load"
  - "getByRole('heading') used instead of getByText() to disambiguate Share heading from Share button in tests"
  - "vi.useFakeTimers({ shouldAdvanceTime: false }) + act(async) + Promise.resolve() pattern resolves fake-timer/async-clipboard interaction"
metrics:
  duration_seconds: 157
  completed_date: "2026-03-22"
  tasks_completed: 3
  files_modified: 4
---

# Phase 04 Plan 02: URL Persistence Wiring Summary

URL sync wired into App.tsx (mount read + 400ms debounced write) and Share button added to ControlPanel with "Copied!" clipboard feedback.

## Tasks Completed

| Task | Name | Commit | Key Files |
|------|------|--------|-----------|
| 1 | App mount-hydration test scaffold | cce6683 | src/App.test.tsx (created) |
| 2 | Wire URL read/write into App.tsx | 7fe1b13 | src/App.tsx (modified) |
| 3 | Share section to ControlPanel with tests | 2622dc8 | src/components/ControlPanel.tsx, src/components/ControlPanel.test.tsx |

## What Was Built

**Task 1 — App.test.tsx scaffold (RED phase):**
Four mount-hydration tests written before implementation, confirming the TDD approach. Tests mocked `@react-three/fiber`, `@react-three/drei`, `./components/Scene`, and `history.replaceState`. Two tests expected to fail before Task 2.

**Task 2 — App.tsx URL persistence:**
- Mount `useEffect([], [])` reads `window.location.hash` via `URLSearchParams`, extracts the `state` param, and calls `decode()` from urlCodec. All 19 setters called with `undefined` guards.
- No hash (fresh load): immediately encodes `DEFAULTS` and calls `history.replaceState` — satisfies D-08.
- Corrupt hash: `decode()` returns `null`, silently keeps defaults — satisfies D-11.
- Debounced write `useEffect` with 400ms delay on all 19 state variables — satisfies D-05, D-06.
- `history.replaceState` used throughout (never `pushState`, never `location.hash =`) — satisfies D-07.

**Task 3 — ControlPanel Share section:**
- Share `<section>` added below Lighting with `<h2>Share</h2>` heading.
- Share button calls `navigator.clipboard.writeText(window.location.href)` on click.
- `useState(false)` drives `copied` state; `setTimeout(() => setCopied(false), 3000)` reverts after 3s.
- Button className toggles between `bg-neutral-700` (default) and `bg-neutral-600` (copied) — no red styling.
- 6 new tests covering: heading render, button render, color class, clipboard call, "Copied!" appearance, 3s revert.

## Test Results

- Total tests before plan: 67
- Total tests after plan: 73
- New tests added: 6 (ControlPanel Share section) + 4 (App mount-hydration) = 10 total new test cases
- All 73 tests pass

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed getByText ambiguity in Share heading test**
- **Found during:** Task 3 — test "renders Share section heading" threw "Found multiple elements with the text: Share" because both `<h2>Share</h2>` and `<button>Share</button>` matched
- **Fix:** Changed `screen.getByText('Share')` to `screen.getByRole('heading', { name: 'Share' })` to target the heading element specifically
- **Files modified:** src/components/ControlPanel.test.tsx
- **Commit:** 2622dc8 (included in same task commit)

**2. [Rule 1 - Bug] Fixed fake timer + async clipboard incompatibility in revert test**
- **Found during:** Task 3 — "button text reverts to Share after 3 seconds" timed out because `waitFor` (which uses real `setTimeout` internally) was called while `vi.useFakeTimers()` was active
- **Fix:** Replaced `waitFor` inside the fake-timers test with `act(async () => { ...; await Promise.resolve() })` to flush the async clipboard promise, then checked state directly before advancing fake timers
- **Files modified:** src/components/ControlPanel.test.tsx
- **Commit:** 2622dc8 (included in same task commit)

## Known Stubs

None — all functionality is fully wired. The Share button reads the live `window.location.href` (which contains the encoded state from App.tsx's write effect) at click time.

## Self-Check: PASSED

- src/App.test.tsx: FOUND
- src/App.tsx: FOUND
- src/components/ControlPanel.tsx: FOUND
- src/components/ControlPanel.test.tsx: FOUND
- commit cce6683: FOUND
- commit 7fe1b13: FOUND
- commit 2622dc8: FOUND
