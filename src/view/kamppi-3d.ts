import * as T from 'three'
import { webglFrame } from './webgl-frame'
import { createCityDistrict, type DistrictMap } from './city-district'
import { stackedGround } from './surfaces'

// A 3D look at the imported Kamppi district in the street map dialog (backlog B-68).
// Drag to turn the view and use the wheel or pinch to zoom. The view centres on the selected street.

export function createKamppi3d(canvas: HTMLCanvasElement, map: DistrictMap, options: Parameters<typeof createCityDistrict>[1] = {}) {
  const renderer = new T.WebGLRenderer({canvas, antialias: true, powerPreference: 'low-power'})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
  renderer.shadowMap.enabled = true
  renderer.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene()
  scene.background = new T.Color(0xc9d8df)
  scene.fog = new T.Fog(0xc9d8df, 350, 900)
  scene.add(new T.HemisphereLight(0xe8f0f4, 0x6b6a5e, 1.6))
  const sun = new T.DirectionalLight(0xfff1dc, 2.2)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.35
  sun.shadow.bias = -0.0004
  Object.assign(sun.shadow.camera, {left: -260, right: 260, top: 260, bottom: -260, far: 900})
  scene.add(sun, sun.target)
  const ground = new T.Mesh(new T.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2),
    stackedGround(new T.MeshStandardMaterial({color: 0x9c9a91, roughness: 1}), 0.06))
  ground.receiveShadow = true
  scene.add(ground)
  const district = createCityDistrict(map, options)
  scene.add(district.group)
  const camera = new T.PerspectiveCamera(45, 1, 2, 2000)
  const target = new T.Vector3()
  const controls = new AbortController()
  const {signal} = controls
  let yaw = -0.6, pitch = 0.62, distance = 260, frame = 0

  function draw() {
    frame = 0
    if (canvas.hidden || signal.aborted) return
    const width = Math.max(canvas.clientWidth, 1), height = Math.max(canvas.clientHeight, 1)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * distance, Math.sin(pitch) * distance,
      target.z + Math.cos(yaw) * Math.cos(pitch) * distance)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    sun.position.set(target.x - 160, 260, target.z + 120)
    sun.target.position.copy(target)
    const {shown} = district.update(target.x, target.z)
    renderer.render(scene, camera)
    frameCopy?.present()
    // Tests read how much was drawn; a WebGL canvas cannot be read back after the frame.
    canvas.dataset.tiles = String(shown)
    canvas.dataset.calls = String(renderer.info.render.calls)
    canvas.dataset.triangles = String(renderer.info.render.triangles)
  }
  const request = () => { if (!frame && !signal.aborted) frame = requestAnimationFrame(draw) }

  let drag: {x: number, y: number} | undefined
  const pointers = new Map<number, {x: number, y: number}>()
  let pinch = 0
  canvas.addEventListener('pointerdown', event => {
    canvas.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, {x: event.clientX, y: event.clientY})
    drag = {x: event.clientX, y: event.clientY}
  }, {signal})
  canvas.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId)) return
    pointers.set(event.pointerId, {x: event.clientX, y: event.clientY})
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()], span = Math.hypot(a.x - b.x, a.y - b.y)
      if (pinch) distance = Math.min(700, Math.max(60, distance * pinch / span))
      pinch = span
    } else if (drag) {
      yaw -= (event.clientX - drag.x) * 0.006
      pitch = Math.min(1.45, Math.max(0.15, pitch + (event.clientY - drag.y) * 0.004))
      drag = {x: event.clientX, y: event.clientY}
    }
    request()
  }, {signal})
  const release = (event: PointerEvent) => { pointers.delete(event.pointerId); pinch = 0; if (!pointers.size) drag = undefined }
  canvas.addEventListener('pointerup', release, {signal})
  canvas.addEventListener('pointercancel', release, {signal})
  canvas.addEventListener('wheel', event => {
    event.preventDefault()
    distance = Math.min(700, Math.max(60, distance * Math.exp(event.deltaY * 0.001)))
    request()
  }, {passive: false, signal})
  // Arrow keys turn and tilt the view, + and - zoom, for keyboard users.
  canvas.addEventListener('keydown', event => {
    const step: Record<string, () => void> = {
      ArrowLeft: () => { yaw += 0.12 }, ArrowRight: () => { yaw -= 0.12 },
      ArrowUp: () => { pitch = Math.min(1.45, pitch + 0.08) }, ArrowDown: () => { pitch = Math.max(0.15, pitch - 0.08) },
      '+': () => { distance = Math.max(60, distance * 0.85) }, '-': () => { distance = Math.min(700, distance / 0.85) },
    }
    if (!step[event.key]) return
    event.preventDefault()
    step[event.key]()
    request()
  }, {signal})
  const frameCopy = webglFrame(canvas)
  const resize = new ResizeObserver(request)
  resize.observe(canvas)

  return {
    /** Centres the view on these map points (metres, X east and Z south). */
    focus(points: number[][]) {
      if (!points.length) return
      target.set(points.reduce((s, p) => s + p[0], 0) / points.length, 0, points.reduce((s, p) => s + p[1], 0) / points.length)
      request()
    },
    draw: request,
    dispose() {
      controls.abort()
      resize.disconnect()
      if (frame) cancelAnimationFrame(frame)
      district.dispose()
      ground.geometry.dispose()
      ground.material.dispose()
      sun.shadow.dispose()
      renderer.dispose()
      frameCopy?.dispose()
      delete canvas.dataset.tiles
      delete canvas.dataset.calls
      delete canvas.dataset.triangles
    },
  }
}
