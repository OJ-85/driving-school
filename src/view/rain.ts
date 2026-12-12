import * as T from 'three'
import { sweepTicks, type RainState } from '../sim/rain'
import type { Pose } from '../sim/vehicle'

// The pane is fixed to the car so looking to either side moves the swept area out of view.
export function createRain(scene: T.Scene) {
  const glassMaterial = new T.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { tick: {value:0}, start: {value:-10000}, previous: {value:-10000} },
    vertexShader: `
      varying vec2 pane;
      void main() {
        pane = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 pane;
      uniform float tick, start, previous;
      const float period = ${sweepTicks}.0;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(17.31, 57.87))) * 4375.51); }
      float lastPass(float elapsed, float fraction) {
        float outward = period * 0.5 * fraction;
        float inward = period - outward;
        return elapsed >= inward ? elapsed-inward : elapsed >= outward ? elapsed-outward : 10000.;
      }
      // x: bead coverage faded over its life, y: highlight
      vec2 layer(vec2 p, vec2 scale, vec2 shift, float salt) {
        vec2 grid = p * scale + shift;
        vec2 cell = floor(grid);
        float seed = hash(cell + salt);
        if (hash(cell + salt + 31.) < 0.38) return vec2(0.);
        float size = 0.55 + 0.9 * hash(cell + salt + 13.);
        float life = fract(tick/(75.+80.*seed) + seed);
        vec2 center = vec2(0.2+0.6*seed, 0.78-0.52*life) + (hash(cell + salt + 5.) - 0.5) * vec2(0.1, 0.);
        vec2 drop = (fract(grid)-center)*vec2(1.,0.74)/size;
        float fade = sin(life*3.14159);
        float bead = 1.-smoothstep(0.065,0.13,length(drop));
        float highlight = 1.-smoothstep(0.015,0.08,length(drop-vec2(-0.03,0.04)));
        return vec2(bead * fade, highlight * fade);
      }
      void main() {
        vec2 arm = pane - vec2(-0.25, -0.75);
        float angle = atan(arm.y, arm.x);
        float fraction = (angle - 0.12) / 2.85;
        float radius = length(arm);
        float age = 10000.;
        if (fraction >= 0. && fraction <= 1. && radius < 1.28 && radius > 0.12) {
          age = min(lastPass(tick-start, fraction), lastPass(tick-previous, fraction));
        }
        // Two offset layers with skipped cells and varied sizes hide the underlying grid.
        vec2 bead = layer(pane, vec2(29., 25.), vec2(0.), 0.);
        vec2 small = layer(pane + vec2(0.37, 0.21), vec2(47., 41.), vec2(0.5, 0.33), 7.);
        float seed = hash(floor(pane * vec2(29., 25.)));
        float beadAlpha = max(bead.x, small.x * 0.8);
        float highlight = max(bead.y, small.y);
        float wet = smoothstep(5.+seed*65., 65.+seed*75., age);
        float alpha = wet*(0.075+beadAlpha*0.52);
        float phase = clamp((tick-start)/period,0.,1.);
        float bladeAngle = 0.12+2.85*(1.-abs(2.*phase-1.));
        vec2 dir = vec2(cos(bladeAngle),sin(bladeAngle));
        float blade = 1.-smoothstep(0.009,0.014,length(arm-dir*clamp(dot(arm,dir),0.,1.28)));
        gl_FragColor = vec4(mix(vec3(0.46+0.48*highlight,0.55+0.41*highlight,0.62+0.36*highlight),
                                 vec3(0.075,0.09,0.10), blade), mix(alpha,0.98,blade));
      }`,
  })
  const glass = new T.Mesh(new T.PlaneGeometry(3.2,1.65),glassMaterial)
  glass.renderOrder = 5
  const drops = 400
  const points = new Float32Array(drops * 6)
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',positions)
  const shower = new T.LineSegments(geometry,new T.LineBasicMaterial({
    color:0xc2d5dd,transparent:true,opacity:0.36,depthWrite:false,
  }))
  shower.frustumCulled = false
  scene.add(glass,shower)
  return {
    glass,
    update(rain: RainState | undefined, car: Pose, tick: number, driver: boolean) {
      shower.visible = !!rain
      glass.visible = !!rain && driver
      if (!rain) return
      glass.position.set(car.x+1.35*Math.sin(car.heading),1.4,car.z-1.35*Math.cos(car.heading))
      glass.rotation.y = -car.heading
      glassMaterial.uniforms.tick.value = tick
      glassMaterial.uniforms.start.value = rain.cycleStart ?? -10000
      glassMaterial.uniforms.previous.value = rain.previousCycle ?? -10000
      // Wrap fixed rain paths around the car without moving them with the driver.
      for (let i=0; i<drops; i++) {
        const height = T.MathUtils.euclideanModulo(i*5.73-tick*0.18,13)
        const x = car.x + T.MathUtils.euclideanModulo(i*31.817-height*0.09-car.x,44)-22
        const z = car.z + T.MathUtils.euclideanModulo(i*i*0.736-car.z,50)-25
        const p = i*6
        points[p]=x; points[p+1]=height; points[p+2]=z
        points[p+3]=x-0.035; points[p+4]=height+0.39; points[p+5]=z
      }
      positions.needsUpdate = true
    },
  }
}
