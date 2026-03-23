# Phase 6: Fabric Preset State and Physics - Research

**Researched:** 2026-03-23
**Domain:** React state consolidation, physics preset config maps, prop interface refactor, ControlPanel UI
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Physics scope**
- D-01: A fabric preset controls all five motion parameters: `frequency`, `amplitude`, `flutterSpeed`, `turbulenceIntensity`, and `windSpeed`. Each fabric type has a full physics profile object covering all five values.
- D-02: Exact numeric values per preset are Claude's discretion — behavioral success criteria are the constraint: Silk must feel noticeably lighter/faster than Canvas or Denim; Velvet must feel heavier with dampened slower-settling motion; Canvas and Denim must feel stiffer/more wind-resistant than Silk.

**Preset → slider interaction**
- D-03: Selecting a fabric preset writes its physics values directly into the five motion sliders. Sliders remain fully editable afterward. No "active preset" tracking state, no modifier indicator.
- D-04: Clean override model: preset selection is a one-shot setter. The fabric type button group shows which preset was last selected (ButtonGroup active state) but the motion sliders are independent from that point.

**fabricType consolidation**
- D-05: `weavePreset: 'silk' | 'denim' | 'canvas'` is removed and replaced by `fabricType: 'silk' | 'denim' | 'canvas' | 'velvet'` in App state, DEFAULTS, and ControlPanel.
- D-06: All four fabric types present from Phase 6: Silk, Denim, Canvas, Velvet.
- D-07: The three manual weave sliders (`weaveScale`, `weaveDepth`, `weaveAngle`) are hidden from the ControlPanel UI in Phase 6. Per-fabric texture default values remain in preset config objects as internal data for Phase 7. Whether state fields are removed or kept is Claude's discretion.
- D-08: Per-fabric texture defaults (weaveScale/Depth/Angle) from existing `WEAVE_PRESETS` map carry over as internal config. Velvet gets placeholder texture values for Phase 6.

**ControlPanel UI**
- D-09: Fabric preset buttons replace the existing weave ButtonGroup in the Material section — same location, same visual pattern. Button group expands from 3 buttons to 4 (Silk/Denim/Canvas/Velvet).
- D-10: Manual weave sliders below the ButtonGroup are removed or hidden from the Material section in Phase 6.

**v1.1 arch compliance**
- D-11: Physics params are grouped as a single object prop passed to ClothMesh (not individually) — implement the grouped prop shape as part of this phase. This is the Phase 6 entry point for the "physics params as grouped object" arch decision.
- D-12: URL codec is NOT touched in Phase 6 — `fabricType` URL encoding is deferred to Phase 8 (URL Codec v2).

### Claude's Discretion
- Exact numeric physics values per fabric preset (within the behavioral success criteria constraints)
- Whether `weaveScale/Depth/Angle` state fields are removed from App.tsx or kept as hidden internal state
- Velvet placeholder texture values (scale/depth/angle) for Phase 6
- Whether physics grouping introduces a new `PhysicsProps` type or just an inline object shape

### Deferred Ideas (OUT OF SCOPE)
- URL encoding of `fabricType` — Phase 8 (URL Codec v2)
- Per-fabric shader realism (silk anisotropy, velvet sheen, denim weave texture, canvas matte) — Phase 7
- Manual per-fabric slider overrides after preset selection — not planned
- Exposing weaveScale/Depth/Angle to the user again after Phase 7 — potential v2 feature
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FABR-01 | User can select a fabric type (Silk, Denim, Canvas, Velvet) via preset buttons | ButtonGroup component already handles n-option groups; extend from 3 to 4 buttons; fabricType prop replaces weavePreset prop |
| FABR-02 | Selecting a fabric preset applies distinct physics properties (stiffness, weight, damping) | FABRIC_PHYSICS config map drives all five motion params; handleFabricTypeChange writes to state; ClothMesh physics grouping makes per-frame uniform updates automatic |
</phase_requirements>

---

## Summary

Phase 6 is a refactor + feature phase. It has two distinct work units: (1) a structural refactor that groups physics props into an object before touching feature work, and (2) the actual fabric preset feature. Both are driven entirely by code the team already owns — no new libraries, no new shader code, no external dependencies.

