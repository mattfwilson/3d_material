# Domain Pitfalls

**Domain:** Browser-based 3D cloth/flag simulation editor (WebGL, real-time physics, URL persistence)
**Researched:** 2026-03-19
**Sources:** MDN WebGL Best Practices (official), Three.js disposal docs (official), MDN Canvas element docs (official), WebGL setup tutorial (MDN official), Three.js animation system docs (official)

---

## Critical Pitfalls

Mistakes that cause rewrites, broken core features, or unshippable states.

---

### Pitfall 1: CPU-Side Physics Simulation (The Rewrite Trap)

**What goes wrong:** Cloth physics is implemented as a JavaScript particle system — each vertex position is updated in a JS loop every frame. At modest mesh resolutions (64x64 = 4096 vertices) this approaches the JS performance ceiling, and at anything finer it visibly tanks to sub-30fps.

**Why it happens:** It's the obvious path. Three.js cloth examples use this approach. Verlet integration in JS is well-documented and easy to understand. Developers ship it, then add "one more control" (crease count, grid resolution, wind gusts) and the frame budget collapses.

**Consequences:** The simulation must be rewritten into a GPU compute path (WebGL2 transform feedback, WebGPU compute shaders, or offscreen float textures as ping-pong buffers). This is a fundamental architectural change — it cannot be incrementally retrofitted.

**Prevention:** Decide the simulation substrate in Phase 1. For a material editor where users tune resolution, wind intensity, and subdivision, GPU-side simulation is not optional at any quality target above "demo toy". Use one of:
- WebGL2 ping-pong texture technique: store particle positions and velocities as float textures, update via fragment shader, read back to vertex shader
- WebGPU compute shaders (if targeting modern Chrome/Edge only)
- WASM + SIMD (Verlet in Rust/C via Emscripten): CPU-side but bypasses JS overhead

**Detection (warning signs):**
- Frame time > 8ms on a mid-range laptop at 64x64 grid during development
- `performance.now()` measured JS physics loop exceeds 4ms per frame
- Adding wind turbulence to the existing simulation causes visible stuttering

**Phase:** Address in the core simulation phase (Phase 1 / foundation). Architecture decision cannot be deferred.

---

### Pitfall 2: GPU Memory Leaks from Missing Disposal

**What goes wrong:** Every time a user changes a material property that triggers geometry or texture creation (e.g., changing grid resolution, swapping texture, rebuilding mesh), the old GPU resources — geometries, materials, textures — are not explicitly disposed. They accumulate silently until the browser tab crashes with a WebGL context loss.

**Why it happens:** Three.js does not garbage-collect GPU objects. Removing a mesh from the scene does not free its GPU memory. A material editor is particularly vulnerable because users frequently change parameters that rebuild resources.

**Consequences:**
- `CONTEXT_LOST_WEBGL` error after extended use
- GPU memory climbs continuously in DevTools → browser tab killed
- Affects specifically the slider-change hot path, not just initial load

**Prevention (confirmed from Three.js official docs):**
```
Before replacing any geometry, material, or texture:
  oldGeometry.dispose()
  oldMaterial.dispose()
  oldMaterial.map?.dispose()   // each texture map separately
  oldRenderTarget?.dispose()
```
Build a central `ResourceManager` abstraction in Phase 1 that wraps all Three.js resource creation and tracks what needs disposal. Never create geometry/materials inline in slider handlers.

**Detection (warning signs):**
- GPU memory in Chrome DevTools Memory tab grows during repeated slider manipulation
- DevTools WebGL inspector shows increasing texture/buffer counts
- `WebGL: CONTEXT_LOST_WEBGL` appears in console after a few minutes of editing

**Phase:** ResourceManager pattern must exist before first UI-connected slider is wired. Phase 1/2 boundary.

---

### Pitfall 3: Canvas DPI Scaling Produces Blurry 3D Output

**What goes wrong:** The canvas element is sized with CSS but its internal resolution is not updated to match `window.devicePixelRatio`. On Retina/HiDPI displays (now standard on MacBooks and modern monitors) the 3D scene looks noticeably soft compared to the browser chrome around it.

