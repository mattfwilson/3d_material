---
phase: 3
slug: material-and-lighting-controls
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-03-22
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest |
| **Config file** | vitest.config.ts |
| **Quick run command** | `npx vitest run` |
| **Full suite command** | `npx vitest run --reporter=verbose` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run`
- **After every plan wave:** Run `npx vitest run --reporter=verbose`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 03-01-T1 | 01 | 1 | VISU-01, LGHT-01, LGHT-02 | unit + type-check | `npx tsc --noEmit && npx vitest run src/components/ControlPanel.test.tsx src/components/Scene.test.tsx` | src/components/Scene.test.tsx, src/components/ControlPanel.test.tsx | ⬜ pending |
| 03-01-T2 | 01 | 1 | VISU-02, VISU-03, VISU-04 | unit + type-check | `npx tsc --noEmit && npx vitest run src/components/ClothMesh.test.tsx` | src/components/ClothMesh.test.tsx | ⬜ pending |
| 03-01-T3 | 01 | 1 | VISU-01, VISU-02, VISU-03, VISU-04 | unit | `npx vitest run --reporter=verbose` | src/hooks/useWeaveTexture.test.ts, src/components/Scene.test.tsx, src/components/ClothMesh.test.tsx | ⬜ pending |
| 03-02-T1 | 02 | 2 | VISU-01, VISU-02, VISU-03, VISU-04, LGHT-02, UX-03, UX-04 | type-check + unit | `npx tsc --noEmit && npx vitest run src/components/ControlPanel.test.tsx` | src/components/ControlPanel.test.tsx | ⬜ pending |
| 03-02-T2 | 02 | 2 | UX-03, UX-04 | unit | `npx vitest run --reporter=verbose` | src/components/ControlPanel.test.tsx | ⬜ pending |
| 03-03-T1 | 03 | 3 | VISU-01, VISU-02, VISU-03, VISU-04, LGHT-01, LGHT-02, UX-03, UX-04 | manual + unit | `npx vitest run --reporter=verbose` | — (checkpoint) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. Test files already exist from Phase 2:
- `src/components/Scene.test.tsx` — updated in 03-01-T3 for Phase 3 props
- `src/components/ClothMesh.test.tsx` — updated in 03-01-T3 for MeshPhysicalMaterial
- `src/components/ControlPanel.test.tsx` — updated in 03-02-T2 for Phase 3 UI

New test file created during execution (not Wave 0):
- `src/hooks/useWeaveTexture.test.ts` — created in 03-01-T3

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Fabric texture visually updates (silk/denim/canvas) | VISU-04 | Visual rendering — cannot assert pixel output in unit tests | Select each pattern type and confirm cloth texture visibly changes in viewport |
| HDRI environment switch changes reflections | LGHT-02 | Visual rendering — reflection quality requires visual inspection | Switch HDRI options and confirm cloth reflections change to match new environment |
| Ambient + directional lights provide base visibility | LGHT-01 | Visual rendering — light intensity requires visual assessment | Set Env Intensity to 0 and confirm cloth is still visible (fill lights active per D-16) |

---

## LGHT-01 Coverage Note

LGHT-01 requires "ambient + key light with adjustable intensity." Per user decisions D-16 (preserve existing ambientLight and directionalLight as fill lights) and D-15 (Environment Intensity slider), the ambient and directional lights are kept at fixed intensities (0.4 and 1.0 respectively) for base visibility, while the adjustable intensity control is the Env Intensity slider which governs HDRI environment lighting strength. This satisfies LGHT-01 through the environment intensity control rather than per-light sliders.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify commands
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (N/A — existing infrastructure)
- [x] No watch-mode flags
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
