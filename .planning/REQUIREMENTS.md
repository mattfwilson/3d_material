# Requirements: 3D Material Editor

**Defined:** 2026-03-19
**Core Value:** A motion designer can dial in a convincing animated cloth material with no code and instantly share it via link.

## v1 Requirements

### Core Preview

- [x] **PREV-01**: User sees a real-time animated cloth/flag mesh in a 3D WebGL canvas at 60fps
- [x] **PREV-02**: User can rotate and zoom the camera with mouse/trackpad (orbit controls)
- [x] **PREV-03**: Cloth animates continuously without user interaction (always in motion)

### Motion / Physics

- [x] **MOTI-01**: User can control wave frequency (oscillation speed) via slider
- [x] **MOTI-02**: User can control wave amplitude (displacement distance) via slider
- [x] **MOTI-03**: User can control flutter speed (animation playback rate) via slider
- [x] **MOTI-04**: User can control wind direction (angle of simulated wind) via slider

### Visual Appearance

- [x] **VISU-01**: User can set cloth base color via color picker
- [x] **VISU-02**: User can control surface roughness (matte vs. glossy) via slider
- [x] **VISU-03**: User can control specularity / sheen (fabric luster) via slider
- [x] **VISU-04**: User can select fabric pattern/weave type (silk, denim, canvas) via control

### Geometry

- [x] **GEOM-01**: User can control panel width and height via sliders
- [x] **GEOM-02**: User can select geometry shape presets (flag, banner, draped panel)
- [x] **GEOM-03**: User can add crease/fold to the cloth geometry via control

### Lighting

- [x] **LGHT-01**: User sees cloth lit with ambient + key light with adjustable intensity
- [x] **LGHT-02**: User can select/switch HDRI environment map for photorealistic lighting

### Core UX

- [x] **UX-01**: User can copy a shareable URL that restores the exact material state
- [x] **UX-02**: Opening a shared URL reproduces the exact cloth configuration
- [x] **UX-03**: User can reset all parameters to defaults with a single button
- [x] **UX-04**: All sliders display visible parameter labels and current values

## v1.1 Requirements

### Wind Turbulence

- [x] **WIND-01**: User sees fabric move with organic, unpredictable motion — not a uniform repeating wave
- [x] **WIND-02**: User can control turbulence intensity (how chaotic/random the motion is) via slider
- [x] **WIND-03**: User can control wind speed (tempo of turbulent motion) via slider
- [x] **WIND-04**: User sees layered wind behavior — large slow gusts and fine fast flutter simultaneously

### Fabric Presets

- [x] **FABR-01**: User can select a fabric type (Silk, Denim, Canvas, Velvet) via preset buttons
- [x] **FABR-02**: Selecting a fabric preset applies distinct physics properties (stiffness, weight, damping)
- [ ] **FABR-03**: Selecting a fabric preset applies distinct visual shader settings for that fabric type

### Shader Realism

- [ ] **SHAD-01**: Silk preset renders with directional specular highlight (anisotropy) that reads as silky
- [ ] **SHAD-02**: Velvet preset renders with retroreflective sheen that reads as fabric nap
- [ ] **SHAD-03**: Denim preset renders with roughness and weave texture that reads as denim
- [ ] **SHAD-04**: Canvas preset renders with maximum matte roughness distinguishable from denim

### URL Persistence (v1.1 extension)

- [ ] **UX-05**: Sharing a URL encodes the selected fabric type so the recipient sees the same preset

## v1.2 Requirements

### Multi-Directional Wind

- [ ] **MDIR-01**: User sees wind direction shift organically over time — cloth catches directional changes with visible traveling ripple
- [ ] **MDIR-02**: Multiple simultaneous wind sources (1–4) produce interference patterns — wrinkles appear in more than one orientation at a time
- [ ] **MDIR-03**: User can control direction spread (angular range between sources) via slider — tight vs. wide competing forces
- [ ] **MDIR-04**: User can control direction shift speed (how fast directions drift over time) via slider
- [ ] **MDIR-05**: User can set number of simultaneous wind sources (1–4) via control

### Wind Presets

