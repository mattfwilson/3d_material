# Phase 4: URL Persistence - Research

**Researched:** 2026-03-22
**Domain:** Browser URL API, binary serialization, clipboard API, React state hydration
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Share Button (UX-01)**
- D-01: Share button lives in its own labeled "Share" section at the bottom of the control panel — below the Lighting section
- D-02: Button label is "Share"
- D-03: On click, button text changes to "Copied!" for 3 seconds, then reverts to "Share"
- D-04: Section has a heading ("Share") consistent with the other panel sections (Motion, Geometry, Material, Lighting)

**URL Sync Strategy**
- D-05: URL updates in real time as the user changes any parameter — not on-demand
- D-06: URL update is debounced — fires after dragging stops (~300–500ms), not on every change event
- D-07: URL updates use `history.replaceState` — no history accumulation from slider dragging
- D-08: On initial page load with no URL params, the URL is immediately set to encode the default state so the address bar is always shareable from the first moment

**URL Format (UX-02)**
- D-09: Hash-based URL — payload goes in the fragment: `http://tool.com/#state=Av7Bx9mQ...`
- D-10: Named key `state` used in the hash — not a bare fragment
- D-11: Invalid or corrupted hash silently falls back to defaults — no error shown to the user

**Binary Encoding Schema**
- D-12: All 19 parameters encoded as float32 (4 bytes each) — uniform treatment including enums
- D-13: Enum → float32 mapping: `preset` (flag=0, banner=1, draped=2), `weavePreset` (silk=0, denim=1, canvas=2), `hdriPreset` (studio=0, sunset=1, city=2, night=3) — round to nearest int on decode
- D-14: Total size: 1 version byte + 19 × 4 bytes = 77 bytes → ~103 base64url characters
- D-15: Version byte is byte 0, value = 1 for v1 schema
- D-16: Field order (top to bottom): frequency, amplitude, flutterSpeed, windDirection, width, height, creaseDepth, preset, hue, saturation, lightness, roughness, sheen, weavePreset, weaveScale, weaveDepth, weaveAngle, hdriPreset, envIntensity
- D-17: On version mismatch: silently load what it can from known field positions, fill remaining with defaults

### Claude's Discretion
- Debounce implementation (setTimeout vs lodash.debounce)
- Exact base64url encoding/decoding utility
- Float32Array vs DataView for binary serialization
- Share button visual styling (consistent with Reset button style)

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| UX-01 | User can copy a shareable URL that restores the exact material state | Share button in ControlPanel with clipboard write + "Copied!" feedback; URL already current via real-time hash sync |
| UX-02 | Opening a shared URL reproduces the exact cloth configuration | Mount-time useEffect reads hash, decodes binary payload, calls all 19 state setters |
</phase_requirements>

## Summary

Phase 4 is a pure frontend implementation with no external dependencies beyond the browser's own APIs. All architecture decisions are locked in CONTEXT.md. The implementation splits across three surfaces: a new `src/utils/urlCodec.ts` utility (encode/decode), mutation of `App.tsx` (mount-read useEffect + write-on-change useEffect + debounce), and a new Share section in `ControlPanel.tsx` (UI + clipboard).

The binary codec uses `Float32Array` written into an `ArrayBuffer` — this is the most ergonomic approach for uniform float32 packing. Base64url encoding can be done with pure browser APIs (no library needed): `btoa` + replace `+/=` characters. The debounce is cleanly done with a `useRef`-held `setTimeout` id — no external library required.

The only non-trivial testing surface is the codec itself, which must be verified round-trip pure (encode → decode → same values), and the mount-time URL read in `App.tsx`, which requires mocking `window.location.hash` in jsdom.

