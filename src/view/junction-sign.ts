import { postedSign, signFace } from './traffic-sign'
import * as T from 'three'
import { approachMarkings } from '../content/road-network'
import { lineZ } from '../sim/intersection'

// The coloured face points toward the approach (+z).
export function junctionSign(control: string, obstructed: boolean, signX = 4.65, laneWidth = 4.1, at = lineZ) {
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
    box(0x806454, -6.9, 1.15, 13.4, 0.25, 2.3, 13.4)
    box(0x806454, -13.1, 1.15, 6.85, 12.5, 2.3, 0.25)
    for (let z = 7; z < 20; z += 2.5) box(0x665549, -6.72, 1.2, z, 0.16, 2.4, 0.18)
  }
  return group
}