The structural refactor consolidates `weavePreset` → `fabricType` in App state/DEFAULTS/types, groups the five physics props passed to ClothMesh into a single `physics` object (fulfilling the v1.1 arch decision), and removes the three weave sliders from ControlPanel UI. The feature work adds a `FABRIC_PHYSICS` config map (mirroring the existing `WEAVE_PRESETS` pattern) and a `handleFabricTypeChange` handler that writes all five motion state fields in one call.

The largest surface area risk is test breakage from the prop interface change to ClothMesh and Scene. ControlPanel.test.tsx has hard-coded assertions against slider counts (currently 20), weave button names (Silk/Denim/Canvas), and weave slider labels — all must be updated. Scene.test.tsx DEFAULT_SCENE_PROPS uses the old flat prop shape. Both test files need updating as part of the refactor plan.

**Primary recommendation:** Execute in two plans — Plan 01: refactor (consolidation + physics grouping + weave slider hide) with test updates; Plan 02: preset feature (FABRIC_PHYSICS map, handleFabricTypeChange, Velvet button). This sequencing keeps each plan reviewable and diff-minimal.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React (useState, useRef, useEffect) | Already installed | State, refs, sync effects | All patterns already established in this codebase |
| TypeScript | Already installed | `FabricType` union type, `PhysicsProps` interface or inline object shape | Type safety for config map |

No new npm packages are required for Phase 6. All work is configuration, state management, and component prop refactoring using the existing stack.

**Installation:** none

---

## Architecture Patterns

### Existing Pattern: Config Map Preset Handler (proven in this codebase)

The `WEAVE_PRESETS` map + `handleWeavePresetChange` handler is the exact pattern to replicate:

```typescript
// Current pattern in App.tsx (lines 46-53, 149-154)
const WEAVE_PRESETS: Record<WeavePreset, { scale: number; depth: number; angle: number }> = {
  silk:   { scale: 2,  depth: 0.15, angle: 45 },
  denim:  { scale: 8,  depth: 0.4,  angle: 30 },
  canvas: { scale: 12, depth: 0.7,  angle: 0  },
}

const handleWeavePresetChange = (p: WeavePreset) => {
  setWeavePreset(p)
  setWeaveScale(WEAVE_PRESETS[p].scale)
  setWeaveDepth(WEAVE_PRESETS[p].depth)
  setWeaveAngle(WEAVE_PRESETS[p].angle)
}
```

The new `FABRIC_PHYSICS` map follows this exact pattern, adding all five motion params plus carrying the texture defaults for Phase 7:

```typescript
// New pattern for Phase 6 in App.tsx
type FabricType = 'silk' | 'denim' | 'canvas' | 'velvet'

interface FabricPreset {
  // Physics (all five — written to motion sliders)
  frequency: number
  amplitude: number
  flutterSpeed: number
  turbulenceIntensity: number
  windSpeed: number
  // Texture (internal — not exposed via UI in Phase 6, consumed by Phase 7)
  weaveScale: number
  weaveDepth: number
  weaveAngle: number
}

const FABRIC_PRESETS: Record<FabricType, FabricPreset> = {
  silk:   { frequency: 3.5, amplitude: 0.22, flutterSpeed: 2.5, turbulenceIntensity: 0.003, windSpeed: 0.08, weaveScale: 2,  weaveDepth: 0.15, weaveAngle: 45 },
  denim:  { frequency: 1.5, amplitude: 0.10, flutterSpeed: 0.6, turbulenceIntensity: 0.002, windSpeed: 0.05, weaveScale: 8,  weaveDepth: 0.4,  weaveAngle: 30 },
  canvas: { frequency: 2.0, amplitude: 0.15, flutterSpeed: 1.0, turbulenceIntensity: 0.005, windSpeed: 0.10, weaveScale: 12, weaveDepth: 0.7,  weaveAngle: 0  },
  velvet: { frequency: 1.2, amplitude: 0.08, flutterSpeed: 0.5, turbulenceIntensity: 0.003, windSpeed: 0.04, weaveScale: 6,  weaveDepth: 0.5,  weaveAngle: 15 },
}

const handleFabricTypeChange = (t: FabricType) => {
  setFabricType(t)
  const p = FABRIC_PRESETS[t]
  setFrequency(p.frequency)
  setAmplitude(p.amplitude)
  setFlutterSpeed(p.flutterSpeed)
  setTurbulenceIntensity(p.turbulenceIntensity)
  setWindSpeed(p.windSpeed)
  // Texture state updated so Scene/ClothMesh normalMap keeps working
  setWeaveScale(p.weaveScale)
  setWeaveDepth(p.weaveDepth)
  setWeaveAngle(p.weaveAngle)
}
```

