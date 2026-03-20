# Phase 1: Renderer Foundation - Research

**Researched:** 2026-03-20
**Domain:** React Three Fiber / Three.js / Vite / TypeScript — WebGL canvas with orbit controls
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **Framework:** React + Vite + React Three Fiber (R3F)
- **Language:** Strict TypeScript (strictNullChecks, no implicit any)
- **Styling:** Tailwind CSS for UI chrome and any overlay elements
- **Deploy target:** Vite dev server locally; static deploy (Vercel/Netlify/GitHub Pages) — no backend
- **Canvas:** Full-viewport R3F Canvas — fills the entire browser window
- **Panel:** Canvas only for Phase 1; control panel overlay comes in Phase 3 (no placeholder needed)
- **Background:** Dark / near-black (e.g. `#111111` or `#0a0a0a`)
- **Geometry:** `PlaneGeometry` with 30×30 vertex segments
- **Material:** `MeshStandardMaterial` — `color: #c0c0c0`, `roughness: 0.6`, `metalness: 0.0`
- **Lighting:** `AmbientLight(0xffffff, 0.4)` + `DirectionalLight(0xffffff, 1.0)` at `(5, 10, 5)`
- **Both sides visible:** `side: THREE.DoubleSide`
- **Renderer:** `dpr={[1,2]}` (HiDPI, capped at 2x)
- **Color space:** `outputColorSpace = THREE.SRGBColorSpace`
- **Tone mapping:** `toneMapping = THREE.ACESFilmicToneMapping`
- **Camera position:** `(0, 1, 4)`, lookAt origin
- **Orbit rotation:** Unconstrained full sphere
- **Orbit zoom:** `minDistance: 1`, `maxDistance: 10`
- **Orbit damping:** `enableDamping: true`

### Claude's Discretion
- Exact damping factor value
- Camera FOV
- Whether to show any loading state before the canvas mounts
- File/component naming conventions within the React app

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| PREV-01 | User sees a real-time animated cloth/flag mesh in a 3D WebGL canvas at 60fps | R3F Canvas with `frameloop="always"` (default) delivers continuous 60fps rendering via requestAnimationFrame; HiDPI handled by `dpr={[1,2]}` |
| PREV-02 | User can rotate and zoom the camera with mouse/trackpad (orbit controls) | Drei `<OrbitControls>` wraps Three.js OrbitControls, auto-handles update loop, supports `enableDamping`, `minDistance`, `maxDistance` |
</phase_requirements>

---

## Summary

Phase 1 sets up a greenfield Vite + React + TypeScript project with React Three Fiber as the rendering layer. The entire stack is well-documented, actively maintained, and has a clear happy path. R3F v9 targets React 19 (confirmed current); Three.js 0.183 is the current stable release; Drei 10.x is the companion library for orbit controls and helpers.

Two important discoveries reduce implementation work: (1) R3F's `<Canvas>` already defaults to `THREE.SRGBColorSpace` and `THREE.ACESFilmicToneMapping` — the locked renderer settings are the defaults, not overrides. (2) Drei's `<OrbitControls>` manages its own `update()` call inside the R3F render loop — no manual `useFrame` wiring is needed for damping to work.

The main integration concern is future-proofing the `Cloth` component for Phase 2. The geometry ref must be accessible to a parent or sibling that will mutate vertex positions each frame. The React 19 pattern (pass `ref` as a prop without `forwardRef`) is the cleanest approach.

