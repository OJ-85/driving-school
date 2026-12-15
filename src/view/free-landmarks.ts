import * as T from 'three'
import {freeRoad,type FreeDestination} from '../content/free-driving'
import {roadLabel} from './road-label'

type Tree=(site:T.Group,x:number,z:number,size:number,pine:boolean)=>void
const cream=0xffecc4, wood=0xb36a37, steel=0x354748, stone=0xafa692

// Vertex colours let the street renderer merge the architecture into one
// opaque batch. The three name boards retain independent textures.
const paint=new T.MeshStandardMaterial({vertexColors:true,flatShading:true})
const blocks=new Map<number,T.BoxGeometry>()
function block(site:T.Group,color:number,x:number,y:number,z:number,w:number,h:number,d:number) {
  let shape=blocks.get(color)
  if(!shape) {
    shape=new T.BoxGeometry()
    const rgb=new T.Color(color)
    const colors=new T.BufferAttribute(new Float32Array(shape.attributes.position.count*3),3)
    for(let i=0;i<colors.count;i++) colors.setXYZ(i,rgb.r,rgb.g,rgb.b)
    shape.setAttribute('color',colors)
    blocks.set(color,shape)
  }
  const mesh=new T.Mesh(shape,paint)
  mesh.scale.set(w,h,d)
  mesh.position.set(x,y,z)
  mesh.castShadow=y>0
  mesh.receiveShadow=true
  site.add(mesh)
  return mesh
}

function bench(site:T.Group,x:number,z:number) {
  for(const side of [-1,1]) {
    block(site,steel,x+side*.88,.24,z,.11,.48,.56)
    block(site,steel,x+side*.88,.73,z-.26,.08,.56,.08)
  }
  block(site,wood,x,.52,z,2.25,.1,.62)
  for(const y of [.76,.97]) block(site,wood,x,y,z-.21,2.25,.16,.07)
}

function library(site:T.Group) {
  const brick=0xab5341
  block(site,stone,0,-.08,-17,25,.16,19)
  block(site,brick,0,3.55,-20,20,7.1,10)
  block(site,steel,0,7.18,-20,20.6,.24,10.6)
  block(site,cream,0,6.92,-14.93,20,.17,.22)
  // Two glazed reading rooms with book displays flank the covered entrance.
  for(const side of [-1,1]) {
    const x=side*5.9
    block(site,cream,x,2.45,-14.93,6.6,4.1,.22)
    block(site,0x446a74,x,2.45,-14.78,6.32,3.82,.12)
    for(const offset of [-1.6,0,1.6]) block(site,steel,x+offset,2.45,-14.69,.09,3.84,.1)
    block(site,steel,x,3.35,-14.68,6.32,.1,.1)
    for(const offset of [-2.4,.8]) {
      block(site,wood,x+offset,1.22,-14.67,1.48,.1,.13)
      for(const [i,cover] of [0xe3aa29,cream,0xbd5342,0x63ac9b,cream].entries()) {
        const height=i%2 ? .56 : .69
        block(site,cover,x+offset+(i-2)*.24,1.27+height/2,-14.68,.2,height,.09)
      }
    }
    for(let i=0;i<5;i++) {
      block(site,0x466772,side*10.02,2.4,-16-1.85*i,.1,3.6,1.52)
      block(site,wood,side*(3.25+1.36*i),5.72,-14.88,.18,2.1,.25)
    }
    block(site,0x294a54,side*.88,1.73,-14.91,1.65,3.46,.24)
    block(site,cream,side*.24,1.56,-14.74,.07,.87,.09)
    block(site,steel,side*2.15,1.8,-13.1,.14,3.6,.14)
    bench(site,side*6.2,-12.4)
  }
  block(site,wood,0,3.72,-13.96,5.25,.26,2.6)
  block(site,0x293f48,0,5.38,-14.81,7.25,1.55,.42)
  roadLabel(site,'KIRJASTO',0,5.38,-14.57,7,1.38,'#243b46')
}

