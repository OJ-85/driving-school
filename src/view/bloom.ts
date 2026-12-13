import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Bloom and a light colour grade for the "Tarkka" (high) graphics setting (B-92).
//
// The scene renders into a multisampled offscreen frame that three treats like the screen: every
// material tone maps and encodes its own colour exactly as on the canvas, so the sky keeps its blue
// and the multisample resolve sees only finished colours (a resolve of raw HDR values lets one
// blazing sample on a headlit kerb edge turn the whole pixel white). The brightest parts of the
// finished picture (lamps, headlights, the glows of B-91, a low sun) spill a soft halo through two
// blurred levels at a quarter and an eighth of the screen, and the last pass adds a per-weather grade.

export interface Grade {
  /** Multiplies the finished colour: below 1 in a channel cools or warms the picture. */
  tint: T.Color
  /** 1 keeps colours as they are; lower is greyer. */
  saturation: number
}

const fullScreen = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }`

const brightShader = `
  uniform sampler2D frame;
  uniform vec2 texel;
  uniform float threshold;
  varying vec2 vUv;
  void main() {
    // Four bilinear taps while shrinking to a quarter keep thin bright lines from flickering.
    vec3 sum = vec3(0.);
    for (int i = 0; i < 4; i++) {
      vec2 offset = vec2(i == 1 || i == 3 ? 1. : -1., i >= 2 ? 1. : -1.) * texel;
      vec3 colour = texture2D(frame, vUv + offset).rgb;
      float light = max(colour.r, max(colour.g, colour.b));
      sum += colour * smoothstep(threshold, 1., light);
    }
    gl_FragColor = vec4(sum / 4., 1.);
  }`

const blurShader = `
  uniform sampler2D frame;
  uniform vec2 step;
  varying vec2 vUv;
  void main() {
    // Nine-tap Gaussian along one axis, folded into five reads with linear filtering.
    vec3 sum = texture2D(frame, vUv).rgb * 0.2270270;
    sum += (texture2D(frame, vUv + step * 1.3846154).rgb + texture2D(frame, vUv - step * 1.3846154).rgb) * 0.3162162;
    sum += (texture2D(frame, vUv + step * 3.2307692).rgb + texture2D(frame, vUv - step * 3.2307692).rgb) * 0.0702703;
    gl_FragColor = vec4(sum, 1.);
  }`

const finalShader = `
  uniform sampler2D frame, near, far;
  uniform float strength, saturation;
  uniform vec3 tint;
  varying vec2 vUv;
  void main() {
    vec3 colour = texture2D(frame, vUv).rgb;
    vec3 glow = (texture2D(near, vUv).rgb + 0.8 * texture2D(far, vUv).rgb) * strength;
    // Screen blend: the halo brightens dark surroundings but never pushes white past white.
    colour = 1. - (1. - colour) * (1. - clamp(glow, 0., 1.));
    colour *= tint;
    float grey = dot(colour, vec3(0.2126, 0.7152, 0.0722));
    gl_FragColor = vec4(clamp(mix(vec3(grey), colour, saturation), 0., 1.), 1.);
  }`

export function createBloom(renderer: T.WebGLRenderer) {
  const frame = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 })
  // Marked like an XR target so three tone maps and sRGB-encodes into it as it does for the canvas.
  Object.assign(frame, { isXRRenderTarget: true })
  frame.texture.colorSpace = T.SRGBColorSpace
  const level = () => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
  const near = [level(), level()], far = [level(), level()]
  const bright = new T.ShaderMaterial({ vertexShader: fullScreen, fragmentShader: brightShader, depthTest: false, depthWrite: false,
    uniforms: { frame: { value: frame.texture }, texel: { value: new T.Vector2() }, threshold: { value: 0.85 } } })
  const blur = new T.ShaderMaterial({ vertexShader: fullScreen, fragmentShader: blurShader, depthTest: false, depthWrite: false,
    uniforms: { frame: { value: null }, step: { value: new T.Vector2() } } })
  const final = new T.ShaderMaterial({ vertexShader: fullScreen, fragmentShader: finalShader, depthTest: false, depthWrite: false,
    toneMapped: false,
    uniforms: {
      frame: { value: frame.texture }, near: { value: near[0].texture }, far: { value: far[0].texture },
      strength: { value: 0.7 }, saturation: { value: 1 }, tint: { value: new T.Color(1, 1, 1) },
    } })
  const quad = new FullScreenQuad(bright)
  const size = new T.Vector2()

  function pass(material: T.ShaderMaterial, target: T.WebGLRenderTarget | null) {
    quad.material = material
    renderer.setRenderTarget(target)
    quad.render(renderer)
  }
  function blurInto([main, spare]: T.WebGLRenderTarget[], source: T.Texture) {
    blur.uniforms.frame.value = source
    blur.uniforms.step.value.set(1 / main.width, 0)
    pass(blur, spare)
    blur.uniforms.frame.value = spare.texture
    blur.uniforms.step.value.set(0, 1 / main.height)
    pass(blur, main)
  }

  return {
    /** Renders the scene into the offscreen frame; read draw counts after this, before the passes. */
    scene(scene: T.Scene, camera: T.Camera) {
      renderer.getDrawingBufferSize(size)
      if (frame.width !== size.x || frame.height !== size.y) {
        frame.setSize(size.x, size.y)
        for (const target of near) target.setSize(Math.max(1, size.x >> 2), Math.max(1, size.y >> 2))
        for (const target of far) target.setSize(Math.max(1, size.x >> 3), Math.max(1, size.y >> 3))
      }
      renderer.setRenderTarget(frame)
      renderer.render(scene, camera)
    },
    /** Blurs the bright parts and draws the finished picture to the canvas. */
    finish(grade: Grade) {
      bright.uniforms.texel.value.set(1 / frame.width, 1 / frame.height)
      pass(bright, near[1])
      blurInto(near, near[1].texture)
      blurInto(far, near[0].texture)
      final.uniforms.tint.value.copy(grade.tint)
      final.uniforms.saturation.value = grade.saturation
      pass(final, null)
    },
    dispose() {
      for (const target of [frame, ...near, ...far]) target.dispose()
      for (const material of [bright, blur, final]) material.dispose()
      quad.dispose()
    },
  }
}

const grades = new Map<string, Grade>()
/** A light per-weather grade: rain cooler and greyer, low sun and dusk a touch warmer. */
export function gradeFor(time: string): Grade {
  let grade = grades.get(time)
  if (!grade) grades.set(time, grade = makeGrade(time))
  return grade
}
function makeGrade(time: string): Grade {
  const [r, g, b, saturation] =
    time === 'rain' ? [0.97, 0.99, 1.03, 0.86] :
    time === 'low-sun' ? [1.04, 1, 0.94, 1.05] :
    time === 'dusk' ? [1.03, 0.99, 0.95, 0.96] :
    time === 'night' ? [0.97, 0.99, 1.04, 0.92] :
    time === 'snowfall' ? [0.97, 1, 1.04, 0.9] :
    [1, 1, 1, 1.06]
  return { tint: new T.Color(r, g, b), saturation }
}
