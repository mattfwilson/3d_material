import { useRef } from 'react'
import { OrbitControls } from '@react-three/drei'
import type { BufferGeometry } from 'three'
import { ClothMesh } from './ClothMesh'

export function Scene() {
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
      <ClothMesh geometryRef={geometryRef} />
    </>
  )
}
