import * as T from 'three'

// Koivukatu runs toward -Z. The sun is just right of the road, six degrees above the horizon.
export const lowSunDirection = new T.Vector3(0.055, 0.105, -1).normalize()
const skyDistance = 270

export function createLowSun(scene: T.Scene) {
  const sun = new T.Mesh(
    new T.SphereGeometry(skyDistance * Math.tan(T.MathUtils.degToRad(0.27)), 16, 8),
    new T.MeshBasicMaterial({color:0xfff6cf, fog:false}),
  )
  scene.add(sun)
  const overlay = new T.Scene()
  const material = new T.ShaderMaterial({
    uniforms:{ sunInView:{value:new T.Vector3()}, projectionInverse:{value:new T.Matrix4()}, strength:{value:0} },
    transparent:true, depthWrite:false, depthTest:false,
    vertexShader:`
      uniform mat4 projectionInverse;
      varying vec3 ray;
      void main() {
        ray = (projectionInverse * vec4(position.xy, 1., 1.)).xyz;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader:`
      uniform vec3 sunInView;
      uniform float strength;
      varying vec3 ray;
      void main() {
        float facing = max(0., dot(normalize(ray), sunInView));
        float veil = 0.52 * pow(facing, 11.) + 0.30 * pow(facing, 140.);
        gl_FragColor = vec4(1., 0.84, 0.56, veil * strength);
        #include <colorspace_fragment>
      }`,
  })
  const pane = new T.Mesh(new T.PlaneGeometry(2,2),material)
  pane.frustumCulled = false
  overlay.add(pane)
  const forward = new T.Vector3()
  const sight = new T.Raycaster(undefined,lowSunDirection,0,skyDistance)
  const hits: T.Intersection[] = []
  // Glare fades in and out over about 200 ms as posts and trees pass the sun, instead of flashing.
  let strength = 0, lastDraw = 0

  return {
    sun,
    drawGlare(renderer: Pick<T.WebGLRenderer,'autoClear' | 'render'>, camera: T.PerspectiveCamera, street: T.Group, walker: T.Group, still = false) {
      // The street and walker have current world matrices after the main scene pass.
      const now = performance.now()
      const step = still ? 1 : Math.min(1, (now - lastDraw) / 200)
      lastDraw = now
      let visible = camera.getWorldDirection(forward).dot(lowSunDirection) > 0
      if (visible) {
        sight.ray.origin.copy(camera.position)
        hits.length = 0
        sight.intersectObject(street,true,hits)
        sight.intersectObject(walker,true,hits)
        visible = !hits.length
      }
      strength = visible ? Math.min(1, strength + step) : Math.max(0, strength - step)
      if (strength === 0) return
      material.uniforms.strength.value = strength
      material.uniforms.sunInView.value.copy(lowSunDirection).transformDirection(camera.matrixWorldInverse)
      material.uniforms.projectionInverse.value.copy(camera.projectionMatrixInverse)
      renderer.autoClear = false
      renderer.render(overlay,camera)
      renderer.autoClear = true
    },
    positionAt(x: number, z: number) {
      sun.position.set(x,1.38,z).addScaledVector(lowSunDirection,skyDistance)
    },
  }
}
