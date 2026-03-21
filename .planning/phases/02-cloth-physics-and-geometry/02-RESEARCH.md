# Phase 2: Cloth Physics and Geometry - Research

**Researched:** 2026-03-20
**Domain:** React Three Fiber vertex animation, BufferGeometry mutation, Tailwind CSS sliders, React prop-driven geometry
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Motion Character**
- Simulation approach: Procedural sine-wave vertex displacement — each vertex's Y position offset by `sin(x * frequency + time * flutterSpeed) * amplitude` per frame. No Verlet physics, no GPU shader.
- Default wind direction: +X axis — wind blows left-to-right across the cloth width
- Pinning: Left edge of the cloth is fixed (no displacement); cloth waves to the right. Single global pin configuration for all presets in Phase 2.
- Flutter speed: Scales the global animation clock uniformly — faster = all wave motion speeds up. Mental model is "playback speed", not wave propagation rate.
- Wave update location: Modify vertex positions in `ClothMesh` each frame via `useFrame` hook, writing directly to the existing `BufferGeometry` position attribute (geometry ref exposed from Phase 1).

**Geometry Presets**
- Preset dimensions: Flag 3×2, Banner 1×3, Draped panel 2×2 (world units)
- Segment count: Fixed 30×30 for all presets
- Preset switching: Recreate `PlaneGeometry` with new dimensions on switch
- Width/height sliders: Free override — independent of preset, no aspect ratio lock

**Crease / Fold**
- Type: Single vertical center fold — ridge/valley running down vertical center
- Control: One depth slider (0 = flat, positive = fold forward, negative = fold back)
- Wave interaction: Static offset — crease is a base Z-displacement added before wave displacement
- Implementation: Vertices near horizontal center (x ≈ 0) get a Z offset based on distance from center × crease depth. Smooth falloff.

**Controls UI**
- Layout: Right-side panel overlay — fixed-width panel on the right, canvas fills remaining space
- Slider implementation: Custom React components using native `<input type="range">` styled with Tailwind CSS. No external control library.
- State management: All parameter values live in `App.tsx` as `useState`. Passed down as props.
- Panel sections: "Motion" group (frequency, amplitude, flutter speed, wind direction) and "Geometry" group (width, height, preset selector, crease depth).

### Claude's Discretion
- Exact default slider values and ranges (e.g., frequency 0.5–5, amplitude 0–1)
- Slider label formatting and value display (rounding, units)
- Panel width in pixels
- Tailwind classes for the slider thumb and track styling
- How wind direction slider maps to the rotation angle (degrees vs. radians)
- Crease falloff curve shape (linear vs. cosine)

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| PREV-03 | Cloth animates continuously without user interaction (always in motion) | useFrame + state.clock.elapsedTime drives sine wave each frame without user trigger |
| MOTI-01 | User can control wave frequency via slider | frequency prop fed into `sin(x * frequency + ...)` term; slider binds to App useState |
| MOTI-02 | User can control wave amplitude via slider | amplitude prop scales the sine output; slider binds to App useState |
| MOTI-03 | User can control flutter speed via slider | flutterSpeed multiplies elapsedTime before passing to sine; slider binds to App useState |
| MOTI-04 | User can control wind direction via slider | windDirection angle rotates the X-axis sampling direction; slider binds to App useState |
| GEOM-01 | User can control panel width and height via sliders | width/height props passed to `<planeGeometry args={[width, height, 30, 30]} />`; changing args triggers R3F geometry reconstruction |
| GEOM-02 | User can select geometry shape presets | Preset buttons set width+height state in App; no separate geometry key needed — args change triggers reconstruction |
| GEOM-03 | User can add crease/fold to cloth geometry via control | creaseDepth prop; per-vertex Z offset computed from distance to x=0, applied before wave in useFrame loop |
</phase_requirements>

## Summary

Phase 2 is a procedural vertex-animation phase. The implementation approach is fully locked: a `useFrame` loop in `ClothMesh` reads `state.clock.elapsedTime`, multiplies by `flutterSpeed`, and iterates the `PlaneGeometry` vertex buffer to write sine-displaced Y positions per frame. After each write `position.needsUpdate = true` and `geometry.computeVertexNormals()` are called. No physics engine, no GPU shader, no external library is introduced.

