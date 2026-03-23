import ReactThreeTestRenderer from '@react-three/test-renderer'
import { Scene } from './Scene'

// Mock Environment to prevent Suspense/HDRI loading issues in test environment
vi.mock('@react-three/drei', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@react-three/drei')>()
  return {
    ...actual,
    Environment: () => null,
  }
})

const DEFAULT_SCENE_PROPS = {
  width: 3,
  height: 2,
  frequency: 2,
  amplitude: 0.15,
  flutterSpeed: 1,
  windDirection: 0,
  creaseDepth: 0,
  // Phase 3
  hue: 0,
  saturation: 0,
  lightness: 75,
  roughness: 0.6,
  sheen: 0.0,
  weaveScale: 8,
  weaveDepth: 0.3,
  weaveAngle: 0,
  hdriPreset: 'studio' as const,
  envIntensity: 1.0,
  // Phase 5
  turbulenceIntensity: 0.3,
  windSpeed: 1.0,
  meshResolution: 30,
  thickness: 0,
}

describe('Scene', () => {
  it('renders without throwing', async () => {
    await expect(
      ReactThreeTestRenderer.create(<Scene {...DEFAULT_SCENE_PROPS} />)
    ).resolves.toBeDefined()
  })

  it('contains a mesh child', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene {...DEFAULT_SCENE_PROPS} />)
    const meshes = renderer.scene.findAllByType('Mesh')
    expect(meshes.length).toBeGreaterThan(0)
  })

  it('PlaneGeometry has args [3, 2, 30, 30]', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene {...DEFAULT_SCENE_PROPS} />)
    const mesh = renderer.scene.findAllByType('Mesh')[0]
    const geo = mesh.instance.geometry
    expect(geo.parameters.width).toBe(3)
    expect(geo.parameters.height).toBe(2)
    expect(geo.parameters.widthSegments).toBe(30)
    expect(geo.parameters.heightSegments).toBe(30)
  })

  it('MeshPhysicalMaterial has default Phase 3 material properties', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene {...DEFAULT_SCENE_PROPS} />)
    const mesh = renderer.scene.findAllByType('Mesh')[0]
    const mat = mesh.instance.material
    expect(mat.type).toBe('MeshPhysicalMaterial')
    expect(mat.roughness).toBe(0.6)
    expect(mat.metalness).toBe(0)
    expect(mat.sheen).toBe(0.0)
    expect(mat.side).toBe(2)  // THREE.DoubleSide (BoxGeometry cloth uses one DoubleSide material)
  })

  it('cloth mesh renders as a single mesh with DoubleSide material', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene {...DEFAULT_SCENE_PROPS} />)
    const meshes = renderer.scene.findAllByType('Mesh')
    expect(meshes.length).toBe(1)
    expect(meshes[0].instance.material.side).toBe(2)  // THREE.DoubleSide
  })

  it('OrbitControls is present with minDistance 1 and maxDistance 10', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene {...DEFAULT_SCENE_PROPS} />)
    const controls = renderer.scene.findAll((node: any) => 'minDistance' in node.props)
    expect(controls.length).toBeGreaterThan(0)
    expect(controls[0].props.minDistance).toBe(1)
    expect(controls[0].props.maxDistance).toBe(10)
  })

  it('ambientLight has intensity 0.4', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene {...DEFAULT_SCENE_PROPS} />)
    const light = renderer.scene.findByType('AmbientLight')
    expect(light.instance.intensity).toBe(0.4)
  })

  it('directionalLight has intensity 1.0 and position [5, 10, 5]', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene {...DEFAULT_SCENE_PROPS} />)
    const light = renderer.scene.findByType('DirectionalLight')
    expect(light.instance.intensity).toBe(1.0)
    expect(light.instance.position.toArray()).toEqual([5, 10, 5])
  })

  it('ambientLight and directionalLight are preserved with HDRI', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene {...DEFAULT_SCENE_PROPS} />)
    const ambientLight = renderer.scene.findByType('AmbientLight')
    const directionalLight = renderer.scene.findByType('DirectionalLight')
    expect(ambientLight).toBeDefined()
    expect(directionalLight).toBeDefined()
  })

  it('Environment component is rendered when hdriPreset provided (renders without error)', async () => {
    // Environment is mocked to null in tests; verify Scene renders fine with hdriPreset
    await expect(
      ReactThreeTestRenderer.create(<Scene {...DEFAULT_SCENE_PROPS} hdriPreset="studio" />)
    ).resolves.toBeDefined()
  })

  it('PlaneGeometry reconstructs with banner dimensions', async () => {
    const renderer = await ReactThreeTestRenderer.create(
      <Scene {...DEFAULT_SCENE_PROPS} width={1} height={3} />
    )
    const mesh = renderer.scene.findAllByType('Mesh')[0]
    const geo = mesh.instance.geometry
    expect(geo.parameters.width).toBe(1)
    expect(geo.parameters.height).toBe(3)
    expect(geo.parameters.widthSegments).toBe(30)
    expect(geo.parameters.heightSegments).toBe(30)
  })
})