**Primary recommendation:** Implement codec as a standalone pure utility module first (fully testable), wire App.tsx second, add Share UI to ControlPanel last.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `Float32Array` / `ArrayBuffer` | Built-in | Pack 19 float32 values into 76 bytes | Native TypedArray API — no dependency, deterministic byte layout |
| `history.replaceState` | Browser API | Update URL hash without browser history entry | Standard approach for no-history URL sync |
| `navigator.clipboard.writeText` | Browser API | Copy URL to clipboard | Modern async clipboard API — no flash/exec fallback needed for desktop |
| `btoa` / `atob` | Browser API | Base64 encode/decode raw binary string | Available in all modern browsers |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `useRef` + `setTimeout` | React built-in | Debounce URL writes | No lodash needed — 3-line pattern, zero dependency cost |
| `URLSearchParams` | Browser API | Parse hash query string (`#state=...`) | Standard key=value hash parsing without manual split |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `Float32Array` | `DataView` with `setFloat32` | DataView is more verbose for uniform float32; Float32Array is cleaner for same-type arrays |
| `btoa` + manual replace | `base64url` npm package | No need for a package when 3 replacement lines suffice |
| `useRef` setTimeout debounce | `lodash.debounce` | Adds a dependency for a 3-line solution — not worth it |
| Hash-based URL | Query string (`?state=`) | Query string triggers server requests on hard reload; hash is client-only, correct choice |

**Installation:** No new npm packages required — all APIs are built-in to the browser and React.

## Architecture Patterns

### Recommended Project Structure
```
src/
├── utils/
│   └── urlCodec.ts         # encode(state): string, decode(hash: string): Partial<AppState> | null
├── App.tsx                 # add: mount useEffect (read), write useEffect (debounced), AppState type
└── components/
    └── ControlPanel.tsx    # add: onShare prop, Share section, "Copied!" local state
```

### Pattern 1: Float32Array Binary Codec

**What:** Pack all 19 values into a fixed-size ArrayBuffer; convert to base64url string.
**When to use:** Uniform float32 schema with known field count — most compact approach.

```typescript
// Source: MDN Float32Array / ArrayBuffer docs
const FIELDS: (keyof AppState)[] = [
  'frequency', 'amplitude', 'flutterSpeed', 'windDirection',
  'width', 'height', 'creaseDepth', 'preset',
  'hue', 'saturation', 'lightness', 'roughness', 'sheen',
  'weavePreset', 'weaveScale', 'weaveDepth', 'weaveAngle',
  'hdriPreset', 'envIntensity',
]

const PRESET_INDEX = { flag: 0, banner: 1, draped: 2 }
const WEAVE_INDEX  = { silk: 0, denim: 1, canvas: 2 }
const HDRI_INDEX   = { studio: 0, sunset: 1, city: 2, night: 3 }

export function encode(state: AppState): string {
  // 1 version byte + 19 float32s = 77 bytes total
  const buf = new ArrayBuffer(1 + 19 * 4)
  const view = new DataView(buf)
  view.setUint8(0, 1) // version byte

  const floats = new Float32Array(buf, 1)
  floats[0]  = state.frequency
  floats[1]  = state.amplitude
  floats[2]  = state.flutterSpeed
  floats[3]  = state.windDirection
  floats[4]  = state.width
  floats[5]  = state.height
  floats[6]  = state.creaseDepth
  floats[7]  = PRESET_INDEX[state.preset]
  floats[8]  = state.hue
  floats[9]  = state.saturation
  floats[10] = state.lightness
  floats[11] = state.roughness
  floats[12] = state.sheen
  floats[13] = WEAVE_INDEX[state.weavePreset]
  floats[14] = state.weaveScale
  floats[15] = state.weaveDepth
  floats[16] = state.weaveAngle
  floats[17] = HDRI_INDEX[state.hdriPreset]
  floats[18] = state.envIntensity

  // ArrayBuffer -> binary string -> base64 -> base64url
  const bytes = new Uint8Array(buf)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}
```

### Pattern 2: Base64url Decode with Version Guard

**What:** Reverse the codec; handle corrupt input and version mismatch gracefully.
**When to use:** Mount-time hash read in App.tsx.