**Why it happens:** Setting `canvas.style.width/height` does not change the drawable surface resolution. The internal buffer stays at 1:1 CSS pixels. On a 2x display this means half the physical pixel density.

**Consequences:** The tool looks unpolished to motion designers who use high-DPI screens. This is the primary audience. First impressions of the preview quality are permanently degraded.

**Prevention (confirmed from MDN Canvas docs):**
```
canvas.width  = Math.floor(cssWidth  * devicePixelRatio)
canvas.height = Math.floor(cssHeight * devicePixelRatio)
canvas.style.width  = cssWidth  + 'px'
canvas.style.height = cssHeight + 'px'

// Three.js equivalent:
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(cssWidth, cssHeight)
```
Cap at 2x — going higher (3x on some phones) provides no visible benefit in a browser window and is a significant render cost.

Handle window resize with ResizeObserver; recalculate on every resize, not just initial load.

**Detection (warning signs):**
- Text rendered in a 2D canvas overlay appears crisp but the 3D scene looks soft
- Physical screen inspected at 1:1 zoom shows obvious pixel doubling
- QA on any MacBook Pro or 4K display

**Phase:** Phase 1 / renderer setup. Trivial to fix at setup, painful to diagnose later.

---

### Pitfall 4: URL Parameter Encoding Blows Past Browser Limits

**What goes wrong:** The shareable URL encodes the full material state. As parameters grow — grid resolution, wind vector, multiple color stops, normal map settings, subsurface scattering coefficients — the URL grows past the practical browser limit (~2000 characters in IE/some proxies) or past safe email/Slack truncation limits. Links break silently.

**Why it happens:** Each slider maps to a float parameter. With 30+ parameters, a naive `?key=value&key2=value2` encoding hits 2KB easily. If texture data or pattern definitions are included, it can grow much larger.

**Consequences:**
- Shared links stop working for fully-configured materials
- Some proxies, email clients, and messaging apps truncate URLs over 2000 chars
- No error is shown — the URL just loads with defaults

**Prevention:**
- Use a compact binary encoding from day one: pack all parameters into a typed array, then base64url-encode the whole blob. A 40-parameter float32 definition = 160 bytes = ~213 base64 characters total.
- Store this as a single `#state=<base64>` fragment (not query params) — fragments are not sent to servers and are immune to server-side URL length enforcement.
- Version the schema from v1: first byte = schema version. This allows old links to still decode correctly after format changes.
- Budget a maximum of 512 bytes of binary state. Forces discipline in parameter count.

**Detection (warning signs):**
- URL bar shows > 300 characters with a simple material config
- Any individual parameter encoding is human-readable key=value pairs
- No schema versioning byte in the encoding format

**Phase:** Phase 2 (URL persistence). The encoding format must be designed before UI sliders are wired to state — not retrofitted after.

---

### Pitfall 5: Color Space and Tone Mapping Produce Washed-Out or Overexposed Materials

**What goes wrong:** Cloth materials look flat, washed-out, or blown out depending on which monitor or viewing angle, but not consistently. Color inputs from the UI color picker don't match what the 3D view shows.

**Why it happens:** Three.js r152+ defaults to `LinearSRGBColorSpace` for the renderer output but UI color pickers return sRGB hex values. If texture maps aren't tagged with their color space, or if tone mapping is disabled/set incorrectly, the material colors deviate from designer intent. Sheen and specularity are particularly sensitive — a small error in linear space becomes a large visible error.

**Consequences:** Motion designers calibrate a color in the tool, export/share the URL, view it on a different monitor, and the color doesn't match. Perceived quality drops. The tool becomes unreliable for client-facing work.

