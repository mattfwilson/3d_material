import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { ControlPanel } from './ControlPanel'

type Preset = 'flag' | 'banner' | 'draped'
type WeavePreset = 'silk' | 'denim' | 'canvas'
type HdriPreset = 'studio' | 'sunset' | 'city' | 'night'

const DEFAULT_PANEL_PROPS = {
  // Phase 2
  frequency: 2.0, onFrequencyChange: vi.fn(),
  amplitude: 0.15, onAmplitudeChange: vi.fn(),
  flutterSpeed: 1.0, onFlutterSpeedChange: vi.fn(),
  windDirection: 0, onWindDirectionChange: vi.fn(),
  width: 3.0, onWidthChange: vi.fn(),
  height: 2.0, onHeightChange: vi.fn(),
  creaseDepth: 0.0, onCreaseDepthChange: vi.fn(),
  preset: 'flag' as Preset, onPresetChange: vi.fn(),
  // Phase 3
  hue: 0, onHueChange: vi.fn(),
  saturation: 0, onSaturationChange: vi.fn(),
  lightness: 75, onLightnessChange: vi.fn(),
  roughness: 0.6, onRoughnessChange: vi.fn(),
  sheen: 0.0, onSheenChange: vi.fn(),
  weavePreset: 'canvas' as WeavePreset, onWeavePresetChange: vi.fn(),
  weaveScale: 8, onWeaveScaleChange: vi.fn(),
  weaveDepth: 0.3, onWeaveDepthChange: vi.fn(),
  weaveAngle: 0, onWeaveAngleChange: vi.fn(),
  hdriPreset: 'studio' as HdriPreset, onHdriPresetChange: vi.fn(),
  envIntensity: 1.0, onEnvIntensityChange: vi.fn(),
  // Phase 5 — Wind
  turbulenceIntensity: 0.3, onTurbulenceIntensityChange: vi.fn(),
  windSpeed: 1.0, onWindSpeedChange: vi.fn(),
  onResetAll: vi.fn(),
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('ControlPanel rendering', () => {
  it('renders 19 slider inputs', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    const sliders = screen.getAllByRole('slider')
    expect(sliders).toHaveLength(19)
  })

  it('renders 3 preset buttons with text "Flag", "Banner", "Draped"', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    expect(screen.getByRole('button', { name: 'Flag' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Banner' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Draped' })).toBeInTheDocument()
  })

  it('renders section headings "Motion" and "Geometry"', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    expect(screen.getByText('Motion')).toBeInTheDocument()
    expect(screen.getByText('Geometry')).toBeInTheDocument()
  })

  it('renders slider labels for all 7 Phase 2 parameters', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    expect(screen.getByText('Frequency')).toBeInTheDocument()
    expect(screen.getByText('Amplitude')).toBeInTheDocument()
    expect(screen.getByText('Flutter Speed')).toBeInTheDocument()
    expect(screen.getByText('Wind Direction')).toBeInTheDocument()
    expect(screen.getByText('Width')).toBeInTheDocument()
    expect(screen.getByText('Height')).toBeInTheDocument()
    expect(screen.getByText('Crease Depth')).toBeInTheDocument()
  })

  it('displays formatted slider values', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    // frequency: 2.0 -> "2.0"
    expect(screen.getByText('2.0')).toBeInTheDocument()
    // amplitude: 0.15 -> "0.15"
    expect(screen.getByText('0.15')).toBeInTheDocument()
    // wind direction: 0 with degree unit
    expect(screen.getAllByText('0°').length).toBeGreaterThanOrEqual(1)
  })
})

describe('ControlPanel interactions', () => {
  it('onChange fires with numeric value when frequency slider changes', () => {
    const onFrequencyChange = vi.fn()
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} onFrequencyChange={onFrequencyChange} />)
    const sliders = screen.getAllByRole('slider')
    // First slider is Frequency
    fireEvent.change(sliders[0], { target: { value: '3.5' } })
    expect(onFrequencyChange).toHaveBeenCalledWith(3.5)
  })

  it('onChange fires with numeric value when amplitude slider changes', () => {
    const onAmplitudeChange = vi.fn()
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} onAmplitudeChange={onAmplitudeChange} />)
    const sliders = screen.getAllByRole('slider')
    fireEvent.change(sliders[1], { target: { value: '0.25' } })
    expect(onAmplitudeChange).toHaveBeenCalledWith(0.25)
  })

  it('active preset button has data-active="true" attribute', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} preset="flag" />)
    const flagButton = screen.getByRole('button', { name: 'Flag' })
    const bannerButton = screen.getByRole('button', { name: 'Banner' })
    const drapedButton = screen.getByRole('button', { name: 'Draped' })
    expect(flagButton).toHaveAttribute('data-active', 'true')
    expect(bannerButton).toHaveAttribute('data-active', 'false')
    expect(drapedButton).toHaveAttribute('data-active', 'false')
  })

  it('onPresetChange fires when clicking a preset button', () => {
    const onPresetChange = vi.fn()
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} onPresetChange={onPresetChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Banner' }))
    expect(onPresetChange).toHaveBeenCalledWith('banner')
  })

  it('active preset changes to "banner" when preset prop is "banner"', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} preset="banner" />)
    const flagButton = screen.getByRole('button', { name: 'Flag' })
    const bannerButton = screen.getByRole('button', { name: 'Banner' })
    expect(flagButton).toHaveAttribute('data-active', 'false')
    expect(bannerButton).toHaveAttribute('data-active', 'true')
  })
})

