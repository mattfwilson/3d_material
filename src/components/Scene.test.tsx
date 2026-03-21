import ReactThreeTestRenderer from '@react-three/test-renderer'
import { Scene } from './Scene'

const DEFAULT_SCENE_PROPS = {
  width: 3,
  height: 2,
  frequency: 2,
  amplitude: 0.15,
  flutterSpeed: 1,
  windDirection: 0,
  creaseDepth: 0,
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
    const mesh = renderer.scene.findByType('Mesh')
    const geo = mesh.instance.geometry
    expect(geo.parameters.width).toBe(3)
    expect(geo.parameters.height).toBe(2)
    expect(geo.parameters.widthSegments).toBe(30)
    expect(geo.parameters.heightSegments).toBe(30)
  })

  it('MeshStandardMaterial has color "#c0c0c0", roughness 0.6, metalness 0', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene {...DEFAULT_SCENE_PROPS} />)
    const mesh = renderer.scene.findByType('Mesh')
    const mat = mesh.instance.material
    expect('#' + mat.color.getHexString()).toBe('#c0c0c0')
    expect(mat.roughness).toBe(0.6)
    expect(mat.metalness).toBe(0)
  })

  it('MeshStandardMaterial has side equal to THREE.DoubleSide (value 2)', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene {...DEFAULT_SCENE_PROPS} />)
    const mesh = renderer.scene.findByType('Mesh')
    const mat = mesh.instance.material
    expect(mat.side).toBe(2)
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

  it('PlaneGeometry reconstructs with banner dimensions', async () => {
    const renderer = await ReactThreeTestRenderer.create(
      <Scene {...DEFAULT_SCENE_PROPS} width={1} height={3} />
    )
    const mesh = renderer.scene.findByType('Mesh')
    const geo = mesh.instance.geometry
    expect(geo.parameters.width).toBe(1)
    expect(geo.parameters.height).toBe(3)
    expect(geo.parameters.widthSegments).toBe(30)
    expect(geo.parameters.heightSegments).toBe(30)
  })
})
