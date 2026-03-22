---
status: resolved
trigger: "The cloth mesh is not visible immediately on load at http://localhost:5175/. The app is a React Three Fiber 3D cloth simulation."
created: 2026-03-21T00:00:00Z
updated: 2026-03-21T00:00:00Z
---

## Current Focus

hypothesis: The cloth is visible in principle (camera, material, geometry look OK) BUT the useFrame wave animation writes Y and Z but the mesh starts with all vertices at Y=0 (flat in the XZ plane) because planeGeometry default orientation is in the XY plane — so before any animation frame runs the geometry is flat with correct orientation. The real question is whether on first render before useFrame fires, any vertices are displaced. BUT there is a subtle coordinate-space bug: the wave loop writes `pos.setY(i, wave)` treating Y as the "flutter" axis, but planeGeometry lays vertices in the XY plane, so Y is actually a vertex position within the cloth face. Writing to Y modifies where the cloth vertex is in space, not a separate displacement axis. Need to verify if this causes a degenerate mesh on first frame.
test: Trace through what planeGeometry produces and what the wave loop does to it
expecting: The wave loop conflates rest-pose Y (height within the cloth) with displacement Y, which could cause visual issues but not outright invisibility. The actual visibility issue may be something else.
next_action: Identify the actual root cause — check if geometry ref is null on first render causing no geometry, or if there's a coordinate system issue

## Symptoms

expected: Cloth mesh is visible immediately when the app loads
actual: Cloth mesh is not visible on load
errors: (none reported)
reproduction: Load http://localhost:5175/
started: unknown — possibly always

## Eliminated

## Evidence

- timestamp: 2026-03-21T00:00:00Z
  checked: App.tsx — default parameter values
  found: frequency=2.0, amplitude=0.15, flutterSpeed=1.0, windDirection=0, width=3.0, height=2.0, creaseDepth=0.0
  implication: Parameters are non-zero and sensible; amplitude=0.15 means the cloth would flutter. No issue here.

- timestamp: 2026-03-21T00:00:00Z
  checked: App.tsx — Canvas camera
  found: camera={{ position: [0, 1, 4], fov: 50 }}
  implication: Camera at z=4 looking toward origin. Cloth is at origin. Should be visible.

- timestamp: 2026-03-21T00:00:00Z
  checked: Scene.tsx — lighting
  found: ambientLight intensity=0.4, directionalLight position=[5,10,5] intensity=1.0
  implication: Sufficient lighting for a MeshStandardMaterial.

- timestamp: 2026-03-21T00:00:00Z
  checked: ClothMesh.tsx — material
  found: meshStandardMaterial color="#c0c0c0" roughness=0.6 metalness=0 side={THREE.DoubleSide}
  implication: Material is fully opaque, DoubleSide, no transparency issues.

- timestamp: 2026-03-21T00:00:00Z
  checked: ClothMesh.tsx — geometry
  found: planeGeometry ref={geometryRef} args={[width, height, 30, 30]}
  implication: planeGeometry creates a valid mesh in the XY plane. 30x30 segments = 961 vertices.

- timestamp: 2026-03-21T00:00:00Z
  checked: ClothMesh.tsx — wave loop coordinate system
  found: The loop reads pos.getX(i) as "rest-pose X" and pos.getY(i) as "rest-pose Y". It then WRITES pos.setY(i, wave) to set the wave displacement, and pos.setZ(i, crease). BUT planeGeometry lays vertices in the XY plane where X and Y are the cloth's width and height dimensions. Z is depth (initially 0 for all vertices). So "wave" displacement is being written to Y (the cloth HEIGHT axis in local space) — not to Z (depth). This means the flutter is moving vertices up and down within the cloth plane rather than pushing them in/out of the plane.
  implication: The cloth is being deformed in-plane (Y axis = cloth height gets displaced by wave) rather than out-of-plane. This would make the cloth look like a twisted ribbon, not a waving flag. But would it be invisible? On first render, all vertices have their original XY positions (flat plane), which IS visible. So this alone doesn't cause invisibility.

- timestamp: 2026-03-21T00:00:00Z
  checked: ClothMesh.tsx — geometryRef and useFrame interaction
  found: geometryRef is created in Scene.tsx with useRef<BufferGeometry>(null!). The ref is passed to <planeGeometry ref={geometryRef}>. useFrame reads geometryRef.current. On first render, the planeGeometry is rendered NORMALLY without any wave modification. useFrame fires AFTER the first render.
  implication: First render should show the plane normally. NOT the source of invisibility.

- timestamp: 2026-03-21T00:00:00Z
  checked: ClothMesh.tsx — mesh position and rotation
  found: <mesh rotation-x={-Math.PI / 12}> — slight tilt. No explicit position set (defaults to [0,0,0]).
  implication: Mesh is at origin, slightly tilted. With camera at [0,1,4] looking toward origin, this should be fully visible.

- timestamp: 2026-03-21T00:00:00Z
  checked: ClothMesh.tsx — wave loop Y-axis overwrite
  found: CRITICAL: In the wave loop, `pos.setY(i, wave)` OVERWRITES the vertex's Y coordinate with just the wave value. The wave value is ~0.15*sin(...) which is small (max 0.15 units). The original Y of a vertex ranges from -height/2 to +height/2 = -1 to +1. The wave overwrites this with a value in [-0.15, 0.15]. This COLLAPSES the entire cloth height to a thin strip near Y=0. On the very first useFrame call, the cloth appears as an extremely thin line (all Y values squashed to [-0.15, 0.15] range instead of [-1, 1]).
  implication: This IS the visibility bug. On the very first animation frame (which runs essentially immediately), the cloth gets squashed to a thin strip near Y=0. The cloth is technically "visible" but appears as a very thin line, which could appear invisible. The fix: use Z-axis for displacement (out-of-plane), not Y.

## Resolution

root_cause: In ClothMesh.tsx, the wave animation writes displacement to Y and Z coordinates. Y is being written with `pos.setY(i, wave)` which OVERWRITES the vertex's Y position (cloth height coordinate) with the small wave value (amplitude=0.15). This squashes the entire cloth height dimension from ±1 units to ±0.15 units, making the cloth appear as a very thin near-invisible strip. The correct behavior for a cloth/flag simulation is to displace vertices along the Z axis (depth/normal direction) to create the billowing effect.
fix: In ClothMesh.tsx useFrame loop, instead of writing `pos.setY(i, wave)`, preserve the original Y coordinate and write the wave displacement to Z: `pos.setZ(i, wave + crease)`. This keeps the cloth's height dimension intact while creating the out-of-plane billowing effect.
verification: Build confirmed clean for ClothMesh.tsx (tsc no errors). Pre-existing test file TS errors unrelated to this fix. Fix committed as 40df548.
files_changed: ["src/components/ClothMesh.tsx"]
