import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Scene } from './components/Scene'
import { ControlPanel } from './components/ControlPanel'

type Preset = 'flag' | 'banner' | 'draped'

const PRESET_DIMENSIONS: Record<Preset, { width: number; height: number }> = {
  flag: { width: 3, height: 2 },
  banner: { width: 1, height: 3 },
  draped: { width: 2, height: 2 },
}

export default function App() {
  const [frequency, setFrequency] = useState(2.0)
  const [amplitude, setAmplitude] = useState(0.15)
  const [flutterSpeed, setFlutterSpeed] = useState(1.0)
  const [windDirection, setWindDirection] = useState(0)
  const [width, setWidth] = useState(3.0)
  const [height, setHeight] = useState(2.0)
  const [creaseDepth, setCreaseDepth] = useState(0.0)
  const [preset, setPreset] = useState<Preset>('flag')

  const handlePresetChange = (p: Preset) => {
    setPreset(p)
    setWidth(PRESET_DIMENSIONS[p].width)
    setHeight(PRESET_DIMENSIONS[p].height)
  }

  return (
    <div className="flex w-screen h-screen bg-[#111111]">
      <Canvas className="flex-1" dpr={[1, 2]} camera={{ position: [0, 1, 4], fov: 50 }}>
        <color attach="background" args={['#111111']} />
        <Scene
          width={width}
          height={height}
          frequency={frequency}
          amplitude={amplitude}
          flutterSpeed={flutterSpeed}
          windDirection={windDirection}
          creaseDepth={creaseDepth}
        />
      </Canvas>
      <ControlPanel
        frequency={frequency} onFrequencyChange={setFrequency}
        amplitude={amplitude} onAmplitudeChange={setAmplitude}
        flutterSpeed={flutterSpeed} onFlutterSpeedChange={setFlutterSpeed}
        windDirection={windDirection} onWindDirectionChange={setWindDirection}
        width={width} onWidthChange={setWidth}
        height={height} onHeightChange={setHeight}
        creaseDepth={creaseDepth} onCreaseDepthChange={setCreaseDepth}
        preset={preset} onPresetChange={handlePresetChange}
      />
    </div>
  )
}
