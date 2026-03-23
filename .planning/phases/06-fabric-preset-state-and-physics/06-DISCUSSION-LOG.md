# Phase 6: Fabric Preset State and Physics - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-23
**Phase:** 06-fabric-preset-state-and-physics
**Areas discussed:** Physics scope, Preset→slider interaction, weavePreset migration, Fabric section UI

---

## Physics scope

| Option | Description | Selected |
|--------|-------------|----------|
| All motion sliders | Each preset sets frequency, amplitude, flutterSpeed, turbulenceIntensity, windSpeed | ✓ |
| Physics-feel subset | Presets only control amplitude, turbulenceIntensity, windSpeed | |
| New abstract params | Introduce stiffness/weight/damping multipliers that scale existing uniforms | |

**User's choice:** All motion sliders
**Notes:** Full physics profile per fabric type — all five motion params are owned by the preset.

---

## Preset→slider interaction

| Option | Description | Selected |
|--------|-------------|----------|
| Set values, stay editable | Preset writes values to sliders; sliders remain editable; no active-preset tracking | ✓ |
| Set values + active indicator | Preset writes values AND marks preset as active; highlight clears on slider edit | |
| Hidden multipliers on sliders | Presets apply invisible scaling factors without changing displayed slider values | |

**User's choice:** Set values, stay editable
**Notes:** Clean override model — no active-preset state to maintain. ButtonGroup shows last-selected fabric but motion sliders are independent.

---

## weavePreset migration

| Option | Description | Selected |
|--------|-------------|----------|
| Hide sliders — preset-only in Phase 6 | Remove weave sliders from UI; fabricType buttons only; texture defaults stay in config | ✓ |
| Keep sliders as overrides | fabricType replaces buttons but weaveScale/Depth/Angle sliders stay user-exposed | |
| Remove sliders entirely | Drop weaveScale/Depth/Angle from both state and UI completely | |

**User's choice:** Hide sliders — preset-only in Phase 6
**Notes:** Texture defaults remain internally for Phase 7. Slider fields may stay in state or be removed — Claude's discretion.

Follow-up: fabricType union question

| Option | Description | Selected |
|--------|-------------|----------|
| All four: Silk, Denim, Canvas, Velvet | fabricType = 'silk' \| 'denim' \| 'canvas' \| 'velvet' | ✓ |
| Replace Canvas with Velvet | Drop Canvas, use Velvet as 4th type | |

**User's choice:** All four
**Notes:** FABR-01 explicitly requires all four types.

---

## Fabric section UI placement

| Option | Description | Selected |
|--------|-------------|----------|
| Replace weave buttons in Material section | Old 3-button weave group becomes 4-button fabricType group, same location | ✓ |
| New Fabric section above Material | Add a new top-level Fabric section to ControlPanel | |

**User's choice:** Replace weave buttons in Material section
**Notes:** Same location, same ButtonGroup component pattern. Minimal change to panel structure.

---

## Claude's Discretion

- Exact numeric physics values per fabric preset (calibrated to success criteria)
- Whether weaveScale/Depth/Angle state fields are removed or kept hidden
- Velvet placeholder texture values for Phase 6
- PhysicsProps type shape for grouped prop

## Deferred Ideas

- URL encoding of fabricType — Phase 8
- Per-fabric shader realism — Phase 7
- Exposing weave sliders again post-Phase 7 — not planned, potential v2
