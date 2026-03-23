---
phase: 6
slug: fabric-preset-state-and-physics
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-23
---

# Phase 6 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest |
| **Config file** | vite.config.ts |
| **Quick run command** | `npm test -- --run` |
| **Full suite command** | `npm test -- --run` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm test -- --run`
- **After every plan wave:** Run `npm test -- --run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 6-01-01 | 01 | 0 | FABR-01 | unit | `npm test -- --run App.test.tsx` | ❌ W0 | ⬜ pending |
| 6-01-02 | 01 | 1 | FABR-01 | unit | `npm test -- --run ControlPanel.test.tsx` | ✅ | ⬜ pending |
| 6-01-03 | 01 | 1 | FABR-01 | unit | `npm test -- --run ClothMesh.test.tsx` | ✅ | ⬜ pending |
| 6-01-04 | 01 | 1 | FABR-01 | unit | `npm test -- --run Scene.test.tsx` | ✅ | ⬜ pending |
| 6-02-01 | 02 | 2 | FABR-01 | unit | `npm test -- --run ControlPanel.test.tsx` | ✅ | ⬜ pending |
| 6-02-02 | 02 | 2 | FABR-02 | unit | `npm test -- --run App.test.tsx` | ❌ W0 | ⬜ pending |
| 6-02-03 | 02 | 2 | FABR-02 | manual | visual browser check | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/App.test.tsx` — stubs for FABR-01 (handleFabricTypeChange writes all five physics fields), FABR-02 (preset values per fabric type)

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Silk cloth visibly lighter/faster than Canvas | FABR-02 | Physics calibration requires visual observation | Load app, switch Silk vs Canvas in browser, observe settling speed |
| Denim/Canvas stiffer wind resistance than Silk | FABR-02 | Physics calibration requires visual observation | Enable wind, switch presets, observe deformation amplitude |
| Velvet heavier/slower-settling than other presets | FABR-02 | Physics calibration requires visual observation | Switch to Velvet, compare settling time vs Silk |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