describe('Phase 3 rendering', () => {
  it('renders section headings "Material" and "Lighting"', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    expect(screen.getByText('Material')).toBeInTheDocument()
    expect(screen.getByText('Lighting')).toBeInTheDocument()
  })

  it('renders Reset All Parameters button', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    expect(screen.getByRole('button', { name: 'Reset All Parameters' })).toBeInTheDocument()
  })

  it('Reset button has red background class', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    const btn = screen.getByRole('button', { name: 'Reset All Parameters' })
    expect(btn.className).toContain('bg-red-500')
  })

  it('clicking Reset calls onResetAll', () => {
    const onResetAll = vi.fn()
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} onResetAll={onResetAll} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset All Parameters' }))
    expect(onResetAll).toHaveBeenCalledOnce()
  })

  it('color swatch has correct backgroundColor from HSL props', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} hue={200} saturation={60} lightness={50} />)
    const swatch = screen.getByTestId('color-swatch')
    // jsdom normalizes hsl() to rgb() when reading style.backgroundColor;
    // hsl(200, 60%, 50%) = rgb(51, 153, 204)
    expect(swatch.style.backgroundColor).toBe('rgb(51, 153, 204)')
  })

  it('renders Phase 3 slider labels', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    expect(screen.getByText('Hue')).toBeInTheDocument()
    expect(screen.getByText('Saturation')).toBeInTheDocument()
    expect(screen.getByText('Lightness')).toBeInTheDocument()
    expect(screen.getByText('Roughness')).toBeInTheDocument()
    expect(screen.getByText('Sheen')).toBeInTheDocument()
    expect(screen.getByText('Weave Scale')).toBeInTheDocument()
    expect(screen.getByText('Weave Depth')).toBeInTheDocument()
    expect(screen.getByText('Weave Angle')).toBeInTheDocument()
    expect(screen.getByText('Env Intensity')).toBeInTheDocument()
  })

  it('renders HDRI preset buttons with display labels', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    expect(screen.getByRole('button', { name: 'Studio' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Warm' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cool' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Night' })).toBeInTheDocument()
  })

  it('renders weave preset buttons', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    expect(screen.getByRole('button', { name: 'Silk' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Denim' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Canvas' })).toBeInTheDocument()
  })

  it('HDRI preset button fires onHdriPresetChange with value', () => {
    const onHdriPresetChange = vi.fn()
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} onHdriPresetChange={onHdriPresetChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Warm' }))
    expect(onHdriPresetChange).toHaveBeenCalledWith('sunset')
  })

  it('weave preset button fires onWeavePresetChange with value', () => {
    const onWeavePresetChange = vi.fn()
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} onWeavePresetChange={onWeavePresetChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Silk' }))
    expect(onWeavePresetChange).toHaveBeenCalledWith('silk')
  })

  it('active HDRI preset has data-active="true"', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} hdriPreset="studio" />)
    expect(screen.getByRole('button', { name: 'Studio' })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('button', { name: 'Warm' })).toHaveAttribute('data-active', 'false')
  })
})

describe('Phase 5 Wind section', () => {
  it('renders Wind section heading', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    expect(screen.getByText('Wind')).toBeInTheDocument()
  })

  it('renders Turbulence slider with label', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    expect(screen.getByText('Turbulence')).toBeInTheDocument()
  })

  it('renders Wind Speed slider with label', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    expect(screen.getByText('Wind Speed')).toBeInTheDocument()
  })

  it('Turbulence value is orange when intensity > 1.0', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} turbulenceIntensity={1.5} />)
    const valueSpan = screen.getByText('1.50')
    expect(valueSpan.className).toContain('text-orange-400')
  })

  it('Turbulence value is not orange when intensity <= 1.0', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} turbulenceIntensity={0.5} />)
    const valueSpan = screen.getByText('0.50')
    expect(valueSpan.className || '').not.toContain('text-orange-400')
  })

  it('Turbulence slider calls onTurbulenceIntensityChange', () => {
    const onChange = vi.fn()
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} onTurbulenceIntensityChange={onChange} />)
    const sliders = screen.getAllByRole('slider')
    // Turbulence is the 18th slider (0-indexed: 17) — Geometry section has 4 sliders (Width, Height, Crease Depth, Resolution)
    fireEvent.change(sliders[17], { target: { value: '0.75' } })
    expect(onChange).toHaveBeenCalledWith(0.75)
  })
})

describe('Phase 4 Share section', () => {
  beforeEach(() => {
    // Mock navigator.clipboard for jsdom
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      writable: true,
      configurable: true,
    })
  })

  it('renders Share section heading', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    expect(screen.getByRole('heading', { name: 'Share' })).toBeInTheDocument()
  })

  it('renders Share button with label "Share"', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    expect(screen.getByRole('button', { name: 'Share' })).toBeInTheDocument()
  })

  it('Share button has neutral background (not red)', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    const btn = screen.getByRole('button', { name: 'Share' })
    expect(btn.className).toContain('bg-neutral-700')
    expect(btn.className).not.toContain('bg-red')
  })

  it('clicking Share calls navigator.clipboard.writeText with window.location.href', async () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Share' }))
    })
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(window.location.href)
  })

  it('clicking Share changes button text to "Copied!"', async () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Share' }))
    })
    // After click, button should show "Copied!"
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Copied!' })).toBeInTheDocument()
    })
  })

  it('button text reverts to "Share" after 3 seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false })
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    // Click the Share button — the async clipboard mock resolves, then setCopied(true)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Share' }))
      // Resolve the clipboard promise inside act
      await Promise.resolve()
    })
    // After the click + promise resolution, state should be "Copied!"
    expect(screen.getByRole('button', { name: 'Copied!' })).toBeInTheDocument()
    // Advance fake timers by 3000ms so setTimeout(() => setCopied(false), 3000) fires
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(screen.getByRole('button', { name: 'Share' })).toBeInTheDocument()
    vi.useRealTimers()
  })
})
