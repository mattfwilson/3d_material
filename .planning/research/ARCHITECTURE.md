# Architecture Patterns

**Domain:** Browser-based real-time 3D cloth/flag material editor
**Researched:** 2026-03-19
**Confidence:** HIGH (Three.js official docs + MDN + direct API verification)

---

## Recommended Architecture

A single-page application split into four distinct layers that communicate through a shared **Material State** object. The rendering layer owns the animation loop; the UI layer reads from and writes to state; the physics layer runs inside the render loop; the persistence layer reads/writes the URL on state changes.

```
┌─────────────────────────────────────────────────────────────────┐
│  Browser SPA                                                    │
│                                                                 │
│  ┌──────────────┐       ┌───────────────────────────────────┐  │
│  │  Control UI  │──────▶│         Material State            │  │
│  │  (lil-gui or │◀──────│  { physics, visual, geometry,     │  │
│  │   custom     │       │    lighting }                     │  │
│  │   sliders)   │       └───────────┬───────────────────────┘  │
│  └──────────────┘                   │                           │
│                                     │                           │
│  ┌──────────────┐       ┌───────────▼───────────────────────┐  │
│  │  URL Manager │◀──────│         Render Engine             │  │
│  │  (hash/query │       │  ┌─────────────────────────────┐  │  │
│  │   params)    │       │  │  Scene / Camera / Renderer  │  │  │
│  └──────────────┘       │  ├─────────────────────────────┤  │  │
│                          │  │  Cloth Mesh                 │  │  │
│                          │  │  (PlaneGeometry, subdivided)│  │  │
│                          │  ├─────────────────────────────┤  │  │
│                          │  │  Physics Simulation         │  │  │
│                          │  │  (Verlet integration,       │  │  │
│                          │  │   mass-spring constraints)  │  │  │
│                          │  ├─────────────────────────────┤  │  │
│                          │  │  Material (MeshPhysical)    │  │  │
│                          │  ├─────────────────────────────┤  │  │
│                          │  │  Lighting + Environment     │  │  │
│                          │  │  (RoomEnvironment IBL)      │  │  │
│                          │  └─────────────────────────────┘  │  │
│                          └───────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Component Boundaries

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| **Material State** | Single source of truth: all parameter values (physics, visual, geometry, lighting). Plain JS object, no framework needed. | Written by Control UI; read by Render Engine and URL Manager |
| **Control UI** | Renders sliders/controls, captures user input, writes parameter changes to Material State | Material State (writes); URL Manager (indirectly, via state) |
| **Render Engine** | Owns Three.js scene, camera, renderer, animation loop. Reads Material State every frame to drive cloth mesh + material uniforms | Material State (reads); Physics Simulation (owns/calls) |
| **Cloth Mesh** | Subdivided PlaneGeometry with DynamicDrawUsage position buffer. Vertex positions updated each frame by physics. | Physics Simulation (writes positions); Render Engine (owns mesh) |
| **Physics Simulation** | Verlet integration + mass-spring constraint solver. Runs inside render loop tick. Reads wind/frequency/amplitude from Material State. | Material State (reads params); Cloth Mesh (writes vertices) |
| **Material Layer** | Three.js MeshPhysicalMaterial configured from Material State visual/lighting params. Rebuilt or property-patched on state change. | Material State (reads); Render Engine (owns material ref) |
| **URL Manager** | Serializes Material State to URL hash or query string on change; deserializes on page load. | Material State (reads/writes) |

---

## Data Flow

### User Changes a Slider

```
User drags slider
  → Control UI writes param to Material State
    → Render Engine reads updated state next frame tick
      → Physics params update simulation behavior
        OR Material params update MeshPhysicalMaterial properties
    → URL Manager serializes new state to URL
```

### Page Load from URL

```
Page loads
  → URL Manager parses URL hash/query params
    → Deserializes into Material State object
      → Control UI reflects state in slider positions
      → Render Engine initializes scene with state values
```

### Per-Frame Animation Loop

```
requestAnimationFrame tick
  → clock.getDelta() → deltaTime
  → Physics.step(deltaTime, materialState.physics)
      → Verlet integration on cloth vertices
      → Constraint resolution (structural, shear, bend)
      → Apply wind force (direction, amplitude, frequency from state)
  → clothGeometry.attributes.position.needsUpdate = true
  → clothGeometry.computeVertexNormals()
  → renderer.render(scene, camera)
