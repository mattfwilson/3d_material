# Phase 4: URL Persistence - Context

**Gathered:** 2026-03-22
**Status:** Ready for planning

<domain>
## Phase Boundary

The complete cloth configuration can be shared as a URL that reproduces the exact material when opened. Users can copy a shareable URL with a single button click. Opening the URL in a fresh browser tab restores the exact same cloth — same motion, color, geometry, and lighting. The URL must be compact enough to share in chat or email without truncation.

</domain>

<decisions>
## Implementation Decisions

### Share Button (UX-01)
- **D-01:** Share button lives in its own labeled "Share" section at the bottom of the control panel — below the Lighting section
- **D-02:** Button label is "Share"
- **D-03:** On click, button text changes to "Copied!" for 3 seconds, then reverts to "Share"
- **D-04:** Section has a heading ("Share") consistent with the other panel sections (Motion, Geometry, Material, Lighting)

### URL Sync Strategy
- **D-05:** URL updates in real time as the user changes any parameter — not on-demand
- **D-06:** URL update is debounced — fires after dragging stops (~300–500ms), not on every change event
- **D-07:** URL updates use `history.replaceState` — no history accumulation from slider dragging
- **D-08:** On initial page load with no URL params, the URL is immediately set to encode the default state so the address bar is always shareable from the first moment

### URL Format (UX-02)
- **D-09:** Hash-based URL — payload goes in the fragment: `http://tool.com/#state=Av7Bx9mQ...`
- **D-10:** Named key `state` used in the hash — not a bare fragment
- **D-11:** Invalid or corrupted hash silently falls back to defaults — no error shown to the user

### Binary Encoding Schema
- **D-12:** All 19 parameters encoded as float32 (4 bytes each) — uniform treatment including enums (no special byte packing)
- **D-13:** Enum → float32 mapping: `preset` (flag=0, banner=1, draped=2), `weavePreset` (silk=0, denim=1, canvas=2), `hdriPreset` (studio=0, sunset=1, city=2, night=3) — round to nearest int on decode
- **D-14:** Total size: 1 version byte + 19 × 4 bytes = 77 bytes → ~103 base64url characters — well under any chat/email truncation limit
- **D-15:** Version byte is byte 0, value = 1 for v1 schema
- **D-16:** Field order matches visual panel order (top to bottom): frequency, amplitude, flutterSpeed, windDirection, width, height, creaseDepth, preset, hue, saturation, lightness, roughness, sheen, weavePreset, weaveScale, weaveDepth, weaveAngle, hdriPreset, envIntensity
- **D-17:** On version mismatch (future v2+ URL opened in v1 app, or vice versa): silently load what it can from the known field positions, fill remaining params with defaults

### Claude's Discretion
- Debounce implementation (setTimeout vs lodash.debounce)
- Exact base64url encoding/decoding utility
- Float32Array vs DataView for binary serialization
- Share button visual styling (consistent with Reset button style)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements
- `.planning/REQUIREMENTS.md` — UX-01 and UX-02 are the Phase 4 requirements
- `.planning/ROADMAP.md` §Phase 4 — 3 success criteria; all must be TRUE

### Existing code (patterns to extend)
- `src/App.tsx` — All 19 parameters and DEFAULTS const live here; URL sync logic goes here (read hash on mount, write hash on state change)
- `src/components/ControlPanel.tsx` — Add Share section at the bottom; Share button with copied feedback state
- `.planning/STATE.md` §Decisions — Prior decision: "URL state must be binary float32 + base64url + version byte — design before first parameter touches the URL"

### No external specs
No ADRs or feature docs — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `DEFAULTS` const in `App.tsx`: Export already used by reset handler — also use as the fallback when URL decode fails or params are missing
- Reset button pattern in `ControlPanel.tsx`: Share button can follow the same visual treatment (same sizing, placement logic in panel)
- `Preset`, `WeavePreset`, `HdriPreset` TypeScript union types in `App.tsx`: Use for type-safe enum↔float32 mapping

### Established Patterns
- All state lives in `App.tsx` as individual `useState` calls — URL read on mount goes here via `useEffect`; URL write goes in a `useEffect` that watches all 19 state values
- Prop flow is `App.tsx` → `ControlPanel.tsx` — Share section only needs `onShare` callback (or just reads `window.location.href` directly)
- Tailwind dark panel section pattern: `<section>` with `<h2>` heading + `<div className="flex flex-col gap-2">` — replicate for Share section

### Integration Points
- URL read: Single `useEffect([], [])` in `App.tsx` on mount — parse `window.location.hash`, decode binary, call each setter
- URL write: Single `useEffect([...all 19 deps])` in `App.tsx` — debounced, calls `history.replaceState` with new encoded hash
- Share button click: `navigator.clipboard.writeText(window.location.href)` — no encoding needed, URL is already current
- Binary codec: New utility file `src/utils/urlCodec.ts` — `encode(state): string` and `decode(hash: string): Partial<AppState> | null`

</code_context>

<specifics>
## Specific Ideas

- The URL should be copy-pasteable into Slack, email, or a browser address bar and just work — no extra steps
- Prior architectural note from STATE.md: "URL state must be binary float32 + base64url + version byte — design before first parameter touches the URL" — this is the locked format

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 04-url-persistence*
*Context gathered: 2026-03-22*