```typescript
// Source: MDN atob / DataView docs
const PRESET_NAMES: Preset[]      = ['flag', 'banner', 'draped']
const WEAVE_NAMES: WeavePreset[]  = ['silk', 'denim', 'canvas']
const HDRI_NAMES: HdriPreset[]    = ['studio', 'sunset', 'city', 'night']

export function decode(b64url: string): Partial<AppState> | null {
  try {
    const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/')
    const binary = atob(b64)
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0))
    const buf = bytes.buffer

    const version = new DataView(buf).getUint8(0)
    if (version !== 1) {
      // Version mismatch: load as many fields as we can (D-17)
      // fall through — partial decode below
    }

    const floats = new Float32Array(buf, 1)
    const result: Partial<AppState> = {}

    if (floats.length > 0)  result.frequency     = floats[0]
    if (floats.length > 1)  result.amplitude     = floats[1]
    if (floats.length > 2)  result.flutterSpeed  = floats[2]
    if (floats.length > 3)  result.windDirection = floats[3]
    if (floats.length > 4)  result.width         = floats[4]
    if (floats.length > 5)  result.height        = floats[5]
    if (floats.length > 6)  result.creaseDepth   = floats[6]
    if (floats.length > 7)  result.preset        = PRESET_NAMES[Math.round(floats[7])] ?? DEFAULTS.preset
    if (floats.length > 8)  result.hue           = floats[8]
    if (floats.length > 9)  result.saturation    = floats[9]
    if (floats.length > 10) result.lightness     = floats[10]
    if (floats.length > 11) result.roughness     = floats[11]
    if (floats.length > 12) result.sheen         = floats[12]
    if (floats.length > 13) result.weavePreset   = WEAVE_NAMES[Math.round(floats[13])] ?? DEFAULTS.weavePreset
    if (floats.length > 14) result.weaveScale    = floats[14]
    if (floats.length > 15) result.weaveDepth    = floats[15]
    if (floats.length > 16) result.weaveAngle    = floats[16]
    if (floats.length > 17) result.hdriPreset    = HDRI_NAMES[Math.round(floats[17])] ?? DEFAULTS.hdriPreset
    if (floats.length > 18) result.envIntensity  = floats[18]

    return result
  } catch {
    return null  // corrupt input — silent fallback (D-11)
  }
}
```

### Pattern 3: Hash Parsing

**What:** Extract the `state` value from `window.location.hash`.
**When to use:** Mount-time read in App.tsx.

```typescript
// Source: MDN URLSearchParams docs
function getStateFromHash(): string | null {
  const raw = window.location.hash.slice(1) // strip leading '#'
  const params = new URLSearchParams(raw)
  return params.get('state')
}
```

### Pattern 4: Debounced URL Write with useRef

**What:** Debounce hash updates to fire 300–500ms after the last change, using useRef to persist the timer id across renders.
**When to use:** URL write useEffect in App.tsx.

```typescript
// Source: React docs — useRef for mutable values, useEffect for side effects
const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

useEffect(() => {
  if (debounceRef.current) clearTimeout(debounceRef.current)
  debounceRef.current = setTimeout(() => {
    const encoded = encode({ frequency, amplitude, /* ...all 19 */ })
    history.replaceState(null, '', `#state=${encoded}`)
  }, 400)
  return () => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
  }
}, [frequency, amplitude, flutterSpeed, windDirection, width, height, creaseDepth,
    preset, hue, saturation, lightness, roughness, sheen,
    weavePreset, weaveScale, weaveDepth, weaveAngle, hdriPreset, envIntensity])
```

### Pattern 5: Share Button with "Copied!" Feedback

**What:** Local boolean state in ControlPanel controls button label; resets via setTimeout.
**When to use:** Share button click handler in ControlPanel.tsx.

```typescript
// Source: React useState pattern
const [copied, setCopied] = useState(false)

const handleShare = async () => {
  await navigator.clipboard.writeText(window.location.href)
  setCopied(true)
  setTimeout(() => setCopied(false), 3000)
}

// JSX
<button onClick={handleShare}>
  {copied ? 'Copied!' : 'Share'}
