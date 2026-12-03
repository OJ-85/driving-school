import * as T from 'three'
import { signpostedRoad } from '../content/road-scenarios'

export function destinationBoard(board:typeof signpostedRoad.boards[number]) {
  const rows=board.choices.flatMap(c=>c.destinations.map(name=>({name,dx:c.lane.dx})))
  const canvas=document.createElement('canvas')
  canvas.width=768
  canvas.height=rows.length*92+36
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#135293'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.strokeStyle='#fff'
  ctx.lineWidth=7
  ctx.strokeRect(8,8,canvas.width-16,canvas.height-16)
  ctx.fillStyle='#fff'
  ctx.font='bold 62px Arial, sans-serif'
  ctx.textBaseline='middle'
  rows.forEach(({name,dx},i)=>{
    const y=65+i*92
    ctx.save()
    ctx.translate(78,y)
    ctx.rotate(dx*Math.PI/2)
    ctx.beginPath()
    ctx.moveTo(-7,25); ctx.lineTo(7,25); ctx.lineTo(7,-1); ctx.lineTo(23,-1)
    ctx.lineTo(0,-29); ctx.lineTo(-23,-1); ctx.lineTo(-7,-1); ctx.closePath(); ctx.fill()
    ctx.restore()
    ctx.fillText(name.toLocaleUpperCase('fi'),137,y+2,595)
  })
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  const width=5.8, height=width*canvas.height/canvas.width
  const panel=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture}))
  panel.position.set(board.x,1.8+height/2,board.z)
  return panel
}