**Primary recommendation:** Scaffold with `npm create vite@latest -- --template react-ts`, install `three @react-three/fiber @react-three/drei`, configure Tailwind v4 via `@tailwindcss/vite` plugin, and build two components: `App.tsx` (full-viewport Canvas shell) and `ClothMesh.tsx` (geometry + material + lights, geometry ref exposed via prop).

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| three | 0.183.2 | 3D engine — geometry, materials, renderer, math | De facto standard WebGL 3D library |
| @react-three/fiber | 9.5.0 | React renderer for Three.js scenes | Official React wrapper; eliminates imperative Three.js boilerplate |
| @react-three/drei | 10.7.7 | Helper components (OrbitControls, etc.) | Curated R3F ecosystem helpers; avoids hand-rolling controls |
| react | 19.2.4 | UI framework | Peer dependency for R3F v9 |
| react-dom | 19.2.4 | DOM renderer | Standard React DOM target |
| vite | 8.0.1 | Build tool + dev server | Fastest TS/React scaffold; zero-config HMR |
| typescript | 5.x | Static typing | Project requirement |
| tailwindcss | 4.2.2 | Utility CSS | Project requirement for UI chrome |
| @tailwindcss/vite | 4.2.2 | Tailwind v4 Vite plugin | Replaces PostCSS setup in Tailwind v4 |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @types/three | 0.183.1 | TypeScript definitions for Three.js | Always — provides Mesh, BufferGeometry, MeshStandardMaterial types |
| @react-three/test-renderer | 9.1.0 | Test R3F scenes without WebGL | Unit tests for component structure and prop behavior |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| @react-three/drei OrbitControls | Raw THREE.OrbitControls + useFrame | Drei auto-manages update(); raw requires manual loop wiring |
| Tailwind v4 `@tailwindcss/vite` | Tailwind v3 + PostCSS | v4 Vite plugin is simpler (no postcss.config.js needed) |
| R3F `dpr={[1,2]}` | Manual `renderer.setPixelRatio(...)` | R3F prop is declarative and idiomatic |

**Installation:**
```bash
npm create vite@latest 3d-material -- --template react-ts
cd 3d-material
npm install three @react-three/fiber @react-three/drei
npm install tailwindcss @tailwindcss/vite
npm install --save-dev @types/three @react-three/test-renderer
```

**Version verification (confirmed 2026-03-20):**
- `three`: 0.183.2
- `@react-three/fiber`: 9.5.0
- `@react-three/drei`: 10.7.7
- `tailwindcss`: 4.2.2
- `@tailwindcss/vite`: 4.2.2
- `@types/three`: 0.183.1
- `@react-three/test-renderer`: 9.1.0

---

## Architecture Patterns

### Recommended Project Structure
```
src/
├── components/
│   ├── ClothMesh.tsx      # PlaneGeometry + MeshStandardMaterial + lights; exposes geometry ref
│   └── Scene.tsx          # R3F scene contents (ClothMesh + OrbitControls)
├── App.tsx                # Full-viewport Canvas shell, background color, camera config
├── main.tsx               # React root mount
└── index.css              # @import "tailwindcss"; base resets (html/body 100%, overflow hidden)
```

### Pattern 1: Canvas Shell with Locked Renderer Settings

**What:** `App.tsx` owns the `<Canvas>` and sets `dpr`, `camera`, and `gl` overrides. Background applied via `style` prop or a `<color>` element inside the canvas.
**When to use:** Always — Canvas is the single root for all 3D content.

```typescript
// Source: https://r3f.docs.pmnd.rs/api/canvas
import { Canvas } from '@react-three/fiber'
import { Scene } from './components/Scene'

export default function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#111111' }}>
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 1, 4], fov: 50 }}
        // NOTE: outputColorSpace=SRGBColorSpace and toneMapping=ACESFilmicToneMapping
        // are R3F Canvas DEFAULTS — no gl prop needed unless overriding
      >
        <color attach="background" args={['#111111']} />
        <Scene />
      </Canvas>
    </div>
  )
}
```

**Key finding:** R3F Canvas default `gl` config already includes:
- `antialias: true`
- `alpha: true`
- `powerPreference: "high-performance"`
- `outputColorSpace: THREE.SRGBColorSpace`
- `toneMapping: THREE.ACESFilmicToneMapping`

These do NOT need to be set explicitly — they are the defaults as of R3F v9.

### Pattern 2: Cloth Mesh Component with Exposed Geometry Ref

