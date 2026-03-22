# Technology Stack

**Project:** 3D Material Editor (Cloth/Flag Simulation)
**Researched:** 2026-03-19 (v1.0) / 2026-03-22 (v1.1 additions)
**Research mode:** v1.1 section verified with WebSearch, WebFetch, direct file reads.

---

## v1.1 Fabric Realism — New Dependencies Only

> The existing stack is validated. This section documents only what is **added** for v1.1.
> Existing: React 19, React Three Fiber ^9.5, Three.js ^0.183, @react-three/drei ^10.7.7, Tailwind 4, Vite 8, Vitest 4.

### New Runtime Dependencies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `simplex-noise` | ^4.0.3 | Turbulent wind physics — supplies 2D noise values for per-vertex displacement in the CPU Verlet loop | Zero dependencies, 2KB gzipped, native ESM + TypeScript, ~73M 2D samples/sec. Tree-shakeable: only `createNoise2D` is imported. v4 functional API (`createNoise2D()`) is idiomatic with the project's ESM-first Vite setup. Last release July 2024. |
| `three-custom-shader-material` | ^6.4.0 | Inject per-fabric GLSL fragments into MeshPhysicalMaterial without replacing its PBR lighting | Peer dep `three >= 0.159` — fully compatible with project's `^0.183`. v6 has negligible init cost. Exposes `csm_DiffuseColor`, `csm_Roughness`, vertex position hooks. Works as JSX material in R3F identically to `<meshPhysicalMaterial>`. |

### No New Dependencies Required For

| Feature | Reason |
|---------|--------|
| Fabric physics (stiffness / damping / weight) | Plain numeric multipliers in the existing CPU Verlet loop — code-only change |
| Named fabric presets (Silk / Denim / Canvas / Velvet) | TypeScript `const` maps bundled as data; slots into existing `urlCodec.ts` |
| Silk shader | `sheen`, `sheenColor`, `sheenRoughness` already wired in `ClothMesh.tsx` — tuning only |
| Denim shader | `roughness` + `normalMap` already wired in `ClothMesh.tsx` — tuning only |
| Canvas shader | Same as denim, different normalScale and roughness values |
| Velvet shader | Needs CSM (above) for rim-darkening GLSL term; base sheen properties alone are insufficient for nap effect |

### Installation (v1.1 additions only)

```bash
npm install simplex-noise three-custom-shader-material
```

No new dev dependencies. `three-custom-shader-material` ships its own TypeScript declarations. `@types/three` already covers all Three.js types.

---

### Alternatives Considered (v1.1)

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| `simplex-noise` ^4.0.3 | `three/addons/math/SimplexNoise.js` (bundled) | Only if zero new packages is a hard constraint; trade-offs: class-based API, no seeding support, no TypeScript types, 2005-era implementation |
| `three-custom-shader-material` ^6.4.0 | `material.onBeforeCompile` | Never for this project — onBeforeCompile requires regex-patching compiled shader strings, fragile across Three.js minor versions, incompatible with Vite HMR |
| `three-custom-shader-material` ^6.4.0 | Full custom `ShaderMaterial` | Only if PBR lighting were being replaced entirely; not applicable here — the goal is to extend, not replace |

### What NOT to Use (v1.1)

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `noisejs` (josephg) | CommonJS only, no TypeScript, last commit 2013 | `simplex-noise` ^4 |
| `@react-three/drei` `shaderMaterial` for fabric effects | Replaces the entire material — loses PBR sheen/roughness pipeline already wired in ClothMesh.tsx | `three-custom-shader-material` wrapping `MeshPhysicalMaterial` |
| GPU compute / WebGL noise textures | Overkill — simulation is CPU-side Verlet; switching to GPU requires full architecture change | CPU-side `simplex-noise` sampling in `useFrame` |
| `lamina` (pmndrs) | Archived/unmaintained since 2023; CSM is the maintained successor | `three-custom-shader-material` |
| `open-simplex-noise` | Less maintained, larger bundle, no practical advantage for 2D wind sampling | `simplex-noise` |

### Version Compatibility (v1.1 additions)

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| `simplex-noise` ^4.0.3 | Vite 8, native ESM | No configuration needed; tree-shakeable |
| `three-custom-shader-material` ^6.4.0 | `three >= 0.159` | Project uses `^0.183` — fully in range |
| `three-custom-shader-material` ^6.4.0 | `react-three-fiber` ^9.x | No direct R3F peer dep; used as a JSX material value |