The right-side control panel introduces the permanent UI layout for the application. It is a fixed-width `<div>` overlaid on the right edge; the Canvas fills the remaining left space. All eight slider parameters live in `App.tsx` as `useState`. State flows down: `App` → `Scene` (pass-through) → `ClothMesh` (animation params) and `App` → `ControlPanel` (display/edit). This two-branch prop flow keeps the graph simple and is already designed for Phase 4 URL serialization.

Geometry preset switching works for free: R3F reconstructs the underlying `PlaneGeometry` whenever the `args` prop array changes. Setting `width` and `height` state in `App` is sufficient; no `key` prop trick or manual disposal is needed for the geometry element itself. However, the position attribute ref the `useFrame` loop reads must be obtained from the reconstructed geometry — the ref assignment from the JSX `ref=` prop handles this automatically on each mount/remount.

**Primary recommendation:** Implement the `useFrame` wave loop in `ClothMesh`, lift all eight parameters as `useState` to `App`, create `ControlPanel` as a new sibling component, and wire geometry reconstruction through the existing `args` prop pattern.

## Standard Stack

### Core (all already installed — no new packages)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| three | 0.183.2 | BufferGeometry, PlaneGeometry, Float32BufferAttribute | Already installed; locked by Phase 1 |
| @react-three/fiber | 9.5.0 | `useFrame` hook, Canvas, R3F JSX reconciler | Already installed; locked by Phase 1 |
| react | 19.2.4 | `useState`, `useRef`, component model | Already installed |
| tailwindcss | 4.2.2 | Slider and panel styling | Already installed; locked by Phase 1 |

### Supporting (already installed)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @react-three/drei | 10.7.7 | OrbitControls (retained from Phase 1) | No new drei features needed in Phase 2 |
| @react-three/test-renderer | 9.1.0 | Testing useFrame loops via `advanceFrames` | All animation tests |
| vitest | 4.1.0 | Test runner | All tests |

**No new packages are required for Phase 2.** All dependencies are already present.

**Installation:**
```bash
# Nothing to install — all packages are present
```

## Architecture Patterns

### Recommended Project Structure (after Phase 2)
```
src/
├── App.tsx                    # All useState, layout root (canvas + panel side-by-side)
├── components/
│   ├── Scene.tsx              # Pass motion/geometry props down to ClothMesh
│   ├── ClothMesh.tsx          # useFrame wave loop + geometry
│   └── ControlPanel.tsx       # NEW: right-side slider panel
└── index.css
```

### Pattern 1: useFrame Vertex Mutation
**What:** Each frame, iterate all vertices in `geometry.attributes.position`, compute displaced Y (and crease Z), write back, then set `needsUpdate = true` and call `computeVertexNormals()`.
**When to use:** Any continuous procedural vertex animation in R3F; the canonical pattern for cloth/wave effects without shaders.
**Example:**
```typescript
// Source: https://r3f.docs.pmnd.rs/tutorials/basic-animations
//         https://github.com/pmndrs/react-three-fiber/discussions/968
useFrame(({ clock }) => {
  const geo = geometryRef.current
  if (!geo) return
  const pos = geo.attributes.position
  const t = clock.elapsedTime * flutterSpeed

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)         // original X in rest-pose
    const pinned = x <= -halfWidth + EPSILON

    const wave = pinned ? 0 : Math.sin(x * frequency + t) * amplitude
    // wind direction: rotate sample axis by windAngle
    const crease = computeCrease(x, creaseDepth)
    pos.setY(i, wave)
    pos.setZ(i, crease)
  }

  pos.needsUpdate = true
  geo.computeVertexNormals()
})
```

