export type AppState = {
  frequency: number
  amplitude: number
  flutterSpeed: number
  windDirection: number
  width: number
  height: number
  creaseDepth: number
  preset: 'flag' | 'banner' | 'draped'
  hue: number
  saturation: number
  lightness: number
  roughness: number
  sheen: number
  weavePreset: 'silk' | 'denim' | 'canvas'
  weaveScale: number
  weaveDepth: number
  weaveAngle: number
  hdriPreset: 'studio' | 'sunset' | 'city' | 'night'
  envIntensity: number
}

const PRESET_TO_IDX: Record<string, number> = { flag: 0, banner: 1, draped: 2 }
const WEAVE_TO_IDX: Record<string, number> = { silk: 0, denim: 1, canvas: 2 }
const HDRI_TO_IDX: Record<string, number> = { studio: 0, sunset: 1, city: 2, night: 3 }

const IDX_TO_PRESET = ['flag', 'banner', 'draped'] as const
const IDX_TO_WEAVE = ['silk', 'denim', 'canvas'] as const
const IDX_TO_HDRI = ['studio', 'sunset', 'city', 'night'] as const

/**
 * Encode all 19 AppState parameters into a compact base64url string.
 * Format: 1 version byte + 19 float32s = 77 bytes -> ~103 base64url chars.
 */
export function encode(state: AppState): string {
  // Allocate 77 bytes: 1 version byte + 19 × 4-byte float32s
  const buf = new ArrayBuffer(1 + 19 * 4)
  const view = new DataView(buf)

  // Write version byte at offset 0
  view.setUint8(0, 1)

  // Float32Array at offset 1 would violate 4-byte alignment — use separate array and copy bytes
  const floats = new Float32Array(19)
  floats[0] = state.frequency
  floats[1] = state.amplitude
  floats[2] = state.flutterSpeed
  floats[3] = state.windDirection
  floats[4] = state.width
  floats[5] = state.height
  floats[6] = state.creaseDepth
  floats[7] = PRESET_TO_IDX[state.preset] ?? 0
  floats[8] = state.hue
  floats[9] = state.saturation
  floats[10] = state.lightness
  floats[11] = state.roughness
  floats[12] = state.sheen
  floats[13] = WEAVE_TO_IDX[state.weavePreset] ?? 0
  floats[14] = state.weaveScale
  floats[15] = state.weaveDepth
  floats[16] = state.weaveAngle
  floats[17] = HDRI_TO_IDX[state.hdriPreset] ?? 0
  floats[18] = state.envIntensity

  // Copy float bytes into main buffer starting at offset 1
  new Uint8Array(buf, 1).set(new Uint8Array(floats.buffer))

  // Convert to base64url
  const bytes = new Uint8Array(buf)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

/**
 * Decode a base64url string back into a Partial<AppState>.
 * Returns null if the input is corrupt or cannot be decoded.
 */
export function decode(b64url: string): Partial<AppState> | null {
  try {
    const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/')
    const binary = atob(b64)
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0))

    // Require at least version byte + 1 float32 (5 bytes) to be a valid payload
    if (bytes.length < 5) return null

    // Read version byte
    const _version = bytes[0]
    // Version mismatch: fall through and load what we can (D-17)
    void _version

    // Extract float32 values — separate Float32Array to avoid alignment issues
    const floatBytes = bytes.subarray(1, 1 + 19 * 4)
    const floats = new Float32Array(19)
    new Uint8Array(floats.buffer).set(floatBytes)

    const result: Partial<AppState> = {}

    if (floats.length > 0) result.frequency = floats[0]
    if (floats.length > 1) result.amplitude = floats[1]
    if (floats.length > 2) result.flutterSpeed = floats[2]
    if (floats.length > 3) result.windDirection = floats[3]
    if (floats.length > 4) result.width = floats[4]
    if (floats.length > 5) result.height = floats[5]
    if (floats.length > 6) result.creaseDepth = floats[6]
    if (floats.length > 7) result.preset = IDX_TO_PRESET[Math.round(floats[7])] ?? 'flag'
    if (floats.length > 8) result.hue = floats[8]
    if (floats.length > 9) result.saturation = floats[9]
    if (floats.length > 10) result.lightness = floats[10]
    if (floats.length > 11) result.roughness = floats[11]
    if (floats.length > 12) result.sheen = floats[12]
    if (floats.length > 13) result.weavePreset = IDX_TO_WEAVE[Math.round(floats[13])] ?? 'canvas'
    if (floats.length > 14) result.weaveScale = floats[14]
    if (floats.length > 15) result.weaveDepth = floats[15]
    if (floats.length > 16) result.weaveAngle = floats[16]
    if (floats.length > 17) result.hdriPreset = IDX_TO_HDRI[Math.round(floats[17])] ?? 'studio'
    if (floats.length > 18) result.envIntensity = floats[18]

    return result
  } catch {
    return null
  }
}