**What:** `ClothMesh.tsx` holds the mesh, geometry, and material. It exposes `geometryRef` via a prop so Phase 2 can mutate vertex positions without restructuring the component.
**When to use:** When a child component owns geometry that a parent/sibling will mutate.

```typescript
// Source: https://r3f.docs.pmnd.rs/api/typescript
import { useRef } from 'react'
import { BufferGeometry, MeshStandardMaterial } from 'three'
import * as THREE from 'three'
import { ThreeElements } from '@react-three/fiber'

interface ClothMeshProps {
  geometryRef?: React.Ref<BufferGeometry>
}

export function ClothMesh({ geometryRef }: ClothMeshProps) {
  return (
    <mesh>
      <planeGeometry
        ref={geometryRef}
        args={[3, 2, 30, 30]}  // width, height, widthSegments, heightSegments
      />
      <meshStandardMaterial
        color="#c0c0c0"
        roughness={0.6}
        metalness={0}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}
```

**React 19 note:** `ref` can be passed as a plain prop (no `forwardRef` required). This is the current pattern for React 19 + R3F v9.

### Pattern 3: OrbitControls with Damping

**What:** Drei's `<OrbitControls>` component — damping works without manual `update()` calls because Drei wires itself into the R3F frame loop automatically.
**When to use:** Always for this project.

```typescript
// Source: https://drei.docs.pmnd.rs/controls/introduction
import { OrbitControls } from '@react-three/drei'

function Scene() {
  return (
    <>
      <OrbitControls
        enableDamping          // true by default in Drei
        dampingFactor={0.05}   // Three.js default; tune per discretion
        minDistance={1}
        maxDistance={10}
        makeDefault            // registers with R3F store for useThree access
      />
      {/* ... mesh, lights */}
    </>
  )
}
```

**Critical detail:** Three.js raw `OrbitControls` requires `controls.update()` called manually every frame when damping is on. Drei's wrapper eliminates this — it runs as the first effect before all other `useFrame` callbacks.

### Pattern 4: Tailwind v4 Setup

**What:** Tailwind v4 uses a Vite plugin instead of PostCSS. No `tailwind.config.js` needed for basic usage.
**When to use:** Greenfield project — this is the current Tailwind v4 setup.

```typescript
// vite.config.ts — Source: https://tailwindcss.com/docs
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

```css
/* src/index.css */
@import "tailwindcss";

