import * as T from 'three'

// Night lighting (backlog B-91): lit windows, and glows around street lamps and car lamps.
// One shared level drives them all: 0 by day, about 0.6 at dusk, 1 at night.

export const nightGlow = {value: 0}

export function setNightGlow(level: number) {
  if (nightGlow.value === level) return
  nightGlow.value = level
  for (const material of glowMaterials.values()) {
    material.opacity = level
    material.visible = level > 0
  }
}

const windowLight = /* glsl */`
  float nightHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.7); }`

/**
 * Some windows light up after dark. `cell` windows pick per 1.6 m of wall in world space (the
 * hand-built Koivula houses); `texture` windows use the façade texture, one pick per window.
 */
export function litWindows<M extends T.MeshStandardMaterial>(material: M, mode: 'cell' | 'texture'): M {
  const previous = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer)
    shader.uniforms.nightGlow = nightGlow
    if (mode === 'cell') {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWindowPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWindowPos = (modelMatrix * vec4(transformed, 1.)).xyz;')
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float nightGlow;
        ${mode === 'cell' ? 'varying vec3 vWindowPos;' : ''}
        ${windowLight}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${mode === 'cell'
          ? 'float windowPick = nightHash(floor(vWindowPos.xz / 1.6) + floor(vWindowPos.y / 2.5) * 7.);\nfloat windowMask = 1.;'
          : `float windowPick = nightHash(floor(vMapUv));
             vec3 windowTexel = texture2D(map, vMapUv).rgb;
             float windowMask = smoothstep(0.55, 0.3, dot(windowTexel, vec3(0.333)));`}
        float windowLit = step(0.58, windowPick) * windowMask * nightGlow;
        totalEmissiveRadiance += vec3(1.0, 0.72, 0.4) * windowLit * (0.7 + 0.6 * fract(windowPick * 13.));`)
  }
  material.customProgramCacheKey = () => 'lit-windows-' + mode
  return material
}

let glowTexture: T.Texture | undefined
function glow() {
  if (glowTexture) return glowTexture
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  fade.addColorStop(0, 'rgba(255,255,255,1)')
  fade.addColorStop(0.2, 'rgba(255,255,255,0.55)')
  fade.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 64, 64)
  glowTexture = new T.CanvasTexture(canvas)
  return glowTexture
}

const glowMaterials = new Map<number, T.PointsMaterial>()
function glowMaterial(size: number) {
  if (!glowMaterials.has(size)) {
    const material = new T.PointsMaterial({size, map: typeof document === 'undefined' ? null : glow(), vertexColors: true,
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: nightGlow.value, toneMapped: false})
    material.visible = nightGlow.value > 0
    glowMaterials.set(size, material)
  }
  return glowMaterials.get(size)!
}

/** Soft glows at the given points (metres across), one draw call for the set. Invisible by day. */
export function glowPoints(points: {x: number, y: number, z: number, color: number}[], size: number) {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points.flatMap(p => [p.x, p.y, p.z]), 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(points.flatMap(p => new T.Color(p.color).toArray()), 3))
  const glows = new T.Points(geometry, glowMaterial(size))
  glows.renderOrder = 2
  return glows
}

// Trees sway a little in the wind (B-93). Driven by the drive's own tick, so replays look the same.
const wind = {value: 0}
export function setWind(seconds: number) { wind.value = seconds }

/** Crowns lean back and forth by a few centimetres, more at the top; instanced trees each keep their own phase. */
export function swaying<M extends T.Material>(material: M): M {
  const previous = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer)
    shader.uniforms.wind = wind
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float wind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 swayPhase = instanceMatrix[3].xz;
          float swayHeight = transformed.y + 1.;
        #else
          vec2 swayPhase = transformed.xz * 0.12;
          float swayHeight = max(transformed.y - 2., 0.) * 0.25;
        #endif
        float swayTime = wind * 1.3 + swayPhase.x * 0.37 + swayPhase.y * 0.21;
        transformed.xz += vec2(sin(swayTime), 0.6 * sin(swayTime * 1.7 + 1.1)) * 0.045 * swayHeight;`)
  }
  material.customProgramCacheKey = () => 'sway'
  return material
}
