# Requirements: 3D Material Editor

**Defined:** 2026-03-19
**Core Value:** A motion designer can dial in a convincing animated cloth material with no code and instantly share it via link.

## v1 Requirements

### Core Preview

- [ ] **PREV-01**: User sees a real-time animated cloth/flag mesh in a 3D WebGL canvas at 60fps
- [ ] **PREV-02**: User can rotate and zoom the camera with mouse/trackpad (orbit controls)
- [ ] **PREV-03**: Cloth animates continuously without user interaction (always in motion)

### Motion / Physics

- [ ] **MOTI-01**: User can control wave frequency (oscillation speed) via slider
- [ ] **MOTI-02**: User can control wave amplitude (displacement distance) via slider
- [ ] **MOTI-03**: User can control flutter speed (animation playback rate) via slider
- [ ] **MOTI-04**: User can control wind direction (angle of simulated wind) via slider

### Visual Appearance

- [ ] **VISU-01**: User can set cloth base color via color picker
- [ ] **VISU-02**: User can control surface roughness (matte vs. glossy) via slider
- [ ] **VISU-03**: User can control specularity / sheen (fabric luster) via slider
- [ ] **VISU-04**: User can select fabric pattern/weave type (silk, denim, canvas) via control

### Geometry

- [ ] **GEOM-01**: User can control panel width and height via sliders
- [ ] **GEOM-02**: User can select geometry shape presets (flag, banner, draped panel)
- [ ] **GEOM-03**: User can add crease/fold to the cloth geometry via control

### Lighting

- [ ] **LGHT-01**: User sees cloth lit with ambient + key light with adjustable intensity
- [ ] **LGHT-02**: User can select/switch HDRI environment map for photorealistic lighting

### Core UX

- [ ] **UX-01**: User can copy a shareable URL that restores the exact material state
- [ ] **UX-02**: Opening a shared URL reproduces the exact cloth configuration
- [ ] **UX-03**: User can reset all parameters to defaults with a single button
- [ ] **UX-04**: All sliders display visible parameter labels and current values

## v2 Requirements

### Export

- **EXPO-01**: User can export an animated GIF or video loop
- **EXPO-02**: User can copy an embed/iframe snippet for web use

### Advanced Motion

- **MOTI-05**: User can control wind turbulence / gust intensity
- **MOTI-06**: User can set multiple simultaneous wave directions

### Advanced Visual

- **VISU-05**: Surface normal map detail (micro-wrinkle depth without geometry cost)
- **VISU-06**: Subsurface scattering approximation

### Presets

- **PRES-01**: User can browse and load named parameter presets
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
| PREV-01 | Phase 1 | Pending |
| PREV-02 | Phase 1 | Pending |
| PREV-03 | Phase 2 | Pending |
| MOTI-01 | Phase 3 | Pending |
| MOTI-02 | Phase 3 | Pending |
| MOTI-03 | Phase 3 | Pending |
| MOTI-04 | Phase 3 | Pending |
| VISU-01 | Phase 3 | Pending |
| VISU-02 | Phase 3 | Pending |
| VISU-03 | Phase 3 | Pending |
| VISU-04 | Phase 3 | Pending |
| GEOM-01 | Phase 3 | Pending |
| GEOM-02 | Phase 3 | Pending |
| GEOM-03 | Phase 3 | Pending |
| LGHT-01 | Phase 3 | Pending |
| LGHT-02 | Phase 3 | Pending |
| UX-01 | Phase 4 | Pending |
| UX-02 | Phase 4 | Pending |
| UX-03 | Phase 3 | Pending |
| UX-04 | Phase 3 | Pending |

**Coverage:**
- v1 requirements: 20 total
- Mapped to phases: 20
- Unmapped: 0 ✓

---
*Requirements defined: 2026-03-19*
*Last updated: 2026-03-19 after initial definition*