The canvas preset physics values default to the current DEFAULTS — canvas is the neutral starting point, making it the least surprising default.

### Physics Grouping Pattern (D-11)

ClothMesh currently receives the five physics params as individual flat props. The v1.1 arch decision requires grouping them into an object. This affects: ClothMesh interface, Scene JSX, App JSX render.

```typescript
// New ClothMeshProps — physics grouped, texture params still flat
interface PhysicsProps {
  frequency: number
  amplitude: number
  flutterSpeed: number
  turbulenceIntensity: number
  windSpeed: number
}

interface ClothMeshProps {
  geometryRef: React.RefObject<THREE.BufferGeometry>
  width: number
  height: number
  meshResolution: number
  physics: PhysicsProps          // ← grouped
  windDirection: number
  creaseDepth: number
  thickness: number
  color: string
  roughness: number
  sheen: number
  normalMap: THREE.Texture | null
  weaveDepth: number
}
```

Inside ClothMesh, destructuring is localized: `const { frequency, amplitude, flutterSpeed, turbulenceIntensity, windSpeed } = physics`. The five individual refs and their `useEffect` syncs are unchanged — this refactor only moves where props enter the component, not how they flow to uniforms.

Scene passes the group: `physics={{ frequency, amplitude, flutterSpeed, turbulenceIntensity, windSpeed }}`.

App passes through Scene unchanged — App still holds the five individual state values.

### ButtonGroup Expansion Pattern

The existing `ButtonGroup<T>` is generic and already supports n options. Changing from 3 to 4 options requires:

1. Changing the options tuple: `['silk', 'denim', 'canvas', 'velvet'] as const`
2. Changing the prop type from `WeavePreset` to `FabricType`
3. Changing the prop name and handler: `fabricType` + `onFabricTypeChange`

No changes to the ButtonGroup component itself are needed.

### Weave Slider Removal Pattern

Three options for D-07 (hide weave sliders):
- **Remove from ControlPanel props + JSX** — cleanest, requires removing props from interface and all call sites. If state fields are also removed from App.tsx, the urlCodec encode call also needs updating (weavePreset, weaveScale, weaveDepth, weaveAngle removal). However, `urlCodec.ts` is locked until Phase 8 (D-12).
- **Keep state fields and props, remove from JSX only** — the three sliders are not rendered in ControlPanel but the data still flows. This is the safest option: App.tsx, urlCodec, and Scene/ClothMesh continue to work without changes. The codec will keep encoding weaveScale/Depth/Angle even though the user can't see or change them — harmless for Phase 6.
- **Remove ControlPanel props only** — hybrid, breaks the type contract between App and ControlPanel but avoids touching the codec.

**Recommended:** Keep state fields in App.tsx and keep them flowing to Scene/ClothMesh (normalMap still needs weaveDepth for normal scale). Remove only from ControlPanel props and JSX. This avoids touching the urlCodec while satisfying D-10 (sliders not shown) and D-12 (codec untouched). Phase 8 removes them from the codec properly.

### Recommended Project Structure (Phase 6 changes only)

```
src/
├── App.tsx           # fabricType state, FABRIC_PRESETS map, handleFabricTypeChange, weavePreset→fabricType rename
├── components/
│   ├── ClothMesh.tsx # PhysicsProps interface, physics grouped prop, destructure internally
│   ├── Scene.tsx     # physics={{ ... }} grouped prop pass-through
│   ├── ControlPanel.tsx  # fabricType ButtonGroup (4 buttons), weave sliders removed, fabricType props
│   ├── ControlPanel.test.tsx  # updated slider count, updated button names, fabricType props
│   ├── ClothMesh.test.tsx     # updated DEFAULT_PROPS (physics: {...})
│   └── Scene.test.tsx         # updated DEFAULT_SCENE_PROPS (physics: {...})
└── utils/
    └── urlCodec.ts   # NOT touched in Phase 6
```

### Anti-Patterns to Avoid

