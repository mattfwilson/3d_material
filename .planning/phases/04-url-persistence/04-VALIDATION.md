---
phase: 4
slug: url-persistence
status: draft
nyquist_compliant: false
wave_0_complete: false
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
| 4-01-01 | 01 | 0 | UX-01, UX-02 | unit | `npx vitest run src/utils/urlCodec.test.ts` | ❌ W0 | ⬜ pending |
| 4-01-02 | 01 | 1 | UX-01, UX-02 | unit | `npx vitest run src/utils/urlCodec.test.ts` | ✅ W0 | ⬜ pending |
| 4-01-03 | 01 | 1 | UX-01 | unit | `npx vitest run src/App.test.tsx` | ❌ W0 | ⬜ pending |
| 4-01-04 | 01 | 1 | UX-01 | unit | `npx vitest run src/components/ControlPanel.test.tsx` | ✅ | ⬜ pending |
| 4-01-05 | 01 | 2 | UX-01, UX-02 | integration | `npx vitest run` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/utils/urlCodec.test.ts` — stubs for UX-01, UX-02 codec round-trip
- [ ] `src/App.test.tsx` — mount hydration test stub (with `window.location` mock via `Object.defineProperty`)

*Note: `src/components/ControlPanel.test.tsx` exists — add new `describe` block for Share section UX-01 tests.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| URL visible in browser address bar updates on slider drag | UX-02 | Requires live browser | Open app, drag a slider, confirm URL hash updates in address bar within ~400ms |
| Clipboard write on Share button click | UX-01 | Clipboard API behavior varies by browser | Click Share, paste into text editor, confirm URL is valid |
| Safari rate limit not hit during rapid drag | UX-02 | Safari-specific; jsdom doesn't replicate | In Safari, rapidly drag sliders for 30s; confirm no errors in console |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
