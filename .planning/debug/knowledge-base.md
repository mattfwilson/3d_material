# GSD Debug Knowledge Base

Resolved debug sessions. Used by `gsd-debugger` to surface known-pattern hypotheses at the start of new investigations.

---

## cloth-mesh-not-visible-on-load — Wave animation squashes cloth height by overwriting Y axis
- **Date:** 2026-03-21
- **Error patterns:** cloth, mesh, not visible, invisible, planeGeometry, useFrame, setY, wave, displacement, BufferAttribute
- **Root cause:** In ClothMesh.tsx useFrame loop, `pos.setY(i, wave)` overwrote each vertex's Y coordinate (the cloth height axis, range ±1.0) with the small wave displacement value (amplitude=0.15, range ±0.15). This squashed the entire cloth from a 3×2 unit plane to a 3×0.3 unit near-invisible sliver on the first animation frame. Left-edge pinning also incorrectly zeroed Y.
- **Fix:** Changed wave and crease displacement to write to Z axis only (`pos.setZ(i, wave + crease)`). Removed the erroneous `pos.setY(i, 0)` from the left-edge pinning block. Y is the cloth height coordinate in planeGeometry's local space and must not be modified by the animation loop.
- **Files changed:** src/components/ClothMesh.tsx
---

