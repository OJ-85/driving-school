import { expect, it, vi } from 'vitest'
import { Mesh, MeshBasicMaterial, Raycaster, Texture, TextureLoader, Vector3 } from 'three'
import { kallioBusStops } from '../src/content/kallio-bus-stops'
import { plannedKallioId, plannedRoute, routePoint, routePosition } from '../src/content/kallio-route-drive'
import { startKallio } from '../src/sim/kallio'
import { kallioBusStopScenery } from '../src/view/street'
import { debugNetwork } from '../src/view/debug-network'
import { controllerDrive } from './kallio-controller'
import { newRecording } from '../src/sim/replay'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'

const ends={from:'edge-75731410-1-1',to:'1525997464'},[stop]=kallioBusStops
it('puts the entire finish bay upstream of the stop on the serving side only',()=>{
  const route=plannedRoute(ends),previous=plannedRoute(ends,false,false)
  const at=routePosition(route,{x:stop.roadPoint[0],z:stop.roadPoint[1]}).at
  expect(previous.bayStart-at).toBeCloseTo(0.75,2)
  expect(at-route.bayEnd).toBeCloseTo(12.1,2)
  expect(route.bayEnd-route.bayStart).toBeCloseTo(9)
  expect(route.beforeBusStop).toBe('H2340')
  const reverse={from:ends.to,to:ends.from}
  expect(plannedRoute(reverse).beforeBusStop).toBeUndefined()
  expect(plannedRoute(reverse).bayStart).toBe(plannedRoute(reverse,false,false).bayStart)
})

it.each([50,51] as const)('drives and reopens the version %i finish at its original location',async version=>{
  const {state,frames}=await controllerDrive(ends,{version})
  const route=plannedRoute(ends,false,version>=51)
  expect(state).toMatchObject({outcome:'finished',speed:0,events:[]})
  expect(Math.abs(state.along-route.arrivalAt)).toBeLessThan(2.2)
  const record={...newRecording(85,plannedKallioId),version,kallioRoute:ends,inputs:frames.flatMap(f=>Array(6).fill(f)).slice(0,state.tick)}
  expect((await playRecording(packReplay(record))).state).toEqual(state)
  const shapes=debugNetwork(state),presence=shapes.some(s=>s.kind==='junction-sign' && s.code==='E6')
  expect(presence).toBe(version>=51)
  const finish=shapes.find(s=>s.kind==='mark' && s.width===3.5)!
  expect(finish.points[0]).toMatchObject(routePoint(route,route.bayStart,1.75))
})

it('places the E6 face toward approaching traffic and clips the mapped sidewalk at the map edge',()=>{
  const loader=vi.spyOn(TextureLoader.prototype,'load').mockReturnValue(new Texture())
  try {
    const world=kallioBusStopScenery(),[x,z]=stop.point,[dx,dz]=stop.travel
    const toward=new Vector3(dx,0,dz).normalize()
    const ray=new Raycaster(new Vector3(x-5*dx,2.55,z-5*dz),toward)
    const hit=ray.intersectObjects(world.children)[0]
    expect(((hit.object as Mesh).material as MeshBasicMaterial).map).toBeInstanceOf(Texture)
    expect(hit.face!.normal.dot(toward)).toBeCloseTo(-1,5)
    expect(stop.sidewalk[0][0][1]).toBeCloseTo(-100.075,7)
    expect(stop.sidewalk[0]).toContainEqual(stop.point)
    expect(debugNetwork(startKallio()).some(s=>s.kind==='junction-sign' && s.code==='E6')).toBe(false)
    world.traverse(obj=>{if(obj instanceof Mesh) obj.geometry.dispose()})
  } finally { loader.mockRestore() }
})