html, body, #root {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
}
```

### Pattern 5: Full-Viewport Canvas Sizing

**What:** R3F Canvas fills its parent container via CSS. No resize listener needed — R3F uses a ResizeObserver internally.
**When to use:** Always when the canvas should fill the window.

```css
/* Make the parent div fill the viewport */
div { width: 100vw; height: 100vh; }
/* R3F Canvas fills the div automatically */
```

The camera aspect ratio is also updated automatically by R3F when the container resizes. No `useEffect` with `camera.aspect` manual update is needed.

### Anti-Patterns to Avoid

- **Setting `outputColorSpace` and `toneMapping` as `gl` overrides:** They are already the R3F defaults — setting them explicitly is redundant and clutters code.
- **Manual `controls.update()` in `useFrame`:** Drei OrbitControls handles this internally. Manual calls cause double-updates.
- **Using `forwardRef` for geometry refs in React 19:** React 19 supports `ref` as a plain prop. `forwardRef` is deprecated.
- **Setting `window.devicePixelRatio` manually:** Use `dpr={[1,2]}` on `<Canvas>` — the array syntax clamps between min and max automatically.
- **Deeply nested local state for material/geometry:** Phase 3 and 4 need access to material properties and geometry. Keep refs and state at the `Scene` or `App` level.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Orbit camera controls | Custom mouse event handler + camera mutation | `<OrbitControls>` from `@react-three/drei` | Handles touch, pointer lock, damping inertia, zoom limits, and frame loop integration |
| HiDPI pixel ratio | `window.devicePixelRatio` listener | `dpr={[1,2]}` Canvas prop | R3F manages DPR and re-applies on device change |
| Canvas resize | `ResizeObserver` + `renderer.setSize()` | R3F Canvas built-in | R3F wraps canvas in ResizeObserver automatically |
| Camera aspect update on resize | `useEffect` watching viewport | R3F Canvas built-in | R3F updates camera aspect when container resizes |
| Color management setup | Manually set `THREE.ColorManagement.enabled` | R3F default | R3F enables it automatically since Three.js r139+ |

**Key insight:** R3F eliminates most of the boilerplate that raw Three.js requires. The "Three.js Journey" resize/HiDPI patterns are unnecessary in R3F — do not port them.

---

## Common Pitfalls

### Pitfall 1: R3F v8 vs v9 Peer Dependency Mismatch
**What goes wrong:** Installing `@react-three/fiber@8` with `react@19` causes runtime errors or subtle bugs.
**Why it happens:** R3F v8 targets React 18; R3F v9 targets React 19. The peer dependency check may not fail loudly.
**How to avoid:** Verify: `@react-three/fiber@9.x` with `react@19.x`. Check `npm ls react` after install.
**Warning signs:** Console warnings about React version mismatch; `createRoot` errors.

### Pitfall 2: OrbitControls Damping Requires Update() — But Not in Drei
**What goes wrong:** Developer adds `useFrame(() => controls.current?.update())` unnecessarily, causing double-updates or jitter.
**Why it happens:** Three.js docs correctly state damping requires `update()` — but Drei's wrapper handles this automatically.
**How to avoid:** Do NOT add manual `update()` calls when using Drei's `<OrbitControls>`. Only needed when using raw `THREE.OrbitControls`.
**Warning signs:** Sluggish or jittery orbit after adding `useFrame` update call.

### Pitfall 3: Canvas Not Filling Viewport
**What goes wrong:** Canvas renders as a small box instead of full-screen.
**Why it happens:** R3F Canvas fills its *parent container*, not the viewport. If the parent has no defined size, the canvas has no size.
**How to avoid:** Parent div must have `width: 100vw; height: 100vh`. Also set `html, body, #root { height: 100%; margin: 0; overflow: hidden }`.
**Warning signs:** Canvas visible but small; scrollbar appears.

### Pitfall 4: Geometry Ref Not Available at Phase 2 Integration
**What goes wrong:** Phase 2 needs to mutate `geometry.attributes.position` each frame but the geometry ref is buried in local state.
**Why it happens:** Component was designed for Phase 1 only; ref not exposed.
**How to avoid:** Pass `geometryRef` as a prop to `ClothMesh` from Phase 1. Even if Phase 1 doesn't use it, the slot exists for Phase 2.
**Warning signs:** Phase 2 requires restructuring `ClothMesh.tsx` completely.

### Pitfall 5: Tailwind v3 Setup in a v4 Project
**What goes wrong:** Using `tailwind.config.js` + `@tailwind base/components/utilities` directives in a v4 project causes errors.
**Why it happens:** Tailwind v4 changed configuration and CSS import patterns entirely.
**How to avoid:** Use `@tailwindcss/vite` plugin (no PostCSS); CSS entry uses `@import "tailwindcss"` only.
**Warning signs:** Build error `Unknown at rule @tailwind`; missing utility classes.

### Pitfall 6: PlaneGeometry Default Orientation
**What goes wrong:** The cloth plane faces the camera but appears as a line when orbited to the side because Three.js `PlaneGeometry` is in the XY plane (faces +Z by default).
**Why it happens:** Default plane normal points toward +Z. With camera at `(0, 1, 4)` looking at origin, this is fine — but cloth should be slightly tilted or oriented so it reads as a cloth panel, not a flat wall.
**How to avoid:** Rotate the mesh: `rotation-x={-Math.PI / 12}` (slight forward tilt) or `rotation-x={-Math.PI / 2}` to lay flat. Decide orientation deliberately.
**Warning signs:** Cloth looks like a wall, not a hanging fabric panel.

