# Roadmap: 3D Material Editor

## Overview

Build a browser-based cloth material editor in four dependency-ordered phases. Phase 1 establishes the WebGL rendering foundation everything else runs on. Phase 2 brings the cloth to life with physics-driven continuous animation and geometry controls. Phase 3 wires all material and lighting parameters to an interactive control panel. Phase 4 closes the core loop with shareable URL persistence. When Phase 4 is done, a motion designer can open the tool, tune a convincing animated cloth, and share it via link — no code required.

Milestone v1.1 (Phases 5-8) adds fabric realism: turbulent wind physics, fabric-type presets with distinct physics and shading per type, and a v2 URL codec that encodes the new parameters backwards-compatibly.

Milestone v1.2 (Phases 9-12) makes wind feel alive: GLSL uniform migration to support multi-source wind arrays, CPU drift animation and user controls, named wind presets (Calm Breeze, Crosswind, Storm), and a URL codec v3 that encodes all new wind parameters backwards-compatibly.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Renderer Foundation** - WebGL canvas with correct rendering, DPI scaling, color space, and orbit controls (completed 2026-03-20)
- [ ] **Phase 2: Cloth Physics and Geometry** - Continuously animated cloth mesh with motion and geometry controls
- [ ] **Phase 3: Material and Lighting Controls** - Full visual parameter panel: color, sheen, roughness, pattern, lighting, reset, labels
- [x] **Phase 4: URL Persistence** - Shareable URL that fully restores the exact cloth configuration (completed 2026-03-22)
- [x] **Phase 5: Turbulent Wind Physics** - Noise-based turbulent cloth motion with intensity and speed controls (completed 2026-03-23)
- [ ] **Phase 6: Fabric Preset State and Physics** - Silk/Denim/Canvas/Velvet preset buttons that apply distinct physics profiles
- [ ] **Phase 7: Per-Fabric Shader Realism** - Visually distinct shader per fabric type: silk sheen, denim weave, velvet nap, canvas matte
- [ ] **Phase 8: URL Codec v2** - Backwards-compatible URL encoding of fabric type and new v1.1 parameters
- [ ] **Phase 9: GLSL Multi-Source Wind Array** - Replace single wind direction uniform with uWindDirs[4] array and displacement loop in vertex shader
- [ ] **Phase 10: CPU Wind Drift and Source Controls** - Direction drift animation, spread computation, source count wiring, and control panel sliders
- [ ] **Phase 11: Named Wind Presets** - Calm Breeze / Crosswind / Storm config objects with preset buttons and visual calibration
- [ ] **Phase 12: URL Codec v3** - Backwards-compatible URL encoding of all v1.2 multi-directional wind parameters

## Phase Details

### Phase 1: Renderer Foundation
**Goal**: A working WebGL canvas displays a static cloth mesh with correct color rendering, HiDPI clarity, and interactive camera controls
**Depends on**: Nothing (first phase)
**Requirements**: PREV-01, PREV-02
**Success Criteria** (what must be TRUE):
  1. User sees a 3D cloth mesh rendered in the browser with no install required
  2. User can rotate and zoom the camera with mouse or trackpad and the view responds smoothly
  3. The rendered cloth looks visually correct on HiDPI screens — sharp, not blurry
  4. The canvas resizes correctly when the browser window is resized
**Plans**: 1 plan
Plans:
- [ ] 01-01-PLAN.md — Scaffold project + build full-viewport WebGL canvas with cloth mesh and orbit controls

### Phase 2: Cloth Physics and Geometry
**Goal**: The cloth animates continuously with wind-driven wave motion, and users can control motion behavior and panel geometry through sliders
**Depends on**: Phase 1
**Requirements**: PREV-03, MOTI-01, MOTI-02, MOTI-03, MOTI-04, GEOM-01, GEOM-02, GEOM-03
**Success Criteria** (what must be TRUE):
  1. Cloth animates continuously in a wind-like wave pattern without any user input
  2. User can change wave frequency and amplitude sliders and see the cloth motion change immediately
  3. User can change flutter speed and wind direction sliders and see corresponding cloth behavior change
  4. User can adjust panel width and height and the cloth mesh resizes accordingly
  5. User can select a geometry preset (flag, banner, draped panel) and the cloth shape changes
**Plans**: 4 plans
Plans:
- [x] 02-01-PLAN.md — Implement useFrame wave loop in ClothMesh + lift state to App + wire Scene props
- [x] 02-02-PLAN.md — Build ControlPanel component with sliders and preset selector, wire to App
- [x] 02-03-PLAN.md — Visual verification of complete Phase 2 (checkpoint)
- [x] 02-04-PLAN.md — Fix ClothMesh test suite axis mismatch (gap closure)

