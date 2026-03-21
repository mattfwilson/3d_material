import { render, screen, fireEvent } from '@testing-library/react'
import { ControlPanel } from './ControlPanel'

type Preset = 'flag' | 'banner' | 'draped'

const DEFAULT_PANEL_PROPS = {
  frequency: 2.0, onFrequencyChange: vi.fn(),
  amplitude: 0.15, onAmplitudeChange: vi.fn(),
  flutterSpeed: 1.0, onFlutterSpeedChange: vi.fn(),
  windDirection: 0, onWindDirectionChange: vi.fn(),
  width: 3.0, onWidthChange: vi.fn(),
  height: 2.0, onHeightChange: vi.fn(),
  creaseDepth: 0.0, onCreaseDepthChange: vi.fn(),
  preset: 'flag' as Preset, onPresetChange: vi.fn(),
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('ControlPanel rendering', () => {
  it('renders 7 slider inputs', () => {
    render(<ControlPanel {...DEFAULT_PANEL_PROPS} />)
    const sliders = screen.getAllByRole('slider')
    expect(sliders).toHaveLength(7)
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

  it('renders slider labels for all 7 parameters', () => {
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
    expect(screen.getByText('0°')).toBeInTheDocument()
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