- **Touching urlCodec.ts in Phase 6:** D-12 is explicit — defer to Phase 8. Adding `fabricType` to the codec now would force Phase 8 to handle a v1.5 intermediate state.
- **Removing weaveScale/Depth/Angle from App.tsx state:** These still power the `useWeaveTexture` hook via Scene. Removing them would break the normalMap. Keep state; just stop showing the sliders.
- **Keeping the `weavePreset` state field alongside new `fabricType`:** D-05 is explicit — replace, don't extend in parallel. Two preset fields with overlapping semantics creates sync bugs.
- **Physics grouping as a separate type import in Scene:** Define `PhysicsProps` in ClothMesh.tsx and re-export it, or define it in a shared types file. Don't duplicate the interface in Scene.tsx.
- **Applying physics grouping as a separate commit after the feature:** The grouping is the first change in Plan 01 — doing it after introduces a second round of test fixes.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Physics value calibration | Custom simulation or numerical solver | Direct numeric constants in FABRIC_PRESETS config | The physics are perceived, not physical — tune by eye against success criteria |
| Active preset tracking | Separate `activeFabricType` state alongside motion sliders | Just use `fabricType` state (ButtonGroup active state) | D-03/D-04 are explicit: no active preset tracking after one-shot write |
| Animated transitions between presets | lerp/tween when switching fabric type | Direct `setState` for all five params | Motion designers want immediate response; transitions add complexity, not value |
| Custom button component for fabric types | New FabricButton component | Existing `ButtonGroup<FabricType>` with 4 options | ButtonGroup already handles active state, generic type, labels |

---

## Common Pitfalls

### Pitfall 1: Test Count Assertions Breaking on Slider Count Change

**What goes wrong:** `ControlPanel.test.tsx` line 44 asserts `expect(sliders).toHaveLength(20)`. Removing three weave sliders drops the count to 17. The Turbulence slider position assertion (line 243: `sliders[18]`) will also fail because slider positions shift.

**Why it happens:** Tests assert exact counts and positional indices, both of which change when props are removed.

**How to avoid:** In the same plan that removes weave sliders from ControlPanel, update: (1) the `toHaveLength(20)` assertion to `toHaveLength(17)`, (2) the `DEFAULT_PANEL_PROPS` to remove weaveScale/weaveDepth/weaveAngle/weavePreset and add fabricType/onFabricTypeChange, (3) the weave button name assertions (currently checks for 'Silk', 'Denim', 'Canvas' as `weavePreset` buttons — these now become fabric preset buttons), (4) positional slider index for the Turbulence test.

**Warning signs:** Any vitest run with > 0 failures immediately after the ControlPanel change.

### Pitfall 2: Scene.test.tsx DEFAULT_SCENE_PROPS Still Uses Flat Physics Props

**What goes wrong:** After ClothMesh interface changes to accept `physics: PhysicsProps`, Scene.test.tsx's `DEFAULT_SCENE_PROPS` still passes `frequency`, `amplitude`, etc. as flat props to `<Scene />`. This causes a TypeScript error and test failure.

**Why it happens:** Scene.test.tsx mirrors the SceneProps interface, which mirrors ClothMesh. Changing ClothMesh propagates upward.

**How to avoid:** Update Scene.tsx to accept a `physics` prop, then update Scene.test.tsx DEFAULT_SCENE_PROPS to include `physics: { frequency, amplitude, ... }`. All in the same plan as the ClothMesh interface change.

### Pitfall 3: weaveDepth Still Needed by ClothMesh normalScale

**What goes wrong:** If `weaveDepth` is removed from App state and Scene props, `ClothMesh` loses the `normalScale` multiplier. The normalMap will render at scale 1.0 instead of the per-fabric configured depth, looking wrong before Phase 7 fixes it.

**Why it happens:** `weaveDepth` feeds `material.normalScale.set(weaveDepth, weaveDepth)` in ClothMesh (line 284). It's a texture param, not a physics param, so it's easy to overlook.

**How to avoid:** Keep `weaveDepth` (and `weaveScale`, `weaveAngle`) flowing through the entire chain: App state → Scene props → ClothMesh props → useEffect. Update them via `handleFabricTypeChange` calling `setWeaveDepth(p.weaveDepth)` etc., so each fabric type uses its configured texture depth automatically.

