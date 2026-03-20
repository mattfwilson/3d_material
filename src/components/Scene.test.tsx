import ReactThreeTestRenderer from '@react-three/test-renderer'
import { Scene } from './Scene'

describe('Scene', () => {
  it('renders without throwing', async () => {
    await expect(
      ReactThreeTestRenderer.create(<Scene />)
    ).resolves.toBeDefined()
  })

  it('contains a mesh child', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene />)
    const meshes = renderer.scene.findAllByType('mesh')
    expect(meshes.length).toBeGreaterThan(0)
  })

  it('PlaneGeometry has args [3, 2, 30, 30]', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene />)
    const geo = renderer.scene.findByType('planeGeometry')
    expect(geo.props.args).toEqual([3, 2, 30, 30])
  })

  it('MeshStandardMaterial has color "#c0c0c0", roughness 0.6, metalness 0', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene />)
    const mat = renderer.scene.findByType('meshStandardMaterial')
    expect(mat.props.color).toBe('#c0c0c0')
    expect(mat.props.roughness).toBe(0.6)
    expect(mat.props.metalness).toBe(0)
  })

  it('MeshStandardMaterial has side equal to THREE.DoubleSide (value 2)', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene />)
    const mat = renderer.scene.findByType('meshStandardMaterial')
    expect(mat.props.side).toBe(2)
  })

  it('OrbitControls is present with minDistance 1 and maxDistance 10', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene />)
    const controls = renderer.scene.findByType('orbitControls')
    expect(controls.props.minDistance).toBe(1)
    expect(controls.props.maxDistance).toBe(10)
  })

  it('ambientLight has intensity 0.4', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene />)
    const light = renderer.scene.findByType('ambientLight')
    expect(light.props.intensity).toBe(0.4)
  })

  it('directionalLight has intensity 1.0 and position [5, 10, 5]', async () => {
    const renderer = await ReactThreeTestRenderer.create(<Scene />)
    const light = renderer.scene.findByType('directionalLight')
    expect(light.props.intensity).toBe(1.0)
    expect(light.props.position).toEqual([5, 10, 5])
  })
})
