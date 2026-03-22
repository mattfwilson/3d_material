# Roadmap: 3D Material Editor

## Overview

Build a browser-based cloth material editor in four dependency-ordered phases. Phase 1 establishes the WebGL rendering foundation everything else runs on. Phase 2 brings the cloth to life with physics-driven continuous animation and geometry controls. Phase 3 wires all material and lighting parameters to an interactive control panel. Phase 4 closes the core loop with shareable URL persistence. When Phase 4 is done, a motion designer can open the tool, tune a convincing animated cloth, and share it via link — no code required.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Renderer Foundation** - WebGL canvas with correct rendering, DPI scaling, color space, and orbit controls (completed 2026-03-20)
- [ ] **Phase 2: Cloth Physics and Geometry** - Continuously animated cloth mesh with motion and geometry controls
- [ ] **Phase 3: Material and Lighting Controls** - Full visual parameter panel: color, sheen, roughness, pattern, lighting, reset, labels
- [x] **Phase 4: URL Persistence** - Shareable URL that fully restores the exact cloth configuration (completed 2026-03-22)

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

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Renderer Foundation | 1/1 | Complete   | 2026-03-20 |
| 2. Cloth Physics and Geometry | 3/4 | In Progress|  |
| 3. Material and Lighting Controls | 2/3 | In Progress|  |
| 4. URL Persistence | 3/3 | Complete   | 2026-03-22 |
