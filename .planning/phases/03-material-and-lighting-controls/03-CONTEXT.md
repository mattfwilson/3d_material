# Phase 3: Material and Lighting Controls - Context

**Gathered:** 2026-03-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Wire all visual material and lighting parameters to an interactive control panel. Users can set cloth color (HSL sliders), adjust surface finish (roughness, sheen), sculpt fabric weave texture (procedural normal map with presets + sliders), switch HDRI environment lighting, and reset all parameters. Phase 3 extends the existing right-side panel with new Material and Lighting sections. Motion and Geometry controls from Phase 2 are unchanged.

</domain>

<decisions>
## Implementation Decisions

### Fabric Pattern (VISU-04)
- **D-01:** Procedural normal map generated at runtime — no baked textures or external assets
- **D-02:** Three presets — Silk / Denim / Canvas — snap weave sliders to type-appropriate starting values (same UX pattern as geometry presets)
- **D-03:** Three weave sliders: Weave Scale (fine→coarse), Weave Depth (normal map intensity, subtle→pronounced), Weave Angle (0–90°)
- **D-04:** Presets are starting points only — all three sliders remain fully adjustable after selection
- **D-05:** Silk = fine scale, low depth, diagonal angle; Denim = medium-coarse scale, medium depth, twill angle; Canvas = coarse scale, high depth, grid angle (0°/90°)

### Color Picker (VISU-01)
- **D-06:** Three inline HSL sliders — Hue, Saturation, Lightness — no popup or OS dialog
- **D-07:** Color swatch displayed below the sliders showing the resulting color
- **D-08:** Same slider visual language as existing Motion/Geometry sliders (native `<input type="range">` + Tailwind)

### Surface Finish (VISU-02, VISU-03)
- **D-09:** Upgrade material from `meshStandardMaterial` to `MeshPhysicalMaterial` — required for sheen property
- **D-10:** Roughness slider (0 = glossy, 1 = matte) — maps to `MeshPhysicalMaterial.roughness`
- **D-11:** Sheen slider (0 = none, 1 = full fabric luster) — maps to `MeshPhysicalMaterial.sheen`

### HDRI Environment (LGHT-02)
- **D-12:** HDRI drives cloth lighting/reflections via `scene.environment` — background stays `#111111` (no HDRI background)
- **D-13:** Four presets: Studio / Warm / Cool / Night — button group selector (same UX as geometry presets)
- **D-14:** HDRI files loaded from Polyhaven CDN at runtime — not bundled
- **D-15:** Environment Intensity slider alongside the preset picker — dims/brightens HDRI lighting without switching maps
- **D-16:** Existing `ambientLight` and `directionalLight` kept as fill lights for base visibility

### Reset Button (UX-03)
- **D-17:** Reset button at the very top of the control panel, above all sections
- **D-18:** Resets ALL parameters — Motion, Geometry, Material, and Lighting — back to defaults
- **D-19:** Modal dialog confirmation before applying ("Reset all parameters to defaults?")

### Panel Structure (UX-04)
- **D-20:** Two new sections added below existing Motion and Geometry: "Material" and "Lighting"
- **D-21:** Material section contains: HSL color sliders + swatch, Roughness slider, Sheen slider, Weave preset buttons, Weave Scale/Depth/Angle sliders
- **D-22:** Lighting section contains: HDRI preset buttons, Environment Intensity slider
- **D-23:** All sliders display label + current value (consistent with Phase 2 pattern)

### Claude's Discretion
- Exact default values for all Phase 3 parameters (roughness, sheen, weave scale/depth/angle, env intensity)
- Polyhaven HDR file names/URLs for each preset
- Weave normal map generation algorithm (noise function, tiling approach)
- Modal dialog styling
- Color swatch dimensions and border treatment

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements
- `.planning/REQUIREMENTS.md` — VISU-01–04, LGHT-01–02, UX-03–04 are the Phase 3 requirements
- `.planning/ROADMAP.md` §Phase 3 — 5 success criteria; all must be TRUE

### Existing code (Phase 2 patterns to extend)
- `src/App.tsx` — Add Phase 3 state (color HSL, roughness, sheen, weave params, HDRI preset, env intensity); reset handler goes here
- `src/components/ControlPanel.tsx` — Add Material and Lighting sections; reset button at top; PresetSelector pattern reusable for HDRI and weave presets
- `src/components/ClothMesh.tsx` — Replace `<meshStandardMaterial>` with `<meshPhysicalMaterial>`; accept color, roughness, sheen, and normal map as props
- `src/components/Scene.tsx` — Accept and pass HDRI/lighting params; wire `scene.environment` for HDRI

### No external specs
No ADRs or feature docs — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `PresetSelector` component in `ControlPanel.tsx`: Button group with active state — directly reusable for HDRI preset picker and weave preset picker
- `Slider` component in `ControlPanel.tsx`: Label + value display + range input — reuse for all Phase 3 sliders with no changes
- `App.tsx` useState pattern: All Phase 3 state added here with same shape as Phase 2

### Established Patterns
- Prop flow: `App.tsx` → `Scene.tsx` → `ClothMesh.tsx` — Phase 3 material params follow the same path
- Tailwind dark panel styling: `bg-[#1e1e1e]`, `text-neutral-400`, `text-white` — consistent across new sections
- Section structure: `<section>` with `<h2>` heading + `<div className="flex flex-col gap-2">` — replicate for Material and Lighting sections

### Integration Points
- `ClothMesh.tsx` `<meshStandardMaterial>` → replace with `<meshPhysicalMaterial>` accepting color (from HSL), roughness, sheen, normalMap
- `Scene.tsx`: Add `<Environment>` from `@react-three/drei` for HDRI loading; `background={false}` to keep dark canvas
- Procedural normal map: Generate as `THREE.DataTexture` in a hook or utility, regenerate when weave params change
- Reset handler in `App.tsx`: Single function that calls all setState setters with default values; passed to ControlPanel as prop

</code_context>

<specifics>
## Specific Ideas

- Fabric should feel like a continuous spectrum from silky-smooth to rigid-coarse — the weave presets are entry points, not locked categories
- The tool is aimed at motion designers — visual feedback should be immediate on every slider change

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 03-material-and-lighting-controls*
*Context gathered: 2026-03-21*
