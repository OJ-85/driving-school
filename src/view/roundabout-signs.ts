import { signFace } from './traffic-sign'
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
  for (const arm of roundaboutNetwork.arms) {
    const signX = arm.yieldWidth + 0.65
    const approach = new T.Group()
    const yieldSign = junctionSign('B5', false, signX, arm.yieldWidth, z)
    const blueSign = signFace('D2',0.72)
    blueSign.position.set(signX,1.62,z + 0.055)
    approach.add(yieldSign,blueSign)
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
