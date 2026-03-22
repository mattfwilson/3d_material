---
phase: 4
slug: url-persistence
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-03-22
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest |
| **Config file** | vite.config.ts (or vitest.config.ts) |
| **Quick run command** | `npx vitest run src/utils/urlCodec.test.ts` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/utils/urlCodec.test.ts`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 4-01-01 | 01 | 0 | UX-02 | unit | `npx vitest run src/utils/urlCodec.test.ts` | created by 04-01 Task 1 (TDD RED) | pending |
| 4-02-01 | 02 | 0 | UX-02 | unit | `npx vitest run src/App.test.tsx` | created by 04-02 Task 1 | pending |
| 4-02-02 | 02 | 1 | UX-02 | unit | `npx vitest run src/App.test.tsx` | created by 04-02 Task 1 | pending |
| 4-02-03 | 02 | 1 | UX-01 | unit | `npx vitest run src/components/ControlPanel.test.tsx` | exists (add describe block) | pending |
| 4-03-01 | 03 | 2 | UX-01, UX-02 | integration | `npx vitest run` | all files exist | pending |

*Status: pending / green / red / flaky*

---

## Wave 0 Requirements

- [x] `src/utils/urlCodec.test.ts` — created by Plan 04-01 Task 1 (TDD RED phase) — covers UX-02 codec round-trip, corrupt input, enum mapping, length
- [x] `src/App.test.tsx` — created by Plan 04-02 Task 1 — covers UX-02 mount-time hash hydration (with `window.location` mock via `Object.defineProperty` and `history.replaceState` spy)

*Note: `src/components/ControlPanel.test.tsx` exists — add new `describe` block for Share section UX-01 tests in Plan 04-02 Task 3.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| URL visible in browser address bar updates on slider drag | UX-02 | Requires live browser | Open app, drag a slider, confirm URL hash updates in address bar within ~400ms |
| Clipboard write on Share button click | UX-01 | Clipboard API behavior varies by browser | Click Share, paste into text editor, confirm URL is valid |
| Safari rate limit not hit during rapid drag | UX-02 | Safari-specific; jsdom doesn't replicate | In Safari, rapidly drag sliders for 30s; confirm no errors in console |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 5s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved (Wave 0 gaps closed by Plan 04-01 Task 1 + Plan 04-02 Task 1)