</button>
```

### Pattern 6: Mount-Time URL Read

**What:** Single `useEffect` with empty deps array reads hash once on mount, hydrates state.
**When to use:** App.tsx on component mount.

```typescript
// Source: React docs — useEffect with empty deps = mount only
useEffect(() => {
  const raw = window.location.hash.slice(1)
  const params = new URLSearchParams(raw)
  const stateParam = params.get('state')

  if (stateParam) {
    const decoded = decode(stateParam)
    if (decoded) {
      if (decoded.frequency    !== undefined) setFrequency(decoded.frequency)
      if (decoded.amplitude    !== undefined) setAmplitude(decoded.amplitude)
      // ... all 19 setters with undefined guard
    }
  } else {
    // D-08: No params — write defaults immediately so address bar is always shareable
    const encoded = encode(DEFAULTS as AppState)
    history.replaceState(null, '', `#state=${encoded}`)
  }
}, [])
```

### Anti-Patterns to Avoid

- **`pushState` instead of `replaceState`:** Every slider drag creates a history entry — user hits Back and gets the previous slider position. Always use `replaceState` for real-time UI sync.
- **Debouncing mount-time read:** The mount read must fire immediately (no debounce) — debounce only applies to the write direction.
- **Using `window.location.href` assignment instead of `history.replaceState`:** `href` assignment triggers a full page reload; `replaceState` does not.
- **Encoding on every render without debounce:** Float32 encoding is cheap, but `history.replaceState` called 60× per second during slider drag can cause noticeable jank and exceeds browser rate limits in some environments.
- **Mutating `window.location.hash` directly:** `location.hash = value` adds a history entry; `history.replaceState(null, '', '#state=...')` does not.
- **Not guarding enum array index:** `PRESET_NAMES[Math.round(floats[7])]` can return `undefined` if the float is out of range — always provide a fallback via `?? DEFAULTS.preset`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Base64url encode/decode | Custom bit-shifting encoder | `btoa`/`atob` + 3 character replacements | Browser-native, zero bugs, well-tested |
| Debounce | Custom debounce class | `useRef` + `setTimeout` | 4-line pattern — library adds zero value here |
| URL hash parsing | Manual string split on `=` | `URLSearchParams` | Handles edge cases (multi-value, encoding) correctly |
| Clipboard write | `document.execCommand('copy')` | `navigator.clipboard.writeText` | `execCommand` is deprecated; async clipboard is the standard |

**Key insight:** Every piece of infrastructure this phase needs is a browser built-in or a 3-line React pattern. Adding any library for serialization, debouncing, or clipboard would be a net negative.

## Common Pitfalls

### Pitfall 1: Float32 Precision Loss on Round-Trip

**What goes wrong:** A value like `0.15` stored as float32 decodes as `0.14999999105930328` — if the app compares decoded values with strict equality it incorrectly reports "state changed."
**Why it happens:** JavaScript numbers are float64; float32 has less precision. The stored byte representation rounds.
**How to avoid:** Never compare decoded values with strict equality for "has state changed" checks. Accept that re-encoded values of decoded state will produce the same hash (float32 → float32 round-trip is stable even if the JS number representation differs slightly).
**Warning signs:** Unit test shows `encode(decode(encode(state))) !== encode(state)` — this is acceptable. `encode(decode(encode(state))) === encode(encode(state))` should hold.

### Pitfall 2: jsdom `window.location` is Read-Only

**What goes wrong:** Tests that do `window.location.hash = '#state=...'` in jsdom throw a `TypeError: Cannot set property hash`.
**Why it happens:** jsdom's `window.location` is implemented differently from real browsers — direct property assignment is blocked.
**How to avoid:** Use `Object.defineProperty(window, 'location', { value: { hash: '#state=...' } })` in test setup, or use `delete window.location; window.location = { hash: '...' }` (works in jsdom). Alternatively: test `encode`/`decode` in isolation (pure functions, no DOM), and test the App mount behavior with a `jsdom` location mock.
**Warning signs:** Test errors about `location.hash` being read-only or navigation not allowed.

### Pitfall 3: Hash Change Event Triggering Mount Effect Loop

**What goes wrong:** Mount effect reads hash, sets state → write effect fires → sets hash → triggers `hashchange` event → mount effect re-runs.
**Why it happens:** If the mount useEffect is accidentally wired to `hashchange` events instead of empty deps.
**How to avoid:** Mount useEffect MUST use `[]` as dependency array — no event listener. Write useEffect fires on state change, not on hash change.
**Warning signs:** Infinite render loop on page load.

### Pitfall 4: `history.replaceState` Rate Limiting

**What goes wrong:** Some browsers (notably Safari) rate-limit `history.replaceState` to 100 calls per 30 seconds. Dragging a slider at 60fps without debounce hits this limit and silently stops updating the URL.
**Why it happens:** The History API has a browser-enforced quota to prevent abuse.
**How to avoid:** The 400ms debounce (D-06) means at most ~2.5 URL writes per second during continuous drag — well inside any browser's limit.
**Warning signs:** URL stops updating after a few seconds of rapid slider movement in Safari.

### Pitfall 5: `navigator.clipboard` Unavailable in Non-HTTPS Contexts

**What goes wrong:** `navigator.clipboard` is `undefined` when the page is served over HTTP (not localhost).
**Why it happens:** Clipboard API is restricted to secure contexts (HTTPS or localhost) by browsers.
**How to avoid:** For this tool (local dev server or deployed HTTPS), this is a non-issue. Document that the tool requires HTTPS for clipboard. Do not add an `execCommand` fallback — it's deprecated and not needed for the target context.
**Warning signs:** `TypeError: Cannot read properties of undefined (reading 'writeText')` in non-secure context.

### Pitfall 6: ControlPanel Share Button Needs `onShare` Prop vs. Direct `window.location.href`

**What goes wrong:** If `onShare` is passed from App.tsx, the callback must be called with `window.location.href` AT THE TIME OF CLICK — not a stale closure value.
**Why it happens:** If the URL were constructed in App.tsx and passed down as a prop, it might be stale from before the last debounce fired.
**How to avoid:** Per CONTEXT.md code insight, the share button directly calls `navigator.clipboard.writeText(window.location.href)` — the hash is always current because the real-time sync keeps it up to date. The button only needs an `onShare` callback (or none — can be self-contained) rather than receiving the URL as a prop.

## Code Examples

### Full Codec Module Skeleton (`src/utils/urlCodec.ts`)

```typescript
// Source: MDN Float32Array, ArrayBuffer, btoa/atob, URLSearchParams

