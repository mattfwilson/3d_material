# Architecture Research

**Domain:** Browser-based 3D cloth material editor — fabric realism milestone (v1.1)
**Researched:** 2026-03-22
**Confidence:** HIGH (existing codebase read directly; all libraries verified via official sources)

---

## Context: What Already Exists

The existing architecture is well-understood from source inspection. These facts drive all integration decisions.

| Component | Current State | Integration Touch Points |
|-----------|--------------|--------------------------|
| `App.tsx` | Owns all state as 19 flat `useState` calls; writes URL on every change (400ms debounce) | Add fabricType + 3 physics params as new state; extend URL codec |
| `ClothMesh.tsx` | CPU loop in `useFrame`; wind formula: `Math.sin(sample * frequency + t) * amplitude` | The sine formula line is the surgical replacement point for noise-based turbulence |
| `useWeaveTexture.ts` | Returns `DataTexture` via `useMemo`; sine warp+weft normal map | Extended with per-fabric cases; velvet needs noise-based normal generation |
| `urlCodec.ts` | Binary float32 base64url; version byte at offset 0; currently v1, 19 floats | Increment version byte to v2; append 4 new float slots |
| `Scene.tsx` | Wires geometryRef + material to ClothMesh; sets up HDRI environment | Receives new props; passes fabricType + physics params through |
| `ControlPanel.tsx` | Flat slider list, one section per domain | Add fabric preset picker section + 3 physics sliders |

---

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                      App.tsx  (State Owner)                          │
│  useState x23: physics, geometry, visual, fabricType, fabricPhysics  │
│  URL codec read/write (debounced 400ms)                              │
└────────────┬──────────────────────────────┬─────────────────────────┘
             │ props                         │ props
             ▼                              ▼
┌──────────────────────┐     ┌───────────────────────────────────────┐
│  ControlPanel.tsx    │     │           Canvas (R3F)                 │
│  All sliders         │     │  ┌─────────────────────────────────┐  │
│                      │     │  │         Scene.tsx                │  │
│  NEW: FabricPreset   │     │  │  HDRI, Camera, ClothMesh         │  │
│       picker         │     │  └──────────┬──────────────────────┘  │
│  NEW: Stiffness /    │     │             │                          │
│       Weight /       │     │  ┌──────────▼──────────────────────┐  │
│       Damping sliders│     │  │       ClothMesh.tsx              │  │
└──────────────────────┘     │  │                                  │  │
                             │  │  MODIFIED: noise wind formula    │  │
                             │  │  NEW: stiffness/weight/damping   │  │
                             │  │  NEW: conditional material       │  │
                             │  └──────────┬──────────────────────┘  │
                             │             │                          │
                             │  ┌──────────▼──────────────────────┐  │
                             │  │  useWeaveTexture.ts (extended)   │  │
                             │  │  Silk/Denim/Canvas/Velvet cases  │  │
                             │  └─────────────────────────────────┘  │
                             └───────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                  New Pure Modules (no React)                          │
│  src/physics/windNoise.ts    — simplex-noise 3D sampler               │
│  src/presets/fabricPresets.ts — typed preset definitions              │
└─────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | New vs Modified |
|-----------|---------------|-----------------|
| `App.tsx` | State owner; URL encode/decode; preset handlers | MODIFIED — add fabricType + 3 physics params |
| `ControlPanel.tsx` | All user controls; fabric preset picker | MODIFIED — new fabric section |
| `Scene.tsx` | R3F scene graph; props pass-through | MODIFIED — new props forwarded |
| `ClothMesh.tsx` | CPU vertex loop; material assignment | MODIFIED — wind formula + physics + material switch |
| `useWeaveTexture.ts` | Per-fabric normal map DataTexture | MODIFIED — add velvet + refine silk case |
| `windNoise.ts` | Noise sampler returning turbulent force scalar | NEW |
| `fabricPresets.ts` | Typed definitions: physics + shader params per fabric | NEW |
| `urlCodec.ts` | Binary encode/decode of all serializable params | MODIFIED — v2 format |

---

## Recommended Project Structure

