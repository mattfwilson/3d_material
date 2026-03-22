# Phase 5: Turbulent Wind Physics - Context

**Gathered:** 2026-03-22
**Status:** Ready for planning

<domain>
## Phase Boundary

Fabric moves with organic, unpredictable turbulence driven by simplex noise instead of a mechanical sine wave, with user controls for intensity and speed. The cloth must feel alive with layered complexity — large slow gusts and fine fast ripples simultaneously. All existing cloth behavior (sine wave, crease, pinning) is preserved and extended, not replaced.

</domain>

<decisions>
## Implementation Decisions

### Displacement architecture — full GPU

- **D-01:** All vertex displacement (sine wave, crease, turbulence noise) moves to a GLSL vertex shader injected via `onBeforeCompile` into `MeshPhysicalMaterial`
- **D-02:** `useFrame` no longer writes `pos.setZ()` on the CPU — it only updates shader uniforms (time, intensity, windSpeed, etc.)
- **D-03:** GLSL simplex noise function is inlined directly in the shader (no npm noise package)
- **D-04:** Seeding is a float uniform set once at init — deterministic per session

### Octave layering

- **D-05:** 3+ octaves for a continuous turbulent feel (not just 2 discrete layers)
- **D-06:** Standard lacunarity/gain ratios: each octave doubles frequency and halves amplitude
- **D-07:** All octaves contribute simultaneously — the result is a smooth, organic, non-repeating displacement field

### Turbulence intensity and chaos

- **D-08:** At `turbulenceIntensity = 0` the cloth shows a pure clean sine wave — noise amplitude scales from zero
- **D-09:** At `turbulenceIntensity = 1.0` the noise fully dominates and the sine contribution becomes barely perceptible
- **D-10:** The intensity slider extends beyond 1.0 into unclamped territory — this is the "chaos mode" (no separate toggle or button). The range 0–1 is the organic zone; beyond 1 is full chaos where drape can break
- **D-11:** Within the 0–1 range the cloth holds its overall drape (noise amplitude is bounded). Beyond 1.0 the displacement is unclamped

### Wind speed vs flutter speed

- **D-12:** `windSpeed` controls the tempo of noise evolution (how fast the turbulence moves through the cloth) — independent of `flutterSpeed`
- **D-13:** `flutterSpeed` continues to control the sine wave oscillation rate — both sliders coexist and are fully independent

### Blending sine, crease, and noise

- **D-14:** Displacement is fully additive: `Z = sine + crease + noise`. Crease applies on top of noise — no masking
- **D-15:** At high intensity, sine amplitude is present but noise amplitude is large enough to make sine visually secondary
- **D-16:** Left-edge pinning is enforced in the vertex shader: vertices at the left edge receive zero Z displacement regardless of noise or sine values

### Normals

- **D-17:** `computeVertexNormals()` CPU call is removed. Normals are computed via GLSL derivatives (`dFdx` / `dFdy`) in the fragment shader, or via finite-difference displacement sampling in the vertex shader — whichever produces better quality. Claude's discretion on which derivative approach to use.

### New UI — Wind section

- **D-18:** A new "Wind" section is added to `ControlPanel`, separate from the existing Motion section
- **D-19:** Wind section contains two controls: Turbulence Intensity slider (range 0–2+, organic zone 0–1 labeled, chaos zone 1+ unlabeled or indicated) and Wind Speed slider (controls noise evolution tempo)
- **D-20:** Subtle/organic feel at intensity=1.0 — the amplitude ceiling should read as "gusty breeze" not "hurricane"

### Claude's Discretion

- Exact octave count (3 minimum), specific frequency ratios and amplitude weights per octave
- Specific GLSL simplex noise implementation (3D or 4D noise — 4D allows seeded variation without spatial tiling artifacts)
- Normal computation strategy: fragment shader derivatives vs. vertex shader finite difference
- Exact default values for turbulenceIntensity and windSpeed
- Visual presentation of the "chaos zone" on the intensity slider (subtle color shift, label, or just extended range)

</decisions>

<specifics>
## Specific Ideas

- Intensity=0 must be indistinguishable from the current Phase 4 cloth — no regression on existing behavior
- The layered complexity (WIND-04) should be immediately perceptible without explanation — users should see both large undulations and small ripples without needing to know there are octaves
- The chaos zone beyond 1.0 is a deliberate design choice, not an accident — the slider should communicate that you've entered wilder territory

</specifics>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Existing physics implementation
- `src/components/ClothMesh.tsx` — Current CPU useFrame loop: sine wave formula, crease cosine falloff, left-edge pinning logic, and MeshPhysicalMaterial setup. All of this moves to GPU in Phase 5.

### App state and UI patterns
- `src/App.tsx` — DEFAULTS const, state shape, how props are passed to ClothMesh. New turbulenceIntensity and windSpeed state fields follow this pattern.
- `src/components/ControlPanel.tsx` — Existing Motion/Material/Lighting section layout. Wind section is appended following the same section pattern.

### Architecture constraints
- `.planning/STATE.md` §Critical Decisions for v1.1 — locked architectural decisions: additive noise layer, physics params as grouped object via refs, URL codec v2 at Phase 8 only (Phase 5 does NOT touch the URL codec)

### Phase 4 URL codec (do not extend in Phase 5)
- `src/utils/urlCodec.ts` — Binary codec encoding 19 float32 parameters. Phase 5 adds 2 new parameters (turbulenceIntensity, windSpeed) but the URL codec extension is deferred to Phase 8. In Phase 5, new params are NOT URL-persisted.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `useFrame` loop in `ClothMesh.tsx:36–73`: The per-vertex displacement logic to port to GLSL. The sine formula `Math.sin(sample * frequency + t) * amplitude` and crease `Math.cos(distFromCenter * Math.PI * 0.5) * creaseDepth` are the GLSL targets.
- `geometryRef` (React.RefObject<BufferGeometry>): Still referenced for geometry metadata (vertex count, width) but no longer written to each frame.
- `DEFAULTS` in `App.tsx:18`: Pattern for adding `turbulenceIntensity` and `windSpeed` default values.

### Established Patterns
- Props passed to `ClothMesh` as individual typed props — v1.1 arch decision says to group physics params as an object. Phase 5 may be the right moment to introduce that grouped prop shape.
- `useFrame` reads props via refs (v1.1 arch decision) — uniform updates follow this same ref pattern to avoid stale closures.
- Section layout in `ControlPanel.tsx` — each section is a labeled `<div>` with sliders below it. Wind section follows identically.

### Integration Points
- `onBeforeCompile` hook on `MeshPhysicalMaterial` — this is how custom GLSL is injected. The material is created inline in ClothMesh JSX today; it may need to be created imperatively (useRef + useMemo) to attach `onBeforeCompile`.
- `planeGeometry` (30×30 grid) remains unchanged — GPU displacement operates on the same vertex grid.
- Left-edge pinning condition: `rx <= -halfWidth + EPSILON` — must be reproduced exactly in GLSL using the vertex `position.x` attribute.

</code_context>

<deferred>
## Deferred Ideas

- URL persistence of turbulenceIntensity and windSpeed — Phase 8 (URL Codec v2)
- Fabric-type-specific turbulence profiles (silk turbulence vs canvas turbulence) — Phase 6
- Wind direction affecting noise advection direction — not discussed, add to backlog if desired

</deferred>

---

*Phase: 05-turbulent-wind-physics*
*Context gathered: 2026-03-22*
