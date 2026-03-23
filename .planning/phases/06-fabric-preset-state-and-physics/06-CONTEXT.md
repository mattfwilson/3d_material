# Phase 6: Fabric Preset State and Physics - Context

**Gathered:** 2026-03-23
**Status:** Ready for planning

<domain>
## Phase Boundary

Four named fabric preset buttons (Silk, Denim, Canvas, Velvet) that apply a distinct physics profile when clicked — motion params change immediately and visibly, making each fabric type feel physically different. The existing `weavePreset` state field is consolidated into `fabricType` at the start of this phase. Shader realism per fabric type (silk sheen, velvet nap, denim weave texture) is explicitly deferred to Phase 7.

</domain>

<decisions>
## Implementation Decisions

### Physics scope

- **D-01:** A fabric preset controls all five motion parameters: `frequency`, `amplitude`, `flutterSpeed`, `turbulenceIntensity`, and `windSpeed`. Each fabric type has a full physics profile object covering all five values.
- **D-02:** Claude's discretion on exact numeric values per preset — success criteria are the constraint: Silk must feel noticeably lighter/faster than Canvas or Denim; Velvet must feel heavier with dampened slower-settling motion; Canvas and Denim must feel stiffer/more wind-resistant than Silk.

### Preset→slider interaction

- **D-03:** Selecting a fabric preset writes its physics values directly into the five motion sliders. The sliders remain fully editable afterward — user can adjust any value freely after selecting a preset. No "active preset" tracking state, no modifier indicator.
- **D-04:** Clean override model: preset selection is a one-shot setter. The fabric type button group shows which preset was last selected (ButtonGroup active state) but the motion sliders are independent from that point.

### fabricType consolidation

- **D-05:** `weavePreset: 'silk' | 'denim' | 'canvas'` is removed and replaced by `fabricType: 'silk' | 'denim' | 'canvas' | 'velvet'` in App state, DEFAULTS, and ControlPanel.
- **D-06:** All four fabric types present from Phase 6: Silk, Denim, Canvas, Velvet.
- **D-07:** The three manual weave sliders (`weaveScale`, `weaveDepth`, `weaveAngle`) are hidden from the ControlPanel UI in Phase 6 — fabric preset is the only control. The per-fabric texture default values (scale/depth/angle) remain in the preset config objects as internal data for Phase 7 to build on. The state fields themselves may stay in App or be removed — Claude's discretion.
- **D-08:** Per-fabric texture defaults (weaveScale/Depth/Angle) from the existing `WEAVE_PRESETS` map carry over as internal config. Velvet gets placeholder texture values for Phase 6; Phase 7 will define Velvet's actual shader.

### ControlPanel UI

- **D-09:** The fabric preset buttons replace the existing weave ButtonGroup in the Material section — same location, same visual pattern. No new top-level section is added. The button group expands from 3 buttons (Silk/Denim/Canvas) to 4 (Silk/Denim/Canvas/Velvet).
- **D-10:** The manual weave sliders below the ButtonGroup are removed or hidden from the Material section in Phase 6.

### v1.1 arch compliance

- **D-11:** Physics params are grouped as a single object prop passed to ClothMesh (not individually) — implement the grouped prop shape as part of this phase. This is the Phase 6 entry point for the "physics params as grouped object" arch decision from STATE.md.
- **D-12:** URL codec is NOT touched in Phase 6 — `fabricType` URL encoding is deferred to Phase 8 (URL Codec v2). The existing codec continues to function; `fabricType` is not URL-persisted until Phase 8.

### Claude's Discretion