### Pitfall 4: fabricType Not in handleReset

**What goes wrong:** After adding `fabricType` state and `setFabricType`, the `handleReset` function in App.tsx is not updated to reset `fabricType` to `DEFAULTS.fabricType`. The Reset All button then doesn't restore the default fabric.

**Why it happens:** `handleReset` is a long sequence of `setX(DEFAULTS.x)` calls — easy to miss new additions.

**How to avoid:** As part of the plan that adds `fabricType` to App state, add `setFabricType(DEFAULTS.fabricType)` to `handleReset` in the same diff.

### Pitfall 5: ButtonGroup Shows 'Silk', 'Denim', 'Canvas' Test Assertions Break

**What goes wrong:** `ControlPanel.test.tsx` lines 184-187 assert that `ButtonGroup` renders weave preset buttons named 'Silk', 'Denim', 'Canvas'. After the rename, these buttons are now the fabric preset buttons (same names, but different prop/handler). The test description still says "weave preset buttons" but may still pass — however, the `onWeavePresetChange` handler test at line 197 fires the old handler which no longer exists.

**Why it happens:** Three of the four fabric preset names overlap with the old weave preset names. Tests will partially pass while the handler test fails because `onWeavePresetChange` is no longer a prop.

**How to avoid:** Update the test descriptions and handler references from `weavePreset` → `fabricType`. Add a test for the new Velvet button.

---

## Code Examples

### Full FABRIC_PRESETS Config Map
```typescript
// Source: derived from WEAVE_PRESETS pattern in App.tsx (lines 46-50)
// Physics tuning targets from 06-CONTEXT.md success criteria
type FabricType = 'silk' | 'denim' | 'canvas' | 'velvet'

interface FabricPreset {
  frequency: number
  amplitude: number
  flutterSpeed: number
  turbulenceIntensity: number
  windSpeed: number
  weaveScale: number
  weaveDepth: number
  weaveAngle: number
}

const FABRIC_PRESETS: Record<FabricType, FabricPreset> = {
  silk: {
    frequency: 3.5, amplitude: 0.22, flutterSpeed: 2.5,
    turbulenceIntensity: 0.003, windSpeed: 0.08,
    weaveScale: 2, weaveDepth: 0.15, weaveAngle: 45,
  },
  denim: {
    frequency: 1.5, amplitude: 0.10, flutterSpeed: 0.6,
    turbulenceIntensity: 0.002, windSpeed: 0.05,
    weaveScale: 8, weaveDepth: 0.4, weaveAngle: 30,
  },
  canvas: {
    frequency: 2.0, amplitude: 0.15, flutterSpeed: 1.0,
    turbulenceIntensity: 0.005, windSpeed: 0.10,
    weaveScale: 12, weaveDepth: 0.7, weaveAngle: 0,
  },
  velvet: {
    frequency: 1.2, amplitude: 0.08, flutterSpeed: 0.5,
    turbulenceIntensity: 0.003, windSpeed: 0.04,
    weaveScale: 6, weaveDepth: 0.5, weaveAngle: 15,
  },
}
```

Physics tuning rationale (relative to canvas = neutral baseline):
- Silk: higher frequency (faster ripples), higher amplitude (more displacement), higher flutterSpeed (quicker playback) → reads as lighter, faster
- Denim: lower frequency, lower amplitude, lower flutterSpeed → reads as stiffer, heavier, resists wind
- Velvet: lowest frequency and amplitude of all, lowest flutterSpeed (slow-settling), low windSpeed → reads as heavy with dampened motion
- Canvas: current DEFAULTS values — the neutral midpoint

These values should be treated as starting calibration. The implementer must verify the perceptual difference is visible in-browser and adjust if not.

### PhysicsProps Interface and ClothMesh Destructure
```typescript
// Source: v1.1 arch decision, STATE.md "Physics params must be passed as grouped object"
export interface PhysicsProps {
  frequency: number
  amplitude: number
  flutterSpeed: number
  turbulenceIntensity: number
  windSpeed: number
}

interface ClothMeshProps {
  geometryRef: React.RefObject<THREE.BufferGeometry>
  width: number
  height: number
  meshResolution: number
  physics: PhysicsProps
  windDirection: number
  creaseDepth: number
  thickness: number
  color: string
  roughness: number
  sheen: number
  normalMap: THREE.Texture | null
  weaveDepth: number
}

export function ClothMesh({ physics, windDirection, ... }: ClothMeshProps) {
  const { frequency, amplitude, flutterSpeed, turbulenceIntensity, windSpeed } = physics
  // Refs unchanged — five individual refs as before
  const frequencyRef = useRef(frequency)
  // ...
}
```

