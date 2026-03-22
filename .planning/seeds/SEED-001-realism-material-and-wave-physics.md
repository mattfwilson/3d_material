---
id: SEED-001
status: dormant
planted: 2026-03-22
planted_during: v1.0 milestone — Phase 04 (url-persistence) complete
trigger_when: dedicated visual/physics polish milestone
scope: Large
---

# SEED-001: Make the material look more realistic and the wave physics more natural

## Why This Matters

The waving motion currently feels mechanical — a single sine wave driving cloth movement
doesn't capture how real fabric behaves. Similarly the material, while using
MeshPhysicalMaterial with sheen, lacks the depth of real cloth (subsurface scattering,
anisotropic fibers, multi-layered weave response to light). Making both feel alive is the
difference between a demo and a convincing cloth simulator.

## When to Surface

**Trigger:** Dedicated visual/physics polish milestone

This seed should be presented during `/gsd:new-milestone` when the milestone
scope matches any of these conditions:
- Milestone is focused on visual quality, realism, or polish
- Milestone references cloth physics, simulation, or natural motion
- Milestone targets "production-ready" or "demo-quality" output
- Core features are stable and the next step is raising the quality bar

## Scope Estimate

**Large** — This is a full milestone of work. Realistic cloth material likely requires
custom shader work (anisotropic reflectance, subsurface scattering, fiber micro-detail).
Natural wave physics likely requires replacing the single-sine approach with multi-wave
superposition, damping, and possibly Verlet/spring simulation for secondary motion.
Deep rendering research needed before implementation.

## Breadcrumbs

Related code and decisions found in the current codebase:

- `src/components/ClothMesh.tsx:51-69` — current wave animation: single `sin(x*freq + t)*amplitude` per vertex, writes Y crease + Z wave. This is the physics to replace.
- `src/components/ClothMesh.tsx:79-85` — current material: `meshPhysicalMaterial` with roughness, sheen, sheenRoughness=0.3, metalness=0. Starting point for realism work.
- `src/App.tsx:30` — `roughness: 0.6` default — exposed as a control but limited to one axis of material realism.
- `src/components/ControlPanel.tsx:148-162` — Material section has Roughness slider; will need expansion for realistic material controls (anisotropy, transmission, etc.).
- `src/hooks/useWeaveTexture.ts:19` — weave texture uses perpendicular sine waves for warp+weft pattern — relevant to material micro-detail approach.
- `.planning/research/PITFALLS.md` — likely contains notes on physics/rendering tradeoffs from initial research.
- `.planning/research/FEATURES.md` — original feature research may have deferred realism items.

## Notes

Currently all 4 phases of v1.0 are complete (renderer foundation, controls, material,
URL persistence). The app works. The next natural quality leap is making it feel real.
The wave is driven by `useFrame` with `elapsedTime * flutterSpeed` — replacing this with
multi-frequency superposition or a proper cloth simulation would be the physics win.
For material realism, Three.js MeshPhysicalMaterial supports anisotropy, transmission,
and iridescence which are all unexplored.