export type AppState = {
  frequency: number; amplitude: number; flutterSpeed: number; windDirection: number
  width: number; height: number; creaseDepth: number
  preset: 'flag' | 'banner' | 'draped'
  hue: number; saturation: number; lightness: number
  roughness: number; sheen: number
  weavePreset: 'silk' | 'denim' | 'canvas'
  weaveScale: number; weaveDepth: number; weaveAngle: number
  hdriPreset: 'studio' | 'sunset' | 'city' | 'night'
  envIntensity: number
}

const VERSION = 1
const PRESET_TO_IDX  = { flag: 0, banner: 1, draped: 2 }
const WEAVE_TO_IDX   = { silk: 0, denim: 1, canvas: 2 }
const HDRI_TO_IDX    = { studio: 0, sunset: 1, city: 2, night: 3 }
const IDX_TO_PRESET  = ['flag', 'banner', 'draped'] as const
const IDX_TO_WEAVE   = ['silk', 'denim', 'canvas'] as const
const IDX_TO_HDRI    = ['studio', 'sunset', 'city', 'night'] as const

export function encode(s: AppState): string {
  const buf = new ArrayBuffer(1 + 19 * 4)
  new DataView(buf).setUint8(0, VERSION)
  const f = new Float32Array(buf, 1)
  f[0]=s.frequency; f[1]=s.amplitude; f[2]=s.flutterSpeed; f[3]=s.windDirection
  f[4]=s.width; f[5]=s.height; f[6]=s.creaseDepth; f[7]=PRESET_TO_IDX[s.preset]
  f[8]=s.hue; f[9]=s.saturation; f[10]=s.lightness; f[11]=s.roughness; f[12]=s.sheen
  f[13]=WEAVE_TO_IDX[s.weavePreset]; f[14]=s.weaveScale; f[15]=s.weaveDepth; f[16]=s.weaveAngle
  f[17]=HDRI_TO_IDX[s.hdriPreset]; f[18]=s.envIntensity
  const bytes = new Uint8Array(buf)
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

export function decode(b64url: string): Partial<AppState> | null {
  try {
    const bin = atob(b64url.replace(/-/g, '+').replace(/_/g, '/'))
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0))
    const buf = bytes.buffer
    // version: new DataView(buf).getUint8(0) — partial decode regardless
    const f = new Float32Array(buf, 1)
    const r: Partial<AppState> = {}
    if (f.length > 0)  r.frequency    = f[0]
    if (f.length > 1)  r.amplitude    = f[1]
    if (f.length > 2)  r.flutterSpeed = f[2]
    if (f.length > 3)  r.windDirection= f[3]
    if (f.length > 4)  r.width        = f[4]
    if (f.length > 5)  r.height       = f[5]
    if (f.length > 6)  r.creaseDepth  = f[6]
    if (f.length > 7)  r.preset       = IDX_TO_PRESET[Math.round(f[7])] ?? 'flag'
    if (f.length > 8)  r.hue          = f[8]
    if (f.length > 9)  r.saturation   = f[9]
    if (f.length > 10) r.lightness    = f[10]
    if (f.length > 11) r.roughness    = f[11]
    if (f.length > 12) r.sheen        = f[12]
    if (f.length > 13) r.weavePreset  = IDX_TO_WEAVE[Math.round(f[13])] ?? 'canvas'
    if (f.length > 14) r.weaveScale   = f[14]
    if (f.length > 15) r.weaveDepth   = f[15]
    if (f.length > 16) r.weaveAngle   = f[16]
    if (f.length > 17) r.hdriPreset   = IDX_TO_HDRI[Math.round(f[17])] ?? 'studio'
    if (f.length > 18) r.envIntensity = f[18]
    return r
  } catch {
    return null
  }
}
```

### Testing the Codec (Pure Function — No DOM Needed)

```typescript
// urlCodec.test.ts — vitest, no DOM setup required
import { encode, decode, type AppState } from '../utils/urlCodec'
import { DEFAULTS } from '../App'

