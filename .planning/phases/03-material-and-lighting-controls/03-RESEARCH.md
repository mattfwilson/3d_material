# Phase 3: Material and Lighting Controls - Research

**Researched:** 2026-03-21
**Domain:** Three.js MeshPhysicalMaterial, procedural normal maps, HDRI environment loading via drei, React state patterns
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Fabric Pattern (VISU-04)**
- D-01: Procedural normal map generated at runtime — no baked textures or external assets
- D-02: Three presets — Silk / Denim / Canvas — snap weave sliders to type-appropriate starting values (same UX pattern as geometry presets)
- D-03: Three weave sliders: Weave Scale (fine to coarse), Weave Depth (normal map intensity, subtle to pronounced), Weave Angle (0–90°)
- D-04: Presets are starting points only — all three sliders remain fully adjustable after selection
- D-05: Silk = fine scale, low depth, diagonal angle; Denim = medium-coarse scale, medium depth, twill angle; Canvas = coarse scale, high depth, grid angle (0°/90°)

**Color Picker (VISU-01)**
- D-06: Three inline HSL sliders — Hue, Saturation, Lightness — no popup or OS dialog
- D-07: Color swatch displayed below the sliders showing the resulting color
- D-08: Same slider visual language as existing Motion/Geometry sliders (native `<input type="range">` + Tailwind)

**Surface Finish (VISU-02, VISU-03)**
- D-09: Upgrade material from `meshStandardMaterial` to `MeshPhysicalMaterial` — required for sheen property
- D-10: Roughness slider (0 = glossy, 1 = matte) — maps to `MeshPhysicalMaterial.roughness`
- D-11: Sheen slider (0 = none, 1 = full fabric luster) — maps to `MeshPhysicalMaterial.sheen`

**HDRI Environment (LGHT-02)**
- D-12: HDRI drives cloth lighting/reflections via `scene.environment` — background stays `#111111` (no HDRI background)
- D-13: Four presets: Studio / Warm / Cool / Night — button group selector (same UX as geometry presets)
- D-14: HDRI files loaded from Polyhaven CDN at runtime — not bundled
- D-15: Environment Intensity slider alongside the preset picker — dims/brightens HDRI lighting without switching maps
- D-16: Existing `ambientLight` and `directionalLight` kept as fill lights for base visibility

**Reset Button (UX-03)**
- D-17: Reset button at the very top of the control panel, above all sections
- D-18: Resets ALL parameters — Motion, Geometry, Material, and Lighting — back to defaults
- D-19: Modal dialog confirmation before applying ("Reset all parameters to defaults?")

**Panel Structure (UX-04)**
- D-20: Two new sections added below existing Motion and Geometry: "Material" and "Lighting"
- D-21: Material section contains: HSL color sliders + swatch, Roughness slider, Sheen slider, Weave preset buttons, Weave Scale/Depth/Angle sliders
- D-22: Lighting section contains: HDRI preset buttons, Environment Intensity slider
- D-23: All sliders display label + current value (consistent with Phase 2 pattern)