- Exact numeric physics values per fabric preset (within the behavioral success criteria constraints above)
- Whether `weaveScale/Depth/Angle` state fields are removed from App.tsx or kept as hidden internal state
- Velvet placeholder texture values (scale/depth/angle) for Phase 6 — Phase 7 will fully define its shader
- Whether physics grouping introduces a new `PhysicsProps` type or just an inline object shape

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Current app state and physics implementation
- `src/App.tsx` — DEFAULTS const, all state fields, weavePreset/WEAVE_PRESETS pattern to migrate, how props flow to ClothMesh and ControlPanel. Phase 6 modifies the fabricType field, DEFAULTS, and handler here.
- `src/components/ClothMesh.tsx` — Current individual props interface. Physics grouping migration happens here. All five motion uniform params (frequency, amplitude, flutterSpeed, turbulenceIntensity, windSpeed) are current targets.
- `src/components/ControlPanel.tsx` — Existing Material section layout, ButtonGroup usage (weavePreset), and how slider sections are structured. The weave ButtonGroup is the direct replacement target.

### Architecture constraints
- `.planning/STATE.md` §Critical Decisions for v1.1 — locked decisions: fabricType consolidation at Phase 6 start, physics params as grouped object, pre-create MeshPhysicalMaterial per type (Phase 7 concern but worth noting), URL codec v2 at Phase 8 only.

### Phase 5 context (upstream)
- `.planning/phases/05-turbulent-wind-physics/05-CONTEXT.md` — Turbulence decisions (D-08 through D-20) — especially D-10 (chaos mode beyond 1.0) and D-12/D-13 (windSpeed vs flutterSpeed independence). Per-fabric turbulence profiles are in scope for Phase 6 via D-01.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ButtonGroup` in `ControlPanel.tsx` — existing 3-button group for weavePreset (Silk/Denim/Canvas). Extend to 4 buttons for fabricType. Already supports `labels` prop for display overrides.
- `WEAVE_PRESETS` in `App.tsx` — existing per-fabric texture config map (scale/depth/angle). Pattern for the new `FABRIC_PHYSICS` config map (adding all five motion params per fabric type).
- `handleWeavePresetChange` in `App.tsx` — existing pattern for preset handler that sets multiple state fields. The new `handleFabricTypeChange` follows this exact pattern but sets 5 motion params instead of 3 texture params.

### Established Patterns
- Props passed to ClothMesh individually today — Phase 6 groups physics params into an object following the v1.1 arch decision. This is a refactor step at Phase 6 start before adding new functionality.
- Refs pattern in ClothMesh.tsx — `turbulenceIntensityRef`, `windSpeedRef`, etc. The grouped physics prop will still need individual refs for the useFrame reads.
- DEFAULTS const in App.tsx — `fabricType` default (likely `'canvas'` as the most neutral starting point) replaces `weavePreset` default.

### Integration Points
- `handleFabricTypeChange` in App.tsx writes to: `fabricType` + all 5 motion state fields
- `ControlPanel` receives `fabricType` + `onFabricTypeChange` replacing `weavePreset` + `onWeavePresetChange`
- ClothMesh physics prop grouping: `physics={{ frequency, amplitude, flutterSpeed, turbulenceIntensity, windSpeed }}` (or similar object shape)
- The three weave sliders (weaveScale/Depth/Angle) are passed to ControlPanel today — these are removed/hidden from the panel but Scene/ClothMesh may still use their values internally for normalMap scale

</code_context>

<specifics>
## Specific Ideas

- The behavioral bar for "distinctly different" between fabric types is the success criteria in ROADMAP.md Phase 6 — use it directly as the calibration target for physics values
- weave texture rendering (normalMap) is unchanged by Phase 6 — ClothMesh still uses weaveDepth for normal scale; Phase 6 just stops exposing those sliders to the user
- The physics grouping refactor (D-11) should happen as the first plan in Phase 6 before adding fabricType preset logic — clean separation of concerns

</specifics>

<deferred>
## Deferred Ideas

- URL encoding of `fabricType` — Phase 8 (URL Codec v2)
- Per-fabric shader realism (silk anisotropy, velvet sheen, denim weave texture, canvas matte) — Phase 7
- Manual per-fabric slider overrides after preset selection — not planned; user can edit sliders freely but there's no dedicated "custom" fabric state
- Exposing weaveScale/Depth/Angle to the user again after Phase 7 — not discussed, potential v2 feature

</deferred>

---

*Phase: 06-fabric-preset-state-and-physics*
*Context gathered: 2026-03-23*