**Prevention:**
- Set `renderer.outputColorSpace = THREE.SRGBColorSpace` — this is the correct default for displaying to the screen
- Mark all textures loaded from user-provided assets as `texture.colorSpace = THREE.SRGBColorSpace` for color/albedo maps
- Normal maps and data textures must be `THREE.LinearSRGBColorSpace` — marking these sRGB is a common mistake
- Apply `renderer.toneMapping = THREE.ACESFilmicToneMapping` with a neutral exposure for cloth (exposure ~1.0) — this preserves highlight detail in sheen
- Color picker input values must be converted from sRGB to linear before passing to Three.js `Color` objects

**Detection (warning signs):**
- White cloth looks grey or cream in the preview
- Colored fabric looks different when the browser window is dragged to a second monitor
- Adding a directional light causes specular highlights to blow out to pure white immediately

**Phase:** Phase 1 / renderer initialization + Phase 3 / material controls. Color space must be set correctly in renderer from day one; tone mapping can be tuned in the material phase.

---

## Moderate Pitfalls

Issues that cause noticeable quality degradation or rework, but not rewrites.

---

### Pitfall 6: Cloth Mesh Vertex Normals Are Stale After Deformation

**What goes wrong:** The cloth surface deforms correctly (vertices move) but lighting looks wrong — flat-shaded appearance, no depth cues, specular highlights that don't track the surface curvature. Sheen on a rippling flag looks like it's painted on a flat plane.

**Why it happens:** Three.js `BufferGeometry` normals are computed once at load time. When vertices are updated via simulation, `computeVertexNormals()` must be called to regenerate normals, and `geometry.attributes.normal.needsUpdate = true` must be set. Developers update positions and forget normals entirely.

**Consequences:** The cloth shape animates correctly but lighting is physically wrong. Sheen, subsurface scattering, and normal mapping all break or produce artifacts. For a material editor where lighting fidelity is a core feature, this is a visible quality failure.

**Prevention:**
- In every simulation tick: after updating `geometry.attributes.position`, call `geometry.computeVertexNormals()` then set `geometry.attributes.normal.needsUpdate = true`
- If implementing normal maps, normals and tangents must both be recomputed; also set `geometry.attributes.tangent.needsUpdate = true`
- Consider computing normals on the GPU as part of the simulation step for better performance

**Detection (warning signs):**
- Directional light appears to illuminate the cloth from a fixed direction regardless of cloth orientation
- Adding a point light shows no specularity changes as cloth waves
- Surface appears flat-shaded even with smooth geometry

**Phase:** Phase 2 / simulation + lighting integration.

---

### Pitfall 7: Simulation Time-Step Instability on Fast Machines

**What goes wrong:** The cloth physics simulation uses the actual frame delta time (`clock.getDelta()`) as the physics timestep. On a fast machine doing 144fps, the timestep is ~7ms. The constraint solver was tuned for 16ms steps. The simulation either runs too stiff (barely moves) or explodes (vertices scatter to infinity) depending on the solver.

**Why it happens:** Physics simulations require fixed or bounded timesteps to remain stable. Variable-rate rendering is the default for animations but wrong for physics. This is a known problem but easy to overlook when developing on a single machine.

**Consequences:** Cloth behavior differs noticeably between machines — a "correctly tuned" ripple on a development MacBook looks frozen on a gaming PC or violently explosive on a phone with occasional 300ms jank frames.

**Prevention (confirmed from Three.js animation docs — use `Clock.getDelta()` but then apply fixed-step physics):**
```
const FIXED_STEP = 1 / 60  // 16.67ms physics timestep
let accumulator = 0

function animate() {
  const delta = clock.getDelta()
  accumulator += Math.min(delta, 0.1)  // cap at 100ms to prevent spiral of death
  while (accumulator >= FIXED_STEP) {
    simulationStep(FIXED_STEP)
    accumulator -= FIXED_STEP
  }
  render()
  requestAnimationFrame(animate)
}
```
The 100ms cap prevents the "spiral of death" where a slow frame causes the next to be even slower.

**Detection (warning signs):**
- Cloth behavior looks different when browser DevTools is open (frames slow down)
- Animation appears to change speed when `requestAnimationFrame` callback is throttled
- Cloth explodes when the browser tab is backgrounded then foregrounded

**Phase:** Phase 2 / simulation architecture.