### Pattern 2: R3F args-driven Geometry Reconstruction
**What:** When `args` on a JSX geometry element changes, R3F tears down and recreates the underlying Three.js constructor. No manual disposal required.
**When to use:** Swapping geometry dimensions on preset select or slider change.
**Example:**
```typescript
// Source: https://gracious-keller-98ef35.netlify.app/docs/api/objects-and-properties/ (R3F objects doc)
// "If args change, the object gets re-constructed from scratch"
<planeGeometry ref={geometryRef} args={[width, height, 30, 30]} />
```
Changing `width` or `height` state in `App` propagates through props and triggers reconstruction. The `geometryRef` is automatically reassigned to the new geometry instance.

### Pattern 3: State Lifted to App, Two-Branch Prop Flow
**What:** All eight cloth parameters live as `useState` in `App`. Two branches receive them: `Scene` (for animation) and `ControlPanel` (for display/editing).
**When to use:** Standard React controlled-component pattern for UI-driven 3D tools.
**Example:**
```typescript
// App.tsx
const [frequency, setFrequency] = useState(2)
const [amplitude, setAmplitude] = useState(0.15)
const [flutterSpeed, setFlutterSpeed] = useState(1)
const [windDirection, setWindDirection] = useState(0)   // degrees
const [width, setWidth] = useState(3)
const [height, setHeight] = useState(2)
const [creaseDepth, setCreaseDepth] = useState(0)
type Preset = 'flag' | 'banner' | 'draped'
const [preset, setPreset] = useState<Preset>('flag')

// Layout: canvas on left, panel fixed-width on right
return (
  <div className="flex w-screen h-screen bg-[#111111]">
    <Canvas className="flex-1" ...>
      <Scene frequency={frequency} amplitude={amplitude} ... />
    </Canvas>
    <ControlPanel
      frequency={frequency} onFrequencyChange={setFrequency}
      ...
    />
  </div>
)
```

### Pattern 4: Tailwind Input Range Styling
**What:** Native `<input type="range">` with Tailwind arbitrary variants for cross-browser thumb/track.
**When to use:** All sliders in ControlPanel.
**Example:**
```typescript
// Source: https://github.com/tailwindlabs/tailwindcss/discussions/8748
<input
  type="range"
  min={min} max={max} step={step}
  value={value}
  onChange={e => onChange(Number(e.target.value))}
  className={[
    'w-full h-1 rounded appearance-none cursor-pointer',
    'bg-neutral-600',
    '[&::-webkit-slider-thumb]:appearance-none',
    '[&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3',
    '[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white',
  ].join(' ')}
/>
```

### Anti-Patterns to Avoid
- **setState inside useFrame:** Never call React `setState` from the `useFrame` callback. It queues re-renders and will cause severe frame-rate degradation. All vertex updates must go through the `geometryRef` mutation path.
- **geometry.needsUpdate = true on the geometry object:** The flag that matters is `geometry.attributes.position.needsUpdate = true`, not `geometry.needsUpdate`. Setting the wrong flag does nothing.
- **Storing original vertex positions in the ref:** `PlaneGeometry` fills `position.array` with the rest-pose grid. Read `getX(i)` as the rest-pose X every frame — it is stable until the geometry is recreated. Do not separately cache original positions unless the wave modifies X (it does not; only Y and Z are written).
- **Forgetting computeVertexNormals after write:** Skipping this makes the mesh light uniformly flat — the wave displaces geometry but lighting normals don't follow, producing an obviously wrong shading result.
- **Disposing geometry manually on preset switch:** R3F handles disposal automatically when a JSX element with a different `args` is reconciled. Manual `dispose()` calls risk double-freeing and are not needed.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Per-frame clock | custom requestAnimationFrame loop | `useFrame` + `state.clock.elapsedTime` | R3F clock is synchronized with the renderer loop; manual loops can double-render |
| Geometry vertex access | manual typed-array index math | `pos.getX(i)` / `pos.setY(i, val)` / `pos.setZ(i, val)` | Cleaner than `array[i*3]` indexing; avoids off-by-one errors in strided arrays |
| Slider component library | Leva, Tweakpane, dat.gui | `<input type="range">` + Tailwind | STATE.md flags Leva version risk; native range has zero dependency surface |
| Test frame advancement | setTimeout / fake timers | `renderer.advanceFrames(n, delta)` from `@react-three/test-renderer` | Purpose-built for R3F useFrame; already in devDependencies |