---

## Code Examples

### Full Scene Component
```typescript
// Source: https://r3f.docs.pmnd.rs/api/canvas + https://drei.docs.pmnd.rs/controls/introduction
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { useRef } from 'react'
import type { BufferGeometry } from 'three'

export function Scene() {
  const geometryRef = useRef<BufferGeometry>(null!)

  return (
    <>
      <OrbitControls
        enableDamping
        dampingFactor={0.05}
        minDistance={1}
        maxDistance={10}
        makeDefault
      />
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 10, 5]} intensity={1.0} />
      <mesh>
        <planeGeometry ref={geometryRef} args={[3, 2, 30, 30]} />
        <meshStandardMaterial
          color="#c0c0c0"
          roughness={0.6}
          metalness={0}
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  )
}
```

### Canvas Shell (App.tsx)
```typescript
// Source: https://r3f.docs.pmnd.rs/api/canvas
import { Canvas } from '@react-three/fiber'
import { Scene } from './components/Scene'

export default function App() {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 1, 4], fov: 50 }}
      >
        <color attach="background" args={['#111111']} />
        <Scene />
      </Canvas>
    </div>
  )
}
```

### TypeScript Ref Typing Pattern
```typescript
// Source: https://r3f.docs.pmnd.rs/api/typescript
import { useRef } from 'react'
import type { BufferGeometry, MeshStandardMaterial, Mesh } from 'three'

const meshRef = useRef<Mesh>(null!)
const geometryRef = useRef<BufferGeometry>(null!)
const materialRef = useRef<MeshStandardMaterial>(null!)
// null! = non-null assertion — idiomatic in R3F TypeScript
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| R3F v8 + React 18 | R3F v9 + React 19 | R3F v9 released 2024 | Must match major versions |
| PostCSS + `tailwind.config.js` | `@tailwindcss/vite` plugin + `@import "tailwindcss"` | Tailwind v4 (2025) | No tailwind config file needed |
| `forwardRef()` to expose child refs | `ref` as plain prop | React 19 (2024) | Simpler component signatures |
| Manual `controls.update()` in useFrame | Drei handles internally | Drei ~v9+ | No boilerplate update loop |
| `outputColorSpace` must be set manually | R3F Canvas default | R3F v8+ | No explicit gl config needed |

**Deprecated/outdated:**
- `THREE.sRGBEncoding`: Replaced by `THREE.SRGBColorSpace` in Three.js r152+
- `THREE.ACESFilmicToneMapping` manual setup: Now R3F Canvas default
- `forwardRef` for ref passing: Deprecated in React 19

---

## Open Questions

1. **Cloth geometry size and orientation**
   - What we know: `PlaneGeometry(width, height, 30, 30)` — size in world units TBD; CONTEXT says "cloth fills view naturally" at camera `(0,1,4)`
   - What's unclear: Exact width/height (2×2? 3×2?) and rotation (hanging fabric vs. flat lay)
   - Recommendation: Use Claude's discretion — 3×2 with a slight forward tilt (`rotateX(-Math.PI / 12)`) reads as hanging cloth; test visually

2. **Camera FOV**
   - What we know: R3F default is 75; CONTEXT marks FOV as Claude's discretion
   - What's unclear: 50–60 FOV is typical for "natural" 3D tools; 75 is wider/game-like
   - Recommendation: 50 FOV — tighter, more professional for a material editor aesthetic

3. **Damping factor value**
   - What we know: Three.js default is 0.05; marked as Claude's discretion
   - Recommendation: 0.05 (default) — provides smooth natural feel without excessive inertia

4. **Loading state**
   - What we know: Marked as Claude's discretion
   - Recommendation: No loading state for Phase 1 — R3F canvas appears near-instantly on a static mesh with no textures; loading states add complexity without user benefit at this stage

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest (bundled with Vite scaffold) + @react-three/test-renderer 9.1.0 |
| Config file | `vitest.config.ts` or inline in `vite.config.ts` — Wave 0 task |
| Quick run command | `npx vitest run` |
| Full suite command | `npx vitest run --reporter=verbose` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PREV-01 | Canvas renders without throwing (structure test) | unit | `npx vitest run src/components/Scene.test.tsx` | Wave 0 |
| PREV-01 | Scene contains a mesh with planeGeometry (30×30 segs) | unit | `npx vitest run src/components/Scene.test.tsx` | Wave 0 |
| PREV-01 | MeshStandardMaterial has correct color/roughness/metalness | unit | `npx vitest run src/components/Scene.test.tsx` | Wave 0 |
| PREV-01 | DoubleSide is set on material | unit | `npx vitest run src/components/Scene.test.tsx` | Wave 0 |
| PREV-02 | OrbitControls present in scene with correct min/maxDistance | unit | `npx vitest run src/components/Scene.test.tsx` | Wave 0 |
| PREV-01 | Canvas fills viewport (visual correctness) | manual | Visual inspection in browser | N/A — manual only |
| PREV-01 | HiDPI rendering sharp on retina display | manual | Visual inspection on retina display | N/A — manual only |

**Note:** Actual WebGL rendering, pixel ratio behavior, and visual correctness cannot be automated — these require manual browser verification. Unit tests validate component structure and prop correctness using `@react-three/test-renderer` (no WebGL required).

### Sampling Rate
- **Per task commit:** `npx vitest run`
- **Per wave merge:** `npx vitest run --reporter=verbose`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/components/Scene.test.tsx` — covers PREV-01 (mesh structure, material props) and PREV-02 (OrbitControls props)
- [ ] `vitest.config.ts` — configure jsdom environment + `@react-three/test-renderer`
- [ ] Framework install: `npm install --save-dev @react-three/test-renderer vitest @testing-library/react jsdom`