```

---

## Patterns to Follow

### Pattern 1: Single Flat State Object as Source of Truth

**What:** One plain JS object holds all tunable parameters, organized by category. No reactive framework required for v1.

**When:** Any time Control UI or URL Manager needs to read or write parameters.

**Why:** Avoids circular dependencies between UI ↔ physics ↔ renderer. Everything subscribes to one place.

```typescript
const materialState = {
  physics: {
    windSpeed: 0.4,
    windDirection: 0.2,   // radians
    waveFrequency: 1.2,
    amplitude: 0.3,
    flutter: 0.05,
    stiffness: 0.8,
    damping: 0.02,
  },
  visual: {
    color: '#c8a86b',
    roughness: 0.75,
    sheen: 0.6,
    sheenRoughness: 0.5,
    transmission: 0.0,
  },
  geometry: {
    width: 2.0,
    height: 1.2,
    segmentsX: 20,
    segmentsY: 12,
  },
  lighting: {
    ambientIntensity: 0.3,
    directionalIntensity: 1.0,
    directionalX: 1.0,
    directionalY: 1.0,
  },
};
```

### Pattern 2: Verlet Integration for Cloth Physics

**What:** Each cloth vertex stores current position and previous position. Velocity is implicit (current - previous). Wind and gravity are external forces.

**When:** Per-frame physics update, before rendering.

**Why:** Verlet is simpler than explicit Euler, stable at the frame rates browsers achieve, and well-documented for cloth. Structural constraints (distance between adjacent vertices) enforce cloth rigidity.

```typescript
// Particle: { pos: Vector3, prevPos: Vector3, pinned: boolean }
function verletStep(particles, dt) {
  for (const p of particles) {
    if (p.pinned) continue;
    const vel = p.pos.clone().sub(p.prevPos);
    p.prevPos.copy(p.pos);
    p.pos.add(vel).add(gravity.clone().multiplyScalar(dt * dt));
    p.pos.add(windForce(p.pos, t).multiplyScalar(dt * dt));
  }
}

function satisfyConstraints(constraints) {
  for (const c of constraints) {
    const delta = c.b.pos.clone().sub(c.a.pos);
    const dist = delta.length();
    const correction = delta.multiplyScalar(1 - c.restLength / dist).multiplyScalar(0.5);
    if (!c.a.pinned) c.a.pos.add(correction);
    if (!c.b.pinned) c.b.pos.sub(correction);
  }
}
```

### Pattern 3: MeshPhysicalMaterial for Fabric

**What:** Use `MeshPhysicalMaterial` (not `MeshStandardMaterial`) to expose `sheen` and `sheenRoughness` — the most important properties for cloth appearance.

**When:** Material initialization and any time visual params change.

**Example:**
```typescript
const clothMaterial = new THREE.MeshPhysicalMaterial({
  color: materialState.visual.color,
  roughness: materialState.visual.roughness,
  sheen: materialState.visual.sheen,
  sheenRoughness: materialState.visual.sheenRoughness,
  metalness: 0.0,       // fabric is never metallic
  side: THREE.DoubleSide, // cloth visible from both sides
});
```

### Pattern 4: URL Hash for Persistence (No Backend)

**What:** Serialize Material State to a compact JSON string, base64-encode it, store in `location.hash`. On load, decode and hydrate state.

**When:** Any time Material State changes (debounced ~300ms to avoid thrashing).

**Why:** Hash-based persistence works without a server. Hash changes do not trigger page reload. Base64 of compact JSON stays well within browser URL limits (typically 2000–8000 chars, depending on browser).

```typescript
function serializeState(state): string {
  return btoa(JSON.stringify(state));
}

function deserializeState(hash: string): MaterialState {
  return JSON.parse(atob(hash.replace('#', '')));
}

// Write on state change (debounced)
function onStateChange() {
  location.hash = serializeState(materialState);
}

// Read on load
if (location.hash) {
  Object.assign(materialState, deserializeState(location.hash));
}
```

**URL character budget:** Base64 encoding of a flat JSON object with ~30 numeric parameters produces roughly 400–600 chars. Well within safe limits.

### Pattern 5: DynamicDrawUsage for Cloth Geometry

**What:** Flag the position (and normal) BufferAttribute as `DynamicDrawUsage` once at creation, then set `needsUpdate = true` each frame.

**When:** Cloth geometry creation and every frame in the animation loop.

```typescript
const posAttr = geometry.getAttribute('position');
posAttr.usage = THREE.DynamicDrawUsage;