### handleFabricTypeChange Handler
```typescript
// Source: handleWeavePresetChange pattern, App.tsx lines 149-154
const handleFabricTypeChange = (t: FabricType) => {
  setFabricType(t)
  const p = FABRIC_PRESETS[t]
  setFrequency(p.frequency)
  setAmplitude(p.amplitude)
  setFlutterSpeed(p.flutterSpeed)
  setTurbulenceIntensity(p.turbulenceIntensity)
  setWindSpeed(p.windSpeed)
  setWeaveScale(p.weaveScale)
  setWeaveDepth(p.weaveDepth)
  setWeaveAngle(p.weaveAngle)
}
```

### ControlPanel Fabric ButtonGroup (4 buttons)
```typescript
// Source: existing ButtonGroup usage pattern, ControlPanel.tsx line 194-200
<ButtonGroup<FabricType>
  options={['silk', 'denim', 'canvas', 'velvet'] as const}
  value={props.fabricType}
  onChange={props.onFabricTypeChange}
  label="Fabric"
  tooltip="Fabric type: Silk (light, fast), Denim (stiff), Canvas (neutral), Velvet (heavy, slow-settling)"
/>
```

### Updated ControlPanel Test: Slider Count and Fabric Buttons
```typescript
// After Phase 6 changes — from 20 sliders to 17 (3 weave sliders removed)
it('renders 17 slider inputs', () => {
  render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
  const sliders = screen.getAllByRole('slider')
  expect(sliders).toHaveLength(17)
})

it('renders fabric preset buttons: Silk, Denim, Canvas, Velvet', () => {
  render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
  expect(screen.getByRole('button', { name: 'Silk' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Denim' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Canvas' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Velvet' })).toBeInTheDocument()
})

it('fabric preset button fires onFabricTypeChange with value', () => {
  const onFabricTypeChange = vi.fn()
  render(<ControlPanel {...DEFAULT_PANEL_PROPS} onFabricTypeChange={onFabricTypeChange} />)
  fireEvent.click(screen.getByRole('button', { name: 'Silk' }))
  expect(onFabricTypeChange).toHaveBeenCalledWith('silk')
})
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `weavePreset: 'silk' \| 'denim' \| 'canvas'` + separate physics sliders | `fabricType: 'silk' \| 'denim' \| 'canvas' \| 'velvet'` + FABRIC_PRESETS writes to physics sliders | Phase 6 start | Single field for fabric identity; physics and texture defaults co-located in one config map |
| Individual flat props to ClothMesh (frequency, amplitude, ...) | `physics: PhysicsProps` grouped prop | Phase 6 start | Prevents prop explosion in Phase 7+ when per-fabric material params are added |
| weavePreset drives only texture params (scale, depth, angle) | fabricType drives all five physics params + three texture params | Phase 6 | User sees immediate perceptual difference when switching fabric types |

**Deprecated/outdated (Phase 6 removes):**
- `WeavePreset` type in App.tsx and ControlPanel.tsx — replaced by `FabricType`
- `WEAVE_PRESETS` const in App.tsx — replaced by `FABRIC_PRESETS` (superset, adds physics fields)
- `handleWeavePresetChange` handler — replaced by `handleFabricTypeChange`
- Weave sliders (`weaveScale`, `weaveDepth`, `weaveAngle`) in ControlPanel props and JSX
- `weavePreset` / `onWeavePresetChange` in ControlPanel props

---

## Open Questions

1. **Should weaveScale/Depth/Angle state and Scene props be removed or kept?**
   - What we know: Removing them from App state would require touching urlCodec (they are encoded at positions 14-16). D-12 locks the codec until Phase 8. Keeping them hidden is the path of least resistance.
   - What's unclear: Whether Phase 7 planner expects them to flow through Scene/ClothMesh or to add them fresh.
   - Recommendation: Keep all three state fields and all three Scene/ClothMesh props. Remove only from ControlPanel props and JSX. Phase 8 handles codec cleanup.

2. **Should `PhysicsProps` be exported from ClothMesh.tsx or live in a shared types file?**
   - What we know: Currently there is no shared types file. Scene.tsx would need to import `PhysicsProps` to type the `physics` prop it passes through.
   - Recommendation: Export `PhysicsProps` from `ClothMesh.tsx`. Scene imports it from there. If a types file is needed later (Phase 7+), it can be extracted then.

3. **Physics value calibration — are the proposed values correct?**
   - What we know: The values in the Code Examples section are derived from first-principles reasoning about the success criteria. They have not been verified in-browser.
   - Recommendation: The implementer must do a browser sanity check after Plan 02 and adjust if the perceptual difference is not visible. Silk and Canvas are the critical pair — if the difference there is not obvious, increase the flutterSpeed and frequency gap.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest + @testing-library/react + @react-three/test-renderer |
| Config file | `/Users/matt.wilson/Desktop/Plans/3d_material/vitest.config.ts` |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FABR-01 | ControlPanel renders 4 fabric buttons (Silk, Denim, Canvas, Velvet) | unit | `npx vitest run src/components/ControlPanel.test.tsx` | ✅ (needs update) |
| FABR-01 | Clicking Silk fires onFabricTypeChange('silk') | unit | `npx vitest run src/components/ControlPanel.test.tsx` | ✅ (needs update) |
| FABR-01 | Active fabric type button has data-active="true" | unit | `npx vitest run src/components/ControlPanel.test.tsx` | ✅ (needs update) |
| FABR-02 | handleFabricTypeChange writes all 5 physics state fields (App integration) | unit | `npx vitest run src/App.test.tsx` | ❌ Wave 0 — no App.test.tsx exists |
| FABR-02 | physics grouped prop reaches ClothMesh uniforms correctly | unit | `npx vitest run src/components/ClothMesh.test.tsx` | ✅ (needs update for new prop shape) |
| FABR-02 | Canvas default (neutral) physics values match DEFAULTS | unit | `npx vitest run src/App.test.tsx` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/App.test.tsx` — covers FABR-02 (handleFabricTypeChange writes correct physics values, fabricType default is 'canvas', handleReset restores fabricType to default)

