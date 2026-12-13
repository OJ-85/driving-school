import * as T from 'three'
import { bodyPoint, halfWheelTrack, type Pose } from '../sim/vehicle'

// What cars leave behind on a winter or wet road (B-87): darker tyre tracks pressed into
// packed snow, and a mist of spray thrown up behind the wheels in rain. Both are view-only
// and follow the frame's tick, so a paused replay keeps its tracks and spray still.

export type Mover = Pose & { speed: number }

const rearAxle = 1.33
const trackSegments = 700
const markLength = 0.55

// Tyre tracks: one instanced mesh of thin strips laid behind each rear wheel as the car moves.
export function createTyreTracks(scene: T.Scene) {
  const strip = new T.PlaneGeometry(0.21, 1).rotateX(-Math.PI / 2)
  const material = new T.MeshLambertMaterial({
    color: 0x7f8d95, transparent: true, opacity: 0.5, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  })
  const marks = new T.InstancedMesh(strip, material, trackSegments)
  marks.count = 0
  marks.frustumCulled = false
  marks.renderOrder = 1
  marks.visible = false
  scene.add(marks)
  const matrix = new T.Matrix4(), rotation = new T.Quaternion(), scale = new T.Vector3(1, 1, 1)
  const position = new T.Vector3(), up = new T.Vector3(0, 1, 0)
  let next = 0, filled = 0, key = '', lastTick = -1
  const wheels = new Map<number, { x: number, z: number }[]>()
  function clear() {
    next = filled = 0
    marks.count = 0
    wheels.clear()
  }
  return {
    marks,
    clear,
    // `ground` names the snowy surface; a new name or a rewind starts fresh tracks. Cars are
    // keyed by their place in the list, so traffic leaves tracks for the driver to see too.
    update(ground: string | undefined, cars: Pose[], tick: number, height = 0) {
      marks.visible = !!ground
      if (!ground) return
      if (ground !== key || tick < lastTick) { key = ground; clear() }
      lastTick = tick
      for (const [id, car] of cars.entries()) lay(id, car, height)
      marks.count = filled
    },
  }
  function lay(id: number, car: Pose, height: number) {
    const now = [-1, 1].map(side => bodyPoint(car, side * (halfWheelTrack - 0.06), rearAxle))
    const before = wheels.get(id)
    const moved = before ? Math.hypot(now[0].x - before[0].x, now[0].z - before[0].z) : Infinity
    // A jump (a new car in the slot, a teleport) starts a new track instead of a long streak.
    if (moved > 6) { wheels.set(id, now); return }
    if (moved < markLength) return
    for (const [i, wheel] of now.entries()) {
      const from = before![i]
      const length = Math.hypot(wheel.x - from.x, wheel.z - from.z)
      position.set((wheel.x + from.x) / 2, height + 0.006, (wheel.z + from.z) / 2)
      rotation.setFromAxisAngle(up, Math.atan2(-(wheel.x - from.x), -(wheel.z - from.z)))
      scale.set(1, 1, length + 0.04)
      marks.setMatrixAt(next, matrix.compose(position, rotation, scale))
      next = (next + 1) % trackSegments
      filled = Math.min(filled + 1, trackSegments)
    }
    wheels.set(id, now)
    marks.instanceMatrix.needsUpdate = true
  }
}

const sprayCount = 320
const sprayTicks = 42

// Spray: a pool of soft points. Every particle is worked out afresh from the frame's tick, so a
// replay, a rewind or an archived replay shows exactly the same mist at the same moment.
export function createSpray(scene: T.Scene) {
  const positions = new Float32Array(sprayCount * 3)
  const ages = new Float32Array(sprayCount)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('age', new T.BufferAttribute(ages, 1).setUsage(T.DynamicDrawUsage))
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: { ...T.UniformsLib.fog, scale: { value: 400 }, color: { value: new T.Color(0xc9d2d6) } },
    vertexShader: `
      attribute float age;
      uniform float scale;
      varying float fade;
      #include <fog_pars_vertex>
      void main() {
        float life = age;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
        // Mist right at a mirror or the camera would cover the view as one big blob.
        fade = life < 1. ? (1. - life) * smoothstep(0., 0.15, life) * smoothstep(2.5, 6., -mvPosition.z) : 0.;
        gl_PointSize = fade > 0. ? min((0.35 + 0.9 * life) * scale / -mvPosition.z, 0.06 * scale) : 0.;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 color;
      varying float fade;
      #include <fog_pars_fragment>
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float alpha = (1. - smoothstep(0.1, 0.5, d)) * fade * 0.32;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(color, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  const points = new T.Points(geometry, material)
  points.frustumCulled = false
  points.visible = false
  scene.add(points)
  const hash = (a: number, b: number, c: number) => {
    const h = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453
    return h - Math.floor(h)
  }
  return {
    points,
    update(movers: Mover[] | undefined, tick: number, viewHeight: number) {
      points.visible = !!movers
      if (!movers) return
      material.uniforms.scale.value = viewHeight * 0.9
      let used = 0
      for (const [id, car] of movers.entries()) {
        if (car.speed < 6) continue
        // About 30 particles a second at 50 km/h, more at motorway speed.
        const chance = Math.min(car.speed - 5, 25) * 2.2 / 60
        const forward = { x: Math.sin(car.heading), z: -Math.cos(car.heading) }
        for (let ago = 0; ago < sprayTicks && used < sprayCount; ago++) {
          const born = tick - ago
          if (hash(born, id, 1) >= chance) continue
          const t = ago / 60
          // Where the wheel was then, assuming the car kept its speed and heading.
          const back = car.speed * t
          const side = hash(born, id, 2) < 0.5 ? -1 : 1
          const wheel = bodyPoint(car, side * halfWheelTrack, rearAxle + 0.25)
          // Air dragged along by the car carries the mist forward a little while the car pulls away.
          const drag = car.speed * (0.08 + 0.14 * hash(born, id, 3))
          const spread = (hash(born, id, 4) - 0.5) * 1.4
          const rise = 0.9 + 1.1 * hash(born, id, 5)
          const along = drag * t - back
          positions[used * 3] = wheel.x + forward.x * along - forward.z * spread * t
          positions[used * 3 + 1] = Math.max(0.02, 0.12 + rise * t - 1.6 * t * t)
          positions[used * 3 + 2] = wheel.z + forward.z * along + forward.x * spread * t
          ages[used++] = ago / sprayTicks
        }
      }
      ages.fill(1, used)
      geometry.attributes.position.needsUpdate = true
      geometry.attributes.age.needsUpdate = true
    },
  }
}