// Each frame:
posAttr.needsUpdate = true;
geometry.computeVertexNormals();
```

### Pattern 6: Camera Control via OrbitControls

**What:** Attach `OrbitControls` to the camera and renderer DOM element. Call `controls.update()` inside the render loop.

**When:** Scene initialization.

**Why:** Allows the motion designer to orbit around the cloth to inspect it from all angles. Trivial to add, no custom input handling needed.

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Rebuilding the Mesh on Every Parameter Change

**What:** Destroying and recreating `PlaneGeometry` whenever segment count or dimensions change.

**Why bad:** Creates GC pressure, drops frames, potentially causes a flash. Segment count changes are rare — keep a max-resolution mesh and hide unused segments instead, or only rebuild on explicit user action.

**Instead:** Pre-allocate a high-resolution cloth grid (e.g., 30x20 vertices). Expose "detail level" as a discrete step (Low/Medium/High) that triggers a one-time rebuild, not continuous drag.

### Anti-Pattern 2: Physics Running Outside the Render Loop

**What:** Using `setInterval` or a separate Web Worker tick to drive physics, then synchronizing back to the main thread.

**Why bad:** Web Workers cannot touch Three.js BufferGeometry directly. Synchronization overhead (SharedArrayBuffer or postMessage) adds latency and complexity. For a cloth with 600 vertices, single-threaded Verlet runs in under 1ms per frame — no worker needed.

**Instead:** Run the physics step synchronously inside `requestAnimationFrame` before calling `renderer.render()`. Profile before adding concurrency.

### Anti-Pattern 3: Reactive Framework for State

**What:** Using React/Vue/Svelte to manage Material State and pass it as props/context to the WebGL canvas.

**Why bad:** Adds a reconciliation layer between UI events and WebGL updates. The canvas needs 60fps updates; React batches state and re-renders asynchronously. Forces awkward bridging (refs, useEffect, forceUpdate patterns).

**Instead:** Use a plain mutable JS object for Material State. Let the Control UI write directly, and let the render loop read directly. Keep DOM framework (if any) only for layout, not for driving animation state.

### Anti-Pattern 4: Query Params Instead of Hash for Persistence

**What:** Using `?sheen=0.6&roughness=0.75&...` as individual query parameters.

**Why bad:** Individual params leak internal parameter names, are tedious to version, hard to atomically update, and trigger server requests (or navigation) in some hosting setups.

**Instead:** Encode the entire state as a single opaque hash fragment. One source, one decode, version-tolerant (add a `v:1` key for future migrations).

---

## Suggested Build Order (Phase Dependencies)

Components have a strict dependency order. Each phase unlocks the next.

```
Phase 1: Static cloth mesh + renderer
  - Three.js scene, camera, WebGLRenderer
  - RoomEnvironment IBL
  - PlaneGeometry with DynamicDrawUsage
  - MeshPhysicalMaterial (static, no controls)
  - OrbitControls
  - Resize handling
  OUTPUTS: Working canvas that displays a flat cloth

Phase 2: Physics simulation
  - Verlet particle system on cloth vertices
  - Mass-spring constraints (structural, shear, bend)
  - Wind force procedural function
  - Animation loop integration
  REQUIRES: Phase 1 (cloth mesh to write vertex positions into)
  OUTPUTS: Animated cloth responding to hardcoded wind params

Phase 3: Material State + Control UI
  - Material State object definition (all param keys + defaults)
  - Control UI wiring (sliders → state writes)
  - Render loop reading state → physics params + material properties
  REQUIRES: Phase 2 (physics params must be defined to wire up)
  OUTPUTS: Interactive cloth editor with working sliders

Phase 4: URL persistence
  - Serializer/deserializer for Material State ↔ URL hash
  - Debounced state-change handler writing to location.hash
  - On-load hydration from hash
  REQUIRES: Phase 3 (Material State schema must be stable)
  OUTPUTS: Shareable URL that restores exact cloth configuration
```

---

## Scalability Considerations

| Concern | At 1 user (now) | At 1K concurrent users | At 10K+ users |
|---------|----------------|------------------------|---------------|
| Rendering | All client-side; zero server load | Zero server load | Zero server load |
| URL sharing | Hash-based, serverless | Hash-based, serverless | Hash-based, serverless |
| Cloth mesh complexity | 20x12 = 240 quads, ~1ms/frame | Same (per-client) | Same (per-client) |
| Assets (textures, env) | Bundled or CDN | CDN with cache headers | CDN with cache headers |
| Performance ceiling | Single-threaded JS physics; ~600 vertices comfortably real-time | Same | Same; Web Worker physics if >2000 vertices needed |

---

## Sources

- Three.js official documentation: https://threejs.org/docs/ — Scene, Camera, Renderer, BufferGeometry, MeshPhysicalMaterial, AnimationSystem, Clock, WebGLRenderer, RoomEnvironment, OrbitControls (HIGH confidence — official docs)
- MDN Web Docs — URLSearchParams, History.pushState (HIGH confidence — official docs)
- Three.js API: BufferAttribute.DynamicDrawUsage — per-frame cloth vertex update pattern (HIGH confidence — official docs)
- MeshPhysicalMaterial sheen/sheenRoughness for fabric: https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial (HIGH confidence — official docs)
