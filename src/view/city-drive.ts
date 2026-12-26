import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { inTurn, laneAt, laneEdge, laneWidth, nearJunction, roadWidth, routePlace, type CityRoute } from '../content/city-route'
import { cityPhase } from '../sim/city-drive'
import { stackedGround, surfaceDetail } from './surfaces'
import { postedSign, speedFace } from './traffic-sign'

// The scenery a city drive adds to its area's 3D district: lane markings, stop lines, crossings, signal
// heads, speed limit signs and the finish. Everything here comes from the route file, so the
// street can be driven before the district has loaded, and without it.

const white=new T.Color(0xf0eee4),guide=new T.Color(0xa4dcc9),blue=new T.Color(0x166bd2)
const post=new T.Color(0x6f8085),casing=new T.Color(0x142629)
const markHeight=0.012

/** A flat strip along a line of points. */
function strip(points:{x:number,z:number,heading:number}[],width:number,y:number) {
  const positions:number[]=[],index:number[]=[]
  points.forEach(({x,z,heading},i)=>{
    const dx=Math.cos(heading)*width/2,dz=Math.sin(heading)*width/2
    positions.push(x-dx,y,z-dz,x+dx,y,z+dz)
    if (i) index.push(2*i-2,2*i-1,2*i,2*i-1,2*i+1,2*i)
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setIndex(index)
  return geometry.toNonIndexed()
}

function street(points:[number,number][]) {
  return points.map(([x,z],i)=>{
    const [ax,az]=points[Math.max(i-1,0)],[bx,bz]=points[Math.min(i+1,points.length-1)]
    return {x,z,heading:Math.atan2(bx-ax,az-bz)}
  })
}

function coloured(geometry:T.BufferGeometry,colour:T.Color) {
  const plain=geometry.index ? geometry.toNonIndexed() : geometry
  const count=plain.getAttribute('position').count
  plain.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:count},()=>[colour.r,colour.g,colour.b]).flat(),3))
  plain.deleteAttribute('uv')
  plain.deleteAttribute('normal')
  return plain
}

/** Arrow painted in a lane, pointing up the road from the origin. Several directions share one shaft. */
function arrow(directions:string) {
  const shapes:T.Shape[]=[]
  const shape=(points:number[][])=>shapes.push(new T.Shape(points.map(([x,y])=>new T.Vector2(x,y))))
  const left=/left/.test(directions),right=/right/.test(directions),through=/through/.test(directions)
  if (!left && !right && !through) return
  shape([[-0.08,-2],[0.08,-2],[0.08,through ? 1 : 0.3],[-0.08,through ? 1 : 0.3]])
  if (through) shape([[-0.35,1],[0.35,1],[0,2.2]])
  for (const [turning,side] of [[left,-1],[right,1]] as const) if (turning) {
    const points=[[0,0.14],[0.55*side,0.14],[0.55*side,-0.3],[1.15*side,0.22],[0.55*side,0.74],[0.55*side,0.3],[0,0.3]]
    shape(side>0 ? points : points.reverse())
  }
  return new T.ShapeGeometry(shapes).rotateX(-Math.PI/2)
}

