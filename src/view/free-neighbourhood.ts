import * as T from 'three'
import {freeLanes,freeRoad} from '../content/free-driving'
import {block,solid} from './free-model'

const siding=[0xaa4936,0xe4b55f,0x70938b,0xd18c60,0xe3d3a9,0x7d91a0]
const trim=0xf5ebcf, iron=0x474e51
const gable=new T.Shape()
gable.moveTo(-.5,0)
gable.lineTo(0,1)
gable.lineTo(.5,0)
gable.closePath()
const roof=new T.ExtrudeGeometry(gable,{depth:1,bevelEnabled:false}).translate(0,0,-.5)
const spruce=new T.ConeGeometry(1,1,6,1,true)
const crown=new T.IcosahedronGeometry(1,0)

function yard(site:T.Group,i:number) {
  const high=i%3===0, height=high ? 6.35 : 3.85
  const walls=siding[i%siding.length]
  block(site,0xa7a093,0,.15,0,12.2,.5,8.2)
  block(site,walls,0,height/2+.2,0,12,height-.4,8)
  solid(site,roof,i%4===0 ? 0x874737 : iron,0,height,0,9,2.4,12.9).rotation.y=Math.PI/2
  block(site,0x79564b,3.8,height+1.65,-1.2,.85,2.65,.85)
  block(site,trim,0,height-.1,4.05,12.35,.2,.24)
  for(const s of [-1,1]) {
    block(site,trim,s*5.91,height/2,4.02,.18,height,.14)
    for(const y of high ? [1.95,4.78] : [2.02]) {
      block(site,trim,s*3.48,y,4.06,2.85,1.8,.14)
      block(site,0x527483,s*3.48,y,4.15,2.56,1.54,.08)
      block(site,trim,s*3.48,y,4.23,.09,1.54,.07)
      block(site,trim,s*6.02,y,.32,.13,1.8,2.28)
      block(site,0x527483,s*6.12,y,.32,.08,1.54,2.04)
    }
    block(site,trim,s*1.3,1.46,5.35,.15,2.55,.15)
    // Keep an opening at the path and the ends of the street clear.
    block(site,0x506f44,s*8.6,.47,7.6,13,1.06,1.12)
  }
  block(site,trim,0,1.54,4.07,1.56,2.44,.16)
  block(site,iron,0,1.49,4.2,1.3,2.32,.11)
  block(site,iron,0,2.86,4.9,3.55,.22,2.32)
  block(site,0xbdb6a4,0,.13,4.92,3,.32,1.8)
  block(site,0xcac1a8,0,-.034,8.2,2.1,.12,5)
  block(site,iron,1.86,.55,8.23,.1,1.18,.1)
  block(site,walls,1.86,1.13,8.23,.55,.49,.35)
  block(site,iron,1.86,1.4,8.23,.62,.08,.42)
}

function gardenTree(group:T.Group,x:number,z:number,seed:number) {
  const scale=1+.2*Math.sin(seed*5)
  const birch=seed%3!==0
  block(group,birch ? 0xebe7d5 : 0x664938,x,1.95*scale,z,.23,4.1*scale,.23)
  if(birch) {
    solid(group,crown,0x739448,x,4.7*scale,z,2.1,2.6*scale,2.1).rotation.y=seed
    solid(group,crown,0x8eaa53,x+.5,6.1*scale,z-.35,1.6,1.9*scale,1.5).rotation.y=-seed
  } else {
    for(let i=0;i<3;i++) {
      const r=2.2-.53*i
      solid(group,spruce,[0x315744,0x436748,0x517949][i],x,(3+1.85*i)*scale,z,r,4.1*scale,r)
    }
  }
}

// A stationary forest beyond the outer plots. Its silhouette also appears
// in the rear-view mirrors, whose cameras have a shorter far plane.
function woodland(group:T.Group) {
  for(let side=0;side<4;side++) {
    const row=new T.Group()
    row.rotation.y=side*Math.PI/2
    group.add(row)
    for(let i=0;i<80;i++) {
      const t=i+side*80, x=i*3.5-138.25+.8*Math.cos(t*19)
      const h=13+3*Math.sin(t*.27)+3*Math.cos(t*2.7)
      const z=-137+2*Math.cos(t*.8)
      solid(row,spruce,t%2 ? 0x365a43 : 0x476947,x,h/2-.6,z,5,h,5).castShadow=false
      if(i%3===0) {
        const height=5.8+2.6*Math.cos(t*12)
        const bush=solid(row,crown,t%2 ? 0x537745 : 0x658449,x,height*.58,z+5,7,height,4)
        bush.rotation.y=Math.sin(t)*.5
        bush.castShadow=false
      }
    }
  }
}

export function freeNeighbourhood() {
  const group=new T.Group()
  woodland(group)
  function plot(x:number,z:number,yaw:number,i:number) {
    const site=new T.Group()
    site.position.set(x,0,z)
    site.rotation.y=yaw
    yard(site,i)
    group.add(site)
  }
  // Each directed lane supplies the right-hand frontage and the direction
  // its front door should face. Keep the cycle path and its approaches open.
  for(const [i,lane] of freeLanes.entries()) {
    const {from,dx,dz,length}=lane
    const at=length/2+(i%3-1)*3
    const x=from.x+at*dx-18*dz,z=from.z+at*dz+18*dx
    plot(x,z,Math.atan2(dz,-dx),i)
    if(from.x===0 && dx===0 && z<0) continue
    gardenTree(group,x+11*dx+5*dz,z+11*dz-5*dx,i)
  }
  for(const [i,node] of [...freeRoad.nodes.values()].entries()) {
    if(freeRoad.outgoing.get(node.id)!.size!==3) continue
    const angle=Math.atan2(-node.x,-node.z)
    const x=node.x-18*Math.sin(angle),z=node.z-18*Math.cos(angle)
    plot(x,z,angle,i)
    for(const side of [-1,1]) gardenTree(group,x+side*13*Math.cos(angle),z-side*13*Math.sin(angle),i+side)
  }
  const corner=freeRoad.nodes.get('southwest')!
  for(let i=0;i<7;i++) gardenTree(group,corner.x-8-i*2.4,corner.z+18-i*2+Math.cos(i)*3,i)
  return group
}