**Key insight:** The entire physics/animation system is a few dozen lines of JavaScript math in one `useFrame` callback. Complexity lives in correctness (pinning, crease interaction, normal recompute) not in infrastructure.

## Common Pitfalls

### Pitfall 1: needsUpdate on Wrong Object
**What goes wrong:** Vertex positions update internally but the GPU never sees them; mesh stays frozen.
**Why it happens:** Developers write `geometryRef.current.needsUpdate = true` (geometry object) instead of `geometryRef.current.attributes.position.needsUpdate = true` (attribute object).
**How to avoid:** Always target the attribute: `const pos = geo.attributes.position; ...; pos.needsUpdate = true`.
**Warning signs:** Animation loop is running (verified by console.log) but mesh does not move.

### Pitfall 2: Left-Edge Pinning Logic Breaks After Geometry Recreation
**What goes wrong:** After a preset switch, the left edge no longer pins correctly — some previously-pinned vertices start waving.
**Why it happens:** The "left edge" is identified by X coordinate in the rest-pose. `PlaneGeometry` centers the plane at the origin, so left edge X = `-width/2`. When width changes, `halfWidth` must be recomputed. If halfWidth is captured in a closure or memo at mount time, it becomes stale.
**How to avoid:** Compute `halfWidth = width / 2` inside the `useFrame` callback (or pass it as a prop that updates) so it reflects the current geometry dimensions.
**Warning signs:** After switching from Banner (width=1) to Flag (width=3), the previously-pinned column at x=-0.5 is no longer at the edge.

### Pitfall 3: Wind Direction Slider Produces No Visible Change
**What goes wrong:** Moving the wind direction slider does nothing noticeable.
**Why it happens:** The base formula `sin(x * frequency + t)` only displaces along the X axis direction. Rotating wind means displacing along a rotated axis: `sin((x*cos(angle) + z*sin(angle)) * frequency + t)`. But `z` in the rest-pose is 0 for all `PlaneGeometry` vertices. The correct approach is to read the rest-pose `x` and `y` coordinates and form a dot product with the wind direction vector.
**How to avoid:** For wind direction, compute the sample axis from the angle and use it to project each vertex's rest-position: `const windX = Math.cos(windAngle); const windY = Math.sin(windAngle); const sample = pos.getX(i) * windX + pos.getY(i) * windY; const wave = Math.sin(sample * frequency + t) * amplitude`.
**Warning signs:** Wind direction slider moves but cloth wave pattern looks identical.

### Pitfall 4: Crease and Wave Interfere When Pinning
**What goes wrong:** Pinned left-edge vertices get a crease Z offset even though they should be fully fixed.
**Why it happens:** If pinning sets both Y and Z to 0, and crease offset is applied to all vertices including pinned ones, the edge lifts off the pinned plane.
**How to avoid:** Apply the pinned check to both Y (wave) and Z (crease). If a vertex is pinned, write 0 for both.
**Warning signs:** Left edge of cloth dips or bows out from the hanging attachment point.

### Pitfall 5: React State Update Latency in ControlPanel
**What goes wrong:** Slider feel is laggy — values only update after a frame cycle.
**Why it happens:** `onChange` triggers `setState` which schedules a React re-render; the prop change reaches `ClothMesh` one render later. This is normal and unavoidable with prop-driven state.
**How to avoid:** This is not a problem for this use case — the latency is sub-frame and imperceptible. Do not attempt to bypass React state with a mutable ref store for slider values; that breaks Phase 4 URL serialization.
**Warning signs:** Noticeable slider lag > 16ms. (If this occurs at 30×30 segments it indicates a performance regression elsewhere, not a React state issue.)

