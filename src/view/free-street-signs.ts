import * as T from 'three'
import {freeLanes,freeRoad} from '../content/free-driving'

// One atlas lets batchWorld draw all 24 faces together. Leave a gutter
// inside each row so the next street does not bleed in at a distance.
function nameAtlas(names:string[]) {
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=128*names.length
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#153e56'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.strokeStyle=ctx.fillStyle='#fffef5'
  ctx.lineWidth=4
  ctx.font='bold 78px "Segoe UI", sans-serif'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  names.forEach((name,i)=>{
    ctx.strokeRect(7,128*i+15,498,98)
    ctx.fillText(name,256,128*i+65,470)
  })
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const material=new T.MeshBasicMaterial({map,toneMapped:false})
  return names.map((_,i)=>{
    const shape=new T.PlaneGeometry(3.6,.79)
    const uv=shape.attributes.uv
    for(let j=0;j<uv.count;j++) uv.setY(j,1-(i+(120-uv.getY(j)*112)/128)/names.length)
    return new T.Mesh(shape,material)
  })
}

export function freeStreetSigns() {
  const signs=new T.Group()
  const names=[...new Set(freeLanes.map(lane=>lane.street.name))]
  const faces=nameAtlas(names)
  const steel=new T.MeshStandardMaterial({color:0x626e70})
  const post=new T.BoxGeometry(.09,2.7,.09),back=new T.BoxGeometry(3.64,.83,.08)
  for(const {to,dx,dz,street} of freeLanes) {
    const cross=[...freeRoad.outgoing.get(to.id)!.values()].find(lane=>lane.street!==street)!
    const sign=new T.Group()
    sign.name=cross.street.name
    // Face the incoming driver from the right, outside the footway and
    // beyond the STOP sign's lateral position on the Torikatu approaches.
    const speedSigns=street.name==='Torikatu'
    const setback=speedSigns ? 14.5 : 8.6, lateral=speedSigns ? 10.4 : 9.3
    sign.position.set(to.x-dx*setback-dz*lateral,0,to.z-dz*setback+dx*lateral)
    sign.rotation.y=Math.atan2(-dx,-dz)
    const pole=new T.Mesh(post,steel),panel=new T.Mesh(back,steel)
    pole.position.y=1.35
    panel.position.set(0,2.7,.09)
    pole.castShadow=panel.castShadow=true
    const face=faces[names.indexOf(sign.name)].clone()
    face.position.set(0,2.7,.14)
    sign.add(pole,panel,face)
    signs.add(sign)
  }
  return signs
}