*(Existing ControlPanel.test.tsx and ClothMesh.test.tsx exist but require prop interface updates as part of the refactor plans — these are not Wave 0 gaps, they are update tasks.)*

---

## Detailed Change Inventory

This section maps every file that changes, what changes, and why — for the planner to use when sizing tasks.

### App.tsx

| Change | Why |
|--------|-----|
| Remove `type WeavePreset` | Replaced by `FabricType` |
| Add `type FabricType = 'silk' \| 'denim' \| 'canvas' \| 'velvet'` | D-05 |
| Remove `WEAVE_PRESETS` const | Replaced by `FABRIC_PRESETS` |
| Add `FABRIC_PRESETS` const (with physics + texture per preset) | D-01, D-08 |
| Replace `weavePreset` state + `setWeavePreset` with `fabricType` state + `setFabricType` | D-05 |
| Update `DEFAULTS` — remove `weavePreset`, add `fabricType: 'canvas'` | D-05; canvas is neutral default |
| Remove `handleWeavePresetChange`, add `handleFabricTypeChange` | D-03, D-01 |
| `handleFabricTypeChange` sets fabricType + all 5 physics + weaveScale/Depth/Angle | D-01, D-07 |
| Update `handleReset` — remove `setWeavePreset`, add `setFabricType(DEFAULTS.fabricType)` | Correctness |
| Update `<Scene>` JSX — remove `weavePreset` prop, add `fabricType` prop (if Scene needs it); group physics as `physics={{ frequency, amplitude, flutterSpeed, turbulenceIntensity, windSpeed }}` | D-11 |
| Update `<ControlPanel>` — remove `weavePreset/onWeavePresetChange/weaveScale.../weaveDepth.../weaveAngle...` props, add `fabricType/onFabricTypeChange` | D-05, D-09, D-10 |
| URL debounce effect — remove `weavePreset` from deps and encode call | Correctness (codec not touched, but weavePreset no longer exists) |

### ClothMesh.tsx

