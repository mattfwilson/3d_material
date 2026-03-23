import { useState } from 'react'

type Preset = 'flag' | 'banner' | 'draped'
type FabricType = 'silk' | 'denim' | 'canvas' | 'velvet'
type HdriPreset = 'studio' | 'sunset' | 'city' | 'night'

interface ControlPanelProps {
  // Phase 2 (existing)
  frequency: number; onFrequencyChange: (v: number) => void
  amplitude: number; onAmplitudeChange: (v: number) => void
  flutterSpeed: number; onFlutterSpeedChange: (v: number) => void
  windDirection: number; onWindDirectionChange: (v: number) => void
  width: number; onWidthChange: (v: number) => void
  height: number; onHeightChange: (v: number) => void
  creaseDepth: number; onCreaseDepthChange: (v: number) => void
  thickness: number; onThicknessChange: (v: number) => void
  preset: Preset; onPresetChange: (p: Preset) => void
  // Phase 3
  hue: number; onHueChange: (v: number) => void
  saturation: number; onSaturationChange: (v: number) => void
  lightness: number; onLightnessChange: (v: number) => void
  roughness: number; onRoughnessChange: (v: number) => void
  sheen: number; onSheenChange: (v: number) => void
  fabricType: FabricType; onFabricTypeChange: (t: FabricType) => void
  hdriPreset: HdriPreset; onHdriPresetChange: (p: HdriPreset) => void
  envIntensity: number; onEnvIntensityChange: (v: number) => void
  hdriEnabled: boolean; onHdriEnabledChange: (v: boolean) => void
  // Phase 5 — Wind
  turbulenceIntensity: number; onTurbulenceIntensityChange: (v: number) => void
  windSpeed: number; onWindSpeedChange: (v: number) => void
  meshResolution: number; onMeshResolutionChange: (v: number) => void
  onResetAll: () => void
}

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  format: (v: number) => string
  unit?: string
  valueClassName?: string
  tooltip?: string
  onChange: (v: number) => void
}

function Slider({ label, value, min, max, step, format, unit = '', valueClassName, tooltip, onChange }: SliderProps) {
  return (
    <label className="flex flex-col gap-1">
      <div className="flex justify-between text-xs text-neutral-400">
        <span title={tooltip} className={tooltip ? 'cursor-help' : undefined}>{label}</span>
        <span className={valueClassName}>{`${format(value)}${unit}`}</span>
      </div>
      <input
        type="range"
        min={min} max={max} step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-1 rounded appearance-none cursor-pointer bg-neutral-600 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
      />
    </label>
  )
}

function ButtonGroup<T extends string>({
  options,
  value,
  onChange,
  label,
  labels,
  tooltip,
}: {
  options: readonly T[]
  value: T
  onChange: (v: T) => void
  label: string
  labels?: Record<string, string>
  tooltip?: string
}) {
  return (
    <div className="flex flex-col gap-1">
      <span title={tooltip} className={`text-xs text-neutral-400${tooltip ? ' cursor-help' : ''}`}>{label}</span>
      <div className="flex gap-2">
        {options.map(opt => (
          <button
            key={opt}
            data-active={value === opt}
            onClick={() => onChange(opt)}
            className="flex-1 py-1 text-xs rounded border border-neutral-600 data-[active=true]:border-white data-[active=true]:text-white text-neutral-400"
          >
            {labels?.[opt] ?? (opt.charAt(0).toUpperCase() + opt.slice(1))}
          </button>
        ))}
      </div>
    </div>
  )
}

const HDRI_LABELS: Record<HdriPreset, string> = {
  studio: 'Studio',
  sunset: 'Warm',
  city: 'Cool',
  night: 'Night',
}