---

## Sources

### Primary (HIGH confidence)
- `https://r3f.docs.pmnd.rs/api/canvas` — Canvas props: `dpr`, `gl` defaults, `camera`, color management
- `https://r3f.docs.pmnd.rs/api/hooks` — `useRef`, `useFrame`, `useThree` patterns
- `https://r3f.docs.pmnd.rs/api/typescript` — TypeScript ref typing, `ThreeElements`, `null!` pattern
- `https://r3f.docs.pmnd.rs/api/testing` — `@react-three/test-renderer` setup and capabilities
- `https://drei.docs.pmnd.rs/controls/introduction` — OrbitControls `makeDefault`, auto-update behavior
- `https://threejs.org/docs/pages/OrbitControls.html` — `enableDamping`, `dampingFactor` (default 0.05), `minDistance`, `maxDistance`, `update()` requirement
- `npm view` registry — Confirmed package versions 2026-03-20

### Secondary (MEDIUM confidence)
- `https://tailwindcss.com/docs` + DEV Community guides — Tailwind v4 Vite plugin setup (multiple sources agree)
- `https://r3f.docs.pmnd.rs/getting-started/installation` — R3F v8/v9 React version pairing

### Tertiary (LOW confidence)
- Community patterns for PlaneGeometry size/orientation — anecdotal; needs visual verification during implementation

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all versions verified via npm registry 2026-03-20
- Architecture: HIGH — patterns sourced from official R3F and Drei docs
- Renderer defaults: HIGH — verified from R3F Canvas API docs (SRGBColorSpace + ACESFilmic are defaults)
- OrbitControls auto-update: HIGH — confirmed in Drei docs
- Pitfalls: HIGH — sourced from official docs and GitHub discussions
- Geometry size/orientation: LOW — no authoritative source; requires visual iteration

**Research date:** 2026-03-20
**Valid until:** 2026-04-20 (stable ecosystem; R3F/Drei/Three.js release cadence is ~monthly but APIs are stable)