### Claude's Discretion
- Exact default values for all Phase 3 parameters (roughness, sheen, weave scale/depth/angle, env intensity)
- Polyhaven HDR file names/URLs for each preset
- Weave normal map generation algorithm (noise function, tiling approach)
- Modal dialog styling
- Color swatch dimensions and border treatment

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| VISU-01 | User can set cloth base color via color picker | HSL to THREE.Color conversion; `hsl()` CSS string or computed RGB maps directly to MeshPhysicalMaterial.color |
| VISU-02 | User can control surface roughness (matte vs. glossy) via slider | MeshPhysicalMaterial.roughness 0.0–1.0, direct prop, no computation needed |
| VISU-03 | User can control specularity / sheen (fabric luster) via slider | MeshPhysicalMaterial.sheen 0.0–1.0 (requires sheenColor set to non-black); upgrade from MeshStandardMaterial confirmed |
| VISU-04 | User can select fabric pattern/weave type (silk, denim, canvas) via control | Procedural DataTexture normal map; THREE.DataTexture(Uint8Array, w, h) with RGB/RGBA format; useMemo regenerates on weave param change |
| LGHT-01 | User sees cloth lit with ambient + key light with adjustable intensity | Existing lights kept (D-16); no new control needed for LGHT-01 — it is satisfied by the existing Scene.tsx lights |
| LGHT-02 | User can select/switch HDRI environment map for photorealistic lighting | drei Environment component with `files` prop pointing at Polyhaven CDN URLs; `background={false}`; `environmentIntensity` prop requires three >= 0.163 (project uses 0.183) |
| UX-03 | User can reset all parameters to defaults with a single button | Single reset handler in App.tsx calls all setState setters; modal confirm via `window.confirm` or inline dialog |
| UX-04 | All sliders display visible parameter labels and current values | Existing Slider component already satisfies this; Phase 3 sliders reuse it unchanged |
</phase_requirements>

---

## Summary

Phase 3 wires material and lighting parameters to the existing control panel. The core technical work is three-pronged: (1) upgrading `ClothMesh` from `MeshStandardMaterial` to `MeshPhysicalMaterial` to unlock the sheen property, (2) generating a procedural fabric normal map as a `THREE.DataTexture` that regenerates when weave parameters change, and (3) loading HDRI environment maps via the drei `Environment` component using Polyhaven CDN URLs without displaying the HDRI as scene background.

All three tasks extend the established App.tsx → Scene.tsx → ClothMesh.tsx prop-flow pattern without structural changes. Color is passed as an HSL-derived CSS string; Three.js parses it natively via `material.color.set('hsl(…)')`. The `environmentIntensity` prop on drei's `Environment` component is supported in three.js >= 0.163 — the project uses 0.183, so no version guard is needed.

The single new risk is the procedural normal map: `THREE.DataTexture` must have `needsUpdate = true` after construction, must use `RepeatWrapping` for seamless tiling, and must have its `colorSpace` set to `THREE.NoColorSpace` (normal maps are not color data — applying sRGB correction corrupts the encoding).

**Primary recommendation:** Use `useMemo` to generate the DataTexture from weave parameters; return the same texture object when parameters are unchanged. Dispose the old texture in the `useMemo` cleanup to prevent GPU memory leaks.

---

## Standard Stack

### Core (all already installed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| three | 0.183.2 | MeshPhysicalMaterial, DataTexture, Color | Already in project; all required APIs present at this version |
| @react-three/fiber | 9.5.0 | JSX to Three.js bridge | Already in project |
| @react-three/drei | 10.7.7 | Environment component for HDRI loading | Already in project; Environment is the standard R3F HDRI abstraction |
| react | 19.2.4 | Component state, useMemo, useState | Already in project |
| tailwindcss | 4.2.2 | Dark panel UI styling | Already in project |

### No new packages required

All Phase 3 work uses libraries already installed. No `npm install` step is needed.

**Version verification:** `npm view three version` → 0.183.2 (confirmed from package.json, published 2025). `environmentIntensity` prop requires three >= 0.163 — satisfied.

---

## Architecture Patterns

### Recommended Project Structure (extensions only)

```
src/
├── App.tsx                    # Add Phase 3 state + resetAll handler
├── components/
│   ├── ControlPanel.tsx       # Add Material section, Lighting section, Reset button
│   ├── Scene.tsx              # Accept hdriPreset + envIntensity; render <Environment>
│   └── ClothMesh.tsx          # Replace meshStandardMaterial; accept color/roughness/sheen/normalMap
└── hooks/
│   └── useWeaveTexture.ts     # NEW: procedural DataTexture generation (useMemo-based)
```

The `useWeaveTexture` hook isolates GPU-side texture logic from ClothMesh. This keeps ClothMesh a pure prop-consumer and makes the weave texture testable independently.

