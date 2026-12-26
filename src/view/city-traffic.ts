import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { laneAt, roadWidth, routePlace, type CityRoute } from '../content/city-route'
import { pathLength, tramSection, tramSections, turnAhead, vehiclePoses, yieldSigns, type CityTraffic } from '../content/city-traffic'
import { inView, type MovingActor } from '../sim/city-traffic'
import { postedSign, signFace } from './traffic-sign'
import type { BodyType, carModel } from './vehicles'
import { bodyTypes } from './vehicles'

// The cars and trams of a city drive. Low graphics bakes each car into one mesh to save draw calls.

const paints=[0x8e4940,0x397491,0xb9bcb8,0x3f4a4d,0x698068,0xc9a95c]
type Car=ReturnType<typeof carModel>

function painted(geometry:T.BufferGeometry,colour:T.Color) {
  const plain=geometry.index ? geometry.toNonIndexed() : geometry.clone(),count=plain.getAttribute('position').count
  for (const name of Object.keys(plain.attributes)) if (name!=='position' && name!=='normal') plain.deleteAttribute(name)
  plain.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:count},()=>[colour.r,colour.g,colour.b]).flat(),3))
  return plain
}

/** One mesh with everything of a car that is always visible, except its soft shadow and lamp glow. */
function baked(car:Car) {
  const parts:T.BufferGeometry[]=[]
  car.updateMatrixWorld(true)
  const inverse=car.matrixWorld.clone().invert()
  car.traverse(item=>{
    if (!(item instanceof T.Mesh) || !item.visible) return
    const material=item.material as T.MeshStandardMaterial
    if (material.transparent || !material.color) return
    const lit=item.geometry.getAttribute('color')
    const part=painted(item.geometry,material.color)
    if (lit && !item.geometry.index) part.setAttribute('color',new T.Float32BufferAttribute(Float32Array.from(lit.array as ArrayLike<number>),3))
    parts.push(part.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,item.matrixWorld)))
  })
  return mergeGeometries(parts)
}

function tramGeometry(section:number) {
  const parts:T.BufferGeometry[]=[],{x:half,y:reach}=tramSection.half
  const box=(colour:number,x:number,y:number,z:number,w:number,h:number,d:number)=>
    parts.push(painted(new T.BoxGeometry(w,h,d).translate(x,y,z),new T.Color(colour)))
  const green=0x22614d,cream=0xffe6a3,glass=0x283e45,front=section===0,rear=section===tramSections-1
  box(green,0,0.95,0,2*half,1.4,2*reach)
  box(cream,0,2.35,0,2*half,1.4,2*reach)
  box(0x65706b,0,3.17,0,2*half-0.15,0.24,2*reach-0.1)
  for (const side of [-1,1]) {
    for (const z of [-3.1,-1.05,1.05,3.1]) box(glass,side*half,2.3,z,0.04,0.95,1.7)
    box(0x292f30,side*half,1.5,0,0.05,2.3,0.32)
  }
  // The joint to the next section.
  if (!rear) box(0x404a46,0,1.75,reach+0.1,2*half-0.25,2.5,0.5)
  if (front) {
    box(glass,0,2.25,-reach,2*half-0.2,1.15,0.05)
    for (const x of [-0.78,0.78]) box(0xffefaf,x,0.85,-reach,0.32,0.21,0.06)
  }
  if (rear) {
    box(glass,0,2.25,reach,2*half-0.2,1.15,0.05)
    for (const x of [-0.78,0.78]) box(0xc74738,x,0.85,reach,0.32,0.21,0.06)
  }
  if (section===1) {
    box(0x3f4544,0,3.9,0.5,0.1,1.2,0.1)
    box(0x3f4544,0,4.55,0.5,1.3,0.08,0.16)
  }
  return mergeGeometries(parts)
}

export function cityTrafficScene(route:CityRoute,traffic:CityTraffic,makeCar:(colour:number,type:BodyType)=>Car) {
  const group=new T.Group(),owned:{dispose:()=>void}[]=[]
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:0.55})
  const brakeLight=new T.MeshBasicMaterial({color:0xff3020,toneMapped:false})
  owned.push(material,brakeLight)
  function mesh(geometry:T.BufferGeometry,parent:T.Group) {
    const item=new T.Mesh(geometry,material)
    item.castShadow=item.receiveShadow=true
    parent.add(item)
    owned.push(geometry)
    return item
  }
  const cars=new Map<number,{full:Car,plain:T.Group,brakes:T.Mesh,left:T.Mesh,right:T.Mesh}>(),trams=new Map<number,T.Mesh[]>()
  let sections:T.BufferGeometry[]|undefined
  const lamp=new T.BoxGeometry(0.3,0.14,0.06)
  owned.push(lamp)

  function carFor(index:number) {
    let found=cars.get(index)
    if (found) return found
    const full=makeCar(paints[index%paints.length],bodyTypes[(index+1)%bodyTypes.length]),plain=new T.Group()
    mesh(baked(full),plain)
    const light=(xs:number[],zs:number[],colour:T.Material)=>{
      const geometry=mergeGeometries(xs.flatMap(x=>zs.map(z=>lamp.clone().translate(x,0.8,z)))),item=new T.Mesh(geometry,colour)
      plain.add(item)
      owned.push(geometry)
      return item
    }
    found={full,plain,brakes:light([-0.68,0.68],[2.25],brakeLight),left:light([-0.72],[-2.26,2.26],amber),right:light([0.72],[-2.26,2.26],amber)}
    group.add(full,plain)
    cars.set(index,found)
    return found
  }
  const amber=new T.MeshBasicMaterial({color:0xffae24})
  owned.push(amber)

  for (const at of yieldSigns(route,traffic)) {
    const lane=laneAt(route,at-4),p=routePlace(route,at-4,roadWidth(lane)/2+0.9-routePlace(route,at-4).offset)
    const sign=postedSign(signFace('B5',0.96,0.84),2.52)
    sign.position.set(p.x,0,p.z)
    sign.rotation.y=-p.heading
    group.add(sign)
  }

  return {group,
    update(actors:readonly MovingActor[]|undefined,tick:number,low:boolean) {
      group.visible=!!actors
      actors?.forEach((actor,i)=>{
        const spec=traffic.actors[i],shown=inView(actor) && actor.at<=pathLength(spec)+4
        if (!shown) {
          const car=cars.get(i)
          if (car) car.full.visible=car.plain.visible=false
          for (const part of trams.get(i) ?? []) part.visible=false
          return
        }
        const poses=vehiclePoses(spec,actor.at)
        if (spec.kind==='tram') {
          let parts=trams.get(i)
          if (!parts) {
            sections ??= Array.from({length:tramSections},(_,k)=>tramGeometry(k))
            parts=sections.map(geometry=>mesh(geometry,group))
            trams.set(i,parts)
          }
          parts.forEach((part,k)=>{
            part.visible=true
            part.position.set(poses[k].x,0,poses[k].z)
            part.rotation.y=-poses[k].heading
          })
          return
        }
        const {full,plain,...lamps}=carFor(i),model=low ? plain : full
        full.visible=!low
        plain.visible=low
        model.position.set(poses[0].x,0,poses[0].z)
        model.rotation.y=-poses[0].heading
        const turn=Math.floor(tick/20)%2===0 ? turnAhead(spec,actor.at) : undefined,set=low ? lamps : full
        set.brakes.visible=actor.braking && actor.phase==='moving'
        set.left.visible=turn==='left'
        set.right.visible=turn==='right'
      })
    },
    dispose() {
      for (const item of owned) item.dispose()
      group.removeFromParent()
    },
  }
}
