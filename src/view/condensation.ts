import * as T from 'three'
import { fullMist, type Condensation } from '../sim/condensation'
import type { Pose } from '../sim/vehicle'

export function createMistedWindows(scene: T.Scene) {
  const panes = new T.Group()
  const material = new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide, toneMapped:false,
    uniforms:{moisture:{value:1}},
    vertexShader:`
      varying vec2 pane;
      void main() {
        pane = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float moisture;
      varying vec2 pane;
      void main() {
        // Warm air reaches the lower centre of the pane first.
        float distanceFromVent = length((pane - vec2(.5,.18)) * vec2(1.35,.8));
        float textureVariation = .035 * sin(31.*pane.x + 7.*sin(4.*pane.y)) * sin(23.*pane.y);
        float coverage = smoothstep(.60,1.02,moisture + .66*distanceFromVent + textureVariation);
        gl_FragColor = vec4(.83,.88,.90,.94*coverage);
      }`
  })
  const front = new T.Mesh(new T.PlaneGeometry(1.84,1.40),material)
  front.position.set(0,1.44,-1.34)
  panes.add(front)
  const sideGlass = new T.PlaneGeometry(2.75,1.40)
  for (const side of [-1,1]) {
    const window = new T.Mesh(sideGlass,material)
    window.position.set(.92*side,1.44,.035)
    window.rotation.y = -side*Math.PI/2
    panes.add(window)
  }
  for (const window of panes.children) window.renderOrder = 5
  scene.add(panes)
  return {
    panes,
    update(glass: Condensation | undefined, car: Pose, driver: boolean) {
      panes.visible = !!glass && glass.moisture > 0 && driver
      if (!panes.visible || !glass) return
      panes.position.set(car.x,0,car.z)
      panes.rotation.y = -car.heading
      material.uniforms.moisture.value = glass.moisture / fullMist
    }
  }
}
