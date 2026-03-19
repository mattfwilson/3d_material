# Feature Landscape

**Domain:** Browser-based 3D cloth/flag material editor for motion designers
**Researched:** 2026-03-19
**Confidence note:** Web search tools unavailable during this session. Analysis draws on training knowledge of Three.js, WebGL material editors (Spline, Leva, Shadertoy, Adobe Substance, Blender material editors), cloth simulation patterns, and motion designer workflows. Confidence levels reflect this.

---

## Table Stakes

Features users expect. Missing = product feels incomplete or unusable.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Real-time 3D preview | The entire value proposition — if you can't see changes instantly, the tool is useless | High | WebGL renderer with requestAnimationFrame loop; 60fps target |
| Animated cloth motion (always playing) | Cloth without motion is just a flat polygon; motion is what distinguishes this from a static material editor | High | Physics or wave-function simulation running continuously |
| Color controls | Every material tool has color. No color = prototype toy | Low | Base color + optional secondary/stripe color |
| Sliders with live update | The UX contract: move slider, see change. Lag breaks trust | Med | Debounce or throttle on physics-heavy params to avoid stutter |
| Shareable URL | Stated requirement; motion designers share previews with clients constantly. Missing = dead on arrival | Med | URL encoding of all parameters; must be copy-paste friendly |
| Wave/flutter controls | Core motion identity of cloth — frequency, amplitude, speed are the minimum set | Med | Governs how "alive" the fabric feels |
| Camera orbit (rotate/zoom) | 3D without orbit control frustrates users immediately | Low | Mouse drag to orbit, scroll to zoom; touch-orbit optional |
| Reset to defaults | Users experiment and get lost. One-click reset is expected | Low | Single button; store defaults as constants |
| Visible parameter labels | Sliders with unlabeled axes are confusing. Every slider needs a human-readable label | Low | Text labels + units where applicable (e.g., degrees, %) |

---

## Differentiators

Features that set this product apart. Not universally expected, but high value for the target audience.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Wind direction control | Makes cloth feel physically situated — not just oscillating but reacting to an implied airflow; motion designers think in terms of environmental force | Med | Angle slider (0–360°) + optional gust/turbulence intensity |
| Subsurface scattering approximation | Thin fabric (flags, silk) transmits light — SSS makes materials feel real vs plastic. Rare in browser tools | High | Approximate SSS via back-face illumination or shader trick; full PBR SSS is expensive |
| Fabric pattern / weave controls | Linen, silk, denim, canvas all have distinct surface patterns. Procedural pattern (not raster texture) enables infinite variation | High | GLSL procedural noise or tiling math; direction/scale/density params |
| Normal-map-style surface detail | Micro-wrinkle and weave detail without adding geometry | Med | Shader-driven normal perturbation; intensity slider |
| Geometry shape presets | "Flag on a pole", "banner hanging", "draped panel" — shape presets let users start from context rather than from nothing | Med | 2–4 presets; each sets initial mesh topology + constraint points |
| Crease / fold controls | Intentional folds differentiate flags from bedsheets. Letting users place soft folds is a power feature | High | Requires geometry manipulation or displacement offset; complex |
| Specularity / sheen controls | Cloth sheen (satin, silk) is visually distinctive. Separate specular slider from base material | Med | Physically-based sheen BRDF or approximation; angle-dependent highlight |
| Transparency / opacity | Mesh fabrics, organza, sheer panels — important for overlay use cases common in motion design | Low | Alpha channel in material; depth-sorting caveats for WebGL |
| Preset library | "Denim", "Silk", "Canvas", "Flag Red" presets lower barrier to entry dramatically for motion designers who want to start from a reference | Med | JSON store of parameter sets; UI picker; shareable as URL too |
| Animated GIF / video loop export | Motion designers need deliverables — a 2–4 second loop as GIF or WebM is the output they actually use | High | canvas.captureStream() → MediaRecorder; quality and file size caveats |
| Embed code / iframe snippet | Motion designers drop previews into Notion docs, presentations, portfolios | Low | Single iframe URL; no extra backend needed if rendering is client-side |
| Multiple light sources | One-directional light looks flat. At minimum: key + ambient; optional fill/rim | Med | Three.js DirectionalLight + AmbientLight is baseline; more lights cost GPU |
| Environment map / HDRI lighting | IBL gives photorealistic cloth reflections that match real-world studio setups motion designers work in | High | Three.js PMREMGenerator + equirectangular texture; several preset environments |

---

## Anti-Features

