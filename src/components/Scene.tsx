import { useRef, useEffect } from 'react'
import { OrbitControls, Environment } from '@react-three/drei'
import type { BufferGeometry } from 'three'
import { ClothMesh } from './ClothMesh'
import { useWeaveTexture } from '../hooks/useWeaveTexture'

type HdriPreset = 'studio' | 'sunset' | 'city' | 'night'

interface SceneProps {
  width: number
  height: number
  frequency: number
  amplitude: number
  flutterSpeed: number
  windDirection: number
  creaseDepth: number
  // Phase 3
  hue: number
  saturation: number
  lightness: number
  roughness: number
  sheen: number
  weaveScale: number
  weaveDepth: number
  weaveAngle: number
  hdriPreset: HdriPreset
  envIntensity: number
  hdriEnabled: boolean
  // Phase 5
  turbulenceIntensity: number
  windSpeed: number
  meshResolution: number
  thickness: number
}

export function Scene({
  width,
  height,
  frequency,
  amplitude,
  flutterSpeed,
  windDirection,
  creaseDepth,
  hue,
  saturation,
  lightness,
  roughness,
  sheen,
  weaveScale,
  weaveDepth,
  weaveAngle,
  hdriPreset,
  envIntensity,
  hdriEnabled,
  turbulenceIntensity,
  windSpeed,
  meshResolution,
  thickness,
}: SceneProps) {
  const geometryRef = useRef<BufferGeometry>(null!)
  const colorString = `hsl(${hue}, ${saturation}%, ${lightness}%)`
  const normalMap = useWeaveTexture(weaveScale, weaveDepth, weaveAngle)

  useEffect(() => {
    return () => { normalMap?.dispose() }
  }, [normalMap])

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
      {hdriEnabled && (
        <Environment
          preset={hdriPreset}
          background={false}
          environmentIntensity={envIntensity}
        />
      )}
      <ClothMesh
        geometryRef={geometryRef}
        width={width}
        height={height}
        frequency={frequency}
        amplitude={amplitude}
        flutterSpeed={flutterSpeed}
        windDirection={windDirection}
        creaseDepth={creaseDepth}
        color={colorString}
        roughness={roughness}
        sheen={sheen}
        normalMap={normalMap}
        weaveDepth={weaveDepth}
        turbulenceIntensity={turbulenceIntensity}
        windSpeed={windSpeed}
        meshResolution={meshResolution}
        thickness={thickness}
      />
    </>
  )
}
