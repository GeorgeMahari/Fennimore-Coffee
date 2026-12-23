import { buildSkyline, createRenderer } from './model'

/** Runs the skyline on a canvas. It draws only while a beat or a tilt is in progress. */
export function startSkyline(canvas: HTMLCanvasElement, values: number[][], colors: string[], onReady: () => void, onTooSlow: () => void) {
  const renderer = createRenderer(canvas)
  const { scene, camera, pose } = buildSkyline(values, colors)
  const box = canvas.parentElement!
  let frame = 0, last = 0, beat = 0, rest = 0.6, inView = true, ready = false, slow = 0
  const tilt = { x: 0, y: 0 }, aim = { x: 0, y: 0 }

  const size = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
    renderer.setSize(box.clientWidth, box.clientHeight, false)
    camera.aspect = box.clientWidth / box.clientHeight
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  const draw = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    // Some machines draw 3D without a graphics card. They get the still picture back.
    slow = now - last > 70 ? slow + 1 : Math.max(0, slow - 0.25)
    if (slow > 8) { stop(); onTooSlow(); return }
    last = now
    if (rest > 0) rest -= dt
    else { beat += dt / 2.4; if (beat >= 1) { beat = 0; rest = 3.5 } }
    const pull = 1 - Math.exp(-dt * 6)
    const moving = Math.abs(aim.x - tilt.x) + Math.abs(aim.y - tilt.y) > 0.0004
    tilt.x += (aim.x - tilt.x) * pull
    tilt.y += (aim.y - tilt.y) * pull
    if (moving || beat > 0 || !ready) { pose(beat, tilt.x, tilt.y); renderer.render(scene, camera) }
    if (!ready) { ready = true; onReady() }
    frame = requestAnimationFrame(draw)
  }
  const run = () => { cancelAnimationFrame(frame); if (inView && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(draw) } }
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    aim.y = (e.clientX / innerWidth - 0.5) * 0.28
    aim.x = (e.clientY / innerHeight - 0.5) * 0.08
  }
  const seen = new IntersectionObserver((entries) => { inView = !!entries.at(-1)?.isIntersecting; run() })
  const sizes = new ResizeObserver(size)
  seen.observe(box)
  sizes.observe(box)
  addEventListener('pointermove', move, { passive: true })
  document.addEventListener('visibilitychange', run)
  function stop() {
    cancelAnimationFrame(frame)
    seen.disconnect(); sizes.disconnect()
    removeEventListener('pointermove', move)
    document.removeEventListener('visibilitychange', run)
    renderer.dispose()
  }
  return stop
}