| Change | Why |
|--------|-----|
| Add `export interface PhysicsProps` | D-11, shared by Scene |
| Replace 5 individual physics props with `physics: PhysicsProps` | D-11 |
| Destructure `physics` at top of function body | Internal access unchanged |
| All refs and useEffects inside remain the same | Refs pattern unchanged |

### Scene.tsx

| Change | Why |
|--------|-----|
| Import `PhysicsProps` from `./ClothMesh` | D-11 |
| Replace 5 individual physics props in `SceneProps` with `physics: PhysicsProps` | D-11 |
| Update `<ClothMesh>` call to pass `physics={physics}` | D-11 |

### ControlPanel.tsx

| Change | Why |
|--------|-----|
| Remove `type WeavePreset`, add `type FabricType` | D-05 |
| Remove `weavePreset/onWeavePresetChange/weaveScale.../weaveDepth.../weaveAngle...` from `ControlPanelProps` | D-10 |
| Add `fabricType: FabricType; onFabricTypeChange: (t: FabricType) => void` to props | D-09 |
| Replace `ButtonGroup<WeavePreset>` with `ButtonGroup<FabricType>` (4 buttons) | D-09 |
| Remove 3 weave `<Slider>` elements from Material section | D-10 |

### ControlPanel.test.tsx

| Change | Why |
|--------|-----|
| Update `DEFAULT_PANEL_PROPS` — remove weave props, add `fabricType: 'canvas', onFabricTypeChange: vi.fn()` | Interface change |
| Update `toHaveLength(20)` → `toHaveLength(17)` | 3 sliders removed |
| Update positional slider index for Turbulence test (`sliders[18]` → `sliders[15]`) | Position shifts with 3 removals; Turbulence is now at index 15 |
| Replace 'weave preset button' tests with 'fabric preset button' tests including Velvet | D-06 |
| Replace `onWeavePresetChange` handler test with `onFabricTypeChange` | D-05 |
| Remove weave slider label assertions (Weave Scale, Weave Depth, Weave Angle) | D-10 |

### ClothMesh.test.tsx

| Change | Why |
|--------|-----|
| Update `DEFAULT_PROPS` — add `physics: { frequency, amplitude, flutterSpeed, turbulenceIntensity, windSpeed }` | Interface change |
| Remove flat physics props from DEFAULT_PROPS | Interface change |

### Scene.test.tsx

| Change | Why |
|--------|-----|
| Update `DEFAULT_SCENE_PROPS` — add `physics: { ... }` grouped object | Interface change |
| Remove flat physics props from DEFAULT_SCENE_PROPS | Interface change |

---

## Sources

### Primary (HIGH confidence)
- `src/App.tsx` — DEFAULTS, WEAVE_PRESETS pattern, state fields, handler patterns, ControlPanel and Scene prop passing
- `src/components/ClothMesh.tsx` — current ClothMeshProps interface, ref pattern, uniform updates in useFrame
- `src/components/ControlPanel.tsx` — ButtonGroup component, current prop interface, weave section layout
- `src/components/Scene.tsx` — current SceneProps, ClothMesh prop pass-through
- `src/utils/urlCodec.ts` — current AppState type, what is/isn't encoded (weavePreset at index 13 — NOT touched in Phase 6)
- `.planning/phases/06-fabric-preset-state-and-physics/06-CONTEXT.md` — all locked decisions D-01 through D-12
- `.planning/STATE.md` — v1.1 arch decisions

### Secondary (MEDIUM confidence)
- `src/components/ControlPanel.test.tsx` — current slider count (20), button name assertions, positional slider indices — these numbers are the exact targets for update
- `src/components/ClothMesh.test.tsx`, `Scene.test.tsx` — DEFAULT_PROPS shapes that need updating

### Tertiary (LOW confidence)
- Physics preset numeric values — derived from first-principles reasoning against behavioral success criteria; not validated in-browser. Treat as starting calibration.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new libraries, all patterns verified directly in codebase
- Architecture: HIGH — refactor patterns are direct extensions of existing code; all touch points inventoried
- Pitfalls: HIGH — test breakage risks verified by reading actual test assertions; counts and indices are exact
- Physics values: LOW — reasonable calibration but require browser verification

**Research date:** 2026-03-23
**Valid until:** 2026-04-22 (stable domain; no dependency upgrades expected)
