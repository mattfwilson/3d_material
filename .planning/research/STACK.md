# Technology Stack

**Project:** 3D Material Editor (Cloth/Flag Simulation)
**Researched:** 2026-03-19
**Research mode:** Training data only — WebSearch, WebFetch, and Bash were unavailable during this session. All findings are based on knowledge through August 2025. Flag for verification before finalizing.

---

## Recommended Stack

### Core Rendering

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Three.js | r168+ (latest) | WebGL 3D rendering, mesh, shaders, lighting | De facto standard for browser 3D. Massive ecosystem, extensive cloth/geometry examples, active development. React Three Fiber wraps it cleanly. No install for end users. |
| React Three Fiber (R3F) | 8.x | Declarative Three.js in React | Turns Three.js scene graph into React components — makes cloth mesh + parameter binding idiomatic. State flows naturally from sliders into material uniforms. |
| @react-three/drei | 9.x | R3F helper primitives | Provides `<Environment>`, `<OrbitControls>`, `<shaderMaterial>`, postprocessing helpers out of the box. Eliminates boilerplate for lighting rigs and camera. |

**Confidence:** HIGH — Three.js + R3F is the dominant 2024-2025 pattern for browser 3D tools. Verified by widespread ecosystem usage through training data cutoff.

### Physics / Cloth Simulation

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Custom GPU vertex shader | — | Cloth/flag motion (wave, wind) | For a flag/banner simulation driven by artist-facing sliders (frequency, amplitude, flutter), a procedural GLSL vertex shader is preferable to a physics engine. You encode the motion as sin/cos wave math parameterized by uniforms. No physics engine overhead, deterministic, easily URL-serializable, visually controllable. |

**Why NOT a physics engine (Cannon.js, Rapier, Ammo.js):**
- Physics engines produce non-deterministic simulation — two runs with the same parameters produce slightly different results, making URL-reproducible playback harder.
- Cloth physics in a physics engine requires constraint solving per frame (CPU or WASM), adding complexity and performance budget that is unnecessary when the "physics" is actually a flag waving in wind — an artistic effect, not a rigid-body simulation.
- Rapier (WASM) is excellent for game physics but is overkill and introduces binary dependency for what is fundamentally a shader animation problem.

**What the vertex shader approach looks like:**
The mesh is a subdivided `PlaneGeometry`. A vertex shader reads per-vertex UV coordinates and computes displacement as a sum of sin/cos terms modulated by user-controlled uniforms: `waveFrequency`, `waveAmplitude`, `windDirection`, `flutterSpeed`, `crease`. This is how motion graphics cloth is typically done (e.g., After Effects wave warp, Cinema4D cloth tag in "wind" mode). It is real-time, GPU-accelerated, and every parameter maps 1:1 to a URL query param.

**Confidence:** HIGH — this approach is the standard for artistic/non-simulation cloth in browser 3D.

### UI Controls

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Leva | 0.9.x | Sliders, color pickers, number inputs | Purpose-built for 3D/shader parameter tuning. Integrates directly with R3F projects. Produces a floating panel of controls with minimal setup. Cleaner API than Tweakpane for React projects. |

**Why NOT dat.gui:** Unmaintained (last release 2021), has known security advisories, superseded by Tweakpane and Leva.
**Why NOT Tweakpane:** Excellent library, but is framework-agnostic and requires manual binding to React state. Leva is React-native and produces cleaner code in an R3F project.
**Why NOT a custom slider component library (shadcn, MUI):** These require building the entire control panel manually. Leva gives you a working parameter panel in minutes and is the community standard for Three.js/R3F tooling.

**Confidence:** MEDIUM — Leva is the clear community choice for R3F projects as of late 2024. Verify that 0.9.x is still current; the package has had slow release cadence. If Leva is abandoned, Tweakpane with a thin React wrapper is the fallback.

### URL State Serialization

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Native URL / URLSearchParams | Browser built-in | Encode/decode all slider values as query params | No dependency needed. `?freq=0.8&amp;amp=1.2&amp;dir=45` is readable, copyable, bookmarkable. Each parameter is a named key matching the shader uniform name. |
| LZ-string (optional) | 1.4.4 | Compress URL if param count exceeds ~30 | If the parameter set grows large (texture patterns, per-segment overrides), base64+LZ compression can pack state into a single `?s=<hash>` param. Use only if raw URL exceeds ~2000 chars. |

**Why NOT localStorage:** Breaks shareability — the whole point of URL encoding is that a shared link reproduces the exact material.
**Why NOT a state management library for URL (nuqs, use-query-params):** These add dependency weight for something straightforward. A single `encodeState`/`decodeState` utility (~30 lines) is sufficient and has no dependency.

**Confidence:** HIGH — URLSearchParams is browser-native and unambiguously correct for no-backend shareable state.

