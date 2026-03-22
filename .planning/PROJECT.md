# 3D Material Editor

## What This Is

A browser-based tool for motion designers to create and edit procedurally-defined 3D materials — specifically cloth-like surfaces such as flags, banners, and fabric panels. Users tune visual, motion, geometry, and lighting properties through a sliders-and-controls UI with a real-time 3D preview. Finished materials are shareable via URL.

## Core Value

A motion designer can open the tool, dial in a convincing animated cloth material with no code, and instantly share it with a colleague or client via link.

## Current Milestone: v1.0 Core Editor

**Goal:** Ship a fully functional browser-based cloth material editor with real-time 3D preview, all motion/visual/geometry/lighting controls, and shareable URL.

**Target features:**
- Real-time animated cloth/flag WebGL canvas with orbit controls
- Motion, visual, geometry, and lighting sliders
- Shareable URL encoding full material state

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

### Out of Scope

- Code/shader editor — UI-only for v1; power-user editing deferred
- Node graph editor — higher complexity, not needed for motion designers
- File export (JSON, GLTF) — shareable URL is sufficient for v1
- Game engine integration — motion designer audience, not game devs
- Mobile / touch — web desktop-first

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

---
*Last updated: 2026-03-22 — Phase 4 complete: URL persistence (binary base64url codec, App mount-time hydration, debounced hash writes, Share button) + 73/73 tests passing. All v1.0 requirements validated.*
