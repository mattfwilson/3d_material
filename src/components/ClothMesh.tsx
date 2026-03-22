import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface ClothMeshProps {
  geometryRef: React.RefObject<THREE.BufferGeometry>
  width: number
  height: number
  frequency: number
  amplitude: number
  flutterSpeed: number
  windDirection: number  // degrees — converted to radians internally
  creaseDepth: number
  // Phase 3 material props
  color: string          // CSS hsl() string e.g. "hsl(0, 0%, 75%)"
  roughness: number      // 0.0-1.0
  sheen: number          // 0.0-1.0
  normalMap: THREE.Texture | null  // DataTexture from useWeaveTexture
  weaveDepth: number     // normalScale multiplier
}

export function ClothMesh({
  geometryRef,
  width,
  height,
  frequency,
  amplitude,
  flutterSpeed,
  windDirection,
  creaseDepth,
  color,
  roughness,
  sheen,
  normalMap,
  weaveDepth,
}: ClothMeshProps) {
  useFrame(({ clock }) => {
    const geo = geometryRef.current
    if (!geo) return

    const pos = geo.attributes.position as THREE.BufferAttribute
    const t = clock.elapsedTime * flutterSpeed

    const windAngleRad = windDirection * Math.PI / 180
    const windX = Math.cos(windAngleRad)
    const windY = Math.sin(windAngleRad)

    const halfWidth = width / 2
    const EPSILON = (width / 30) * 0.1

    for (let i = 0; i < pos.count; i++) {
      const rx = pos.getX(i)  // rest-pose X — stable every frame (wave only writes Y and Z)
      const ry = pos.getY(i)  // rest-pose Y — used for wind direction projection

      // Left-edge pinning: zero out Z displacement only — Y is the cloth height axis
      if (rx <= -halfWidth + EPSILON) {
        pos.setZ(i, 0)
        continue
      }

      const sample = rx * windX + ry * windY
      const wave = Math.sin(sample * frequency + t) * amplitude

      // Crease: cosine falloff from center (x=0)
      const distFromCenter = Math.abs(rx) / halfWidth  // 0 at center, 1 at edges
      const creaseProfile = Math.cos(distFromCenter * Math.PI * 0.5)  // 1 at center, 0 at edges
      const crease = creaseProfile * creaseDepth

      // Displace along Z (depth axis) — Y is the cloth height axis and must not be overwritten
      pos.setZ(i, wave + crease)
    }

    pos.needsUpdate = true
    geo.computeVertexNormals()
  })

  return (
    <mesh rotation-x={-Math.PI / 12}>
      <planeGeometry ref={geometryRef} args={[width, height, 30, 30]} />
      <meshPhysicalMaterial
        color={color}
        roughness={roughness}
        metalness={0}
        sheen={sheen}
        sheenColor="#ffffff"
        sheenRoughness={0.3}
        normalMap={normalMap}
        normalScale-x={weaveDepth}
        normalScale-y={weaveDepth}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}