describe('urlCodec', () => {
  it('round-trips default state exactly', () => {
    const encoded = encode(DEFAULTS as AppState)
    const decoded = decode(encoded)
    expect(decoded?.frequency).toBeCloseTo(DEFAULTS.frequency, 4)
    expect(decoded?.preset).toBe(DEFAULTS.preset)
    expect(decoded?.hdriPreset).toBe(DEFAULTS.hdriPreset)
  })

  it('encoded string is ~103 chars', () => {
    const encoded = encode(DEFAULTS as AppState)
    expect(encoded.length).toBeLessThanOrEqual(110)
    expect(encoded.length).toBeGreaterThanOrEqual(100)
  })

  it('corrupt input returns null', () => {
    expect(decode('!!!not-valid-base64!!!')).toBeNull()
  })

  it('enum round-trips correctly for all presets', () => {
    const presets = ['flag', 'banner', 'draped'] as const
    presets.forEach(p => {
      const s = { ...DEFAULTS, preset: p } as AppState
      expect(decode(encode(s))?.preset).toBe(p)
    })
  })
})
```

### Mocking `window.location.hash` in jsdom for App Tests

```typescript
// App.test.tsx pattern
beforeEach(() => {
  // jsdom allows this pattern to override location
  Object.defineProperty(window, 'location', {
    writable: true,
    value: { hash: '', href: 'http://localhost/', pathname: '/' },
  })
})

it('reads state from hash on mount', async () => {
  const { encode } = await import('../utils/urlCodec')
  const state = { ...DEFAULTS, frequency: 5.5, hue: 180 } as AppState
  window.location.hash = `#state=${encode(state)}`
  // render App, check that frequency slider shows 5.5
})
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `document.execCommand('copy')` | `navigator.clipboard.writeText()` | 2018 (Clipboard API spec) | Async, secure-context-only, no hidden textarea hack |
| `location.hash = value` | `history.replaceState(null, '', '#...')` | 2009 (HTML5 History API) | No history entry, no scroll-jump |
| JSON + URI encode in URL | Binary float32 + base64url | — | 77 bytes vs ~400+ bytes for 19 params; no truncation risk |
| `pushState` for URL sync | `replaceState` for real-time sync | — | Prevents back-button spam during slider drag |