function park(site:T.Group,tree:Tree) {
  block(site,0x8ca65b,0,-.09,-23,34,.16,31)
  block(site,0xd3be98,0,-.04,-21,4,.09,27)
  for(const side of [-1,1]) {
    for(let i=0;i<4;i++) {
      tree(site,side*(6+i*.8),-15-i*5,1.3-i*.08,i%2===1)
      tree(site,side*(12+i),-10-i*6,1.35,i%2===0)
    }
    bench(site,side*4.5,-12)
    block(site,0x4c7550,side*8.6,.47,-11,5.1,.96,1.3)
    block(site,wood,side*1.95,1.68,-10,.23,3.36,.23)
  }
  block(site,wood,0,3.8,-10,5.8,1.36,.36)
  block(site,steel,0,4.55,-10,6.16,.16,.63)
  roadLabel(site,'PUISTO',0,3.8,-9.8,5.46,1.12,'#27523c')
  for(let i=0;i<5;i++) tree(site,i*4-8,-35,1.5,i%2===0)
}

function stall(site:T.Group,x:number,z:number,color:number) {
  block(site,wood,x,.48,z,3.6,.96,1.7)
  for(const side of [-1,1]) {
    block(site,steel,x+1.7*side,1.65,z,.1,3.3,.1)
    // Two slopes of a striped canvas awning with a short valance.
    for(let i=-4;i<=4;i++) {
      const stripe=i%2 ? cream : color
      block(site,stripe,x+i*.48,2.98,z+side*.8,.48,.08,1.73).rotation.x=side*.39
      block(site,stripe,x+i*.48,2.52,z+side*1.6,.48,.33,.06)
    }
  }
  for(const [i,fruit] of [0xe3aa29,0x729945,0xd14c36].entries()) {
    block(site,cream,x+1.05*(i-1),1.04,z+.2,1,.2,1)
    block(site,fruit,x+1.05*(i-1),1.23,z+.2,.88,.25,.85)
  }
}

function market(site:T.Group) {
  block(site,stone,0,-.08,-19,30,.16,23)
  // The stalls face the open square in front of a timber market hall.
  block(site,0xe3ae59,0,2.7,-30,23,5.4,8)
  block(site,steel,0,5.55,-30,24,.35,9)
  block(site,0x9d4739,0,4.2,-28,6,8.4,6)
  block(site,steel,0,8.56,-28,6.65,.4,6.65)
  block(site,cream,0,6.55,-24.94,2.55,2.55,.18)
  block(site,steel,0,6.94,-24.81,.12,.9,.13)
  block(site,steel,.42,6.55,-24.81,.94,.13,.13)
  block(site,steel,0,1.95,-24.9,3.25,3.9,.26)
  for(const side of [-1,1]) {
    for(let i=0;i<4;i++) {
      const x=side*(4.4+i*2)
      block(site,cream,x,2.7,-25.9,1.75,3.64,.23)
      block(site,0x456875,x,2.7,-25.75,1.49,3.41,.1)
      block(site,cream,x,3.44,-25.67,1.5,.1,.08)
    }
    stall(site,side*6,-15,0xc34036)
    stall(site,side*10,-21,0x30716f)
    block(site,steel,side*2,2.05,-10,.18,4.1,.18)
  }
  stall(site,0,-20,0xd38a23)
  block(site,wood,0,4.18,-10,5.2,1.62,.35)
  roadLabel(site,'TORI',0,4.18,-9.8,4.96,1.36,'#943625')
}

export function freeLandmarks(tree:Tree) {
  const group=new T.Group()
  function corner(id:Exclude<FreeDestination,'none'>) {
    const node=freeRoad.nodes.get(id)!
    const site=new T.Group()
    site.name=id
    site.position.set(node.x,0,node.z)
    // Local +Z faces the centre of Koivula, halfway between the two arrivals.
    site.rotation.y=Math.atan2(-node.x,-node.z)
    group.add(site)
    for(const side of [-1,1]) for(let i=0;i<3;i++) {
      tree(site,side*(17+i*4),-16-(i%2)*6,1.1+i*.12,i%2===0)
    }
    return site
  }
  library(corner('library'))
  park(corner('park'),tree)
  market(corner('market'))
  return group
}