### Phase 3: Material and Lighting Controls
**Goal**: Users can tune every visual property of the cloth — color, surface finish, fabric pattern, and lighting — through a labeled control panel with a reset button
**Depends on**: Phase 2
**Requirements**: VISU-01, VISU-02, VISU-03, VISU-04, LGHT-01, LGHT-02, UX-03, UX-04
**Success Criteria** (what must be TRUE):
  1. User can set cloth color with a color picker and see the cloth update in real time
  2. User can adjust roughness and sheen sliders and see the cloth surface change from matte to glossy to lustrous
  3. User can select a fabric pattern type (silk, denim, canvas) and the cloth surface texture updates
  4. User can switch the HDRI environment map and the cloth reflections change to match the new lighting
  5. User can click a reset button and all parameters return to their default values in one action
**Plans**: 3 plans
Plans:
- [x] 03-01-PLAN.md — Material rendering pipeline: MeshPhysicalMaterial upgrade, useWeaveTexture hook, HDRI Environment, Phase 3 state
- [x] 03-02-PLAN.md — Control panel UI: Material section, Lighting section, Reset button, tests
- [x] 03-03-PLAN.md — Visual verification of complete Phase 3 (checkpoint)

### Phase 4: URL Persistence
**Goal**: The complete cloth configuration can be shared as a URL that reproduces the exact material when opened
**Depends on**: Phase 3
**Requirements**: UX-01, UX-02
**Success Criteria** (what must be TRUE):
  1. User can copy a shareable URL from the tool with a single button click
  2. Opening a shared URL in a fresh browser tab reproduces the exact same cloth — same motion, color, geometry, and lighting
  3. The URL is compact enough to share in a chat message or email without being truncated
**Plans**: 3 plans
Plans:
- [x] 04-01-PLAN.md — TDD binary URL codec: encode/decode 19 parameters as float32 + version byte + base64url
- [x] 04-02-PLAN.md — Wire URL persistence into App.tsx + Share button in ControlPanel
- [x] 04-03-PLAN.md — Visual verification of complete Phase 4 (checkpoint)

### Phase 5: Turbulent Wind Physics
**Goal**: Fabric moves with organic, unpredictable turbulence driven by simplex noise instead of a mechanical sine wave, with user controls for intensity and speed
**Depends on**: Phase 4
**Requirements**: WIND-01, WIND-02, WIND-03, WIND-04
**Success Criteria** (what must be TRUE):
  1. User sees fabric motion that feels organic and irregular — no visible repeating wave cycle
  2. User can drag the turbulence intensity slider and the cloth motion shifts from gentle flutter to chaotic churn
  3. User can drag the wind speed slider and the tempo of the turbulent motion increases or decreases noticeably
  4. User sees large slow gusts and small fast ripples simultaneously — the motion has visible layered complexity
**Plans**: 2 plans
Plans:
- [x] 05-01-PLAN.md — GPU shader migration: move all displacement to GLSL vertex shader with fBM simplex noise turbulence
- [x] 05-02-PLAN.md — Wind section UI in ControlPanel + visual verification checkpoint

### Phase 6: Fabric Preset State and Physics
**Goal**: Four named fabric presets (Silk, Denim, Canvas, Velvet) each apply a distinct physics profile, making cloth behavior immediately and visibly different between fabric types
**Depends on**: Phase 5
**Requirements**: FABR-01, FABR-02
**Success Criteria** (what must be TRUE):
  1. User sees four fabric type buttons (Silk, Denim, Canvas, Velvet) and can click any to switch the active type
  2. Switching to Silk produces noticeably lighter, faster-responding cloth motion compared to Canvas or Denim
  3. Switching to Denim or Canvas produces visibly stiffer cloth that resists the wind more than Silk
  4. Switching to Velvet produces heavier cloth with dampened, slower-settling motion
**Plans**: 1 plan
Plans:
- [ ] 06-01-PLAN.md — Refactor physics prop grouping, consolidate weavePreset to fabricType, add FABRIC_PRESETS config map, wire Fabric ButtonGroup

### Phase 7: Per-Fabric Shader Realism
**Goal**: Each fabric type renders with a visually distinct shader that communicates the physical character of that fabric to a first-time user
**Depends on**: Phase 6
**Requirements**: FABR-03, SHAD-01, SHAD-02, SHAD-03, SHAD-04
**Success Criteria** (what must be TRUE):
  1. Silk fabric renders with a tight directional highlight that shifts as the cloth moves — it reads as silky without being told what it is
  2. Velvet fabric renders with a wide retroreflective sheen at cloth edges — it reads as fabric nap
  3. Denim fabric renders with visible weave texture and high roughness — it reads as stiff woven cloth
  4. Canvas fabric renders as distinctly more matte than denim — two otherwise similar fabrics are visually distinguishable
  5. Switching between any two fabric types produces an immediate, clearly visible change in surface appearance
