# 3D Material Editor

## What This Is

A browser-based tool for motion designers to create and edit procedurally-defined 3D materials — specifically cloth-like surfaces such as flags, banners, and fabric panels. Users tune visual, motion, geometry, and lighting properties through a sliders-and-controls UI with a real-time 3D preview. Finished materials are shareable via URL.

## Core Value

A motion designer can open the tool, dial in a convincing animated cloth material with no code, and instantly share it with a colleague or client via link.

## Current Milestone: v1.2 Multi-Directional Wind

**Goal:** Wind feels alive — direction shifts organically over time, multiple simultaneous sources create dramatic interference patterns, and named presets give instant access to expressive states from Calm Breeze to Storm.

**Target features:**
- Wind direction that drifts and shifts over time (organic, not static)
- Multiple simultaneous wind sources (1–4) creating competing forces and interference patterns
- User controls: direction spread, shift speed, number of sources
- Named wind presets: Calm Breeze, Crosswind, Storm
- URL encoding of new wind parameters

## Upcoming: v1.1 Fabric Realism (in progress — Phases 5–8)

**Goal:** Make fabric feel physically convincing — turbulent wind simulation, fabric-type presets with per-material physics and visual shading, and shader realism that matches each fabric's character.

**Target features:**
- Noise-based turbulent wind physics (sporadic, natural motion — not sine waves)
- Fabric presets: Silk, Denim, Canvas, Velvet (tuned physics + shader per type)
- Fabric-specific physics properties: stiffness, weight, damping
- Shader realism per fabric type: silk sheen, denim weave, velvet nap

## Requirements

### Validated

- [x] Real-time 3D cloth/flag preview in the browser (WebGL) — Validated in Phase 1: scaffold-and-three-js-setup
- [x] Motion/physics controls: wave frequency, amplitude, flutter, wind direction — Validated in Phase 2: cloth-physics-and-geometry
- [x] Geometry controls: panel dimensions, shape, creases — Validated in Phase 2: cloth-physics-and-geometry
- [x] Sliders-and-controls UI — no code required (motion + geometry controls) — Validated in Phase 2: cloth-physics-and-geometry

### Validated

- [x] Visual appearance controls: HSL color, roughness, sheen, weave texture presets — Validated in Phase 3: material-and-lighting-controls
- [x] Lighting/shader controls: HDRI environment presets, environment intensity, MeshPhysicalMaterial — Validated in Phase 3: material-and-lighting-controls

### Validated

- [x] Shareable URL that encodes the full material definition — Validated in Phase 4: url-persistence

### Active (v1.1 — in progress)

- [ ] Noise-based turbulent wind physics replacing deterministic sine wave
- [ ] Fabric presets: Silk, Denim, Canvas, Velvet
- [ ] Per-fabric physics properties: stiffness, weight, damping
- [ ] Per-fabric shader realism: silk sheen, denim weave texture, velvet nap

### Active (v1.2 — planned)

- [ ] Wind direction shifts organically over time — cloth catches and adjusts with visible ripple
- [ ] Multiple simultaneous wind sources (1–4) creating interference patterns and competing forces
- [ ] User controls for direction spread, shift speed, and number of sources
- [ ] Named wind presets: Calm Breeze, Crosswind, Storm
- [ ] URL encodes new wind parameters for sharing

### Out of Scope

- Code/shader editor — UI-only for v1; power-user editing deferred
- Node graph editor — higher complexity, not needed for motion designers
- File export (JSON, GLTF) — shareable URL is sufficient for v1
- Game engine integration — motion designer audience, not game devs
- Mobile / touch — web desktop-first
- Non-fabric materials (wood, metal, stone) — fabric-first for v1.1

## Context

- Target users: motion designers creating cloth/flag animations for video, presentations, or web
- "Vector 3D" means procedurally defined — material is described by math, not raster textures or polygon meshes baked to pixels
- Cloth/flag is the primary metaphor — a flat surface that deforms and moves in a wind-like flow
- The shareable URL must encode all parameters so the exact material can be reproduced

## Constraints

- **Tech**: Web browser — must run without install; likely WebGL via Three.js or similar
- **UX**: No-code UI — sliders and controls only; must be approachable for non-developers
- **Format**: URL-based persistence — no backend/database for v1

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| WebGL for 3D rendering | Browser-native, no install required | — Pending |
| URL encoding for persistence | Shareable without accounts or backend | — Pending |
| Sliders-only editing | Motion designer audience — accessibility over power | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd:transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-03-22 — Milestone v1.2 Multi-Directional Wind initialized. v1.1 in progress (Phases 5–8). v1.2 active requirements added: shifting wind direction, multiple sources, spread/speed controls, named presets.*
