---
phase: 1
slug: renderer-foundation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-20
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest + @react-three/test-renderer 9.1.0 |
| **Config file** | `vitest.config.ts` — Wave 0 installs |
| **Quick run command** | `npx vitest run` |
| **Full suite command** | `npx vitest run --reporter=verbose` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run`
- **After every plan wave:** Run `npx vitest run --reporter=verbose`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** ~10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 1-01-01 | 01 | 0 | PREV-01 | unit | `npx vitest run src/components/Scene.test.tsx` | ❌ W0 | ⬜ pending |
| 1-01-02 | 01 | 1 | PREV-01 | unit | `npx vitest run src/components/Scene.test.tsx` | ❌ W0 | ⬜ pending |
| 1-01-03 | 01 | 1 | PREV-01 | unit | `npx vitest run src/components/Scene.test.tsx` | ❌ W0 | ⬜ pending |
| 1-01-04 | 01 | 1 | PREV-01 | manual | Visual inspection in browser | N/A | ⬜ pending |
| 1-01-05 | 01 | 1 | PREV-02 | unit | `npx vitest run src/components/Scene.test.tsx` | ❌ W0 | ⬜ pending |
| 1-01-06 | 01 | 1 | PREV-01 | manual | Visual inspection on retina display | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/components/Scene.test.tsx` — stubs for PREV-01 (mesh structure, material props) and PREV-02 (OrbitControls props)
- [ ] `vitest.config.ts` — configure jsdom environment + `@react-three/test-renderer`
- [ ] Framework install: `npm install --save-dev @react-three/test-renderer vitest @testing-library/react jsdom`

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Canvas fills viewport | PREV-01 | CSS/layout requires browser rendering | Open app in browser; confirm canvas fills full window with no scrollbars |
| HiDPI rendering sharp on retina display | PREV-01 | Pixel ratio is a display hardware concern | View on retina display; confirm mesh edges are sharp, not blurry |
| Camera orbit responds smoothly | PREV-02 | WebGL animation requires real browser | Click+drag and scroll; confirm smooth rotation and zoom with damping |
| Window resize reflows canvas | PREV-01 | Resize event requires real browser | Resize browser window; confirm canvas fills new dimensions |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