```
src/
├── components/
│   ├── ClothMesh.tsx        # MODIFIED
│   ├── ControlPanel.tsx     # MODIFIED
│   └── Scene.tsx            # MODIFIED
├── hooks/
│   └── useWeaveTexture.ts   # MODIFIED — add velvet case
├── physics/
│   └── windNoise.ts         # NEW — simplex-noise 3D sampler, pure function
├── presets/
│   └── fabricPresets.ts     # NEW — FabricType + FABRIC_PRESETS constant
├── utils/
│   └── urlCodec.ts          # MODIFIED — v2 codec
└── App.tsx                  # MODIFIED
```

### Structure Rationale

- **physics/**: Isolates noise math from React; pure functions are easy to unit test in isolation from the render loop
- **presets/**: Single source of truth for all per-fabric defaults; both App.tsx (handler) and ControlPanel.tsx (UI display) import from here — no duplication
- **hooks/**: Keeps texture generation out of ClothMesh; `useMemo` re-runs only when fabricType or texture params change

---

## Architectural Patterns

### Pattern 1: Surgical Replacement of the Wind Formula

**What:** The existing sine wave in `ClothMesh.tsx` occupies one line. Replace it with a noise-sampled value while keeping everything else (left-edge pinning, crease, normal recompute) unchanged.

**When to use:** There is exactly one formula call to swap; no restructuring of the loop is needed.

**Trade-offs:** Simplest possible change. Simplex-noise adds ~2KB to the bundle (negligible) and slightly more CPU cost per vertex per frame. At 961 vertices (31x31 grid) and simplex-noise.js rated at ~72M calls/second, total cost is under 0.1ms per frame — well within budget.

**Implementation shape:**

```typescript
// src/physics/windNoise.ts — pure module, no React
import { createNoise3D } from 'simplex-noise'

// Create once at module load; deterministic per session
const noise3D = createNoise3D()

export function turbulentWind(
  x: number,
  y: number,
  time: number,
  spatialScale: number,   // repurposes "frequency" slider: controls gust size
  timeScale: number,      // repurposes "flutterSpeed" slider: controls gust rate
): number {
  // Two-octave layering: base gust + high-frequency flutter
  const base   = noise3D(x * spatialScale, y * spatialScale, time * timeScale)
  const detail = noise3D(x * spatialScale * 2.7, y * spatialScale * 2.7, time * timeScale * 1.8) * 0.4
  return base + detail
}
```

In `ClothMesh.tsx`, replace:
```typescript
const wave = Math.sin(sample * frequency + t) * amplitude
```
with:
```typescript
const wave = turbulentWind(rx, ry, t, frequency, flutterSpeed) * amplitude
```

The `frequency` param is repurposed as spatial scale; `flutterSpeed` as time scale. Existing slider ranges and URL encoding are unchanged. No new state required.

### Pattern 2: Typed Fabric Preset Object

**What:** A single constant object per fabric type containing all physics and shader defaults. When a preset is selected, App.tsx dispatches all values simultaneously — same pattern as existing `handleWeavePresetChange`.

**When to use:** Multiple sliders need to change atomically when the user picks a fabric type.

**Trade-offs:** Keeps the flat state model intact (no refactoring needed). The preset object is the only coupling point between UI and values. Adding a new fabric type means adding one entry to the constant.

**Implementation shape:**

```typescript
// src/presets/fabricPresets.ts
export type FabricType = 'silk' | 'denim' | 'canvas' | 'velvet'

export interface FabricPreset {
  // Physics — map to wave-model amplitude/gravity/rolloff knobs in ClothMesh
  stiffness: number    // 0.0–1.0: wave amplitude falloff from pinned edge
  weight: number       // 0.0–1.0: gravity Z-sag on free vertices
  damping: number      // 0.0–1.0: per-vertex amplitude roll-off toward free edge
  // Material
  roughness: number
  sheen: number
  sheenRoughness: number
  // Texture generation (passed to useWeaveTexture)
  weaveScale: number
  weaveDepth: number
  weaveAngle: number
}

export const FABRIC_PRESETS: Record<FabricType, FabricPreset> = {
  silk:   { stiffness: 0.3, weight: 0.2, damping: 0.95, roughness: 0.1, sheen: 0.9, sheenRoughness: 0.1, weaveScale: 2,  weaveDepth: 0.08, weaveAngle: 45 },
  denim:  { stiffness: 0.8, weight: 0.7, damping: 0.88, roughness: 0.8, sheen: 0.0, sheenRoughness: 0.5, weaveScale: 8,  weaveDepth: 0.45, weaveAngle: 30 },
  canvas: { stiffness: 0.9, weight: 0.8, damping: 0.85, roughness: 0.9, sheen: 0.0, sheenRoughness: 0.8, weaveScale: 12, weaveDepth: 0.70, weaveAngle: 0  },
  velvet: { stiffness: 0.5, weight: 0.6, damping: 0.91, roughness: 0.3, sheen: 0.8, sheenRoughness: 0.5, weaveScale: 4,  weaveDepth: 0.20, weaveAngle: 0  },
}
```

`velvet` is a new type. The existing `weavePreset` enum (`silk | denim | canvas`) is superseded by `fabricType` (`FabricType`). Both are stored in the URL codec during transition for backwards compatibility.

### Pattern 3: Physics Props Mapped to Wave-Model Knobs (No Constraint Rewrite)

**What:** The CPU loop in `ClothMesh.tsx` is a procedural wave displacement model, not a true particle sim. "Stiffness", "weight", and "damping" are mapped to wave-model behaviors that produce per-fabric differences without adding constraint solvers.

**When to use:** When the physics model is wave-based and a full Verlet constraint rewrite is out of scope.

**Trade-offs:** Not physically rigorous stiffness — but produces visually believable per-fabric differences. Silk flows differently from canvas without a simulation rewrite. The values are art-directed, not derived from material science.

**Mapping:**

```
stiffness  → wave amplitude scales linearly from pinned edge to free edge
             high stiffness = smaller amplitude near pinned edge (stiff cloth)
             low stiffness  = wave travels freely from edge to edge

weight     → constant Z-offset applied to free (non-pinned) vertices
             creates a gravity sag; heavier fabrics droop more

damping    → amplitude multiplier that increases from pinned to free edge
             high damping = free edge vibrates less (heavy/stiff)
             low damping  = free edge flutters more (light/silky)
```

In `ClothMesh.tsx`, the existing loop gains three additional per-vertex terms using `rx` (X position) to compute edge distance for gradient application.

### Pattern 4: Per-Fabric Shader Realism via MeshPhysicalMaterial + Texture Variation

**What:** Velvet and silk visual character can be achieved with `MeshPhysicalMaterial` properties (`sheen`, `sheenRoughness`, `roughness`) combined with fabric-specific normal maps — without custom GLSL for MVP. A custom GLSL path (via `three-custom-shader-material`) is available as a progressive enhancement for velvet nap direction response if the preset defaults feel insufficient.

**When to use:** Start with `MeshPhysicalMaterial` properties for all four types. Add CSM GLSL only if velvet or silk need effects that PBR properties alone cannot produce (e.g., view-angle-dependent nap brightening).

**Trade-offs:** MeshPhysicalMaterial path is zero new dependencies and no GLSL debugging. CSM adds ~12KB and GLSL iteration risk. Validate the MeshPhysicalMaterial approach first; CSM is a conditional upgrade.

**Velvet normal map via `useWeaveTexture.ts`:** Replace sine weave with noise-based fiber perturbation:

```typescript
// In useWeaveTexture.ts, add velvet case in useMemo:
// Instead of warp/weft sine, sample 2D simplex noise for randomized fiber direction
// This creates a soft, directionally-ambiguous nap effect in the normal map
const fiber = simpleNoise(u * scale, v * scale) // replace with simplex or Math.random()-seeded noise
```

**Conditional CSM upgrade for velvet (if needed):**

```typescript
// Fragment — velvet nap via Charlie-based sheen brightening at grazing angles
// (Only add if MeshPhysicalMaterial.sheen alone is visually insufficient)
float nap = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0);
csm_DiffuseColor.rgb = mix(csm_DiffuseColor.rgb, csm_DiffuseColor.rgb * 1.6, nap * uNapStrength);
```

---

## Data Flow

### New Feature: Turbulent Wind

```
User adjusts "Wind Strength" or "Flutter Speed" slider (existing sliders)
    ↓
App.tsx setState (amplitude, flutterSpeed — existing params, no new state)
    ↓
ClothMesh.tsx receives updated props
    ↓
useFrame loop: turbulentWind(rx, ry, t, frequency, flutterSpeed) * amplitude
    ↓
pos.setZ(i, noiseValue)  →  pos.needsUpdate = true
    ↓
GPU receives updated vertex buffer → rendered frame
```

No new state fields. It is a pure formula swap within the existing loop.

### New Feature: Fabric Preset Selection

```
User clicks fabric preset button (Silk / Denim / Canvas / Velvet)
    ↓
ControlPanel calls onFabricTypeChange(type)
    ↓
App.tsx handleFabricTypeChange:
  setFabricType(type)
  setStiffness(FABRIC_PRESETS[type].stiffness)
  setWeight(FABRIC_PRESETS[type].weight)
  setDamping(FABRIC_PRESETS[type].damping)
  setRoughness(FABRIC_PRESETS[type].roughness)
  setSheen(FABRIC_PRESETS[type].sheen)
  setSheenRoughness(FABRIC_PRESETS[type].sheenRoughness)
  setWeaveScale(FABRIC_PRESETS[type].weaveScale)   // already exists
  setWeaveDepth(FABRIC_PRESETS[type].weaveDepth)   // already exists
  setWeaveAngle(FABRIC_PRESETS[type].weaveAngle)   // already exists
    ↓
Debounced URL write fires 400ms later (existing mechanism)
    ↓
Scene → ClothMesh receives updated physics + material props
    ↓
useWeaveTexture re-runs useMemo (fabricType changed) → new DataTexture uploaded to GPU
```

New state values: `fabricType` (FabricType enum), `stiffness`, `weight`, `damping`. The existing `weavePreset` state field is superseded by `fabricType`; they encode the same user intent. Consolidate to one field in the v2 URL codec, keeping `weavePreset` as a legacy decode fallback.

### New Feature: Per-Fabric Shading (MeshPhysicalMaterial path)

```
App.tsx passes fabricType + roughness + sheen + sheenRoughness → Scene → ClothMesh
    ↓
useWeaveTexture(fabricType, weaveScale, weaveDepth, weaveAngle) returns DataTexture
    ↓
ClothMesh renders <meshPhysicalMaterial> with per-fabric roughness/sheen values
    ↓
GPU executes MeshPhysicalMaterial BRDF with fabric-specific inputs
    ↓
Rendered frame with fabric-specific visual character
```

### URL Codec: v2 Extension

```
Current v1: 1 version byte + 19 float32s = 77 bytes (~103 base64url chars)
New v2:     1 version byte + 23 float32s = 93 bytes (~124 base64url chars)

New float slots (appended at end, never reorder existing slots):
  [19] fabricType index (silk=0, denim=1, canvas=2, velvet=3)
  [20] stiffness (0.0–1.0)
  [21] weight (0.0–1.0)
  [22] damping (0.0–1.0)

Backwards compatibility:
  v1 URLs decode fine — floats[19-22] will be undefined
  App.tsx hydrates with fabricType = 'canvas' and preset defaults
  Existing weavePreset (float[13]) remains readable in v1/v2 decode
  Version byte at offset 0 increments from 1 → 2
```

---

## Integration Points

### New vs Modified: Explicit Summary

| File | Change Type | What Changes |
|------|------------|--------------|
| `src/physics/windNoise.ts` | NEW | simplex-noise 3D sampler, two-octave turbulence, pure function |
| `src/presets/fabricPresets.ts` | NEW | FabricType union type + FABRIC_PRESETS constant |
| `src/components/ClothMesh.tsx` | MODIFIED | Wind formula swap; stiffness/weight/damping terms in loop; fabricType prop |
| `src/components/ControlPanel.tsx` | MODIFIED | Fabric preset picker buttons; 3 new physics sliders |
| `src/components/Scene.tsx` | MODIFIED | Props pass-through for fabricType + 3 physics params |
| `src/App.tsx` | MODIFIED | 4 new useState; handleFabricTypeChange; URL encode dependencies array |
| `src/utils/urlCodec.ts` | MODIFIED | v2 format (append 4 floats); backwards-compat v1 decode |
| `src/hooks/useWeaveTexture.ts` | MODIFIED | fabricType param added; velvet noise-based normal map case |

### Internal Module Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| `App.tsx` ↔ `ControlPanel.tsx` | Props + callbacks (existing pattern) | Add 4 new prop pairs |
| `App.tsx` ↔ `Scene.tsx` | Props (existing pattern) | Add fabricType + 3 physics props |
| `Scene.tsx` ↔ `ClothMesh.tsx` | Props (existing pattern) | Pass through new props |
| `ClothMesh.tsx` ↔ `windNoise.ts` | Direct import, pure function call | No React coupling; testable in isolation |
| `App.tsx` ↔ `fabricPresets.ts` | Direct import, constant lookup | Preset handler uses FABRIC_PRESETS |
| `ControlPanel.tsx` ↔ `fabricPresets.ts` | Direct import for FabricType keys | UI renders buttons from Object.keys(FABRIC_PRESETS) |
| `ClothMesh.tsx` ↔ `useWeaveTexture.ts` | Hook call (existing pattern) | Now receives fabricType as additional arg |

---

## Build Order

Dependencies drive this order. Each step is independently testable before moving to the next.

### Step 1: Wind Turbulence (no new state, isolated change)

1. Install `simplex-noise` package
2. Create `src/physics/windNoise.ts` with `turbulentWind()` function
3. Write unit tests for `turbulentWind` (deterministic with a seeded noise instance)
4. Modify `ClothMesh.tsx`: import and call `turbulentWind`, remove sine formula
5. Visual validation: cloth moves naturally without visible sine-wave periodicity

**Why first:** Zero new state. Zero URL changes. Zero UI changes. If it breaks, the blast radius is one formula line. Delivers immediate visual win — turbulent motion is the headline feature.

### Step 2: Fabric Preset Data + Physics State

1. Create `src/presets/fabricPresets.ts` with `FabricType`, `FabricPreset`, `FABRIC_PRESETS`
2. Add `fabricType`, `stiffness`, `weight`, `damping` to `App.tsx` state
3. Add `handleFabricTypeChange` handler in `App.tsx` (same pattern as existing `handleWeavePresetChange`)
4. Integrate `stiffness`, `weight`, `damping` into `ClothMesh.tsx` loop
5. Wire props through `Scene.tsx`
6. Add fabric preset picker + 3 sliders to `ControlPanel.tsx`

**Why second:** Physics params must exist in state before URL codec can encode them. UI can be minimal at this stage — buttons exist, visual distinction between fabrics is rough until step 3.

### Step 3: Per-Fabric Shader + Texture Realism

1. Extend `useWeaveTexture.ts` with `fabricType` parameter; add velvet case (noise-based normal map)
2. Wire `fabricType` into `ClothMesh.tsx` so it passes to the hook
3. Tune `FABRIC_PRESETS` roughness/sheen/sheenRoughness values through visual review
4. If velvet nap or silk shimmer are visually insufficient with MeshPhysicalMaterial alone:
   - Install `three-custom-shader-material`
   - Create optional CSM wrapper in ClothMesh for silk/velvet only

**Why third:** Depends on `fabricType` state from step 2. CSM path is the highest-risk change (new library, GLSL debugging); placing it last means steps 1-2 are validated before adding that complexity.

### Step 4: URL Codec v2 + Backwards Compatibility

1. Extend `urlCodec.ts` to v2 (append 4 floats, increment version byte)
2. Update `encode()` to write new floats at positions 19-22
3. Update `decode()` to read new floats with graceful fallback for v1 URLs
4. Update `App.tsx` URL hydration to set new state from decoded values
5. Update the debounce effect dependency array to include new state vars
6. Test: load an existing v1 URL — should decode cleanly with canvas defaults for new params

**Why last:** Codec changes affect all shared URLs. Do this after all new params are stable in state. Backwards compat means no existing links break.

---

## Anti-Patterns

### Anti-Pattern 1: Introducing a Global State Store for New Params

**What people do:** Add Zustand/Jotai/Context because "there are a lot of params now."

**Why it's wrong:** Flat `useState` in `App.tsx` works cleanly for 23 params (up from 19). A store adds indirection and makes the URL codec sync harder. The debounced effect works as-is with the flat model.

**Do this instead:** Continue flat `useState` in `App.tsx`. If the list becomes truly unmanageable, use `useReducer` with a single typed state object — but that is a refactor milestone, not this one.

### Anti-Pattern 2: Using CSM for All Four Fabric Types

**What people do:** Standardize on `three-custom-shader-material` for all materials for consistency.

**Why it's wrong:** Denim and canvas need only a different normal map texture, which plain `meshPhysicalMaterial` handles perfectly. Adding CSM overhead (shader compilation, uniform tracking, extra dep) for no visual gain wastes build complexity and debugging time.

**Do this instead:** Use plain `meshPhysicalMaterial` JSX for denim and canvas. Upgrade to CSM only for silk/velvet if MeshPhysicalMaterial properties are provably insufficient.

### Anti-Pattern 3: Full Verlet Constraint Rewrite for "Stiffness" and "Damping"

**What people do:** Interpret `stiffness` as requiring proper inter-particle spring constraints with multiple solver iterations per frame.

**Why it's wrong:** The existing wave-displacement model is procedural animation, not a particle sim. Adding real constraints requires position/velocity buffers, a constraint graph, and multi-iteration solvers at 60fps on ~960 vertices. This is a complete rewrite with new instability failure modes.

**Do this instead:** Map stiffness/weight/damping to wave model parameters (amplitude gradient from pinned edge, gravity sag, edge roll-off). Users get visually distinct fabric behavior per type without the simulation complexity or rewrite risk.

### Anti-Pattern 4: Reordering URL Codec Float Slots

**What people do:** Clean up the float layout when extending the codec — swapping positions for "logical" ordering.

**Why it's wrong:** Users have existing shared URLs (v1 format). Changing float positions makes all old links decode garbage values into wrong parameters.

**Do this instead:** Only append new floats at positions 19+. Never reorder existing slots. The version byte handles forward evolution. Old URLs decode with `floats[19-22]` returning undefined; App.tsx uses fabric defaults as fallback.

---

## Scaling Considerations

This is a single-user browser tool with no backend. "Scale" means frame rate and bundle size.

| Concern | Current (31x31 = 961 vertices) | If geometry grows to 64x64 (4096 vertices) |
|---------|-------------------------------|---------------------------------------------|
| Wind noise CPU cost | ~0.1ms/frame — negligible | ~0.4ms/frame — still fine; profile before optimizing |
| useWeaveTexture | 256x256 DataTexture, generated once per change | Same — texture size is independent of mesh resolution |
| URL length | ~124 base64url chars (v2) | Same — URL is param count, not geometry count |
| Bundle size impact | +2KB (simplex-noise) | Same |
| CSM if added | +12KB, one extra shader compile per material type | Same |

If noise CPU cost ever becomes a concern, move `turbulentWind` output to a GPU uniform array (pre-computed on CPU, uploaded as a 1D texture) — but this is premature for current mesh sizes.

---

## Sources

- simplex-noise.js v4.0.3 API — https://github.com/jwagner/simplex-noise.js (HIGH confidence — official source, verified)
- THREE-CustomShaderMaterial csm_ variables — https://github.com/FarazzShaikh/THREE-CustomShaderMaterial (HIGH confidence — official source, verified)
- Charlie distribution for cloth shading — https://knarkowicz.wordpress.com/2018/01/04/cloth-shading/ (MEDIUM confidence — well-cited graphics blog)
- Three.js + Cannon.js cloth wind pattern using noise3D(row, col, time) — https://tympanus.net/codrops/2020/02/11/how-to-create-a-physics-based-3d-cloth-with-cannon-js-and-three-js/ (MEDIUM confidence)
- KHR_materials_sheen (sheen parameter spec) — https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_sheen/README.md (HIGH confidence — Khronos official)
- Existing codebase — App.tsx, ClothMesh.tsx, urlCodec.ts, useWeaveTexture.ts read directly (HIGH confidence)

---

*Architecture research for: 3D cloth material editor — fabric realism milestone (v1.1)*
*Researched: 2026-03-22*
