---
phase: 2
slug: cloth-physics-and-geometry
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-03-20
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest + @react-three/test-renderer 9.1 |
| **Config file** | vite.config.ts |
| **Quick run command** | `npm test -- --run` |
| **Full suite command** | `npm test -- --run` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm test -- --run`
- **After every plan wave:** Run `npm test -- --run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task | Plan | Wave | Requirements | Test Type | Automated Command | Test File | Status |
|------|------|------|-------------|-----------|-------------------|-----------|--------|
| 02-01 Task 1: Lift state + useFrame wave loop | 01 | 1 | PREV-03, MOTI-01, MOTI-02, MOTI-03, MOTI-04, GEOM-01, GEOM-02, GEOM-03 | unit (TDD) | `npx vitest run src/components/ClothMesh.test.tsx` | src/components/ClothMesh.test.tsx | ⬜ pending |
| 02-01 Task 2: Update Scene.test.tsx for prop-driven geometry | 01 | 1 | GEOM-01, GEOM-02 | unit | `npx vitest run src/components/Scene.test.tsx` | src/components/Scene.test.tsx | ⬜ pending |
| 02-02 Task 1: Create ControlPanel + tests | 02 | 2 | MOTI-01, MOTI-02, MOTI-03, MOTI-04, GEOM-01, GEOM-02, GEOM-03 | unit (TDD) | `npx vitest run src/components/ControlPanel.test.tsx` | src/components/ControlPanel.test.tsx | ⬜ pending |
| 02-02 Task 2: Wire ControlPanel into App.tsx | 02 | 2 | GEOM-02 | integration | `npx vitest run` | (full suite) | ⬜ pending |
| 02-03 Task 1: Visual verification checkpoint | 03 | 3 | PREV-03, MOTI-01, MOTI-02, MOTI-03, MOTI-04, GEOM-01, GEOM-02, GEOM-03 | manual | human-verify | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `src/components/ClothMesh.test.tsx` — created by 02-01 Task 1 (TDD: tests written before implementation)
- [x] `src/components/ControlPanel.test.tsx` — created by 02-02 Task 1 (TDD: tests written before implementation)
- [x] `src/components/Scene.test.tsx` — already exists from Phase 1; updated by 02-01 Task 2

*All test files are created as part of TDD tasks (test-first). No separate Wave 0 scaffold needed — the `tdd="true"` attribute on Tasks 02-01-T1 and 02-02-T1 ensures tests are written before production code.*

*Existing vitest + @react-three/test-renderer infrastructure detected — no new installs needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Wind-driven wave appears visually natural | MOTI-01 | Visual aesthetics not checkable via vertex positions alone | Open browser, observe cloth motion looks like fabric in wind (not robotic/linear) |
| Geometry preset shape changes look correct | GEOM-02 | Visual shape verification requires human judgement | Switch between flag/banner/draped panel presets, confirm each has distinct geometry shape |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 10s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated
