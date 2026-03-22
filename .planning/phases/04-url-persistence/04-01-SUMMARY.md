---
phase: 04-url-persistence
plan: 01
subsystem: ui
tags: [base64url, binary-codec, float32, vitest, typescript]

# Dependency graph
requires:
  - phase: 03-material-and-lighting-controls
    provides: DEFAULTS const and all 19 AppState parameters exported from App.tsx
provides:
  - Binary encode/decode utility for 19-parameter AppState as base64url string (~103 chars)
  - AppState TypeScript type with all 19 fields
  - Enum index maps for preset, weavePreset, hdriPreset round-tripping
affects:
  - 04-02 (URL sync to hash — imports encode/decode from urlCodec)
  - 04-03 (share button — depends on URL being current)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Binary codec: version byte + Float32Array serialized via Uint8Array copy to avoid offset-1 alignment violation"
    - "Enum mapping: bidirectional const arrays (IDX_TO_X) and Record objects (X_TO_IDX) for O(1) round-trip"
    - "Graceful decode: try/catch + length guard returns null for corrupt/empty input without throwing"

key-files:
  created:
    - src/utils/urlCodec.ts
    - src/utils/urlCodec.test.ts
  modified: []

key-decisions:
  - "Empty string decode returns null — atob('') succeeds so explicit bytes.length < 5 guard needed"
  - "Float32Array at offset 1 violates 4-byte alignment — must use separate Float32Array and copy via Uint8Array views"

patterns-established:
  - "urlCodec pattern: Float32Array(19) filled separately, bytes copied to ArrayBuffer at offset 1 via Uint8Array.set()"
  - "Decode null guard: any input with fewer than 5 bytes returns null (version byte + at least one float32)"

requirements-completed: [UX-02]

# Metrics
duration: 2min
completed: 2026-03-22
---

# Phase 4 Plan 01: URL Codec Summary

**Binary base64url codec packing 19 float32 cloth parameters + version byte into a ~103-character URL-safe string with full round-trip fidelity and graceful null return on corrupt input**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-22T06:15:11Z
- **Completed:** 2026-03-22T06:16:45Z
- **Tasks:** 1 (TDD: RED + GREEN)
- **Files modified:** 2

## Accomplishments

- Created `urlCodec.ts` with `encode()` and `decode()` functions and `AppState` type
- All 19 parameters encode to ~103 base64url characters (77 raw bytes) and round-trip within float32 precision
- All enum types (preset: 3 values, weavePreset: 3 values, hdriPreset: 4 values) round-trip via integer index mapping
- Corrupt, empty, and truncated input silently returns null

## Task Commits

TDD task with two commits (RED then GREEN):

1. **RED — failing tests** - `081c218` (test)
2. **GREEN — urlCodec implementation** - `18f1cde` (feat)

## Files Created/Modified

- `src/utils/urlCodec.ts` - Binary encode/decode codec with AppState type and enum maps
- `src/utils/urlCodec.test.ts` - 13 tests covering round-trip, enums, corrupt input, length, version byte, and extreme values

## Decisions Made

- Empty string `decode('')` requires an explicit length guard (`bytes.length < 5`) because `atob('')` succeeds in jsdom rather than throwing, producing a zero-length buffer that would otherwise return zeroed-out state instead of null.
- `Float32Array(buf, 1)` is not used despite appearing in RESEARCH.md — an offset of 1 is not 4-byte-aligned and throws in strict runtimes. Instead a standalone `Float32Array(19)` is filled and its bytes are copied into the buffer at offset 1 via `Uint8Array.set()`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Added bytes.length < 5 guard to fix decode('') returning object instead of null**
- **Found during:** Task 1 GREEN phase (first test run)
- **Issue:** `atob('')` succeeds (returns empty string), producing 0 bytes. The code would return a partial state object with all zeroed fields instead of null, failing Test 11.
- **Fix:** Added `if (bytes.length < 5) return null` after building the Uint8Array — requires at least version byte + 1 float32 (5 bytes) to be a valid payload.
- **Files modified:** src/utils/urlCodec.ts
- **Verification:** `npx vitest run src/utils/urlCodec.test.ts` — all 13 tests pass
- **Committed in:** 18f1cde (GREEN phase commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - Bug)
**Impact on plan:** Necessary for correctness — the test was correct, the initial implementation needed a one-line guard. No scope creep.

## Issues Encountered

None — TDD flow proceeded cleanly. The alignment note in the plan was heeded: a separate `Float32Array(19)` was used and bytes were copied via `Uint8Array.set()`, avoiding the offset-1 alignment throw.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- `encode()` and `decode()` are ready for import into `src/App.tsx` (Plan 04-02: URL sync)
- `AppState` type is exported and matches all 19 DEFAULTS fields exactly
- No stubs — codec is fully functional

---
*Phase: 04-url-persistence*
*Completed: 2026-03-22*