### Pattern 1: MeshPhysicalMaterial with sheen (upgrading from Standard)

**What:** Replace `<meshStandardMaterial>` with `<meshPhysicalMaterial>` in ClothMesh.tsx.

**Critical:** `sheen` > 0 requires `sheenColor` to be non-black (default is `0x000000`, which zeroes out sheen regardless of intensity). Set `sheenColor` to white (`0xffffff`) or match it to the cloth color.

**Example:**
```tsx
// Source: https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial
<meshPhysicalMaterial
  color={color}          // THREE.Color or CSS string e.g. "hsl(200, 60%, 50%)"
  roughness={roughness}  // 0.0 (glossy) – 1.0 (matte)
  metalness={0}
  sheen={sheen}          // 0.0 – 1.0
  sheenColor="#ffffff"   // MUST be non-black for sheen to be visible
  sheenRoughness={0.3}   // Keep low for fabric (soft highlight)
  normalMap={normalMap}  // THREE.DataTexture
  normalScale-x={weaveDepth}
  normalScale-y={weaveDepth}
  side={THREE.DoubleSide}
/>
```

### Pattern 2: HSL Color from three sliders

**What:** Convert Hue (0–360), Saturation (0–100), Lightness (0–100) to a string Three.js can parse.

**Example:**
```tsx
// Three.js Color.set() accepts CSS hsl() strings directly
const colorString = `hsl(${hue}, ${saturation}%, ${lightness}%)`
// Pass as color prop — three.js parses it internally
<meshPhysicalMaterial color={colorString} ... />

// Color swatch (plain HTML div)
<div
  style={{ backgroundColor: colorString }}
  className="w-full h-6 rounded border border-neutral-600"
/>
```

### Pattern 3: Procedural weave DataTexture via useMemo

**What:** Generate a fabric normal map as `THREE.DataTexture` inside a `useMemo`. Dispose old texture on cleanup to prevent GPU leak.

**Critical properties to set after construction:**
- `texture.wrapS = texture.wrapT = THREE.RepeatWrapping` — enables tiling across cloth UV
- `texture.needsUpdate = true` — marks texture as dirty for GPU upload
- `texture.colorSpace = THREE.NoColorSpace` — normal maps are vectors, not color; sRGB correction corrupts them

**Weave generation approach (sinusoidal cross-hatch):**
For each texel compute a surface normal from overlapping sine waves oriented at `weaveAngle` and its perpendicular. Scale scale modulates wavelength; depth scales the XY components of the stored normal.

```tsx
// Source: THREE.DataTexture docs + https://threejs.org/docs/#api/en/textures/DataTexture
import * as THREE from 'three'
import { useMemo } from 'react'

export function useWeaveTexture(
  scale: number,    // 1–20: texel cycles per UV unit
  depth: number,   // 0–1: normal map intensity
  angle: number    // degrees: weave orientation
) {
  return useMemo(() => {
    const SIZE = 256
    const data = new Uint8Array(SIZE * SIZE * 4)
    const rad = (angle * Math.PI) / 180

    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const u = x / SIZE
        const v = y / SIZE

        // Two perpendicular sine waves (warp + weft)
        const warp = Math.sin((u * Math.cos(rad) + v * Math.sin(rad)) * Math.PI * 2 * scale)
        const weft = Math.sin((-u * Math.sin(rad) + v * Math.cos(rad)) * Math.PI * 2 * scale)
        const combined = (warp + weft) * 0.5  // -1 to 1

        // Normal map encoding: nx/ny in [0,255], nz always 255 (flat base)
        const nx = Math.floor((combined * depth * 0.5 + 0.5) * 255)
        const ny = Math.floor((combined * depth * 0.5 + 0.5) * 255)
        const i = (y * SIZE + x) * 4
        data[i]     = nx
        data[i + 1] = ny
        data[i + 2] = 255
        data[i + 3] = 255
      }
    }

    const texture = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat)
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
    texture.colorSpace = THREE.NoColorSpace
    texture.needsUpdate = true
    return texture
  }, [scale, depth, angle])
}
```