function markings(route:CityRoute) {
  const parts:T.BufferGeometry[]=[]
  const place=(geometry:T.BufferGeometry,at:number,right:number,colour=white)=>{
    const p=routePlace(route,at,right)
    parts.push(coloured(geometry,colour).rotateY(-p.heading).translate(p.x,markHeight,p.z))
  }
  const along=(from:number,to:number,right:(at:number)=>number,width:number)=>{
    const steps=Math.max(1,Math.ceil((to-from)/2))
    parts.push(coloured(strip(Array.from({length:steps+1},(_,i)=>{ const at=from+(to-from)*i/steps; return routePlace(route,at,right(at)) }),width,markHeight),white))
  }
  const offset=(at:number)=>routePlace(route,at).offset
  const flat=(width:number,length:number)=>new T.PlaneGeometry(width,length).rotateX(-Math.PI/2)
  const stops=route.lights.map(l=>l.at)
  const busy=(at:number)=>inTurn(route,at,1) || nearJunction(route,at,7) || route.crossings.some(c=>Math.abs(c.at-at)<3.5) || stops.some(s=>Math.abs(s-at)<2)
  route.lanes.forEach((lane,i)=>{
    const end=Math.min(route.lanes[i+1]?.at ?? route.length,route.length)
    const settled=(at:number)=>Math.abs(offset(at)-(lane.shared ? 0 : -roadWidth(lane)/2+(lane.back+lane.lane+0.5)*laneWidth))<0.3
    if (!lane.shared) for (let k=-lane.back+1;k<lane.lanes;k++) {
      // Dashes between lanes in the same direction, longer ones along the middle of the street.
      const centre=k===0,length=centre ? 3 : 2,solid=(k===1 && lane.reserved==='left') || (k===lane.lanes-1 && lane.reserved==='right')
      for (let at=Math.ceil(lane.at/6)*6;at+length<end;at+=6)
        if (![at,at+length].some(d=>busy(d) || !settled(d))) along(at,at+(solid ? Math.min(6,end-at) : length),d=>laneEdge(lane,offset(d),k),centre ? 0.14 : 0.11)
    }
    if (lane.arrows && end-lane.at>16) for (const [k,directions] of lane.arrows.entries()) {
      const geometry=arrow(directions),at=Math.min(end,stops.find(s=>s>lane.at) ?? end)-9
      if (geometry && at>lane.at) place(geometry,at,laneEdge(lane,offset(at),k)+laneWidth/2)
    }
  })
  for (const at of stops) {
    const lane=laneAt(route,at),left=lane.shared ? -laneWidth/2 : laneEdge(lane,offset(at),0),right=lane.shared ? laneWidth/2 : laneEdge(lane,offset(at),lane.lanes)
    place(flat(right-left-0.2,0.4),at,(left+right)/2)
  }
  for (const c of route.crossings) if (c.marked) {
    const count=Math.floor((2*c.half-0.4)/1)
    for (let i=0;i<count;i++) {
      const right=(i-(count-1)/2)*1
      parts.push(coloured(flat(0.5,3),white).rotateY(-c.heading).translate(c.x+right*Math.cos(c.heading),markHeight,c.z+right*Math.sin(c.heading)))
    }
  }
  // Pale green dashes show the lane to drive.
  for (let at=route.start+8;at<route.finish-2;at+=8)
    if (inTurn(route,at,0) || !busy(at)) place(flat(0.17,1.2),at,0,guide)
  return mergeGeometries(parts)
}

function furniture(route:CityRoute) {
  const parts:T.BufferGeometry[]=[]
  const box=(colour:T.Color,w:number,h:number,d:number,p:{x:number,z:number,heading:number},y:number)=>
    parts.push(coloured(new T.BoxGeometry(w,h,d),colour).rotateY(-p.heading).translate(p.x,y,p.z))
  const lenses:{light:number,lamp:number,matrix:T.Matrix4}[]=[]
  route.lights.forEach(({at},light)=>{
    const lane=laneAt(route,at),{offset}=routePlace(route,at),half=roadWidth(lane)/2+0.95
    // One-way streets have a head on both sides. They stand past the line, in view of a driver waiting at it.
    for (const right of lane.back || lane.shared ? [half] : [-half,half]) {
      const p=routePlace(route,at+3,right-offset)
      box(post,0.1,3.04,0.1,p,1.52)
      box(casing,0.5,1.25,0.29,p,3.15)
      for (let lamp=0;lamp<3;lamp++) {
        const matrix=new T.Matrix4().makeRotationY(-p.heading)
        matrix.setPosition(p.x-0.15*Math.sin(p.heading),3.15+(1-lamp)*0.37,p.z+0.15*Math.cos(p.heading))
        lenses.push({light,lamp,matrix})
      }
    }
  })
  const lane=laneAt(route,route.finish),{offset}=routePlace(route,route.finish)
  for (const right of [lane.shared ? -laneWidth/2 : laneEdge(lane,offset,0),roadWidth(lane)/2-offset]) {
    const p=routePlace(route,route.finish,right)
    box(blue,0.18,1.4,0.18,p,0.7)
    box(white,0.19,0.2,0.19,p,1.1)
  }
  return {parts,lenses}
}

