import { renderHook } from '@testing-library/react'
import * as THREE from 'three'
import { useWeaveTexture } from './useWeaveTexture'

describe('useWeaveTexture', () => {
  it('returns a THREE.DataTexture', () => {
    const { result } = renderHook(() => useWeaveTexture(8, 0.3, 0))
    expect(result.current).toBeInstanceOf(THREE.DataTexture)
  })

  it('texture has RepeatWrapping on both axes', () => {
    const { result } = renderHook(() => useWeaveTexture(8, 0.3, 0))
    expect(result.current.wrapS).toBe(THREE.RepeatWrapping)
    expect(result.current.wrapT).toBe(THREE.RepeatWrapping)
  })

  it('texture has NoColorSpace (not sRGB)', () => {
    const { result } = renderHook(() => useWeaveTexture(8, 0.3, 0))
    expect(result.current.colorSpace).toBe(THREE.NoColorSpace)
  })

  it('texture dimensions are 256x256', () => {
    const { result } = renderHook(() => useWeaveTexture(8, 0.3, 0))
    expect(result.current.image.width).toBe(256)
    expect(result.current.image.height).toBe(256)
  })

  it('returns same texture reference when params unchanged', () => {
    const { result, rerender } = renderHook(
      ({ s, d, a }) => useWeaveTexture(s, d, a),
      { initialProps: { s: 8, d: 0.3, a: 0 } }
    )
    const first = result.current
    rerender({ s: 8, d: 0.3, a: 0 })
    expect(result.current).toBe(first)
  })

  it('returns new texture when scale changes', () => {
    const { result, rerender } = renderHook(
      ({ s, d, a }) => useWeaveTexture(s, d, a),
      { initialProps: { s: 8, d: 0.3, a: 0 } }
    )
    const first = result.current
    rerender({ s: 12, d: 0.3, a: 0 })
    expect(result.current).not.toBe(first)
  })

  it('depth=0 produces flat normal map (all pixels nx=127, ny=127)', () => {
    const { result } = renderHook(() => useWeaveTexture(8, 0, 0))
    const data = result.current.image.data as Uint8Array
    // At depth=0, combined * 0 * 0.5 + 0.5 = 0.5 => floor(0.5 * 255) = 127
    for (let i = 0; i < data.length; i += 4) {
      expect(data[i]).toBe(127)     // nx
      expect(data[i + 1]).toBe(127) // ny
      expect(data[i + 2]).toBe(255) // nz
      expect(data[i + 3]).toBe(255) // alpha
    }
  })
})