**Disposal:** In `ClothMesh.tsx`, use a `useEffect` cleanup to call `normalMap.dispose()` when the texture reference changes.

```tsx
useEffect(() => {
  return () => { normalMap?.dispose() }
}, [normalMap])
```

### Pattern 4: HDRI environment via drei Environment

**What:** Render `<Environment>` inside the Canvas (but outside `<ClothMesh>`). Use the `files` prop with a Polyhaven CDN URL. Set `background={false}` to keep the dark `#111111` background while using the HDRI for reflections/lighting.

**Polyhaven CDN URL format:**
```
https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/{slug}_1k.hdr
```

**Confirmed drei preset-to-slug mapping (HIGH confidence — from drei source):**
| Phase 3 Label | drei preset | Polyhaven slug | CDN URL |
|---------------|-------------|----------------|---------|
| Studio | studio | studio_small_03 | `https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_03_1k.hdr` |
| Warm | sunset | venice_sunset | `https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/venice_sunset_1k.hdr` |
| Cool | city | potsdamer_platz | `https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/potsdamer_platz_1k.hdr` |
| Night | night | dikhololo_night | `https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/dikhololo_night_1k.hdr` |

**Recommendation:** Rather than custom CDN URLs, use drei's built-in `preset` prop with the mapped names above. The drei preset system handles the CDN path resolution internally and is the stable interface. Switching to raw CDN URLs is only necessary if built-in presets fail in a CORS environment.

```tsx
// Source: https://drei.docs.pmnd.rs/staging/environment
type HdriPreset = 'studio' | 'sunset' | 'city' | 'night'

// In Scene.tsx (inside Canvas context):
<Environment
  preset={hdriPreset}    // 'studio' | 'sunset' | 'city' | 'night'
  background={false}     // keep #111111 background, HDRI affects scene.environment only
  environmentIntensity={envIntensity}  // 0.0–3.0; requires three >= 0.163 (project: 0.183)
/>
```

### Pattern 5: Reset handler in App.tsx

**What:** Single function that calls all setState setters with their default values. Modal confirm via `window.confirm()` — keeps zero new dependencies (no modal library needed).

```tsx
// In App.tsx — define defaults as a const for reuse in initial state + reset
const DEFAULTS = {
  frequency: 2.0,
  amplitude: 0.15,
  flutterSpeed: 1.0,
  windDirection: 0,
  width: 3.0,
  height: 2.0,
  creaseDepth: 0.0,
  preset: 'flag' as Preset,
  // Phase 3 defaults (Claude's discretion):
  hue: 0,
  saturation: 0,
  lightness: 75,           // neutral light grey
  roughness: 0.6,
  sheen: 0.0,
  weavePreset: 'canvas' as WeavePreset,
  weaveScale: 8,
  weaveDepth: 0.3,
  weaveAngle: 0,
  hdriPreset: 'studio' as HdriPreset,
  envIntensity: 1.0,
}

const handleReset = () => {
  if (!window.confirm('Reset all parameters to defaults?')) return
  setFrequency(DEFAULTS.frequency)
  setAmplitude(DEFAULTS.amplitude)
  // ... all setters
}
```

### Anti-Patterns to Avoid

