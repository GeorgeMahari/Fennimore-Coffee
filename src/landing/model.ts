import { AmbientLight, BoxGeometry, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial, NeutralToneMapping, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial, WebGLRenderer } from 'three'

const GAP = 1.16, ROW = 1.75, TOP = 4.6

/** The revenue skyline. The live scene and the still picture both come from here, so they line up exactly. */
export function buildSkyline(values: number[][], rowColors: string[]) {
  const scene = new Scene()
  const world = new Group()
  scene.add(world)
  const max = Math.max(...values.flat())
  const months = values[0]!.length
  const box = new BoxGeometry(0.86, 1, 0.86)
  box.translate(0, 0.5, 0)
  const bars: { mesh: Mesh; month: number; row: number; height: number }[] = []
  values.forEach((row, r) => {
    const material = new MeshStandardMaterial({ color: new Color(rowColors[r]), roughness: 0.62 })
    row.forEach((v, m) => {
      const mesh = new Mesh(box, material)
      const height = (v / max) * TOP
      mesh.position.set((m - (months - 1) / 2) * GAP, 0, (r - (values.length - 1) / 2) * ROW)
      mesh.scale.y = height
      mesh.castShadow = mesh.receiveShadow = true
      world.add(mesh)
      bars.push({ mesh, month: m, row: r, height })
    })
  })
  const floor = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ opacity: 0.2 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  world.add(floor)

  const sun = new DirectionalLight('#fff6e8', 3.1)
  sun.position.set(-7, 13, 8)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 5
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 40 })
  scene.add(sun, new HemisphereLight('#f3fbf7', '#7d9489', 1.5), new AmbientLight('#ffffff', 0.35))

  const camera = new PerspectiveCamera(24, 1.5, 0.1, 100)
  camera.position.set(-13.5, 14.5, 23)
  camera.lookAt(0, 1.1, 0)

  /** One beat runs through the year. `beat` goes from 0 to 1; both ends are the resting pose. */
  const pose = (beat: number, tiltX: number, tiltY: number) => {
    const front = beat * (months + 6) - 3
    for (const b of bars) {
      const distance = b.month + b.row * 0.35 - front
      b.mesh.scale.y = b.height * (1 + 0.16 * Math.exp(-(distance * distance) / 1.6) * (beat > 0 && beat < 1 ? 1 : 0))
    }
    world.rotation.set(tiltX, tiltY, 0)
  }
  return { scene, camera, pose }
}

export function createRenderer(canvas?: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !canvas })
  renderer.toneMapping = NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  return renderer
}
