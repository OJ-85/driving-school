import * as T from 'three'

/** How one time-of-day profile looks overhead (backlog B-84). Colours are sRGB hex. */
export interface SkyLook {
  zenith: number
  /** The horizon matches the fog colour so distant ground meets the sky without a seam. */
  horizon: number
  /** 0 clear … 1 fully overcast. */
  clouds: number
  /** Strength of the sun disc and its glow; 0 behind overcast or after sunset. */
  sun: number
  stars: number
}

const vertexShader = `
  varying vec3 direction;
  void main() {
    // The dome is centred on whichever camera draws it, so its own position is the view direction.
    direction = position;
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    // Pinned to the far plane: the sky never hides anything, whatever the camera's far distance.
    gl_Position = clip.xyww;
  }`

const fragmentShader = `
  varying vec3 direction;
  uniform vec3 zenith, horizon, sunDirection, sunColour;
  uniform float clouds, sunStrength, stars;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float sum = 0., amp = 0.5;
    for (int i = 0; i < 5; i++) { sum += amp * noise(p); p = p * 2.03 + vec2(1.7, 9.2); amp *= 0.5; }
    return sum;
  }
  void main() {
    vec3 dir = normalize(direction);
    float up = dir.y;
    // Rayleigh-like gradient: deep colour overhead, pale haze in a band around the horizon.
    float height = clamp(up, 0., 1.);
    vec3 colour = mix(horizon, zenith, 1. - exp(-height * 5.));
    float facing = max(dot(dir, sunDirection), 0.);
    // Forward scattering brightens the sky around the sun, most near the horizon.
    colour += sunColour * sunStrength * (0.18 * pow(facing, 6.) + 0.10 * pow(facing, 2.)) * (1. - 0.5 * height);
    // Clouds on a flat layer high above, thinning towards the horizon where they would be tiny.
    if (up > 0.) {
      vec2 layer = dir.xz / (up + 0.12) * 1.6;
      float cover = fbm(layer + vec2(3.1, 0.7)) + 0.35 * fbm(layer * 3.7);
      float density = smoothstep(1.05 - clouds * 0.75, 1.25 - clouds * 0.5, cover) * smoothstep(0.0, 0.18, up);
      density = max(density, smoothstep(0.5, 1., clouds) * 0.9 * smoothstep(0., 0.3, up));
      // Cloud brightness follows the light of the sky: white by day, dark grey after sunset.
      float light = dot(horizon, vec3(0.2126, 0.7152, 0.0722));
      vec3 white = vec3(min(light * 1.9, 1.15)) * mix(1.0, 0.78, clouds);
      vec3 shade = mix(horizon * 0.8, white, 0.45 + 0.55 * clamp(cover - 0.2, 0., 1.));
      shade += sunColour * sunStrength * 0.35 * pow(facing, 4.);
      colour = mix(colour, shade, density * 0.9);
      // Sparse stars on a clear night, hidden by cloud.
      vec2 cell = floor(dir.xz / (up + 0.25) * 140.);
      float star = step(0.9965, hash(cell)) * stars * (1. - density) * smoothstep(0.05, 0.3, up);
      colour += vec3(star);
    } else {
      colour = mix(horizon, horizon * 0.85, clamp(-up * 4., 0., 1.));
    }
    // The disc itself, dimmed by any cloud layer in front of it.
    float disc = smoothstep(0.99985, 0.99993, facing) * (1. - clouds);
    colour += sunColour * sunStrength * (disc * 6. + 0.5 * pow(facing, 400.));
    gl_FragColor = vec4(colour, 1.);
  }`

// The dome itself only looks the sky up in a cube map baked from the shader above whenever
// the look changes: the clouds' noise is too costly to evaluate for every pixel of every frame.
const domeShader = `
  varying vec3 direction;
  uniform samplerCube skyCube;
  void main() {
    vec3 dir = normalize(direction);
    vec3 colour = textureCube(skyCube, dir).rgb;
    // Near the horizon the sky is tone mapped like the fogged ground it meets; higher up it keeps
    // its full blue, which filmic tone mapping would otherwise wash out to grey.
    #ifdef TONE_MAPPING
      colour = mix(toneMapping(colour), clamp(colour, 0., 1.), smoothstep(0.02, 0.35, dir.y));
    #endif
    gl_FragColor = vec4(colour, 1.);
    #include <colorspace_fragment>
  }`