- **Creating DataTexture inside render (no useMemo):** Generates a new GPU texture every frame. Always memoize by weave parameters.
- **Leaving sheenColor black:** `sheen={1.0}` with default `sheenColor="#000000"` produces zero visible sheen. Always set `sheenColor` to white or cloth color.
- **Setting colorSpace on normal map:** `THREE.SRGBColorSpace` on a normal map flips the sign of normal components. Use `THREE.NoColorSpace`.
- **Using wrapS/wrapT ClampToEdgeWrapping on weave texture:** The texture will not tile — the entire cloth shows one stretched period. Always use `RepeatWrapping`.
- **HDRI as background:** Setting `background={true}` on Environment overrides the `<color attach="background" args={['#111111']} />` — the designer sees a photosphere instead of the dark canvas. Always `background={false}`.
- **Updating normal map texture data without needsUpdate:** Three.js caches the texture on GPU; mutations to the `data` array have no visible effect without `texture.needsUpdate = true`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| HDRI loading and scene.environment wiring | Custom RGBELoader + manual pmrem generation | drei `<Environment>` component | Handles PMREM generation, suspension, caching, background/env split automatically |
| Color space management for HDRI | Manual sRGB/ACES conversion | drei handles it via three.js defaults | Wrong texture encoding produces blown-out or flat materials |
| HSL to Color conversion | Custom hex arithmetic | `material.color.set('hsl(h, s%, l%)')` | Three.js Color parses CSS hsl() strings natively |
| Button group with active state | New component | Reuse existing `PresetSelector` pattern from ControlPanel.tsx | Already implements `data-active` pattern; just generalize the type |
| Fabric presets snapping sliders | Complex preset state machine | Same App.tsx preset handler pattern as geometry presets | Sets weave sliders to preset defaults on selection, then lets user adjust freely |

---

## Common Pitfalls

### Pitfall 1: Sheen invisible despite non-zero slider value
**What goes wrong:** Material.sheen is set to 1.0 but cloth surface shows no fabric luster.
**Why it happens:** Three.js `MeshPhysicalMaterial.sheenColor` defaults to `Color(0, 0, 0)` (black). Sheen intensity multiplies against sheenColor — black * anything = black.
**How to avoid:** Always set `sheenColor="#ffffff"` (or compute from cloth color) when sheen > 0.
**Warning signs:** Roughness changes are visible but sheen slider appears to do nothing.

### Pitfall 2: Normal map corrupted by color space
**What goes wrong:** Weave texture shows at low depth levels, then normal direction appears inverted or lighting is incorrect at extreme values.
**Why it happens:** DataTexture colorSpace defaults to `SRGBColorSpace` in some three.js versions, which gamma-decodes the normal vector components, shifting the encoded normals.
**How to avoid:** Explicitly set `texture.colorSpace = THREE.NoColorSpace` immediately after constructing the DataTexture.
**Warning signs:** Weave appears inverted compared to expected direction, or lighting has a directional bias that disappears when weave is disabled.

### Pitfall 3: DataTexture not tiling — stretched single period visible
**What goes wrong:** The weave pattern appears once on the cloth at huge scale rather than tiling.
**Why it happens:** Default `wrapS` / `wrapT` is `ClampToEdgeWrapping`. The UVs outside [0,1] clamp to the texture edge.
**How to avoid:** Set `texture.wrapS = texture.wrapT = THREE.RepeatWrapping` and also set the repeat count on the material's `normalMap.repeat.set(width * scale, height * scale)` or rely on the in-texture tiling built into the generation algorithm.
**Warning signs:** Only one copy of the weave is visible across the entire cloth.

### Pitfall 4: GPU memory leak from DataTexture recreation
**What goes wrong:** VRAM usage climbs as the user drags weave sliders; browser may eventually crash or become sluggish on low-VRAM machines.
**Why it happens:** Each new DataTexture allocates GPU memory. The old texture is not freed until GC runs, and WebGL allocations don't GC as aggressively as JS objects.
**How to avoid:** Call `oldTexture.dispose()` before replacing with a new one. In ClothMesh, use a `useEffect` cleanup:
```tsx
useEffect(() => { return () => { normalMap?.dispose() } }, [normalMap])
```
**Warning signs:** `chrome://gpu` VRAM counter climbs during slider manipulation.

