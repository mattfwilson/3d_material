---
phase: 2
slug: cloth-physics-and-geometry
status: draft
nyquist_compliant: false
wave_0_complete: false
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

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 2-01-01 | 01 | 1 | MOTI-01 | unit | `npm test -- --run` | ❌ W0 | ⬜ pending |
| 2-01-02 | 01 | 1 | MOTI-02 | unit | `npm test -- --run` | ❌ W0 | ⬜ pending |
| 2-01-03 | 01 | 1 | MOTI-03 | unit | `npm test -- --run` | ❌ W0 | ⬜ pending |
| 2-01-04 | 01 | 1 | MOTI-04 | unit | `npm test -- --run` | ❌ W0 | ⬜ pending |
| 2-02-01 | 02 | 2 | GEOM-01 | unit | `npm test -- --run` | ❌ W0 | ⬜ pending |
| 2-02-02 | 02 | 2 | GEOM-02 | unit | `npm test -- --run` | ❌ W0 | ⬜ pending |
| 2-02-03 | 02 | 2 | GEOM-03 | unit | `npm test -- --run` | ❌ W0 | ⬜ pending |
| 2-03-01 | 03 | 3 | PREV-03 | unit | `npm test -- --run` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/components/__tests__/ClothMesh.physics.test.tsx` — stubs for MOTI-01, MOTI-02, MOTI-03, MOTI-04
- [ ] `src/components/__tests__/ClothMesh.geometry.test.tsx` — stubs for GEOM-01, GEOM-02, GEOM-03
- [ ] `src/components/__tests__/ClothMesh.integration.test.tsx` — stubs for PREV-03

*Existing vitest + @react-three/test-renderer infrastructure detected — no new installs needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Wind-driven wave appears visually natural | MOTI-01 | Visual aesthetics not checkable via vertex positions alone | Open browser, observe cloth motion looks like fabric in wind (not robotic/linear) |
| Geometry preset shape changes look correct | GEOM-03 | Visual shape verification requires human judgement | Switch between flag/banner/draped panel presets, confirm each has distinct geometry shape |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