---

### Pitfall 8: Slider Changes Trigger Expensive Geometry Rebuilds per Keypress

**What goes wrong:** Every slider `input` event triggers a full geometry rebuild — `new THREE.PlaneGeometry(...)` with new segment counts. At 60 events/second while dragging, the main thread is saturated and the render loop drops frames.

**Why it happens:** Connecting sliders directly to imperative Three.js calls is the natural pattern when prototyping. Debouncing is added as an afterthought if at all.

**Consequences:** The UI feels laggy and unresponsive during parameter changes. Motion designers judge tools on feel — a sluggish editor feels broken even if the output is correct.

**Prevention:**
- Separate "visual parameters" (color, texture, sheen values) that update uniforms cheaply from "structural parameters" (grid resolution, panel size) that require geometry rebuild
- Visual parameters: update uniforms directly in the shader — no debounce needed
- Structural parameters: debounce rebuild by 150ms minimum; show a loading indicator
- Never allocate `new THREE.PlaneGeometry` in a `mousemove` or `input` handler without debounce

**Detection (warning signs):**
- Frame rate drops while dragging any slider
- Chrome Performance panel shows `new PlaneGeometry` calls during input events
- Memory profiler shows geometry allocation during slider drag

**Phase:** Phase 3 / UI wiring.

---

### Pitfall 9: No Schema Versioning on URL State Breaks Existing Shared Links

**What goes wrong:** The URL encoding format is changed to add new parameters or pack bytes differently. All previously shared links decode to garbage or silently load with wrong parameter values.

**Why it happens:** URL encoding is designed during an early phase without thinking about forward compatibility. New parameters are added ad-hoc. The format is implicitly versioned by "what's in production" rather than explicitly versioned in the payload.

**Consequences:** Any link shared before the format change becomes invalid. If the tool gains traction, this erodes trust and makes sharing unreliable.

**Prevention:**
- Reserve byte 0 of the binary payload as a schema version integer (start at `1`)
- Decoder checks byte 0 and dispatches to the appropriate parse function
- Never remove a version's decode function — only add new ones
- When adding parameters, increment the version and set default values for the new fields when decoding old versions

**Detection (warning signs):**
- First deploy to production without a version byte in the URL
- No tests for "decode a URL produced by the previous version"

**Phase:** Phase 2 / URL persistence design.

---

## Minor Pitfalls

Issues that are annoying but don't cause rework.

---

### Pitfall 10: Canvas Size Mismatch After Window Resize

**What goes wrong:** The renderer is initialized at the viewport size at page load. After the user resizes the browser window, the Three.js canvas stays at the original dimensions, producing stretching or letterboxing.

**Prevention:**
- Attach a `ResizeObserver` to the canvas container element
- On resize: call `renderer.setSize(newWidth, newHeight)` and update the camera's `aspect` ratio, then `camera.updateProjectionMatrix()`
- Use the container element size, not `window.innerWidth`, to support split-pane layouts

**Detection:** Drag browser window to a different size during development; immediately obvious.

**Phase:** Phase 1 / renderer setup.

---

### Pitfall 11: requestAnimationFrame Not Cancelled on Component Unmount

**What goes wrong:** If the application is a SPA with routing, or if the canvas is conditionally rendered, the animation loop continues running in the background after the canvas is removed from the DOM. This causes WebGL errors and accumulates multiple overlapping loops.

**Prevention:**
- Store the `requestAnimationFrame` handle: `const raf = requestAnimationFrame(animate)`
- On cleanup/unmount: `cancelAnimationFrame(raf)` and call `renderer.dispose()`
- In React: return cleanup from `useEffect`. In vanilla JS: call on any teardown path.

**Detection:** Open browser task manager — CPU stays pegged at animation-loop levels after navigating away from the 3D view.

**Phase:** Phase 1 / render loop, revisited if React or framework teardown is added.

---

### Pitfall 12: Wind Direction Vector Is Not Normalized

