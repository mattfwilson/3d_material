import { Canvas } from '@react-three/fiber'
import { Scene } from './components/Scene'

export default function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#111111' }}>
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 1, 4], fov: 50 }}
      >
        <color attach="background" args={['#111111']} />
        <Scene />
      </Canvas>
    </div>
  )
}