Features to explicitly NOT build, especially for v1.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Code / shader editor | Contradicts the no-code UX mandate. Opens support surface for GLSL errors; alienates motion designers | Expose parameters as sliders. If power users need code access, that's v3+ |
| Node graph editor | Substance Designer exists. Building a node graph is a multi-month project with a completely different UX paradigm | Stick to sliders-and-controls; revisit if users explicitly request it post-launch |
| File export (GLTF, OBJ, FBX) | Out of scope per project requirements. Game-dev and 3D DCC workflows are a different audience | URL sharing is the export format; if needed later, JSON preset export is the next step |
| User accounts / login | Adds backend complexity; URL sharing is the identity primitive for v1 | Rely entirely on URL encoding; no auth surface |
| Multi-material / layering system | Compositing multiple materials compounds complexity and is not the core cloth metaphor | One material at a time; preset switching handles "trying different looks" |
| Timeline / keyframe animation editor | That's After Effects. This tool is a material preview, not an animation authoring tool | The cloth is always animated procedurally; no keyframing |
| Undo/redo history | Slider tools with live update don't need deep undo — users just drag the slider back. Full undo stack is disproportionate effort | Accept this tradeoff; reset-to-defaults covers most recovery needs |
| Mobile / touch optimization | Motion designers work at desktops; mobile WebGL performance with cloth physics is unreliable | Desktop-first; a basic mobile fallback (static preview) is acceptable if it falls out naturally |
| Collaborative editing / multiplayer | Not the workflow. Motion designers share a link, they don't co-edit in real time | URL sharing is the collaboration primitive |
| Raster texture upload | Procedural = math-defined. Allowing user image uploads changes the architecture, adds storage concerns, and diverges from the "vector 3D" positioning | Procedural patterns and color controls only |

---

## Feature Dependencies

```
Real-time preview
  └─ Camera orbit controls
  └─ Wave/flutter controls
      └─ Wind direction control
  └─ Color controls
      └─ Fabric pattern / weave controls
          └─ Normal-map-style surface detail
  └─ Specularity / sheen controls
      └─ Subsurface scattering approximation
  └─ Transparency / opacity

Shareable URL
  └─ URL encodes all parameter values
      └─ Preset library (presets are named URLs)
      └─ Embed code / iframe snippet

Geometry shape presets
  └─ Crease / fold controls

Multiple light sources
  └─ Environment map / HDRI lighting

Animated GIF / video loop export  (standalone; no upstream deps within this tool)
```

Key dependency chain: **Real-time preview must be stable before any parameter controls are meaningful.** All slider features depend on the renderer loop being correct. The URL encoding depends on having a finalized parameter schema — adding new parameters after URL encoding is deployed breaks existing links unless a migration/versioning strategy is in place.

---

## MVP Recommendation

Prioritize (v1 launch):

1. Real-time animated cloth preview — the product doesn't exist without this
2. Wave/flutter controls (frequency, amplitude, speed) — minimum viable motion control
3. Wind direction control — easy differentiator, high perceived value
4. Color controls — without color, the tool looks like a demo
5. Camera orbit — standard 3D UI expectation
6. Shareable URL — stated core requirement; do this early so the parameter schema is locked
7. Reset to defaults — trivial to build, prevents user frustration
8. Specularity / sheen control — makes cloth look like cloth, not plastic; medium complexity

Defer to v2:

- Animated GIF / video export — high complexity; requires careful testing across browsers
- Subsurface scattering — high complexity; can approximate cheaply and upgrade later
- Crease / fold controls — high complexity; nice-to-have
- Environment map / HDRI lighting — medium complexity; preset library first
- Preset library — valuable but can launch with just "reset to defaults" and URL sharing as preset mechanism
- Fabric pattern / weave controls — requires solid GLSL work; defer until base material is proven

Explicitly exclude from v1 (per project requirements):

- Code / shader editor
- Node graph editor
- File export (GLTF etc.)
- User accounts
- Mobile optimization

---

## Confidence Assessment

| Area | Confidence | Reason |
|------|------------|--------|
| Table stakes (preview, motion, color, sliders, URL, orbit) | HIGH | These are universal in every interactive 3D tool; well-established expectations |
| Motion designer workflow needs | HIGH | Training includes substantial coverage of motion design tools and community norms |
| Differentiators (SSS, weave, wind, presets) | MEDIUM | Inferred from comparable tools (Spline, Substance, Cinema4D material editors); web verification unavailable |
| Anti-features rationale | HIGH | Based on project requirements + standard product scope discipline |
| Complexity estimates | MEDIUM | Based on WebGL/Three.js implementation knowledge; actual complexity depends on chosen simulation approach |

---

## Sources

- Project requirements: `/Users/matt.wilson/Desktop/Plans/3d_material/.planning/PROJECT.md`
- Training knowledge: Three.js documentation, Spline.design feature set, Adobe Substance material editor patterns, cloth simulation implementations (Verlet integration, wave functions), motion designer community norms (web research unavailable; confidence noted above)
- Web search tools unavailable during this session — findings marked MEDIUM where external verification would strengthen them