### Pitfall 6: Scene.test.tsx Geometry Assertion Will Fail After Prop-Driven Width/Height
**What goes wrong:** The existing test `'PlaneGeometry has args [3, 2, 30, 30]'` asserts hardcoded width=3, height=2. After Phase 2, `ClothMesh` receives width and height as props and the default state values control the geometry.
**Why it happens:** Phase 1 hardcoded `args={[3, 2, 30, 30]}`. Phase 2 makes these dynamic.
**How to avoid:** Update `Scene.test.tsx` to pass the expected default prop values and assert against those, or assert that the geometry parameters match the defaults passed to `Scene`.
**Warning signs:** CI fails on the Phase 1 geometry assertion test after Phase 2 is wired.

## Code Examples

### Wave Loop Core (in ClothMesh useFrame)
```typescript
// Source: derived from https://r3f.docs.pmnd.rs/tutorials/basic-animations
//         and https://threejs.org/docs/#api/en/core/BufferGeometry
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'

interface ClothMeshProps {
  geometryRef: React.RefObject<THREE.BufferGeometry>
  width: number
  height: number
  frequency: number
  amplitude: number
  flutterSpeed: number
  windAngle: number   // radians
  creaseDepth: number
}

export function ClothMesh({
  geometryRef, width, height,
  frequency, amplitude, flutterSpeed, windAngle, creaseDepth,
}: ClothMeshProps) {
  const halfWidth = width / 2
  const EPSILON = (width / 30) * 0.1  // 10% of one segment width

  useFrame(({ clock }) => {
    const geo = geometryRef.current
    if (!geo) return
    const pos = geo.attributes.position as THREE.BufferAttribute
    const t = clock.elapsedTime * flutterSpeed
    const windX = Math.cos(windAngle)
    const windY = Math.sin(windAngle)

    for (let i = 0; i < pos.count; i++) {
      const rx = pos.getX(i)  // rest-pose X
      const ry = pos.getY(i)  // rest-pose Y (also used for wind direction projection)
      const pinned = rx <= -halfWidth + EPSILON

      if (pinned) {
        // leave Y and Z at 0; do not overwrite X
        continue
      }

      const sample = rx * windX + ry * windY
      const wave = Math.sin(sample * frequency + t) * amplitude

      // crease: cosine falloff from center (x=0)
      const distFromCenter = Math.abs(rx) / halfWidth  // 0 at center, 1 at edges
      const creaseProfile = Math.cos(distFromCenter * Math.PI * 0.5)  // 1 at center, 0 at edges
      const crease = creaseProfile * creaseDepth

      pos.setY(i, wave)
      pos.setZ(i, crease)
    }

    pos.needsUpdate = true
    geo.computeVertexNormals()
  })

  return (
    <mesh rotation-x={-Math.PI / 12}>
      <planeGeometry ref={geometryRef} args={[width, height, 30, 30]} />
      <meshStandardMaterial color="#c0c0c0" roughness={0.6} metalness={0} side={THREE.DoubleSide} />
    </mesh>
  )
}
```

### Geometry Reconstruction via args Change
```typescript
// R3F automatically reconstructs PlaneGeometry when args elements change.
// Source: R3F Objects doc — "If args change, the object gets re-constructed from scratch"
// No key prop, no manual dispose needed.
<planeGeometry ref={geometryRef} args={[width, height, 30, 30]} />
```

### ControlPanel Slider Component
```typescript
// Source: https://github.com/tailwindlabs/tailwindcss/discussions/8748
interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit?: string
  onChange: (v: number) => void
}

function Slider({ label, value, min, max, step, unit = '', onChange }: SliderProps) {
  return (
    <label className="flex flex-col gap-1">
      <div className="flex justify-between text-xs text-neutral-400">
        <span>{label}</span>
        <span>{value.toFixed(2)}{unit}</span>
      </div>
      <input
        type="range"
        min={min} max={max} step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className={[
          'w-full h-1 rounded appearance-none cursor-pointer bg-neutral-600',
          '[&::-webkit-slider-thumb]:appearance-none',
          '[&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3',
          '[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white',
        ].join(' ')}
      />
    </label>
  )
}
```