**What goes wrong:** The wind direction input (X, Y components from sliders) is passed directly to the cloth physics as a force vector. When both sliders are at max, the combined force is sqrt(2) times stronger than single-axis max. The "strength" of wind appears to change when direction changes, which confuses users tuning the effect.

**Prevention:**
- Always normalize the wind direction vector before applying force: `windDir.normalize()`
- Expose "wind strength" and "wind direction" as separate parameters: strength = scalar, direction = unit vector
- The slider UI should expose angle (0–360 degrees) and magnitude as independent controls

**Detection:** Set wind X=1.0, Y=0. Record cloth displacement. Then set X=1.0, Y=1.0 — cloth deforms more even though "direction changed but strength didn't". User reports this as a bug.

**Phase:** Phase 2 / simulation parameters.

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Simulation architecture | CPU-side JS physics won't scale (Pitfall 1) | Decide GPU vs CPU substrate before writing any simulation code |
| Renderer initialization | DPI blurriness (Pitfall 3), color space errors (Pitfall 5) | Set `pixelRatio`, `outputColorSpace`, and `toneMapping` on day one |
| Resource management | GPU memory leaks (Pitfall 2) | Build ResourceManager abstraction before wiring any UI controls |
| URL persistence format | Length limits (Pitfall 4), version lock-in (Pitfall 9) | Binary + base64url + version byte designed before first parameter is stored |
| Physics timestep | Instability across frame rates (Pitfall 7) | Fixed-step accumulator loop required before tuning physics constants |
| Normal recomputation | Wrong lighting after deformation (Pitfall 6) | Add normal update to simulation tick immediately when normals are first needed |
| Slider-to-Three.js wiring | Geometry rebuild on every input event (Pitfall 8) | Categorize parameters (uniform vs structural) before wiring any slider |
| Render loop lifecycle | Dangling rAF loop (Pitfall 11) | Implement cancel-on-cleanup pattern from the first animation loop |

---

## Confidence Assessment

| Pitfall | Confidence | Source |
|---------|------------|--------|
| CPU physics performance ceiling (Pitfall 1) | HIGH | Training data (well-documented WebGL simulation constraint); MDN WebGL best practices confirm GPU compute is the path for simulation |
| GPU memory leak from missing disposal (Pitfall 2) | HIGH | Three.js official disposal docs (confirmed) |
| DPI blurriness from canvas sizing (Pitfall 3) | HIGH | MDN Canvas element official docs (confirmed) |
| URL length limits (Pitfall 4) | MEDIUM | Training data; MDN URL API docs do not specify exact limits; browser limits well-established in community knowledge |
| Color space / tone mapping (Pitfall 5) | MEDIUM | Three.js docs confirm sRGB/linear distinction exists; specific defaults from training data (r152+ change) |
| Stale vertex normals (Pitfall 6) | HIGH | Three.js BufferGeometry API — `needsUpdate` pattern is well-documented |
| Fixed-step physics timestep (Pitfall 7) | HIGH | Three.js Clock docs confirm `getDelta()` usage; fixed-step pattern is established physics sim practice |
| Slider debounce (Pitfall 8) | MEDIUM | General browser/JS performance knowledge; no specific official source |
| URL schema versioning (Pitfall 9) | MEDIUM | General software engineering principle; no domain-specific source |
| Canvas resize (Pitfall 10) | HIGH | MDN Canvas docs + Three.js renderer API |
| rAF cancellation (Pitfall 11) | HIGH | Web API standard behavior; confirmed from MDN |
| Wind vector normalization (Pitfall 12) | MEDIUM | Physics simulation domain knowledge |

---

## Sources

- MDN WebGL Best Practices: https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices
- Three.js Memory Disposal: https://threejs.org/docs/#manual/en/introduction/How-to-dispose-of-objects
- Three.js Animation System: https://threejs.org/docs/#api/en/animation
- MDN Canvas Element: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/canvas
- MDN WebGL Setup Tutorial: https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/Tutorial/Adding_2D_content_to_a_WebGL_context
- MDN URL API: https://developer.mozilla.org/en-US/docs/Web/API/URL_API
