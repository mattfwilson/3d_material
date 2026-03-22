import * as THREE from 'three'
import { useMemo } from 'react'

export function useWeaveTexture(
  scale: number,   // 1-20: texel cycles per UV unit
  depth: number,   // 0-1: normal map intensity
  angle: number    // 0-90 degrees: weave orientation
): THREE.DataTexture {
  return useMemo(() => {
    const SIZE = 256
    const data = new Uint8Array(SIZE * SIZE * 4)
    const rad = (angle * Math.PI) / 180

    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const u = x / SIZE
        const v = y / SIZE

        // Two perpendicular sine waves (warp + weft) per RESEARCH Pattern 3
        const warp = Math.sin((u * Math.cos(rad) + v * Math.sin(rad)) * Math.PI * 2 * scale)
        const weft = Math.sin((-u * Math.sin(rad) + v * Math.cos(rad)) * Math.PI * 2 * scale)
        const combined = (warp + weft) * 0.5 // -1 to 1

        // Normal map encoding: nx/ny in [0,255], nz always 255 (flat base)
        const nx = Math.floor((combined * depth * 0.5 + 0.5) * 255)
        const ny = Math.floor((combined * depth * 0.5 + 0.5) * 255)
        const i = (y * SIZE + x) * 4
        data[i]     = nx
        data[i + 1] = ny
        data[i + 2] = 255
        data[i + 3] = 255
      }
    }

    const texture = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat)
    texture.wrapS = THREE.RepeatWrapping    // CRITICAL: enables tiling
    texture.wrapT = THREE.RepeatWrapping    // CRITICAL: enables tiling
    texture.colorSpace = THREE.NoColorSpace // CRITICAL: normal maps are vectors, not color
    texture.needsUpdate = true              // CRITICAL: marks for GPU upload
    return texture
  }, [scale, depth, angle])
}