const reflective = new Set<T.MeshStandardMaterial>()
let reflection: T.Texture | null = null
const watchers = new Set<() => void>()
/** The current blurred sky for reflections (null on low graphics), and a hook for when it changes. */
export function skyReflection() { return reflection }
export function onSkyReflection(watch: () => void) { watchers.add(watch) }
/** Marks a material that reflects the sky on standard graphics (B-85). */
export function reflectSky<M extends T.MeshStandardMaterial>(material: M) {
  // Scenes can load after the current sky was baked. Its next update may
  // reuse the same environment without visiting the newly added materials.
  material.envMap = reflection
  reflective.add(material)
  return material
}

/**
 * A sky dome drawn first behind everything (B-84). The same dome renders the environment map
 * that gives car paint, glass and wet roads something to reflect (B-85).
 */
export function createSky(scene: T.Scene) {
  const uniforms = {
    zenith: {value: new T.Color()}, horizon: {value: new T.Color()},
    sunDirection: {value: new T.Vector3(0, 1, 0)}, sunColour: {value: new T.Color(0xfff1d6)},
    clouds: {value: 0}, sunStrength: {value: 1}, stars: {value: 0},
  }
  const geometry = new T.SphereGeometry(1, 32, 16)
  const cube = new T.WebGLCubeRenderTarget(256, {type: T.HalfFloatType})
  const material = new T.ShaderMaterial({uniforms: {skyCube: {value: cube.texture}}, vertexShader, fragmentShader: domeShader,
    side: T.BackSide, depthWrite: false, fog: false})
  const dome = new T.Mesh(geometry, material)
  dome.frustumCulled = false
  // Drawn after the opaque scene at the far plane, so only pixels where the sky shows are shaded.
  dome.renderOrder = 1000
  // Mirrors and the main view each draw the dome around their own camera.
  dome.onBeforeRender = (_renderer, _scene, camera) => {
    dome.position.setFromMatrixPosition(camera.matrixWorld)
    dome.updateMatrixWorld()
  }
  scene.add(dome)

  const bakeScene = new T.Scene()
  bakeScene.add(new T.Mesh(geometry, new T.ShaderMaterial({uniforms, vertexShader, fragmentShader, side: T.BackSide, depthWrite: false})))
  const bakeCamera = new T.CubeCamera(0.1, 10, cube)
  // Reflections come from a blurred copy of the same cube, also rebuilt only when the look changes.
  let generator: T.PMREMGenerator | undefined, target: T.WebGLRenderTarget | undefined
  let bakedKey = '', envKey = ''

  return {
    dome,
    set(look: SkyLook) {
      uniforms.zenith.value.setHex(look.zenith)
      uniforms.horizon.value.setHex(look.horizon)
      uniforms.clouds.value = look.clouds
      uniforms.sunStrength.value = look.sun
      uniforms.stars.value = look.stars
    },
    /** Called every frame with the light's direction; the dome follows the real sun. */
    sun(direction: T.Vector3, colour: T.Color) {
      uniforms.sunDirection.value.copy(direction).normalize()
      uniforms.sunColour.value.copy(colour)
    },
    /** Rebakes the sky and the reflection map when the look changed; on low graphics reflections are off. */
    update(renderer: T.WebGLRenderer, low: boolean) {
      const look = [uniforms.zenith.value.getHexString(), uniforms.horizon.value.getHexString(), uniforms.clouds.value,
        uniforms.sunStrength.value, uniforms.stars.value, uniforms.sunColour.value.getHexString(),
        uniforms.sunDirection.value.toArray().map(v => v.toFixed(2))].join()
      if (look !== bakedKey) {
        bakedKey = look
        bakeCamera.update(renderer, bakeScene)
      }
      const key = low ? 'low' : look
      if (key === envKey) return
      envKey = key
      target?.dispose()
      target = undefined
      if (!low) {
        generator ??= new T.PMREMGenerator(renderer)
        // A small 64 px source is plenty for blurred reflections and keeps the prefilter quick.
        target = generator.fromScene(bakeScene, 0, 0.1, 10, {size: 64})
      }
      reflection = target?.texture ?? null
      for (const material of reflective) {
        material.envMap = reflection
        material.needsUpdate = true
      }
      for (const watch of watchers) watch()
    },
  }
}
