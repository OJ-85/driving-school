import * as T from 'three'
import { roundaboutNetwork } from '../content/road-scenarios'
import roundabout from '../content/roundabout.json'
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
  const z = roundabout.map.yieldDistance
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
  for (const arm of roundaboutNetwork.arms) {
    const signX = arm.yieldWidth + 0.65
    const approach = new T.Group()
    const yieldSign = junctionSign('B5', false, signX, arm.yieldWidth, z)
    const blueSign = direction.clone()
    blueSign.position.set(signX,1.62,z + 0.055)
    const backing = new T.Mesh(new T.CircleGeometry(0.35,32), new T.MeshStandardMaterial({ color: 0x879391, side: T.DoubleSide }))
    backing.position.set(signX,1.62,z + 0.05)
    approach.add(yieldSign, backing, blueSign)
    approach.rotation.y = arm.index * Math.PI/2
    signs.add(approach)
  }
  for (const arm of roundaboutNetwork.arms) {
    if (arm === roundaboutNetwork.approach) continue
    const name = panel(256,64, ctx => {
      ctx.fillStyle = '#f6f3e7'
      ctx.fillRect(0,0,256,64)
      ctx.fillStyle = '#263436'
      ctx.font = 'bold 43px Arial'
      ctx.textAlign = 'center'
      ctx.fillText(arm.outgoing.street.name,128,47,246)
    },1.8,0.45)
    const location = arm.toWorld(-arm.outgoing.width-1.2, roundabout.map.flareStart+1)
    const sign = new T.Group()
    sign.position.set(location.x,0,location.z)
    sign.rotation.y = arm.index*Math.PI/2 + Math.PI
    name.position.set(0,2.1,0.05)
    const post = new T.Mesh(new T.CylinderGeometry(0.04,0.04,2.1,8),new T.MeshStandardMaterial({color:0x879391}))
    post.position.y = 1.05
    sign.add(name,post)
    signs.add(sign)
  }
  return signs
}
