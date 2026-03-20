# Phase 1: Renderer Foundation - Context

**Gathered:** 2026-03-20
**Status:** Ready for planning

<domain>
## Phase Boundary

A working WebGL canvas displays a static cloth mesh with correct color rendering, HiDPI clarity, and interactive camera controls. This phase delivers the rendering foundation all other phases build on — no animation, no controls panel.

</domain>

<decisions>
## Implementation Decisions

### App Scaffold & Tech Stack
- **Framework:** React + Vite + React Three Fiber (R3F)
- **Language:** Strict TypeScript (strictNullChecks, no implicit any)
- **Styling:** Tailwind CSS for UI chrome and any overlay elements
- **Deploy target:** Vite dev server locally; static deploy (Vercel/Netlify/GitHub Pages) — no backend

### Page Layout Shell
- **Canvas:** Full-viewport R3F Canvas — fills the entire browser window
- **Panel:** Canvas only for Phase 1; control panel overlay comes in Phase 3 (no placeholder needed)
- **Background:** Dark / near-black (e.g. `#111111` or `#0a0a0a`)

### Initial Cloth Mesh
- **Geometry:** `PlaneGeometry` with 30×30 vertex segments (900 quads — enough fidelity for Phase 2 wave simulation)
- **Material:** `MeshStandardMaterial` (PBR) — the actual material Phase 3 will tune, not a placeholder
  - Default: `color: #c0c0c0`, `roughness: 0.6`, `metalness: 0.0`
- **Lighting:** Ambient + directional
  - `AmbientLight(0xffffff, 0.4)`
  - `DirectionalLight(0xffffff, 1.0)` at position `(5, 10, 5)`
- **Both sides visible:** `side: THREE.DoubleSide` (cloth should be visible when orbiting behind)

### Renderer Settings (pre-decided)
- `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` — HiDPI clarity
- `outputColorSpace = THREE.SRGBColorSpace` — correct color rendering
- `toneMapping = THREE.ACESFilmicToneMapping` — reliable cloth appearance from day one
- Canvas resizes correctly on window resize (R3F handles this automatically)

### Orbit Controls
- **Default camera:** position `(0, 1, 4)`, lookAt origin — slight elevation, cloth fills view naturally
- **Rotation:** Unconstrained full sphere — user can orbit all the way around and underneath
- **Zoom:** Enabled with limits — `minDistance: 1`, `maxDistance: 10`
- **Damping:** `enableDamping: true` for smooth, natural feel

### Claude's Discretion
- Exact damping factor value
- Camera FOV
- Whether to show any loading state before the canvas mounts
- File/component naming conventions within the React app

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements
- `.planning/REQUIREMENTS.md` — PREV-01 (60fps WebGL canvas), PREV-02 (orbit controls) are the Phase 1 requirements
- `.planning/ROADMAP.md` §Phase 1 — Success criteria (HiDPI clarity, resize behavior, smooth camera)

### No external specs
No ADRs or feature docs yet — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None — greenfield project, no existing code

### Established Patterns
- None yet — Phase 1 establishes the patterns all subsequent phases follow

### Integration Points
- Phase 2 (Cloth Physics) will modify the PlaneGeometry vertex positions each frame — the `Cloth.tsx` component must expose geometry ref
- Phase 3 (Material Controls) will mutate `MeshStandardMaterial` properties — material should be accessible from parent state or context
- Phase 4 (URL Persistence) reads all parameters — no state architecture needed yet, but avoid deeply buried local state

</code_context>

<specifics>
## Specific Ideas

- No specific visual references given — standard 3D tool aesthetic (dark background, clean canvas)
- The cloth should "fill the view naturally" at default camera position — size the PlaneGeometry accordingly (likely 2×2 or 3×2 world units)

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 01-renderer-foundation*
*Context gathered: 2026-03-20*
