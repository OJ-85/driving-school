import * as T from 'three'
import { HZ } from '../sim/vehicle'

export function createSnowfall() {
  const count = 1800, span = 42, ceiling = 12
  const positions = new T.Float32BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',positions)

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 16
  const ctx = canvas.getContext('2d')!
  const brush = ctx.createRadialGradient(8,8,1,8,8,8)
  brush.addColorStop(0,'white')
  brush.addColorStop(0.55,'rgba(249,252,255,0.92)')
  brush.addColorStop(1,'rgba(249,252,255,0)')
  ctx.fillStyle = brush
  ctx.fillRect(0,0,16,16)
  const material = new T.PointsMaterial({map:new T.CanvasTexture(canvas),size:0.065,
    color:0xf9fcff,transparent:true,opacity:0.88,depthWrite:false})
  const flakes = new T.Points(geometry,material)
  flakes.frustumCulled = false

  let seed = 1207
  function random() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
    return seed / 2**32
  }
  const paths = Array.from({length:count}, () => ({
    x:random()*span, z:random()*span, y:random()*ceiling,
    speed:1.1 + random()*1.05, phase:random()*2*Math.PI,
  }))
  const wrap = T.MathUtils.euclideanModulo
  return {
    flakes,
    update(carX: number, carZ: number, tick: number) {
      // Evaluate world-space paths at the recorded tick, including after a backward seek.
      const seconds = tick/HZ
      for (let i=0; i<count; i++) {
        const path = paths[i]
        const x = wrap(path.x + seconds*0.38 + Math.sin(seconds*0.9+path.phase)*0.27 - carX,span) - span/2
        const z = wrap(path.z + Math.cos(seconds*0.57+path.phase)*0.18 - carZ,span) - span/2
        const y = wrap(path.y - seconds*path.speed,ceiling)
        const insideCar = Math.abs(x)<0.98 && Math.abs(z)<2.25 && y<1.9
        positions.setXYZ(i,carX+x,insideCar ? -1 : y,carZ+z)
      }
      positions.needsUpdate = true
    },
  }
}