export function ControlPanel(props: ControlPanelProps) {
  const [copied, setCopied] = useState(false)

  const handleShare = async () => {
    await navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 3000)
  }

  return (
    <div className="w-64 h-screen bg-[#1e1e1e] flex flex-col gap-6 p-4 pt-8 pb-8 overflow-y-auto">
      <button
        onClick={props.onResetAll}
        className="w-full py-2 text-xs font-semibold text-white bg-red-500 rounded hover:bg-red-600 mb-6"
      >
        Reset All Parameters
      </button>
      <section>
        <h2 className="text-base font-semibold text-white mb-4">Motion</h2>
        <div className="flex flex-col gap-2">
          <Slider label="Frequency" value={props.frequency} min={0.5} max={8} step={0.1}
            format={v => v.toFixed(1)} onChange={props.onFrequencyChange}
            tooltip="How many wave crests travel across the cloth per second" />
          <Slider label="Amplitude" value={props.amplitude} min={0} max={0.5} step={0.01}
            format={v => v.toFixed(2)} onChange={props.onAmplitudeChange}
            tooltip="How far the cloth peaks and valleys extend from its resting plane" />
          <Slider label="Flutter Speed" value={props.flutterSpeed} min={0.1} max={5} step={0.1}
            format={v => v.toFixed(1)} unit={'×'} onChange={props.onFlutterSpeedChange}
            tooltip="Overall playback speed multiplier for the wave animation" />
          <Slider label="Wind Direction" value={props.windDirection} min={-180} max={180} step={1}
            format={v => v.toFixed(0)} unit={'°'} onChange={props.onWindDirectionChange}
            tooltip="Angle the wave travels across the cloth surface (0° = left to right)" />
        </div>
      </section>
      <section>
        <h2 className="text-base font-semibold text-white mb-4">Geometry</h2>
        <div className="flex flex-col gap-2">
          <ButtonGroup<Preset>
            options={['flag', 'banner', 'draped'] as const}
            value={props.preset}
            onChange={props.onPresetChange}
            label="Preset"
            tooltip="Quick starting shapes: flag (wide, horizontal), banner (tall, vertical), draped (hanging from top)"
          />
          <Slider label="Width" value={props.width} min={0.5} max={6} step={0.1}
            format={v => v.toFixed(1)} unit="u" onChange={props.onWidthChange}
            tooltip="Horizontal size of the cloth in scene units" />
          <Slider label="Height" value={props.height} min={0.5} max={6} step={0.1}
            format={v => v.toFixed(1)} unit="u" onChange={props.onHeightChange}
            tooltip="Vertical size of the cloth in scene units" />
          <Slider label="Crease Depth" value={props.creaseDepth} min={-0.5} max={0.5} step={0.01}
            format={v => v.toFixed(2)} onChange={props.onCreaseDepthChange}
            tooltip="Adds a central fold — positive bows the cloth forward, negative bows it back" />
          <Slider label="Thickness" value={props.thickness} min={0} max={0.3} step={0.005}
            format={v => v.toFixed(3)} onChange={props.onThicknessChange}
            tooltip="Cloth shell depth — separates front and back faces to give the cloth visible volume" />
          <Slider label="Resolution" value={props.meshResolution} min={10} max={400} step={5}
            format={v => `${v}×${v}`} onChange={props.onMeshResolutionChange}
            tooltip="Mesh density — higher values reveal finer surface detail and smoother edges (uses more GPU)" />
        </div>
      </section>
      <section>
        <h2 className="text-base font-semibold text-white mb-4">Material</h2>
        <div className="flex flex-col gap-2">
          <Slider label="Hue" value={props.hue} min={0} max={360} step={1}
            format={v => v.toFixed(0)} unit="°" onChange={props.onHueChange}
            tooltip="Base color angle on the color wheel (0°=red, 120°=green, 240°=blue)" />
          <Slider label="Saturation" value={props.saturation} min={0} max={100} step={1}
            format={v => v.toFixed(0)} unit="%" onChange={props.onSaturationChange}
            tooltip="Color vividness — 0% is grey, 100% is fully saturated" />
          <Slider label="Lightness" value={props.lightness} min={0} max={100} step={1}
            format={v => v.toFixed(0)} unit="%" onChange={props.onLightnessChange}
            tooltip="Brightness — 0% is black, 50% is full color, 100% is white" />
          <div
            className="w-full h-6 rounded border border-neutral-600"
            style={{ backgroundColor: `hsl(${props.hue}, ${props.saturation}%, ${props.lightness}%)` }}
            data-testid="color-swatch"
          />
          <Slider label="Roughness" value={props.roughness} min={0} max={1} step={0.01}
            format={v => v.toFixed(2)} onChange={props.onRoughnessChange}
            tooltip="Surface finish — 0 is mirror-glossy, 1 is fully matte and diffuse" />
          <Slider label="Sheen" value={props.sheen} min={0} max={1} step={0.01}
            format={v => v.toFixed(2)} onChange={props.onSheenChange}
            tooltip="Fabric-like luster at glancing angles, simulating microscopic fiber reflection" />
          <ButtonGroup<FabricType>
            options={['silk', 'denim', 'canvas', 'velvet'] as const}
            value={props.fabricType}
            onChange={props.onFabricTypeChange}
            label="Fabric"
            tooltip="Fabric type: each preset sets physics behavior — Silk flows freely, Canvas and Denim resist the wind, Velvet settles slowly"
          />
        </div>
      </section>
      <section>
        <h2 className="text-base font-semibold text-white mb-4">Lighting</h2>
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-neutral-400">HDRI</span>
            <button
              onClick={() => props.onHdriEnabledChange(!props.hdriEnabled)}
              className={
                props.hdriEnabled
                  ? 'w-full py-1 text-xs rounded border border-white text-white'
                  : 'w-full py-1 text-xs rounded border border-neutral-600 text-neutral-400'
              }
            >
              {props.hdriEnabled ? 'On' : 'Off'}
            </button>
          </div>
          <ButtonGroup<HdriPreset>
            options={['studio', 'sunset', 'city', 'night'] as const}
            value={props.hdriPreset}
            onChange={props.onHdriPresetChange}
            label="Environment"
            labels={HDRI_LABELS}
            tooltip="HDRI lighting preset: Studio (neutral white), Warm (golden hour), Cool (overcast city), Night (dark ambient)"
          />
          <Slider label="Env Intensity" value={props.envIntensity} min={0} max={3} step={0.05}
            format={v => v.toFixed(2)} unit={'\u00d7'} onChange={props.onEnvIntensityChange}
            tooltip="Brightness multiplier for the environment light" />
        </div>
      </section>
      <section>
        <h2 className="text-base font-semibold text-white mb-4">Wind</h2>
        <div className="flex flex-col gap-2">
          <Slider
            label="Turbulence"
            value={props.turbulenceIntensity}
            min={0} max={2} step={0.01}
            format={v => v.toFixed(2)}
            valueClassName={props.turbulenceIntensity > 1.0 ? 'text-orange-400' : undefined}
            onChange={props.onTurbulenceIntensityChange}
            tooltip="Adds GPU noise to the wave — higher values create wilder, more chaotic motion. Above 1.0 enters the chaos zone."
          />
          <Slider
            label="Wind Speed"
            value={props.windSpeed}
            min={0.1} max={3} step={0.05}
            format={v => v.toFixed(2)}
            unit={'\u00d7'}
            onChange={props.onWindSpeedChange}
            tooltip="How fast the turbulence evolves through the cloth — independent of the wave frequency"
          />
        </div>
      </section>
      <section>
        <h2 className="text-base font-semibold text-white mb-4">Share</h2>
        <div className="flex flex-col gap-2">
          <button
            onClick={handleShare}
            className={
              copied
                ? 'w-full py-2 text-xs font-semibold text-neutral-300 bg-neutral-600 rounded'
                : 'w-full py-2 text-xs font-semibold text-white bg-neutral-700 rounded hover:bg-neutral-600 transition-colors'
            }
          >
            {copied ? 'Copied!' : 'Share'}
          </button>
        </div>
      </section>
    </div>
  )
}
