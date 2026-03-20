# Phase 2: Cloth Physics and Geometry - Context

**Gathered:** 2026-03-20
**Status:** Ready for planning

<domain>
## Phase Boundary

Make the static cloth mesh continuously animate with wind-driven wave motion, and give users sliders to control motion behavior (frequency, amplitude, flutter speed, wind direction) and panel geometry (width, height, shape presets, crease). This phase also establishes the permanent right-side control panel layout that Phase 3 extends.

</domain>

<decisions>
## Implementation Decisions

### Motion Character
- **Simulation approach:** Procedural sine-wave vertex displacement — each vertex's Y position offset by `sin(x * frequency + time * flutterSpeed) * amplitude` per frame. No Verlet physics, no GPU shader.
- **Default wind direction:** +X axis — wind blows left-to-right across the cloth width
- **Pinning:** Left edge of the cloth is fixed (no displacement); cloth waves to the right. This is a single global pin configuration for all presets in Phase 2.
- **Flutter speed:** Scales the global animation clock uniformly — faster = all wave motion speeds up. Mental model is "playback speed", not wave propagation rate.
- **Wave update location:** Modify vertex positions in `ClothMesh` each frame via `useFrame` hook, writing directly to the existing `BufferGeometry` position attribute (geometry ref exposed from Phase 1).

### Geometry Presets
- **Preset definitions (aspect ratio + world dimensions):**
  - Flag: 3×2 world units (wide, landscape)
  - Banner: 1×3 world units (tall, portrait)
  - Draped panel: 2×2 world units (square)
- **Segment count:** Fixed at 30×30 for all presets — same vertex density, just different plane dimensions
- **Preset switching:** Recreate the `PlaneGeometry` with new dimensions on switch. Slight frame skip is acceptable — this is a design tool.
- **Width/height sliders:** Free override — independent of preset. Preset sets starting values; sliders customize from there. No aspect ratio lock.

### Crease / Fold
- **Type:** Single vertical center fold — a ridge/valley running down the vertical center of the cloth
- **Control:** One depth slider (0 = flat, positive = fold forward, negative = fold back)
- **Wave interaction:** Static offset — crease depth is a base Z-displacement added per vertex *before* the wave displacement is applied. Crease shape is fixed while cloth still waves on top of it.
- **Implementation:** Vertices near the horizontal center (x ≈ 0) get a Z offset based on distance from center × crease depth. Smooth falloff, not a hard edge.

### Controls UI
- **Layout:** Right-side panel overlay — fixed-width panel on the right, canvas fills remaining space. This is the permanent layout; Phase 3 adds more controls to the same panel.
- **Slider implementation:** Custom React components using native `<input type="range">` styled with Tailwind CSS. No external control library (avoids Leva version risk flagged in STATE.md).
- **State management:** All parameter values live in `App.tsx` as `useState`. Passed down as props to `Scene`/`ClothMesh` and the panel component. Simple prop flow, traceable, ready for Phase 4 URL serialization.
- **Panel sections for Phase 2:** "Motion" group (frequency, amplitude, flutter speed, wind direction) and "Geometry" group (width, height, preset selector, crease depth).

### Claude's Discretion
- Exact default slider values and ranges (e.g., frequency 0.5–5, amplitude 0–1)
- Slider label formatting and value display (rounding, units)
- Panel width in pixels
- Tailwind classes for the slider thumb and track styling
- How wind direction slider maps to the rotation angle (degrees vs. radians)
- Crease falloff curve shape (linear vs. cosine)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements
- `.planning/REQUIREMENTS.md` — PREV-03, MOTI-01–04, GEOM-01–03 are the Phase 2 requirements; check exact acceptance criteria
- `.planning/ROADMAP.md` §Phase 2 — Success criteria (5 criteria); all must be TRUE

### Existing code
- `src/App.tsx` — Current app entry point; state will be lifted here
- `src/components/Scene.tsx` — Passes `geometryRef` to `ClothMesh`; wind params pass through here
- `src/components/ClothMesh.tsx` — Exposes `geometryRef`; `useFrame` wave loop goes here

### No external specs
No ADRs or feature docs — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ClothMesh.tsx`: Exposes `geometryRef: React.Ref<BufferGeometry>` as a prop — Phase 2 writes vertex positions through this ref each frame. Component is the right place for the `useFrame` loop.
- `Scene.tsx`: Holds `const geometryRef = useRef<BufferGeometry>()` — will need to be refactored to receive/pass motion params from App instead of owning the ref internally.
- `App.tsx`: Already the layout root. State for all cloth params should be added here as `useState` and passed down.

### Established Patterns
- R3F `useFrame` hook for per-frame updates — standard pattern for vertex animation in R3F
- `PlaneGeometry` args pattern: `[width, height, segmentsW, segmentsH]` — already at 30×30
- Tailwind CSS for all styling — consistent with Phase 1 setup

### Integration Points
- `App.tsx` → `Scene.tsx` → `ClothMesh.tsx`: motion params flow down as props
- `App.tsx` → new `ControlPanel.tsx` component: same state passed to panel for display/editing
- `BufferGeometry.attributes.position`: direct write target for wave vertex displacement each frame; `needsUpdate = true` required after each write
- Phase 3 will add material params to the same App state and the same control panel

</code_context>

<specifics>
## Specific Ideas

No specific visual references given. The procedural sine wave should feel like a flag or banner in a steady breeze — smooth, continuous, graceful. Not jittery or mechanical.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 02-cloth-physics-and-geometry*
*Context gathered: 2026-03-20*