---

### Integration Points

**Noise in ClothMesh.tsx `useFrame` loop:**
`createNoise2D()` is called once outside the render loop (in a `useMemo` or module scope). Inside `useFrame`, per-vertex displacement samples `noise2D(rx * scale + t * turbulenceSpeed, ry * scale)` in place of `Math.sin(...)`. Multiple octaves (fBm — fractional Brownian motion) are composed with a simple hand-written loop adding `0.5 * noise2D(rx * 2 + t, ry * 2)` etc. No additional library needed.

**CSM in ClothMesh.tsx material JSX:**
When the active fabric preset is Velvet, replace `<meshPhysicalMaterial>` with `<CustomShaderMaterial baseMaterial={THREE.MeshPhysicalMaterial} fragmentShader={velvetNapGLSL} ...>`. All existing props (`sheen`, `sheenColor`, `roughness`, `normalMap`) pass through unchanged. The fragment shader only overrides `csm_DiffuseColor` with a rim-darkening/micro-fiber term.

**Presets in urlCodec.ts:**
A `fabricPreset` field (`'silk' | 'denim' | 'canvas' | 'velvet' | 'custom'`) is added to the serialized state. Selecting a preset writes physics profile + shader profile fields. Subsequent slider edits flip the field to `'custom'`.

---

### Sources (v1.1)

- https://github.com/jwagner/simplex-noise.js — v4.0.3, API, TypeScript support (HIGH — official repo, direct read)
- https://threejs.org/docs/pages/SimplexNoise.html — Three.js built-in SimplexNoise addon API (HIGH — official docs)
- https://raw.githubusercontent.com/FarazzShaikh/THREE-CustomShaderMaterial/master/package/package.json — v6.4.0, `peerDeps: three >= 0.159` (HIGH — direct package.json read)
- https://github.com/FarazzShaikh/THREE-CustomShaderMaterial — CSM capabilities for MeshPhysicalMaterial (HIGH — official repo)
- https://threejs.org/docs/api/en/materials/MeshPhysicalMaterial.html — sheen/sheenRoughness/sheenColor confirmed (HIGH — official docs)
- Project `package.json` — three ^0.183.2, R3F ^9.5.0, drei ^10.7.7 (HIGH — direct file read)
- Project `src/components/ClothMesh.tsx` — confirmed CPU Verlet sine-wave loop, MeshPhysicalMaterial with sheen wired (HIGH — direct file read)

---

## v1.0 Stack (validated)

> Original research from 2026-03-19. Preserved for reference. See phase completions for validation status.

**Confidence note:** v1.0 research was training-data only (no live verification). All v1.0 recommendations were subsequently validated through implementation in Phases 1-4.

### Core Rendering

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Three.js | ^0.183.2 | WebGL 3D rendering, mesh, shaders, lighting | De facto standard for browser 3D. Massive ecosystem, extensive cloth/geometry examples, active development. React Three Fiber wraps it cleanly. No install for end users. |
| React Three Fiber (R3F) | ^9.5.0 | Declarative Three.js in React | Turns Three.js scene graph into React components — makes cloth mesh + parameter binding idiomatic. State flows naturally from sliders into material uniforms. |
| @react-three/drei | ^10.7.7 | R3F helper primitives | Provides `<Environment>`, `<OrbitControls>`, postprocessing helpers out of the box. Eliminates boilerplate for lighting rigs and camera. |

### Physics / Cloth Simulation

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Custom CPU Verlet loop | — | Cloth/flag motion (wave, wind) | Procedural per-vertex displacement in `useFrame`. Deterministic, URL-serializable, visually controllable. No physics engine overhead. |

### UI Controls

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Custom Tailwind sliders | Tailwind ^4.2.2 | Parameter controls | Motion-designer-appropriate UI over Leva's dev-tool aesthetic. Built with Tailwind 4. |

### URL State Serialization

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| base64url + JSON | Browser built-in | Encode all state as a single `?s=` param | Implemented in `urlCodec.ts`. Compact, readable, no backend. |

### Application Framework

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| React | ^19.2.4 | Component model | R3F requires React. |
| Vite | ^8.0.1 | Build tooling | Fastest DX for browser-only tools. |
| TypeScript | ~5.9.3 | Type safety | Three.js full typings. Prevents uniform name typo silent failures. |

---

*Stack research for: 3D Material Editor — v1.1 Fabric Realism additions*
*Researched: 2026-03-22*
