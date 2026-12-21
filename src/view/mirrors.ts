import * as T from 'three'
import { bodyPoint, type DriveFrame } from '../sim/vehicle'
import type { Gaze, HeadPose } from '../sim/observation'
import { cockpitGaze, cabinLabels } from '../content/cockpit-language'
import type { LessonLanguage } from '../content/lesson-translations'

// Each mirror looks backwards from its own mounting point. Angles face outward
// from the longitudinal axis. Flip the sampled image once for mirror handedness.
const mounts = [
  { id: 'mirror-left', x: -0.98, y: 1.06, z: -0.6, yaw: -0.36, aspect: 2.55 },
  { id: 'mirror-center', x: 0, y: 1.4, z: -0.7, yaw: 0, aspect: 3.6 },
  { id: 'mirror-right', x: 0.98, y: 1.06, z: -0.6, yaw: 0.36, aspect: 2.55 },
] as const

export type MirrorRendered=(id:typeof mounts[number]['id'])=>void
/** Low graphics also switches the mirrors to lightweight rendering. */
export function createMirrors(renderer: T.WebGLRenderer, scene: T.Scene, lowGraphics: () => boolean = () => false, measured?:MirrorRendered) {
  const size = new T.Vector2()
  const layer = document.getElementById('mirrors')!
  const gazeReadout = document.getElementById('gaze')!
  const quality = document.getElementById('mirror-quality') as HTMLSelectElement
  const overlay = new T.Scene()
  const screen = new T.OrthographicCamera(0, 1, 1, 0, 0.1, 10)
  screen.position.z = 1
  const mirrors = mounts.map(mount => {
    // Store the view in sRGB for the dashboard overlay. Three still uses
    // separate shader programs for an offscreen target and the main canvas.
    const target = new T.WebGLRenderTarget(1, 1, { colorSpace: T.SRGBColorSpace })
    target.texture.repeat.x = -1
    target.texture.offset.x = 1
    const camera = new T.PerspectiveCamera(29, mount.aspect, 0.12, 180)
    const quad = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({
      map: target.texture, depthTest: false, depthWrite: false,
    }))
    overlay.add(quad)
    return { mount, camera, target, quad, frame: document.getElementById(mount.id)! }
  })
  let lastLayout = ''
  let lastTick = -Infinity
  let lastQuality = ''
  type Lighting = 'day' | 'night'
  let prepared = new WeakMap<T.Group, { shadows: boolean, lighting: Lighting }>()
  renderer.domElement.addEventListener('webglcontextrestored', () => { prepared = new WeakMap() })

  function hide() {
    layer.hidden = gazeReadout.hidden = true
    lastLayout = ''
    lastTick = -Infinity
  }
  return {
    hide,
    // Prepare the materials before they enter a mirror. All three mirrors
    // share programs, but shadows and the night car's spotlight change them.
    prepare(group: T.Group, lighting: Lighting = 'day') {
      const shadows = renderer.shadowMap.enabled
      const variant = prepared.get(group)
      if (variant?.shadows === shadows && variant.lighting === lighting) return
      const { target, camera } = mirrors[0]
      const previous = renderer.getRenderTarget()
      try {
        renderer.setRenderTarget(target)
        renderer.compile(group, camera, scene)
        prepared.set(group, { shadows, lighting })
      } finally {
        renderer.setRenderTarget(previous)
      }
    },
    draw(state: DriveFrame, exact: boolean, head?: HeadPose, grade = 0, language: LessonLanguage = 'fi', elevation = 0) {
      const labels = cockpitGaze[language]
      if (layer.lang !== language) {
        layer.lang = gazeReadout.lang = language
        layer.setAttribute('aria-label', cabinLabels[language].mirrors)
        for (const {mount, frame} of mirrors) frame.querySelector('span')!.textContent = labels[mount.id]
        lastLayout = ''
      }
      const gaze: Gaze = state.gaze
      const facingDash = !head || (Math.abs(head.yaw) < 12 && Math.abs(head.pitch) < 10)
      const rearView = (facingDash && gaze === 'forward') || gaze.startsWith('mirror-')
      if (!rearView) hide()
      gazeReadout.hidden = gaze === 'forward'
      gazeReadout.textContent = labels[gaze]
      if (!rearView) return
      layer.hidden = false
      // The renderer's own size avoids forcing a layout every frame.
      const { width, height } = renderer.getSize(size)
      const lightweight = quality.value === 'low' || lowGraphics()
      const key = [width, height, gaze, lightweight].join(',')
      if (key !== lastLayout) {
        const bounds = layer.getBoundingClientRect()
        screen.right = width
        screen.top = height
        screen.updateProjectionMatrix()
        for (const { mount, frame, quad, target } of mirrors) {
          frame.classList.toggle('selected', gaze === mount.id)
          const rect = frame.getBoundingClientRect()
          quad.scale.set(rect.width, rect.height, 1)
          quad.position.set(rect.left - bounds.left + rect.width / 2,
            height - (rect.top - bounds.top + rect.height / 2), 0)
          if (String(lightweight) !== lastQuality) {
            const pixels = lightweight ? 160 : 320
            target.setSize(pixels, Math.round(pixels / mount.aspect))
          }
        }
        lastLayout = key
        lastQuality = String(lightweight)
        lastTick = -Infinity
      }
      if (exact || state.tick < lastTick || state.tick - lastTick >= (lightweight ? 6 : 3)) {
        for (const { mount, camera, target } of mirrors) {
          const point = bodyPoint(state, mount.x, mount.z)
          const direction = mount.yaw - state.heading
          camera.position.set(point.x, mount.y + elevation - grade * point.z, point.z)
          camera.lookAt(point.x + Math.sin(direction), camera.position.y - 0.06 - grade * Math.cos(direction), point.z + Math.cos(direction))
          renderer.setRenderTarget(target)
          renderer.render(scene, camera)
          measured?.(mount.id)
        }
        renderer.setRenderTarget(null)
        lastTick = state.tick
      }
      renderer.autoClear = false
      renderer.render(overlay, screen)
      renderer.autoClear = true
    },
  }
}