### Application Framework

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| React | 18.x | Component model, state management | R3F requires React. React 18 concurrent features improve frame scheduling alongside WebGL render loop. |
| Vite | 5.x | Build tooling, dev server | Fastest DX for browser-only tools. Native ESM, HMR works well with R3F. No SSR needed — pure client app. |
| TypeScript | 5.x | Type safety | Three.js has full TypeScript typings. Shader uniform types, parameter schemas, and URL encoding/decoding logic all benefit significantly from typed interfaces. Prevents class of bugs where a uniform name typo silently produces a black mesh. |

**Confidence:** HIGH — React 18 + Vite 5 + TypeScript 5 is the standard 2024-2025 browser app stack.

### Shader Authoring

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Raw GLSL in template literals | — | Vertex and fragment shaders | Three.js `ShaderMaterial` / `RawShaderMaterial` accept GLSL strings. For a cloth simulation, you need one custom vertex shader (wave displacement) and one custom fragment shader (PBR-ish appearance: color, sheen, transparency, normal perturbation). R3F's `shaderMaterial` helper from `@react-three/drei` compiles and hot-reloads these cleanly. |

**Why NOT Three.js node-based material system (TSL/NodeMaterial):** Three.js TSL (Three.js Shading Language) is emerging in r168+ and promises a visual/programmatic material graph. However, it is not yet stable or well-documented as of mid-2025. For v1 of this tool, raw GLSL in ShaderMaterial is proven and predictable.
**Why NOT glslify:** Adds a build-time transform dependency. For a self-contained cloth shader with ~100-150 lines of GLSL, glslify's module system adds complexity without benefit.

**Confidence:** MEDIUM — Raw GLSL + ShaderMaterial is proven. TSL flag is based on training data; verify current Three.js docs for TSL stability status before committing to or against it.

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| 3D Framework | Three.js + R3F | Babylon.js | Babylon.js is production-quality but its React integration story is weaker. R3F + Three.js has a much larger community for this type of creative tool. |
| 3D Framework | Three.js + R3F | raw WebGL (no library) | Massive boilerplate. Three.js handles camera, lighting, geometry, render loop. No reason to go lower-level for this use case. |
| 3D Framework | Three.js + R3F | WebGPU (native) | WebGPU support is incomplete in Safari as of mid-2025. Three.js wraps WebGPU via WebGPURenderer as an opt-in; using it directly is premature for a tool targeting broad browser support. |
| Physics | Custom vertex shader | Rapier (WASM) | Non-deterministic, URL-reproducibility harder, overkill for artistic wind animation. |
| Physics | Custom vertex shader | Cannon.js | CPU-based, older, largely superseded by Rapier. Same reproducibility concerns. |
| UI Controls | Leva | Tweakpane | Excellent alternative if Leva is found to be abandoned; requires manual React binding. |
| UI Controls | Leva | dat.gui | Unmaintained, security issues. Do not use. |
| UI Controls | Leva | Custom React components | Correct long-term direction for a polished product UI, but premature for v1. |
| Build tool | Vite | Create React App | CRA is deprecated. Do not use. |
| Build tool | Vite | webpack | Slower DX, more configuration. No benefit over Vite for a pure client app. |
| URL state | URLSearchParams | IndexedDB | Not shareable. Wrong primitive for this use case. |
| URL state | URLSearchParams | Firebase/Supabase | Introduces backend. Out of scope for v1. |

---

## Recommended Package Set

```bash
# Core framework
npm create vite@latest 3d-material -- --template react-ts

# 3D rendering
npm install three @react-three/fiber @react-three/drei

# TypeScript typings for Three.js
npm install -D @types/three

# UI controls
npm install leva

# URL compression (add only if needed in later phase)
npm install lz-string
npm install -D @types/lz-string
```

**Dev dependencies:**
```bash
npm install -D typescript vite @vitejs/plugin-react
```

---

## Version Verification Note

Versions above reflect the ecosystem as of August 2025 (training data cutoff). Before starting implementation, verify current versions:

```bash
npm info three version           # expect r168+ / 0.168.x
npm info @react-three/fiber version  # expect 8.x
npm info @react-three/drei version   # expect 9.x
npm info leva version            # expect 0.9.x
npm info react version           # expect 18.x
npm info vite version            # expect 5.x or 6.x
```

---

## Sources

- Training data through August 2025 (no external verification available during this session)
- Three.js official: https://threejs.org/docs/
- React Three Fiber: https://docs.pmnd.rs/react-three-fiber
- drei: https://github.com/pmndrs/drei
- Leva: https://github.com/pmndrs/leva
- Vite: https://vitejs.dev/
- **Note:** All recommendations should be cross-checked against current official docs before finalizing. WebSearch and Context7 were unavailable during this research session.
