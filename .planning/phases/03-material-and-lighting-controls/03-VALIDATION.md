---
phase: 3
slug: material-and-lighting-controls
status: draft
nyquist_compliant: false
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
| **Config file** | {path or "none — Wave 0 installs"} |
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
| 3-01-01 | 01 | 1 | VISU-01 | unit | `npx vitest run` | ❌ W0 | ⬜ pending |
| 3-01-02 | 01 | 1 | VISU-02 | unit | `npx vitest run` | ❌ W0 | ⬜ pending |
| 3-01-03 | 01 | 1 | VISU-03 | unit | `npx vitest run` | ❌ W0 | ⬜ pending |
| 3-02-01 | 02 | 1 | LGHT-01 | unit | `npx vitest run` | ❌ W0 | ⬜ pending |
| 3-02-02 | 02 | 1 | LGHT-02 | unit | `npx vitest run` | ❌ W0 | ⬜ pending |
| 3-03-01 | 03 | 2 | UX-03 | unit | `npx vitest run` | ❌ W0 | ⬜ pending |
| 3-03-02 | 03 | 2 | UX-04 | unit | `npx vitest run` | ❌ W0 | ⬜ pending |
| 3-04-01 | 04 | 2 | VISU-04 | manual | — | — | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/__tests__/material-controls.test.ts` — stubs for VISU-01, VISU-02, VISU-03
- [ ] `src/__tests__/lighting-controls.test.ts` — stubs for LGHT-01, LGHT-02
- [ ] `src/__tests__/ux-controls.test.ts` — stubs for UX-03, UX-04

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Fabric texture visually updates (silk/denim/canvas) | VISU-04 | Visual rendering — cannot assert pixel output in unit tests | Select each pattern type and confirm cloth texture visibly changes in viewport |
| HDRI environment switch changes reflections | LGHT-01 | Visual rendering — reflection quality requires visual inspection | Switch HDRI options and confirm cloth reflections change to match new environment |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
