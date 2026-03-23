import { useState, useEffect, useRef, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Scene } from './components/Scene'
import { ControlPanel } from './components/ControlPanel'
import { encode, decode } from './utils/urlCodec'
import type { AppState } from './utils/urlCodec'

type Preset = 'flag' | 'banner' | 'draped'
type FabricType = 'silk' | 'denim' | 'canvas' | 'velvet'
type HdriPreset = 'studio' | 'sunset' | 'city' | 'night'

const PRESET_DIMENSIONS: Record<Preset, { width: number; height: number }> = {
  flag: { width: 3, height: 2 },
  banner: { width: 1, height: 3 },
  draped: { width: 2, height: 2 },
}

export const DEFAULTS = {
  frequency: 2.0,
  amplitude: 0.15,
  flutterSpeed: 1.0,
  windDirection: 0,
  width: 3.0,
  height: 2.0,
  creaseDepth: 0.0,
  preset: 'flag' as Preset,
  hue: 7,
  saturation: 100,
  lightness: 40,
  roughness: 0.6,
  sheen: 0.0,
  fabricType: 'canvas' as FabricType,
  weavePreset: 'canvas' as ('silk' | 'denim' | 'canvas'),  // codec compat — mirrors fabricType for v1 URL encoding
  weaveScale: 8,
  weaveDepth: 0.3,
  weaveAngle: 0,
  hdriPreset: 'studio' as HdriPreset,
  envIntensity: 1.0,
  hdriEnabled: true,
  // Phase 5
  turbulenceIntensity: 0.005,
  windSpeed: 0.10,
  meshResolution: 400,
  thickness: 0.005,
}

export const FABRIC_PRESETS: Record<FabricType, {
  frequency: number; amplitude: number; flutterSpeed: number;
  turbulenceIntensity: number; windSpeed: number;
  weaveScale: number; weaveDepth: number; weaveAngle: number;
}> = {
  silk:   { frequency: 3.5, amplitude: 0.22, flutterSpeed: 2.0, turbulenceIntensity: 0.012, windSpeed: 0.25, weaveScale: 2,  weaveDepth: 0.15, weaveAngle: 45 },
  denim:  { frequency: 1.5, amplitude: 0.10, flutterSpeed: 0.7, turbulenceIntensity: 0.003, windSpeed: 0.08, weaveScale: 8,  weaveDepth: 0.4,  weaveAngle: 30 },
  canvas: { frequency: 2.0, amplitude: 0.15, flutterSpeed: 1.0, turbulenceIntensity: 0.005, windSpeed: 0.10, weaveScale: 12, weaveDepth: 0.7,  weaveAngle: 0  },
  velvet: { frequency: 1.2, amplitude: 0.08, flutterSpeed: 0.5, turbulenceIntensity: 0.002, windSpeed: 0.06, weaveScale: 6,  weaveDepth: 0.5,  weaveAngle: 15 },
}

