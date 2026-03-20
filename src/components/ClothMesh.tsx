import * as THREE from 'three'

interface ClothMeshProps {
  geometryRef?: React.Ref<THREE.BufferGeometry>
}

export function ClothMesh({ geometryRef }: ClothMeshProps) {
  return (
    <mesh rotation-x={-Math.PI / 12}>
      <planeGeometry ref={geometryRef} args={[3, 2, 30, 30]} />
      <meshStandardMaterial
        color="#c0c0c0"
        roughness={0.6}
        metalness={0}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}