### Pitfall 5: Environment component outside Canvas context
**What goes wrong:** React throws "No renderer found" or similar context error.
**Why it happens:** drei hooks and components require the R3F Canvas context, which is established by the `<Canvas>` wrapper. If `<Environment>` is placed in `App.tsx` outside the Canvas JSX subtree, it cannot access the renderer.
**How to avoid:** Place `<Environment>` inside `<Scene>` (which is inside `<Canvas>`), not in App.tsx.
**Warning signs:** Runtime error mentioning missing R3F context or `useThree` returning undefined.

### Pitfall 6: Scene.test.tsx MeshStandardMaterial assertion fails after upgrade
**What goes wrong:** Existing test `'MeshStandardMaterial has color "#c0c0c0"...'` in Scene.test.tsx fails after replacing `<meshStandardMaterial>` with `<meshPhysicalMaterial>`.
**Why it happens:** The test explicitly asserts the old material type. After the upgrade the material type is `MeshPhysicalMaterial`, not `MeshStandardMaterial`.
**How to avoid:** Update Scene.test.tsx assertions to reflect the new material type, new default color, and new properties (sheen, sheenColor). This is a required test update, not a test gap.
**Warning signs:** CI red on the material type assertion immediately after implementing ClothMesh changes.

### Pitfall 7: window.confirm blocked in test environment
**What goes wrong:** Tests that click the reset button hang or throw because `window.confirm` is not implemented in jsdom.
**Why it happens:** jsdom does not implement dialog functions; `window.confirm` returns `undefined` by default (which is falsy, so reset never fires).
**How to avoid:** In tests that exercise the reset button, mock `window.confirm` before the test:
```ts
vi.spyOn(window, 'confirm').mockReturnValue(true)
```
**Warning signs:** Reset button click fires `onResetAll` never being called in tests.

---

## Code Examples

### Creating and using a DataTexture normal map

```tsx
// Source: https://threejs.org/docs/#api/en/textures/DataTexture
import * as THREE from 'three'

const SIZE = 256
const data = new Uint8Array(SIZE * SIZE * 4)
// ... fill data array with normal vectors encoded as 0-255 RGB ...

const texture = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat)
texture.wrapS = THREE.RepeatWrapping
texture.wrapT = THREE.RepeatWrapping
texture.colorSpace = THREE.NoColorSpace   // CRITICAL: normal maps are not color
texture.needsUpdate = true               // CRITICAL: marks for GPU upload
```

### drei Environment with preset and intensity

```tsx
// Source: https://drei.docs.pmnd.rs/staging/environment
import { Environment } from '@react-three/drei'

<Environment
  preset="studio"         // 'apartment'|'city'|'dawn'|'forest'|'lobby'|'night'|'park'|'studio'|'sunset'|'warehouse'
  background={false}      // env affects scene.environment; does NOT override scene.background
  environmentIntensity={1.5}  // available since three r163; project uses r183
/>
```

### MeshPhysicalMaterial with all Phase 3 properties

```tsx
// Source: https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial
<meshPhysicalMaterial
  color={`hsl(${hue}, ${saturation}%, ${lightness}%)`}
  roughness={roughness}
  metalness={0}
  sheen={sheen}
  sheenColor="#ffffff"         // non-black required for sheen to be visible
  sheenRoughness={0.3}
  normalMap={weaveTex}
  normalScale-x={weaveDepth}
  normalScale-y={weaveDepth}
  side={THREE.DoubleSide}
/>
```

### PresetSelector generalized (reuse existing pattern)

The existing `PresetSelector` in ControlPanel.tsx is hardcoded to `Preset = 'flag' | 'banner' | 'draped'`. Phase 3 needs the same button-group component for HDRI presets and weave presets. Generalize with a type parameter:

