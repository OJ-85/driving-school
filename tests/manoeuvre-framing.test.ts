import {beforeAll,expect,it} from 'vitest'
import {PerspectiveCamera,Vector3} from 'three'
import {course} from '../src/content/course-scenarios'
import {parkingRoads} from '../src/content/road-scenarios'
import {prepareCollisions} from '../src/sim/collisions'
import {parking,startParking} from '../src/sim/parking'
import {startPractice} from '../src/sim/practice'
import {bodyPoint,type Pose} from '../src/sim/vehicle'
import {courseBayFraming,parkingBayFraming} from '../src/view/world-views'
import {bayDriver,driveParking} from './parking-driver'

beforeAll(prepareCollisions)

function checkView(view:{x:number,z:number,height:number},pose:Pose,width:number,height:number) {
  const camera=new PerspectiveCamera(51,width/height,.1,350)
  camera.up.set(0,0,-1)
  camera.position.set(view.x,view.height,view.z)
  camera.lookAt(view.x,0,view.z)
  camera.updateMatrixWorld()
  const check=(x:number,y:number,z:number)=>{
    const point=new Vector3(x,y,z).project(camera)
    expect(Math.abs(point.x)).toBeLessThan(1)
    expect(point.y).toBeGreaterThan(-1)
    expect((1-point.y)*height/2).toBeGreaterThan(width<=560 ? 130 : 84)
  }
  for(const x of [-1.08,1.08]) for(const z of [-2.32,2.32]) {
    const corner=bodyPoint(pose,x,z)
    check(corner.x,1.75,corner.z)
    check(corner.x,0,corner.z)
  }
  return check
}

it.each(['stop','combined','reverse'] as const)('frames both boxes and all cones throughout %s, including missed bays',variant=>{
  const start=startPractice(variant)
  for(const [width,height] of [[320,256],[360,380],[415,774],[814,838],[1280,480]]) {
    const normal=courseBayFraming(start,width,height,51)!
    const frame=(x:number,z:number,heading:number)=>{
      const state={...start,x,z,heading}
      const view=courseBayFraming(state,width,height,51)!
      const check=checkView(view,state,width,height)
      for(const [x,z] of course.cones) check(x,.72,z)
      for(const bay of [course.stopBay,course.reverseBay])
        for(const dx of [-1,1]) for(const dz of [-1,1])
          check(bay.x+dx*bay.width/2,.04,bay.z+dz*bay.length/2)
      return view
    }
    for(const z of [start.z,-10,0,6]) expect(frame(0,z,0)).toEqual(normal)
    for(const x of [-14,14]) for(const z of [-23,23]) frame(x,z,Math.PI/4)
    if(height>=380) expect(normal.height).toBeLessThan(65)
  }
})

it('leaves other course cameras alone',()=>{
  for(const variant of ['reverseCorner','threePoint','inspection','steering'] as const)
    expect(courseBayFraming(startPractice(variant),814,838,51)).toBeUndefined()
})

it.each(['square','angled','parallel'] as const)('shows both neighbours and the approach to the %s bay',key=>{
  const start=startParking(parking.scenarios[key])
  const {target,parked}=parkingRoads.get(start.scenarioId)!
  const driver=bayDriver(key)
  const viewport=[{width:320,height:256},{width:360,height:374},{width:814,height:838},{width:1280,height:480}]
  const views=viewport.map(({width,height})=>parkingBayFraming(start,width,height,51)!)
  const {state:end}=driveParking(key,state=>{
    for(const [i,{width,height}] of viewport.entries()) {
      const frame=parkingBayFraming(state,width,height,51)!
      expect(frame).toEqual(views[i])
    }
    return driver(state)
  })
  expect(end.outcome).toBe('finished')
  for(const {width,height} of viewport) {
    for(const pose of [start,end,{...start,x:-3,z:35,heading:1},{...start,z:-35,heading:-.9}]) {
      const frame=parkingBayFraming(pose,width,height,51)!
      const check=checkView(frame,pose,width,height)
      for(const space of [target,...parked]) {
        for(const x of [-1,1]) for(const z of [-1,1]) {
          const point=bodyPoint(space,x*target.width/2,z*target.length/2)
          check(point.x,0,point.z)
        }
      }
    }
  }
})

it('preserves the separate kerb, junction, crossing and parking disc views',()=>{
  for(const key of ['shopping','passenger','disc','junction','crosswalk'] as const)
    expect(parkingBayFraming(startParking(parking.scenarios[key]),360,374,51)).toBeUndefined()
})
