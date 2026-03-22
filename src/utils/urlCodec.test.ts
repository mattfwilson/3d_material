import { describe, it, expect } from 'vitest'
import { encode, decode, type AppState } from './urlCodec'
import { DEFAULTS } from '../App'

const BASE64URL_RE = /^[A-Za-z0-9\-_]+$/

describe('urlCodec', () => {
  // Test 1: encode(DEFAULTS) returns string of length 100-110
  it('encode(DEFAULTS) returns a string of length 100-110', () => {
    const result = encode(DEFAULTS as AppState)
    expect(result.length).toBeGreaterThanOrEqual(100)
    expect(result.length).toBeLessThanOrEqual(110)
  })

  // Test 2: encode(DEFAULTS) contains only base64url-safe characters
  it('encode(DEFAULTS) contains only base64url-safe characters (no +, /, or =)', () => {
    const result = encode(DEFAULTS as AppState)
    expect(result).toMatch(BASE64URL_RE)
  })

  // Test 3: decode(encode(DEFAULTS)) round-trips all numeric fields within 0.001
  it('decode(encode(DEFAULTS)) round-trips all numeric fields within float32 precision', () => {
    const decoded = decode(encode(DEFAULTS as AppState))
    expect(decoded).not.toBeNull()
    expect(decoded!.frequency).toBeCloseTo(DEFAULTS.frequency, 3)
    expect(decoded!.amplitude).toBeCloseTo(DEFAULTS.amplitude, 3)
    expect(decoded!.flutterSpeed).toBeCloseTo(DEFAULTS.flutterSpeed, 3)
    expect(decoded!.windDirection).toBeCloseTo(DEFAULTS.windDirection, 3)
    expect(decoded!.width).toBeCloseTo(DEFAULTS.width, 3)
    expect(decoded!.height).toBeCloseTo(DEFAULTS.height, 3)
    expect(decoded!.creaseDepth).toBeCloseTo(DEFAULTS.creaseDepth, 3)
    expect(decoded!.hue).toBeCloseTo(DEFAULTS.hue, 3)
    expect(decoded!.saturation).toBeCloseTo(DEFAULTS.saturation, 3)
    expect(decoded!.lightness).toBeCloseTo(DEFAULTS.lightness, 3)
    expect(decoded!.roughness).toBeCloseTo(DEFAULTS.roughness, 3)
    expect(decoded!.sheen).toBeCloseTo(DEFAULTS.sheen, 3)
    expect(decoded!.weaveScale).toBeCloseTo(DEFAULTS.weaveScale, 3)
    expect(decoded!.weaveDepth).toBeCloseTo(DEFAULTS.weaveDepth, 3)
    expect(decoded!.weaveAngle).toBeCloseTo(DEFAULTS.weaveAngle, 3)
    expect(decoded!.envIntensity).toBeCloseTo(DEFAULTS.envIntensity, 3)
  })

  // Test 4: decode(encode(DEFAULTS))?.preset === 'flag'
  it("decode(encode(DEFAULTS))?.preset === 'flag' (enum round-trip)", () => {
    const decoded = decode(encode(DEFAULTS as AppState))
    expect(decoded?.preset).toBe('flag')
  })

  // Test 5: decode(encode(DEFAULTS))?.weavePreset === 'canvas'
  it("decode(encode(DEFAULTS))?.weavePreset === 'canvas' (enum round-trip)", () => {
    const decoded = decode(encode(DEFAULTS as AppState))
    expect(decoded?.weavePreset).toBe('canvas')
  })

  // Test 6: decode(encode(DEFAULTS))?.hdriPreset === 'studio'
  it("decode(encode(DEFAULTS))?.hdriPreset === 'studio' (enum round-trip)", () => {
    const decoded = decode(encode(DEFAULTS as AppState))
    expect(decoded?.hdriPreset).toBe('studio')
  })

  // Test 7: All 3 preset values round-trip
  it('all preset values round-trip: flag, banner, draped', () => {
    const presets = ['flag', 'banner', 'draped'] as const
    for (const p of presets) {
      const state = { ...DEFAULTS, preset: p } as AppState
      const decoded = decode(encode(state))
      expect(decoded?.preset).toBe(p)
    }
  })

  // Test 8: All 3 weavePreset values round-trip
  it('all weavePreset values round-trip: silk, denim, canvas', () => {
    const weaves = ['silk', 'denim', 'canvas'] as const
    for (const w of weaves) {
      const state = { ...DEFAULTS, weavePreset: w } as AppState
      const decoded = decode(encode(state))
      expect(decoded?.weavePreset).toBe(w)
    }
  })

  // Test 9: All 4 hdriPreset values round-trip
  it('all hdriPreset values round-trip: studio, sunset, city, night', () => {
    const hdris = ['studio', 'sunset', 'city', 'night'] as const
    for (const h of hdris) {
      const state = { ...DEFAULTS, hdriPreset: h } as AppState
      const decoded = decode(encode(state))
      expect(decoded?.hdriPreset).toBe(h)
    }
  })

  // Test 10: decode('!!!not-valid-base64!!!') returns null
  it("decode('!!!not-valid-base64!!!') returns null (corrupt input)", () => {
    expect(decode('!!!not-valid-base64!!!')).toBeNull()
  })

  // Test 11: decode('') returns null
  it("decode('') returns null (empty string)", () => {
    expect(decode('')).toBeNull()
  })

  // Test 12: First byte of decoded ArrayBuffer is 1 (version byte)
  it('first byte of decoded binary is version byte 1', () => {
    const b64url = encode(DEFAULTS as AppState)
    // reverse base64url to check the raw bytes
    const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/')
    const binary = atob(b64)
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0))
    expect(bytes[0]).toBe(1)
  })

  // Test 13: Extreme values still round-trip correctly
  it('extreme values round-trip correctly', () => {
    const extreme: AppState = {
      frequency: 10.0,
      amplitude: 1.0,
      flutterSpeed: 5.0,
      windDirection: 360,
      width: 10.0,
      height: 10.0,
      creaseDepth: 1.0,
      preset: 'draped',
      hue: 360,
      saturation: 100,
      lightness: 100,
      roughness: 1.0,
      sheen: 1.0,
      weavePreset: 'silk',
      weaveScale: 100,
      weaveDepth: 1.0,
      weaveAngle: 360,
      hdriPreset: 'night',
      envIntensity: 5.0,
    }
    const decoded = decode(encode(extreme))
    expect(decoded).not.toBeNull()
    expect(decoded!.frequency).toBeCloseTo(extreme.frequency, 3)
    expect(decoded!.amplitude).toBeCloseTo(extreme.amplitude, 3)
    expect(decoded!.preset).toBe('draped')
    expect(decoded!.weavePreset).toBe('silk')
    expect(decoded!.hdriPreset).toBe('night')
    expect(decoded!.roughness).toBeCloseTo(extreme.roughness, 3)
    expect(decoded!.envIntensity).toBeCloseTo(extreme.envIntensity, 3)
  })
})