```tsx
// Generalized button group — replaces hardcoded PresetSelector
function ButtonGroup<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly T[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-neutral-400">{label}</span>
      <div className="flex gap-2">
        {options.map(opt => (
          <button
            key={opt}
            data-active={value === opt}
            onClick={() => onChange(opt)}
            className="flex-1 py-1 text-xs rounded border border-neutral-600 data-[active=true]:border-white data-[active=true]:text-white text-neutral-400"
          >
            {opt.charAt(0).toUpperCase() + opt.slice(1)}
          </button>
        ))}
      </div>
    </div>
  )
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| MeshStandardMaterial for cloth | MeshPhysicalMaterial (adds sheen, clearcoat) | three.js r130+ | Sheen property required for fabric luster; not in Standard |
| Baked texture assets for fabric patterns | Procedural DataTexture generated at runtime | Three.js DataTexture API has been stable since r100 | Enables URL-serializable parameters with no asset pipeline |
| Manual scene.environment + PMREMGenerator | drei `<Environment>` component | Introduced in drei ~v6 (2021); mature by v8 | Handles PMREM, suspension, preset CDN, background control in one prop |
| scene.environmentIntensity via workarounds | scene.environmentIntensity native property | three.js r163 (2023) | Direct float on scene; drei exposes as `environmentIntensity` prop |
| Separate HDR picker + loader code | Built-in presets in drei Environment | drei v8+ | Polyhaven CDN + preset mapping built into the library |

**Deprecated/outdated:**
- `PMREMGenerator` + manual `RGBELoader` wiring: Still works but unnecessary when using drei `<Environment>`. The manual approach is 20+ lines vs. one JSX element.
- `MeshLambertMaterial` for cloth: No PBR, no environment map reflections, no sheen. Superseded by MeshStandardMaterial and MeshPhysicalMaterial.

---

## Open Questions

1. **Weave texture repeat scaling for variable cloth size**
   - What we know: DataTexture covers [0,1] UV space. Cloth UV space scales with width/height.
   - What's unclear: Should weaveScale be an absolute texel count (so fine weave looks finer on large cloth) or should it be normalized to cloth dimensions (consistent density regardless of cloth size)?
   - Recommendation: Normalize to cloth dimensions — pass `width` and `height` to the hook and set `texture.repeat.set(width * weaveScale * 0.5, height * weaveScale * 0.5)` so the weave cell count stays visually consistent.

2. **HDRI loading latency feedback**
   - What we know: Polyhaven 1k HDR files are ~300KB each. Network latency on first load will be visible.
   - What's unclear: drei's `<Environment>` uses React Suspense internally; without a `<Suspense>` boundary the scene may pause while loading.
   - Recommendation: Wrap `<Scene>` in a `<Suspense fallback={null}>` in App.tsx (or keep the existing Canvas-level fallback) to avoid blocking the render during HDRI fetch.

3. **Normal map texture size vs. quality**
   - What we know: 256×256 is the minimum for smooth silk; coarser patterns (canvas) may be adequate at 128×128.
   - What's unclear: Is 256×256 sufficient for all three presets at full-screen canvas size?
   - Recommendation: Use 256×256 uniformly — it costs 256KB of RAM at 8bpp RGBA, trivial on desktop. No dynamic sizing needed.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.0 + @react-three/test-renderer 9.1.0 + @testing-library/react 16.3.2 |
| Config file | `vitest.config.ts` |
| Quick run command | `npx vitest run` |
| Full suite command | `npx vitest run --reporter=verbose` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| VISU-01 | Color prop changes material.color | unit (test-renderer) | `npx vitest run src/components/ClothMesh.test.tsx` | Wave 0 (update existing) |
| VISU-01 | HSL sliders render and fire onChange | unit (testing-library) | `npx vitest run src/components/ControlPanel.test.tsx` | Wave 0 (update existing) |
| VISU-02 | Roughness prop sets material.roughness | unit (test-renderer) | `npx vitest run src/components/ClothMesh.test.tsx` | Wave 0 (update existing) |
| VISU-03 | Sheen prop sets material.sheen and sheenColor | unit (test-renderer) | `npx vitest run src/components/ClothMesh.test.tsx` | Wave 0 (update existing) |
| VISU-04 | Weave params produce a normalMap on material | unit (test-renderer) | `npx vitest run src/components/ClothMesh.test.tsx` | Wave 0 (update existing) |
| LGHT-02 | Environment preset prop propagates to Scene | unit (test-renderer) | `npx vitest run src/components/Scene.test.tsx` | Wave 0 (update existing) |
| UX-03 | Reset button renders, confirm fires, all setters called | unit (testing-library) | `npx vitest run src/components/ControlPanel.test.tsx` | Wave 0 (update existing) |
| UX-04 | Material and Lighting section headings render | unit (testing-library) | `npx vitest run src/components/ControlPanel.test.tsx` | Wave 0 (update existing) |

### Sampling Rate
- **Per task commit:** `npx vitest run`
- **Per wave merge:** `npx vitest run --reporter=verbose`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps

All three test files exist from Phase 2. They need updates, not creation:

- [ ] `src/components/ClothMesh.test.tsx` — update `DEFAULT_PROPS` to include Phase 3 props; add tests for `MeshPhysicalMaterial` properties (color, roughness, sheen, sheenColor, normalMap)
- [ ] `src/components/Scene.test.tsx` — update material assertion (test currently checks for `MeshStandardMaterial` at line 37; this will fail after the upgrade); add hdriPreset and envIntensity prop tests
- [ ] `src/components/ControlPanel.test.tsx` — update slider count assertion (currently expects 7; Phase 3 adds ~7 more); add Material section heading, Lighting section heading, reset button tests
- [ ] `src/hooks/useWeaveTexture.test.ts` — NEW file; covers `THREE.DataTexture` construction, wrapS/wrapT, colorSpace, needsUpdate, and disposal on param change

---

## Sources

### Primary (HIGH confidence)
- Three.js official docs: MeshPhysicalMaterial — sheen, sheenColor, sheenRoughness, roughness, normalMap properties verified
- Three.js official docs: DataTexture constructor, format constants, wrapS/wrapT, colorSpace, needsUpdate
- drei official docs (https://drei.docs.pmnd.rs/staging/environment) — Environment props including `background`, `backgroundIntensity`, `environmentIntensity`, `files`, `preset`
- drei source (https://github.com/pmndrs/drei/blob/master/src/helpers/environment-assets.ts) — exact preset-to-filename mapping confirmed
- Project package.json — confirmed three 0.183.2, @react-three/drei 10.7.7, vitest 4.1.0

### Secondary (MEDIUM confidence)
- WebSearch: drei `environmentIntensity` requires three >= 0.163 — confirmed via three.js forum post and drei docs cross-reference
- WebSearch: Polyhaven CDN URL format `dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/{slug}_1k.hdr` — confirmed from search results showing live CDN link
- WebSearch: `sheenColor` default is black — confirmed from three.js forum discussion on MeshPhysicalMaterial sheen visibility

### Tertiary (LOW confidence)
- Weave generation algorithm (sinusoidal cross-hatch): Derived from first principles; not validated against a published reference implementation. Verify visually on first run.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries already installed at project; API shapes confirmed from official docs
- Architecture: HIGH — extensions of established Phase 2 patterns; no structural changes
- MeshPhysicalMaterial API: HIGH — official docs confirmed; sheen/sheenColor trap confirmed by community
- DataTexture pitfalls: HIGH — colorSpace and needsUpdate traps confirmed from official docs and community
- HDRI via drei Environment: HIGH — official docs confirmed; preset mapping confirmed from source
- Weave normal map algorithm: MEDIUM — approach is standard; exact weave aesthetic needs visual validation
- HDRI CDN availability: MEDIUM — CDN exists and is actively used; availability at runtime depends on Polyhaven uptime

**Research date:** 2026-03-21
**Valid until:** 2026-04-21 (stable APIs; Polyhaven CDN URLs unlikely to change)