**Deprecated/outdated:**
- `document.execCommand('copy')`: Deprecated in all major browsers — do not use.
- Direct `location.hash` assignment: Creates history entries — use `history.replaceState` instead.

## Open Questions

1. **Float32 precision and UI display**
   - What we know: Float32 decode gives values like `0.14999999105930328` instead of `0.15`
   - What's unclear: Do slider `value` props re-render correctly with tiny float64 differences, or does React diff them as "changed"?
   - Recommendation: The existing `Slider` component uses `value={props.frequency}` with `format={v => v.toFixed(1)}` — the display format will round correctly, and React's reconciler handles float differences fine. Not an issue in practice.

2. **`navigator.clipboard` in test environment**
   - What we know: jsdom does not implement `navigator.clipboard`
   - What's unclear: Will the Share button test fail because `navigator.clipboard` is undefined?
   - Recommendation: Mock `navigator.clipboard.writeText` in test setup with `vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } })`. Test the "Copied!" state transition, not the clipboard itself.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.0 |
| Config file | `vitest.config.ts` (exists) |
| Quick run command | `npx vitest run src/utils/urlCodec.test.ts` |
| Full suite command | `npx vitest run` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| UX-01 | Share button renders in "Share" section | unit | `npx vitest run src/components/ControlPanel.test.tsx` | ✅ (add tests to existing file) |
| UX-01 | Share button click text changes to "Copied!" | unit | `npx vitest run src/components/ControlPanel.test.tsx` | ✅ (add tests to existing file) |
| UX-01 | Share button reverts to "Share" after 3s | unit (fake timers) | `npx vitest run src/components/ControlPanel.test.tsx` | ✅ (add tests to existing file) |
| UX-02 | encode(state) round-trips via decode | unit | `npx vitest run src/utils/urlCodec.test.ts` | ❌ Wave 0 |
| UX-02 | Corrupt hash returns null from decode | unit | `npx vitest run src/utils/urlCodec.test.ts` | ❌ Wave 0 |
| UX-02 | All enum values round-trip correctly | unit | `npx vitest run src/utils/urlCodec.test.ts` | ❌ Wave 0 |
| UX-02 | Encoded string is ~103 chars | unit | `npx vitest run src/utils/urlCodec.test.ts` | ❌ Wave 0 |
| UX-02 | App reads hash on mount and hydrates state | unit | `npx vitest run src/App.test.tsx` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run src/utils/urlCodec.test.ts`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/utils/urlCodec.test.ts` — covers UX-02 codec round-trip, corrupt input, enum mapping, length
- [ ] `src/App.test.tsx` — covers UX-02 mount-time hash hydration (requires `window.location` mock)

*(Existing `src/components/ControlPanel.test.tsx` can receive new `describe('Phase 4 Share section')` block — no new file needed for UX-01 tests.)*

## Sources

### Primary (HIGH confidence)
- MDN Web Docs — `Float32Array`, `ArrayBuffer`, `DataView`: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Float32Array
- MDN Web Docs — `history.replaceState`: https://developer.mozilla.org/en-US/docs/Web/API/History/replaceState
- MDN Web Docs — `navigator.clipboard.writeText`: https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText
- MDN Web Docs — `URLSearchParams`: https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams
- MDN Web Docs — `btoa`/`atob`: https://developer.mozilla.org/en-US/docs/Web/API/btoa
- React docs — `useEffect`, `useRef`: https://react.dev/reference/react/useEffect
- Vitest docs — `vi.stubGlobal`, fake timers: https://vitest.dev/api/vi.html

### Secondary (MEDIUM confidence)
- Safari History API rate limiting: documented in multiple WebKit bug reports and MDN notes — 100 replaceState calls per 30s per origin

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all APIs are browser built-ins with MDN documentation; no external library choices to verify
- Architecture: HIGH — all decisions locked in CONTEXT.md; implementation patterns are direct expressions of those decisions
- Pitfalls: HIGH for DOM API pitfalls (verified against MDN); MEDIUM for Safari rate limit (documented in MDN notes, not independently verified in this session)

**Research date:** 2026-03-22
**Valid until:** 2026-09-22 (browser built-in APIs are extremely stable; 6 months is conservative)