export default function App() {
  const [frequency, setFrequency] = useState(DEFAULTS.frequency)
  const [amplitude, setAmplitude] = useState(DEFAULTS.amplitude)
  const [flutterSpeed, setFlutterSpeed] = useState(DEFAULTS.flutterSpeed)
  const [windDirection, setWindDirection] = useState(DEFAULTS.windDirection)
  const [width, setWidth] = useState(DEFAULTS.width)
  const [height, setHeight] = useState(DEFAULTS.height)
  const [creaseDepth, setCreaseDepth] = useState(DEFAULTS.creaseDepth)
  const [preset, setPreset] = useState<Preset>(DEFAULTS.preset)
  // Phase 3 state
  const [hue, setHue] = useState(DEFAULTS.hue)
  const [saturation, setSaturation] = useState(DEFAULTS.saturation)
  const [lightness, setLightness] = useState(DEFAULTS.lightness)
  const [roughness, setRoughness] = useState(DEFAULTS.roughness)
  const [sheen, setSheen] = useState(DEFAULTS.sheen)
  const [fabricType, setFabricType] = useState<FabricType>(DEFAULTS.fabricType)
  const [weaveScale, setWeaveScale] = useState(DEFAULTS.weaveScale)
  const [weaveDepth, setWeaveDepth] = useState(DEFAULTS.weaveDepth)
  const [weaveAngle, setWeaveAngle] = useState(DEFAULTS.weaveAngle)
  const [hdriPreset, setHdriPreset] = useState<HdriPreset>(DEFAULTS.hdriPreset)
  const [envIntensity, setEnvIntensity] = useState(DEFAULTS.envIntensity)
  const [hdriEnabled, setHdriEnabled] = useState(DEFAULTS.hdriEnabled)
  // Phase 5 state
  const [turbulenceIntensity, setTurbulenceIntensity] = useState(DEFAULTS.turbulenceIntensity)
  const [windSpeed, setWindSpeed] = useState(DEFAULTS.windSpeed)
  const [meshResolution, setMeshResolution] = useState(DEFAULTS.meshResolution)
  const [thickness, setThickness] = useState(DEFAULTS.thickness)

  // Debounce ref for URL write effect
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Mount-time URL read — D-08: write defaults if no hash, D-11: silent fallback on corrupt hash
  useEffect(() => {
    const raw = window.location.hash.slice(1) // strip leading '#'
    const stateParam = new URLSearchParams(raw).get('state')
    if (stateParam !== null) {
      const decoded = decode(stateParam)
      if (decoded !== null) {
        // Hydrate all 19 state values from decoded URL
        if (decoded.frequency !== undefined) setFrequency(decoded.frequency)
        if (decoded.amplitude !== undefined) setAmplitude(decoded.amplitude)
        if (decoded.flutterSpeed !== undefined) setFlutterSpeed(decoded.flutterSpeed)
        if (decoded.windDirection !== undefined) setWindDirection(decoded.windDirection)
        if (decoded.width !== undefined) setWidth(decoded.width)
        if (decoded.height !== undefined) setHeight(decoded.height)
        if (decoded.creaseDepth !== undefined) setCreaseDepth(decoded.creaseDepth)
        if (decoded.preset !== undefined) setPreset(decoded.preset)
        if (decoded.hue !== undefined) setHue(decoded.hue)
        if (decoded.saturation !== undefined) setSaturation(decoded.saturation)
        if (decoded.lightness !== undefined) setLightness(decoded.lightness)
        if (decoded.roughness !== undefined) setRoughness(decoded.roughness)
        if (decoded.sheen !== undefined) setSheen(decoded.sheen)
        if (decoded.weavePreset !== undefined) setFabricType(decoded.weavePreset as FabricType)
        if (decoded.weaveScale !== undefined) setWeaveScale(decoded.weaveScale)
        if (decoded.weaveDepth !== undefined) setWeaveDepth(decoded.weaveDepth)
        if (decoded.weaveAngle !== undefined) setWeaveAngle(decoded.weaveAngle)
        if (decoded.hdriPreset !== undefined) setHdriPreset(decoded.hdriPreset)
        if (decoded.envIntensity !== undefined) setEnvIntensity(decoded.envIntensity)
      }
      // If decoded is null: silent fallback — keep defaults (D-11)
    } else {
      // No state param: fresh page load — write defaults to URL immediately (D-08)
      const encoded = encode(DEFAULTS as AppState)
      history.replaceState(null, '', `#state=${encoded}`)
    }
  }, [])

  // Debounced URL write — updates hash on every state change with 400ms delay (D-05, D-06, D-07)
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      const encoded = encode({
        frequency, amplitude, flutterSpeed, windDirection,
        width, height, creaseDepth, preset,
        hue, saturation, lightness, roughness, sheen,
        weavePreset: fabricType, weaveScale, weaveDepth, weaveAngle,
        hdriPreset, envIntensity,
      })
      history.replaceState(null, '', `#state=${encoded}`)
    }, 400)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [
    frequency, amplitude, flutterSpeed, windDirection,
    width, height, creaseDepth, preset,
    hue, saturation, lightness, roughness, sheen,
    fabricType, weaveScale, weaveDepth, weaveAngle,
    hdriPreset, envIntensity,
  ])

  const handlePresetChange = (p: Preset) => {
    setPreset(p)
    setWidth(PRESET_DIMENSIONS[p].width)
    setHeight(PRESET_DIMENSIONS[p].height)
  }

  const handleFabricTypeChange = (t: FabricType) => {
    setFabricType(t)
    const p = FABRIC_PRESETS[t]
    setFrequency(p.frequency)
    setAmplitude(p.amplitude)
    setFlutterSpeed(p.flutterSpeed)
    setTurbulenceIntensity(p.turbulenceIntensity)
    setWindSpeed(p.windSpeed)
    setWeaveScale(p.weaveScale)
    setWeaveDepth(p.weaveDepth)
    setWeaveAngle(p.weaveAngle)
  }

  const handleReset = () => {
    if (!window.confirm('Reset all parameters to defaults?')) return
    setFrequency(DEFAULTS.frequency)
    setAmplitude(DEFAULTS.amplitude)
    setFlutterSpeed(DEFAULTS.flutterSpeed)
    setWindDirection(DEFAULTS.windDirection)
    setWidth(DEFAULTS.width)
    setHeight(DEFAULTS.height)
    setCreaseDepth(DEFAULTS.creaseDepth)
    setPreset(DEFAULTS.preset)
    setHue(DEFAULTS.hue)
    setSaturation(DEFAULTS.saturation)
    setLightness(DEFAULTS.lightness)
    setRoughness(DEFAULTS.roughness)
    setSheen(DEFAULTS.sheen)
    setFabricType(DEFAULTS.fabricType)
    setWeaveScale(DEFAULTS.weaveScale)
    setWeaveDepth(DEFAULTS.weaveDepth)
    setWeaveAngle(DEFAULTS.weaveAngle)
    setHdriPreset(DEFAULTS.hdriPreset)
    setEnvIntensity(DEFAULTS.envIntensity)
    setHdriEnabled(DEFAULTS.hdriEnabled)
    setTurbulenceIntensity(DEFAULTS.turbulenceIntensity)
    setWindSpeed(DEFAULTS.windSpeed)
    setMeshResolution(DEFAULTS.meshResolution)
    setThickness(DEFAULTS.thickness)
  }

  return (
    <div className="flex w-screen h-screen bg-[#111111]">
      <Canvas className="flex-1" dpr={[1, 2]} camera={{ position: [0, 1, 4], fov: 50 }}>
        <color attach="background" args={['#111111']} />
        <Suspense fallback={null}>
          <Scene
            physics={{ frequency, amplitude, flutterSpeed, turbulenceIntensity, windSpeed }}
            width={width}
            height={height}
            windDirection={windDirection}
            creaseDepth={creaseDepth}
            hue={hue}
            saturation={saturation}
            lightness={lightness}
            roughness={roughness}
            sheen={sheen}
            weaveScale={weaveScale}
            weaveDepth={weaveDepth}
            weaveAngle={weaveAngle}
            hdriPreset={hdriPreset}
            envIntensity={envIntensity}
            hdriEnabled={hdriEnabled}
            meshResolution={meshResolution}
            thickness={thickness}
          />
        </Suspense>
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
        hue={hue} onHueChange={setHue}
        saturation={saturation} onSaturationChange={setSaturation}
        lightness={lightness} onLightnessChange={setLightness}
        roughness={roughness} onRoughnessChange={setRoughness}
        sheen={sheen} onSheenChange={setSheen}
        fabricType={fabricType} onFabricTypeChange={handleFabricTypeChange}
        hdriPreset={hdriPreset} onHdriPresetChange={setHdriPreset}
        envIntensity={envIntensity} onEnvIntensityChange={setEnvIntensity}
        hdriEnabled={hdriEnabled} onHdriEnabledChange={setHdriEnabled}
        turbulenceIntensity={turbulenceIntensity} onTurbulenceIntensityChange={setTurbulenceIntensity}
        windSpeed={windSpeed} onWindSpeedChange={setWindSpeed}
        meshResolution={meshResolution} onMeshResolutionChange={setMeshResolution}
        thickness={thickness} onThicknessChange={setThickness}
        onResetAll={handleReset}
      />
    </div>
  )
}
