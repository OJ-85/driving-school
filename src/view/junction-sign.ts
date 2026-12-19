import { postedSign, signFace } from './traffic-sign'
import * as T from 'three'
import { approachMarkings } from '../content/road-network'
import { lineZ } from '../sim/intersection'
import { stopFence } from '../content/junction-sight'

// The coloured face points toward the approach (+z).
export function junctionSign(control: string, obstructed: boolean, signX = 4.65, laneWidth = 4.1, at = lineZ, snow = false) {
  const group = new T.Group()
  function box(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color }))
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }

  const face = control === 'B6' ? signFace('B6',0.98) : signFace('B5',0.96,0.84)
  const sign = postedSign(face,2.52)
  sign.position.set(signX,0,at)
  group.add(sign)
  if (snow) {
    // A patch across the top of the B5 panel leaves its pointed silhouette visible.
    const patch = new T.Shape()
    patch.moveTo(-0.4,0.35)
    patch.lineTo(0.39,0.35)
    patch.lineTo(0.29,0.19)
    patch.lineTo(0.12,0.22)
    patch.lineTo(-0.08,0.12)
    patch.lineTo(-0.32,0.21)
    const crust = new T.Mesh(new T.ShapeGeometry(patch), new T.MeshBasicMaterial({color:0xe9eff0, side:T.DoubleSide}))
    crust.position.set(0,2.52,0.06)
    sign.add(crust)
    return group
  }
  const vertices: number[] = []
  for (const polygon of approachMarkings(control, laneWidth, at)) {
    for (let i=1; i<polygon.length-1; i++) {
      for (const point of [polygon[0], polygon[i], polygon[i+1]]) vertices.push(point.x, 0.034, point.z)
    }
  }
  const paint = new T.BufferGeometry()
  paint.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  group.add(new T.Mesh(paint, new T.MeshBasicMaterial({color:0xfaf8ef, side:T.DoubleSide})))
  if (obstructed) {
    for (const {x,z,width,height,length} of stopFence) box(0x806454,x,height/2,z,width,height,length)
    for (let z = 7; z < 20; z += 2.5) box(0x665549, -6.72, 1.2, z, 0.16, 2.4, 0.18)
  }
  return group
}
