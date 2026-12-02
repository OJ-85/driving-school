import * as T from 'three'
import { lineZ } from '../sim/intersection'
import { armWidth } from '../sim/roundabout-road'
import { junctionSign } from './junction-sign'

function panel(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void, w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.Mesh(new T.PlaneGeometry(w,h), new T.MeshBasicMaterial({ map, transparent: true }))
}

export function roundaboutSigns() {
  const signs = new T.Group()
  const z = 14.5, signX = armWidth(z) + 0.65
  const direction = panel(128,128, ctx => {
    ctx.fillStyle = '#175e9e'
    ctx.beginPath()
    ctx.arc(64,64,62,0,Math.PI*2)
    ctx.fill()
    ctx.strokeStyle = ctx.fillStyle = '#fff'
    ctx.lineWidth = 9
    for (let i = 0; i < 3; i++) {
      ctx.save()
      ctx.translate(64,64)
      ctx.rotate(i * Math.PI*2/3)
      ctx.beginPath()
      ctx.arc(0,0,32,1.35,0,true)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(20,3)
      ctx.lineTo(32,-16)
      ctx.lineTo(44,3)
      ctx.fill()
      ctx.restore()
    }
  },0.72,0.72)
  for (let i = 0; i < 4; i++) {
    const approach = new T.Group()
    const yieldSign = junctionSign('B5', false, signX, armWidth(z))
    yieldSign.position.z = z - lineZ
    const blueSign = direction.clone()
    blueSign.position.set(signX,1.62,z + 0.055)
    const backing = new T.Mesh(new T.CircleGeometry(0.35,32), new T.MeshStandardMaterial({ color: 0x879391, side: T.DoubleSide }))
    backing.position.set(signX,1.62,z + 0.05)
    approach.add(yieldSign, backing, blueSign)
    approach.rotation.y = i * Math.PI/2
    signs.add(approach)
  }
  const name = panel(256,64, ctx => {
    ctx.fillStyle = '#f6f3e7'
    ctx.fillRect(0,0,256,64)
    ctx.fillStyle = '#263436'
    ctx.font = 'bold 43px Arial'
    ctx.textAlign = 'center'
    ctx.fillText('Puistotie',128,47)
  },1.8,0.45)
  name.position.set(5.3,2.1,-19)
  const post = new T.Mesh(new T.CylinderGeometry(0.04,0.04,2.1,8),new T.MeshStandardMaterial({ color:0x879391 }))
  post.position.set(5.3,1.05,-19.05)
  signs.add(name,post)
  return signs
}