- [ ] **WPRE-01**: User can select a named wind preset (Calm Breeze, Crosswind, Storm) that sets all wind parameters at once
- [ ] **WPRE-02**: Storm preset produces visibly dramatic motion — cloth pulled in competing directions simultaneously
- [ ] **WPRE-03**: Calm Breeze preset produces gentle, mostly-predictable motion with subtle directional variation

### URL Persistence (v1.2 extension)

- [ ] **WPRE-04**: Sharing a URL encodes the active wind preset and all multi-directional wind parameters

## v2 Requirements

### Export

- **EXPO-01**: User can export an animated GIF or video loop
- **EXPO-02**: User can copy an embed/iframe snippet for web use

### Advanced Visual

- **VISU-05**: Surface normal map detail (micro-wrinkle depth without geometry cost)
- **VISU-06**: Subsurface scattering approximation

### Presets

- **PRES-01**: User can browse and load user-saved named parameter presets
- **PRES-02**: User can save current configuration as a named preset

## Out of Scope

| Feature | Reason |
|---------|--------|
| Code / shader editor | UI-only for motion designers; no-code is the product identity |
| Node graph editor | High complexity; wrong tool for the target audience |
| File export (GLTF/OBJ) | Motion designer audience; shareable URL is the output format |
| Raster texture upload | Procedural-only to keep materials URL-serializable |
| User accounts / backend | No backend for v1; URL is the persistence layer |
| Mobile / touch support | Web desktop-first; motion designers use desktop workstations |
| Collaborative editing | High complexity; not needed for individual motion design workflow |
| Game engine integration | Different audience; not in scope for this tool |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| PREV-01 | Phase 1 | Complete |
| PREV-02 | Phase 1 | Complete |
| PREV-03 | Phase 2 | Complete |
| MOTI-01 | Phase 2 | Complete |
| MOTI-02 | Phase 2 | Complete |
| MOTI-03 | Phase 2 | Complete |
| MOTI-04 | Phase 2 | Complete |
| GEOM-01 | Phase 2 | Complete |
| GEOM-02 | Phase 2 | Complete |
| GEOM-03 | Phase 2 | Complete |
| VISU-01 | Phase 3 | Complete |
| VISU-02 | Phase 3 | Complete |
| VISU-03 | Phase 3 | Complete |
| VISU-04 | Phase 3 | Complete |
| LGHT-01 | Phase 3 | Complete |
| LGHT-02 | Phase 3 | Complete |
| UX-03 | Phase 3 | Complete |
| UX-04 | Phase 3 | Complete |
| UX-01 | Phase 4 | Complete |
| UX-02 | Phase 4 | Complete |
| WIND-01 | Phase 5 | Complete |
| WIND-02 | Phase 5 | Complete |
| WIND-03 | Phase 5 | Complete |
| WIND-04 | Phase 5 | Complete |
| FABR-01 | Phase 6 | Complete |
| FABR-02 | Phase 6 | Complete |
| FABR-03 | Phase 7 | Pending |
| SHAD-01 | Phase 7 | Pending |
| SHAD-02 | Phase 7 | Pending |
| SHAD-03 | Phase 7 | Pending |
| SHAD-04 | Phase 7 | Pending |
| UX-05 | Phase 8 | Pending |
| MDIR-01 | Phase 9 | Pending |
| MDIR-02 | Phase 9 | Pending |
| MDIR-03 | Phase 10 | Pending |
| MDIR-04 | Phase 10 | Pending |
| MDIR-05 | Phase 10 | Pending |
| WPRE-01 | Phase 11 | Pending |
| WPRE-02 | Phase 11 | Pending |
| WPRE-03 | Phase 11 | Pending |
| WPRE-04 | Phase 12 | Pending |

**Coverage:**
- v1 requirements: 20 total — mapped to phases: 20
- v1.1 requirements: 12 total — mapped to phases: 12
- v1.2 requirements: 9 total — mapped to phases: 9
- Unmapped: 0

---
*Requirements defined: 2026-03-19*
*Last updated: 2026-03-22 — v1.2 traceability complete; MDIR-01–05 mapped to Phases 9–10, WPRE-01–04 mapped to Phases 11–12*
