import { useRef } from 'react'
import { OrbitControls } from '@react-three/drei'
import type { BufferGeometry } from 'three'
import { ClothMesh } from './ClothMesh'

interface SceneProps {
  width: number
  height: number
  frequency: number
  amplitude: number
  flutterSpeed: number
  windDirection: number
  creaseDepth: number
}

export function Scene({
  width,
  height,
  frequency,
  amplitude,
  flutterSpeed,
  windDirection,
  creaseDepth,
}: SceneProps) {
  const geometryRef = useRef<BufferGeometry>(null!)

  return (
    <>
      <OrbitControls
        enableDamping
        dampingFactor={0.05}
        minDistance={1}
        maxDistance={10}
        makeDefault
      />
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 10, 5]} intensity={1.0} />
      <ClothMesh
        geometryRef={geometryRef}
        width={width}
        height={height}
        frequency={frequency}
        amplitude={amplitude}
        flutterSpeed={flutterSpeed}
        windDirection={windDirection}
        creaseDepth={creaseDepth}
      />
    </>
  )
}
