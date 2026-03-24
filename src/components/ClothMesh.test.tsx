import ReactThreeTestRenderer from '@react-three/test-renderer'
import { useRef } from 'react'
import * as THREE from 'three'
import { ClothMesh, FBM_GLSL, CLOTH_DISPLACEMENT_GLSL, DERIVATIVE_NORMAL_GLSL } from './ClothMesh'

const DEFAULT_PROPS = {
  width: 3,
  height: 2,
  meshResolution: 30,
  physics: {
    frequency: 2,
    amplitude: 0.15,
    flutterSpeed: 1,
    turbulenceIntensity: 0.3,
    windSpeed: 1.0,
  },
  windDirection: 0,
  creaseDepth: 0,
  // Phase 3 material props
  color: 'hsl(0, 0%, 75%)',
  roughness: 0.6,
  sheen: 0.0,
  normalMap: null,
  weaveDepth: 0.3,
  thickness: 0,
}

// Harness: provides geometryRef and renders ClothMesh with props
function ClothMeshHarness(props: typeof DEFAULT_PROPS) {
  const geometryRef = useRef<THREE.BufferGeometry>(null!)
  return <ClothMesh geometryRef={geometryRef} {...props} />
}

describe('ClothMesh GPU shader displacement', () => {
  it('material has onBeforeCompile that injects vertex shader with fbm noise', async () => {
    const renderer = await ReactThreeTestRenderer.create(
      <ClothMeshHarness {...DEFAULT_PROPS} />
    )
    const mesh = renderer.scene.findByType('Mesh')
    const mat: THREE.MeshPhysicalMaterial = mesh.instance.material

    expect(typeof mat.onBeforeCompile).toBe('function')

    // Call onBeforeCompile with a mock shader object
    const mockShader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: THREE.ShaderLib.physical.vertexShader,
      fragmentShader: THREE.ShaderLib.physical.fragmentShader,
    }
    mat.onBeforeCompile(mockShader as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer)

    expect(mockShader.vertexShader).toContain('fbm(')
    expect(mockShader.vertexShader).toContain('snoise(')
    expect(mockShader.vertexShader).toContain('uTurbulenceIntensity')
    expect(mockShader.vertexShader).toContain('uWindSpeed')
    expect(mockShader.vertexShader).toContain('uSeed')
  })

  it('fragment shader uses explicit derivative normals via DERIVATIVE_NORMAL_GLSL injection', async () => {
    const renderer = await ReactThreeTestRenderer.create(
      <ClothMeshHarness {...DEFAULT_PROPS} />
    )
    const mesh = renderer.scene.findByType('Mesh')
    const mat: THREE.MeshPhysicalMaterial = mesh.instance.material
    expect(mat.flatShading).toBe(false)

    const mockShader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: THREE.ShaderLib.physical.vertexShader,
      fragmentShader: THREE.ShaderLib.physical.fragmentShader,
    }
    mat.onBeforeCompile(mockShader as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer)

    // DERIVATIVE_NORMAL_GLSL replaces #include <normal_fragment_begin>
    expect(mockShader.fragmentShader).toContain('dFdx( vViewPosition )')
    expect(mockShader.fragmentShader).toContain('dFdy( vViewPosition )')
    expect(mockShader.fragmentShader).toContain('normalize( cross( fdx, fdy ) )')
    expect(DERIVATIVE_NORMAL_GLSL).toContain('dFdx')
  })

  it('onBeforeCompile sets correct initial uniform values', async () => {
    const renderer = await ReactThreeTestRenderer.create(
      <ClothMeshHarness {...DEFAULT_PROPS} physics={{ ...DEFAULT_PROPS.physics, turbulenceIntensity: 0.3, windSpeed: 1.0 }} />
    )
    const mesh = renderer.scene.findByType('Mesh')
    const mat: THREE.MeshPhysicalMaterial = mesh.instance.material

    const mockShader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: THREE.ShaderLib.physical.vertexShader,
      fragmentShader: THREE.ShaderLib.physical.fragmentShader,
    }
    mat.onBeforeCompile(mockShader as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer)

    expect(mockShader.uniforms.uTurbulenceIntensity.value).toBe(0.3)
    expect(mockShader.uniforms.uWindSpeed.value).toBe(1.0)
    expect(mockShader.uniforms.uTime.value).toBe(0)
    expect(typeof mockShader.uniforms.uSeed.value).toBe('number')
    expect(mockShader.uniforms.uSeed.value as number).toBeGreaterThan(0)
  })

  it('vertex shader contains 4-octave fBM loop', () => {
    expect(FBM_GLSL).toContain('for (int i = 0; i < 4; i++)')
    expect(FBM_GLSL).toContain('frequency *= 2.0')
    expect(FBM_GLSL).toContain('amplitude *= 0.5')
  })

  it('vertex shader applies displacement to all vertices (no pinning)', () => {
    expect(CLOTH_DISPLACEMENT_GLSL).not.toContain('position.x <= -uHalfWidth')
    expect(CLOTH_DISPLACEMENT_GLSL).toContain('sineDisp + creaseDisp + noiseDisp')
  })

  it('vertex shader uses additive displacement: sine + crease + noise', () => {
    expect(CLOTH_DISPLACEMENT_GLSL).toContain('sineDisp + creaseDisp + noiseDisp')
  })

  it('PlaneGeometry parameters match width/height props (width=1, height=3 for Banner)', async () => {
    const renderer = await ReactThreeTestRenderer.create(
      <ClothMeshHarness {...DEFAULT_PROPS} width={1} height={3} />
    )
    const mesh = renderer.scene.findByType('Mesh')
    const geo = mesh.instance.geometry
    expect(geo.parameters.width).toBe(1)
    expect(geo.parameters.height).toBe(3)
    expect(geo.parameters.widthSegments).toBe(30)
    expect(geo.parameters.heightSegments).toBe(30)
  })

  it('material is MeshPhysicalMaterial', async () => {
    const renderer = await ReactThreeTestRenderer.create(
      <ClothMeshHarness {...DEFAULT_PROPS} />
    )
    const mesh = renderer.scene.findByType('Mesh')
    const mat = mesh.instance.material
    expect(mat.type).toBe('MeshPhysicalMaterial')
  })

  it('useFrame advances frames without error (smoke test)', async () => {
    const renderer = await ReactThreeTestRenderer.create(
      <ClothMeshHarness {...DEFAULT_PROPS} />
    )
    // Advance 5 frames — verifies useFrame callback doesn't throw
    await renderer.advanceFrames(5, 0.016)
    const mesh = renderer.scene.findByType('Mesh')
    // Mesh should still be a valid scene child after frame advance
    expect(mesh).toBeDefined()
    expect(mesh.instance.geometry).toBeDefined()
  })
})
