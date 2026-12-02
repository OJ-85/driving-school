import * as T from 'three'
import { lineZ } from '../sim/intersection'

// Original vector geometry. The coloured face points toward the approach (+z).
export function junctionSign(control: string, obstructed: boolean, signX = 4.65, laneWidth = 4) {
  const group = new T.Group()
  function box(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color }))
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }

  const stop = control === 'B6'
  box(0x849294, signX, 1.24, lineZ, 0.075, 2.48, 0.075)
  function face(radius: number, color: number, offset: number) {
    const shape = new T.Shape()
    const n = stop ? 8 : 3
    for (let i = 0; i < n; i++) {
      const angle = (2 * Math.PI * i) / n + (stop ? Math.PI / 8 : -Math.PI / 2)
      const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius
      if (i === 0) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    }
    shape.closePath()
    const mesh = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshBasicMaterial({ color }))
    mesh.position.set(signX, 2.52, lineZ + offset)
    group.add(mesh)
  }
  face(0.55, stop ? 0xf9f8ed : 0xba212a, 0.05)
  face(stop ? 0.51 : 0.41, stop ? 0xb01e27 : 0xffcc34, 0.055)
  if (stop) {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 96
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 84px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('STOP', 128, 50)
    const texture = new T.CanvasTexture(canvas)
    texture.colorSpace = T.SRGBColorSpace
    const letters = new T.Mesh(new T.PlaneGeometry(0.87, 0.35), new T.MeshBasicMaterial({ map: texture, transparent: true }))
    letters.position.set(signX, 2.52, lineZ + 0.062)
    group.add(letters)
    box(0xfaf8ef, 2.05, 0.023, lineZ - 0.2, 4.0, 0.018, 0.4)
  } else {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute([-0.22,0,-0.5, 0,0,0, 0.22,0,-0.5], 3))
    for (let x = 0.36; x < laneWidth; x += 0.59) {
      const tooth = new T.Mesh(geometry, new T.MeshBasicMaterial({ color: 0xfaf8ef, side: T.DoubleSide }))
      tooth.position.set(x, 0.034, lineZ)
      group.add(tooth)
    }
  }
  if (obstructed) {
    box(0x806454, -6.9, 1.15, 13.4, 0.25, 2.3, 13.4)
    box(0x806454, -13.1, 1.15, 6.85, 12.5, 2.3, 0.25)
    for (let z = 7; z < 20; z += 2.5) box(0x665549, -6.72, 1.2, z, 0.16, 2.4, 0.18)
  }
  return group
}