const lampColours=[0xff3529,0xffc526,0x24ee83].map(c=>new T.Color(c)),unlit=new T.Color(0x283336)

export function cityDriveScenery(route:CityRoute) {
  const group=new T.Group(),owned:{dispose:()=>void}[]=[]
  function mesh(geometry:T.BufferGeometry,material:T.Material,shadow=false) {
    geometry.computeVertexNormals()
    const item=new T.Mesh(geometry,material)
    item.castShadow=shadow
    item.receiveShadow=true
    group.add(item)
    owned.push(geometry,material)
    return item
  }
  const xs=route.path.map(p=>p[0]),zs=route.path.map(p=>p[1])
  const ground=mesh(new T.PlaneGeometry(Math.max(...xs)-Math.min(...xs)+1200,Math.max(...zs)-Math.min(...zs)+1200).rotateX(-Math.PI/2),
    stackedGround(new T.MeshStandardMaterial({color:0xa7a698,roughness:1}),0.06))
  ground.position.set((Math.max(...xs)+Math.min(...xs))/2,-0.1,(Math.max(...zs)+Math.min(...zs))/2)
  // The carriageways lie just under the district's own. The swept corners show through as the same asphalt.
  const roads=route.surfaces.map(s=>strip(street(s.points),2*s.half,-0.012))
  for (const turn of route.turns) {
    const n=Math.ceil(turn.end-turn.start+16)
    roads.push(strip(Array.from({length:n+1},(_,i)=>routePlace(route,turn.start-8+i)),5.4,-0.004))
  }
  mesh(mergeGeometries(roads),surfaceDetail(new T.MeshStandardMaterial({color:0x3d4244,roughness:0.95,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),'asphalt'))
  mesh(markings(route),new T.MeshStandardMaterial({vertexColors:true,roughness:0.8,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-10}))
  const {parts,lenses}=furniture(route)
  mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:0.7}),true)
  const lamps=lenses.length ? new T.InstancedMesh(new T.CircleGeometry(0.16,16),new T.MeshBasicMaterial({toneMapped:false}),lenses.length) : undefined
  if (lamps) {
    lenses.forEach(({matrix},i)=>{ lamps.setMatrixAt(i,matrix); lamps.setColorAt(i,unlit) })
    lamps.computeBoundingSphere()
    group.add(lamps)
    owned.push(lamps.geometry,lamps.material as T.Material,lamps)
  }
  // A sign where the limit changes, and one after the start.
  let limit=0
  for (const lane of route.lanes) {
    if (lane.limit===limit) continue
    limit=lane.limit
    const at=Math.max(lane.at,route.start+10),here=laneAt(route,at),p=routePlace(route,at,roadWidth(here)/2+0.9-routePlace(route,at).offset)
    if (at>route.finish) break
    const sign=postedSign(speedFace(limit,0.82))
    sign.position.set(p.x,0,p.z)
    sign.rotation.y=-p.heading
    group.add(sign)
  }
  let shown=''
  return {group,
    update(tick:number) {
      const phases=route.lights.map((_,i)=>cityPhase(i,tick)),key=phases.join()
      if (!lamps || key===shown) return
      shown=key
      lenses.forEach(({light,lamp},i)=>{
        const phase=phases[light]
        const lit=lamp===0 ? phase==='red' || phase==='red-amber' : lamp===1 ? phase==='amber' || phase==='red-amber' : phase==='green'
        lamps.setColorAt(i,lit ? lampColours[lamp] : unlit)
      })
      lamps.instanceColor!.needsUpdate=true
    },
    dispose() {
      for (const item of owned) item.dispose()
      group.removeFromParent()
    },
  }
}
