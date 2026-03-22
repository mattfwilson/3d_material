---
phase: 5
slug: turbulent-wind-physics
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-22
---

# Phase 5 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest |
| **Config file** | vitest.config.ts |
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
| 5-01-01 | 01 | 0 | WIND-01 | unit | `npm test -- --run` | ❌ W0 | ⬜ pending |
| 5-01-02 | 01 | 1 | WIND-01 | unit | `npm test -- --run` | ✅ | ⬜ pending |
| 5-01-03 | 01 | 1 | WIND-02 | unit | `npm test -- --run` | ✅ | ⬜ pending |
| 5-02-01 | 02 | 1 | WIND-03 | unit | `npm test -- --run` | ✅ | ⬜ pending |
| 5-02-02 | 02 | 1 | WIND-04 | unit | `npm test -- --run` | ✅ | ⬜ pending |
| 5-03-01 | 03 | 2 | WIND-02 | manual | visual inspection | N/A | ⬜ pending |
| 5-03-02 | 03 | 2 | WIND-04 | manual | visual inspection | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/components/__tests__/ClothMesh.shader.test.ts` — shader source string tests for WIND-01 (replaces geometry-based assertions)
- [ ] `src/components/__tests__/WindControls.test.tsx` — stub tests for Wind UI section (WIND-02, WIND-03)

*Existing vitest infrastructure covers framework setup — only new test files needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Fabric motion feels organic and irregular (no repeating cycle) | WIND-01 | Visual perception — cannot assert "organic feel" programmatically | Run dev server, observe cloth at default intensity for 30s — should see no obvious repeating pattern |
| Large slow gusts and small fast ripples simultaneously visible | WIND-04 | Multi-scale visual perception — no programmatic proxy | Set intensity=1.0, observe for layered complexity — large undulations overlaid with small rapid ripples |
| Intensity slider shifts motion from flutter to chaotic churn | WIND-02 | Qualitative range of motion — endpoints testable, continuum is visual | Drag intensity from 0→2, verify gradual transition from pure sine → organic → chaotic |
| Wind speed slider changes turbulence tempo noticeably | WIND-03 | Temporal perception — rate of change is subjective | Set windSpeed to 0.1 vs 2.0, compare how fast the turbulence field evolves |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
