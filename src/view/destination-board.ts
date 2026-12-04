import * as T from 'three'
import type { signpostedRoad } from '../content/road-scenarios'

export function destinationBoard(board:typeof signpostedRoad.boards[number], detourDestination?:string) {
  const rows=board.choices.flatMap(c=>c.destinations
    .filter(name=>!detourDestination || name===detourDestination)
    .map(name=>({name,turn:c.turn})))
  const canvas=document.createElement('canvas')
  canvas.width=detourDestination ? 490 : 768
  canvas.height=rows.length*92+36
  const ctx=canvas.getContext('2d')!
  const ink=detourDestination ? '#171711' : '#fff'
  ctx.fillStyle=detourDestination ? '#ffcf29' : '#135293'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.strokeStyle=ink
  ctx.lineWidth=7
  ctx.strokeRect(8,8,canvas.width-16,canvas.height-16)
  ctx.fillStyle=ink
  ctx.font='bold 62px Arial, sans-serif'
  ctx.textBaseline='middle'
  rows.forEach(({name,turn},i)=>{
    const y=65+i*92
    ctx.save()
    ctx.translate(78,y)
    ctx.rotate(turn*Math.PI/2)
    ctx.beginPath()
    ctx.moveTo(-7,25); ctx.lineTo(7,25); ctx.lineTo(7,-1); ctx.lineTo(23,-1)
    ctx.lineTo(0,-29); ctx.lineTo(-23,-1); ctx.lineTo(-7,-1); ctx.closePath(); ctx.fill()
    ctx.restore()
    ctx.fillText(name.toLocaleUpperCase('fi'),137,y+2,595)
  })
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  const width=detourDestination ? 4.7 : 5.8, height=width*canvas.height/canvas.width
  const panel=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture}))
  panel.position.set(board.x,1.8+height/2,board.z)
  panel.rotation.y=-Math.atan2(board.incoming.dx,-board.incoming.dz)
  return panel
}