### advanceFrames Test Pattern for useFrame
```typescript
// Source: https://github.com/pmndrs/react-three-fiber/blob/master/packages/test-renderer/markdown/rttr.md
import ReactThreeTestRenderer from '@react-three/test-renderer'

it('wave displacement increases with amplitude', async () => {
  const renderer = await ReactThreeTestRenderer.create(
    <ClothMeshHarness amplitude={0.5} frequency={2} flutterSpeed={1} ... />
  )
  await ReactThreeTestRenderer.act(async () => {
    await renderer.advanceFrames(5, 0.016)
  })
  const mesh = renderer.scene.findByType('Mesh')
  const pos = mesh.instance.geometry.attributes.position
  // At least one non-pinned vertex should have non-zero Y
  const hasDisplacement = Array.from({ length: pos.count }, (_, i) => pos.getY(i))
    .some(y => Math.abs(y) > 0.001)
  expect(hasDisplacement).toBe(true)
})
```

### Recommended Default Values (Claude's Discretion)
```typescript
// Suggested defaults — Claude's discretion to tune during implementation
const DEFAULTS = {
  frequency:    2.0,    // cycles per world unit — 0.5 to 8
  amplitude:    0.15,   // world units — 0 to 0.5
  flutterSpeed: 1.0,    // clock multiplier — 0.1 to 5
  windAngle:    0,      // degrees — -180 to 180 (converted to radians internally)
  width:        3,      // world units — 0.5 to 6
  height:       2,      // world units — 0.5 to 6
  creaseDepth:  0,      // world units — -0.5 to 0.5
  preset:       'flag' as const,
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `planeBufferGeometry` JSX element | `<planeGeometry>` (no "Buffer" prefix) | Three.js r125 | `PlaneGeometry` and `PlaneBufferGeometry` merged; old name still works but deprecated |
| `THREE.Geometry` with Faces | `THREE.BufferGeometry` only | Three.js r125 | Typed arrays only; `getX/setY` API is the clean accessor |
| Manual `position.array[i*3+1]` | `pos.setY(i, val)` / `pos.getY(i)` | Long-standing | Accessor methods are less error-prone than manual stride math |

**Deprecated/outdated:**
- `planeBufferGeometry` JSX: Works in Three.js 0.183 but is an alias. Use `<planeGeometry>` to match current docs.
- `geometry.dynamic = true`: Removed in Three.js r150+. Only `position.needsUpdate = true` is required.

## Open Questions

1. **Wind direction slider — degrees vs. radians internal representation**
   - What we know: Slider value in degrees is human-readable; Math.sin/cos expects radians.
   - What's unclear: Whether to store degrees in state and convert at use site, or store radians.
   - Recommendation: Store degrees in state (clean for Phase 4 URL serialization, matches human mental model). Convert to radians inside `ClothMesh` useFrame: `windAngle * Math.PI / 180`.

2. **Crease falloff curve — linear vs. cosine**
   - What we know: Claude's discretion. Cosine falloff (`cos(dist/halfWidth * π/2)`) gives a smooth S-curve that avoids harsh edges. Linear falloff is simpler but creates a visible fold line.
   - Recommendation: Use cosine falloff — it reads as a fabric fold rather than a crease artifact.

3. **Rest-pose Y coordinate usage in wind direction projection**
   - What we know: `PlaneGeometry` vertices span from `-height/2` to `+height/2` in Y. If `windAngle != 0`, the wind sample axis must project onto both X and Y rest-pose coordinates.
   - What's unclear: Whether the wave should also be pinned differently for non-zero wind angles (e.g., wave amplitude fades near the left edge regardless of wind rotation).
   - Recommendation: Keep pinning purely X-based (left column) for all wind angles. The visual "left edge fixed, everything else waves" behavior is correct regardless of wind direction.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.0 + @react-three/test-renderer 9.1.0 |
| Config file | `vitest.config.ts` (jsdom environment, globals: true) |
| Quick run command | `npx vitest run src/components/ClothMesh.test.tsx` |
| Full suite command | `npx vitest run` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PREV-03 | Mesh vertices displace after advanceFrames | unit | `npx vitest run src/components/ClothMesh.test.tsx` | ❌ Wave 0 |
| MOTI-01 | Higher frequency increases oscillation density | unit | `npx vitest run src/components/ClothMesh.test.tsx` | ❌ Wave 0 |
| MOTI-02 | Higher amplitude increases max displacement | unit | `npx vitest run src/components/ClothMesh.test.tsx` | ❌ Wave 0 |
| MOTI-03 | Higher flutterSpeed advances animation further per real-time unit | unit | `npx vitest run src/components/ClothMesh.test.tsx` | ❌ Wave 0 |
| MOTI-04 | Non-zero windAngle changes per-vertex sample axis | unit | `npx vitest run src/components/ClothMesh.test.tsx` | ❌ Wave 0 |
| GEOM-01 | PlaneGeometry dimensions match width/height props | unit | `npx vitest run src/components/ClothMesh.test.tsx` | ❌ Wave 0 |
| GEOM-02 | Preset switch changes geometry args (flag/banner/draped dimensions) | unit | `npx vitest run src/components/Scene.test.tsx` | ❌ (update existing) |
| GEOM-03 | Non-zero creaseDepth produces non-zero Z displacement near center | unit | `npx vitest run src/components/ClothMesh.test.tsx` | ❌ Wave 0 |
| PREV-03 | Left-edge vertices have zero Y displacement (pinning) | unit | `npx vitest run src/components/ClothMesh.test.tsx` | ❌ Wave 0 |
| — | ControlPanel renders correct number of sliders | unit | `npx vitest run src/components/ControlPanel.test.tsx` | ❌ Wave 0 |
| — | ControlPanel onChange fires with numeric value | unit | `npx vitest run src/components/ControlPanel.test.tsx` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run src/components/ClothMesh.test.tsx src/components/ControlPanel.test.tsx`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/components/ClothMesh.test.tsx` — covers PREV-03, MOTI-01–04, GEOM-01, GEOM-03, pinning
- [ ] `src/components/ControlPanel.test.tsx` — covers slider render, onChange wiring, label display
- [ ] Update `src/components/Scene.test.tsx` — geometry assertion must accept prop-driven width/height for GEOM-02

## Sources

### Primary (HIGH confidence)
- https://r3f.docs.pmnd.rs/tutorials/basic-animations — useFrame, clock.elapsedTime, delta pattern
- https://r3f.docs.pmnd.rs/advanced/pitfalls — mutation in useFrame, avoid setState in frame loop
- https://threejs.org/docs/#api/en/core/BufferGeometry — needsUpdate, dispose, computeVertexNormals
- https://github.com/pmndrs/react-three-fiber/blob/master/packages/test-renderer/markdown/rttr.md — advanceFrames(frames, delta) API signature
- Package inspection: `npm list @react-three/fiber three @react-three/drei` — confirmed installed versions

### Secondary (MEDIUM confidence)
- https://github.com/pmndrs/react-three-fiber/discussions/968 — vertex mutation pattern in useFrame with position.array, needsUpdate
- https://gracious-keller-98ef35.netlify.app/docs/api/objects-and-properties/ — "If args change, the object gets re-constructed from scratch" (confirmed behavior)
- https://github.com/tailwindlabs/tailwindcss/discussions/8748 — Tailwind arbitrary variant syntax for range slider thumb/track

### Tertiary (LOW confidence — needs validation)
- None: all claims in this document are backed by PRIMARY or SECONDARY sources above.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages already installed and version-verified from local node_modules
- Architecture patterns: HIGH — useFrame mutation, args reconstruction, and advanceFrames all confirmed from official R3F docs
- Tailwind slider styling: MEDIUM — confirmed pattern from official Tailwind Labs discussion thread; cross-browser behavior (Firefox `::-moz-range-thumb`) needs implementation-time validation
- Pitfalls: HIGH for pitfalls 1–4 (derived from Three.js + R3F official docs); HIGH for pitfall 6 (directly observed in existing test file)

**Research date:** 2026-03-20
**Valid until:** 2026-06-20 (stable libraries — 90 day estimate; R3F 9.x and Three 0.183 are current releases)