**Plans**: TBD

### Phase 8: URL Codec v2
**Goal**: Shared URLs encode the complete v1.1 material state including fabric type, and all existing v1.0 shared URLs continue to load correctly
**Depends on**: Phase 7
**Requirements**: UX-05
**Success Criteria** (what must be TRUE):
  1. User shares a URL after selecting Velvet preset and the recipient opens it and sees Velvet — not a default fabric type
  2. A v1.0 shared URL (without fabric type encoded) opens in the updated tool and loads correctly with sensible defaults for new fields
  3. The v2 URL is still compact enough to share in a chat message without truncation
**Plans**: TBD

### Phase 9: GLSL Multi-Source Wind Array
**Goal**: The vertex shader supports up to four simultaneous wind sources — the existing single-direction uniform is replaced with an array so multi-source displacement is physically possible
**Depends on**: Phase 8
**Requirements**: MDIR-01, MDIR-02
**Success Criteria** (what must be TRUE):
  1. User sees cloth with two or more active wind sources producing wrinkles in more than one orientation simultaneously — interference patterns are visually present
  2. Cloth direction changes are visible as a traveling ripple across the surface — not an instantaneous snap
  3. With source count set to 1, behavior is identical to the previous single-source turbulence — no regression
  4. With source count set to 4, cloth surface shows competing pull directions and does not collapse to a uniform wave
**Plans**: TBD

### Phase 10: CPU Wind Drift and Source Controls
**Goal**: Wind directions drift organically over time driven by CPU animation, and users can control spread angle, drift speed, and number of active sources through sliders
**Depends on**: Phase 9
**Requirements**: MDIR-03, MDIR-04, MDIR-05
**Success Criteria** (what must be TRUE):
  1. With no user interaction, wind direction visibly shifts over time — cloth adjusts gradually with no abrupt jumps
  2. User can drag the direction spread slider from tight to wide and see cloth wrinkle orientations fan out from nearly parallel to strongly competing
  3. User can drag the direction shift speed slider from slow to fast and see how quickly the wind direction evolves change accordingly
  4. User can change the source count control from 1 to 4 and observe more simultaneous wrinkle orientations with each increment
**Plans**: TBD

### Phase 11: Named Wind Presets
**Goal**: Three named presets (Calm Breeze, Crosswind, Storm) let users instantly access expressive wind states from gentle to dramatic without manual slider tuning
**Depends on**: Phase 10
**Requirements**: WPRE-01, WPRE-02, WPRE-03
**Success Criteria** (what must be TRUE):
  1. User sees three wind preset buttons (Calm Breeze, Crosswind, Storm) and clicking any immediately updates all wind parameters at once
  2. Activating Storm produces visibly dramatic motion — cloth is pulled in competing directions simultaneously with high energy
  3. Activating Calm Breeze produces gentle, mostly-predictable motion with only subtle directional variation — clearly calmer than Crosswind
  4. Activating Crosswind produces motion that reads as a steady directional force from one side — distinct from both Storm and Calm Breeze
**Plans**: TBD

### Phase 12: URL Codec v3
**Goal**: Shared URLs encode all v1.2 wind parameters, and all existing v1.0 and v1.1 shared URLs continue to load correctly
**Depends on**: Phase 11
**Requirements**: WPRE-04
**Success Criteria** (what must be TRUE):
  1. User activates Storm preset and shares the URL — the recipient opens it and sees Storm with all wind parameters restored correctly
  2. A v1.0 or v1.1 shared URL opens in the updated tool and loads correctly with sensible defaults for new v1.2 fields
  3. The v3 URL is still compact enough to share in a chat message without truncation
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 12

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Renderer Foundation | 1/1 | Complete   | 2026-03-20 |
| 2. Cloth Physics and Geometry | 3/4 | In Progress|  |
| 3. Material and Lighting Controls | 2/3 | In Progress|  |
| 4. URL Persistence | 3/3 | Complete   | 2026-03-22 |
| 5. Turbulent Wind Physics | 2/2 | Complete   | 2026-03-23 |
| 6. Fabric Preset State and Physics | 0/1 | Not started | - |
| 7. Per-Fabric Shader Realism | 0/TBD | Not started | - |
| 8. URL Codec v2 | 0/TBD | Not started | - |
| 9. GLSL Multi-Source Wind Array | 0/TBD | Not started | - |
| 10. CPU Wind Drift and Source Controls | 0/TBD | Not started | - |
| 11. Named Wind Presets | 0/TBD | Not started | - |
| 12. URL Codec v3 | 0/TBD | Not started | - |
