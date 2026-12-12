import { expect, it, vi } from 'vitest'
import { Mesh, MeshBasicMaterial, Raycaster, Texture, TextureLoader, Vector3 } from 'three'
import { busStopExclusions, kallioBusStops } from '../src/content/kallio-bus-stops'
import { kallioTracks } from '../src/content/kallio-tracks'
import { plannedKallioId, plannedRoute, routePoint, routePosition } from '../src/content/kallio-route-drive'
import { startKallio } from '../src/sim/kallio'
import { kallioTransitScenery } from '../src/view/street'
import { debugNetwork } from '../src/view/debug-network'
import { controllerDrive } from './kallio-controller'
import { newRecording } from '../src/sim/replay'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'

const ends={from:'edge-75731410-1-1',to:'1525997464'},[stop]=kallioBusStops
it('reserves the stop on its serving side and uses a through finish where the lane carries trams',()=>{
  const route=plannedRoute(ends),previous=plannedRoute(ends,false,false)
  const at=routePosition(route,{x:stop.roadPoint[0],z:stop.roadPoint[1]}).at
  expect(previous.bayStart-at).toBeCloseTo(0.75,2)
  expect(route).toMatchObject({through:true,blockedByTracks:true})
  const approach=route.segments.find(s=>s.road.id===stop.road)!
  const [unavailable]=busStopExclusions(approach)
  expect(at-(unavailable.start+approach.at)).toBeCloseTo(12,5)
  expect(unavailable.end-unavailable.start).toBe(24)
  const reverse={from:ends.to,to:ends.from}
  expect(busStopExclusions(plannedRoute(reverse).segments.find(s=>s.road.id===stop.road)!)).toEqual([])
})

it.each([50,51] as const)('drives and reopens the version %i finish at its original location',async version=>{
  const {state,frames}=await controllerDrive(ends,{version})
  const route=plannedRoute(ends,false,version>=51)
  expect(state).toMatchObject({outcome:'finished',events:[]})
  if (version===51) expect(state.speed).toBeGreaterThan(0)
  else expect(state.speed).toBe(0)
  expect(Math.abs(state.along-route.arrivalAt)).toBeLessThan(2.2)
  const record={...newRecording(85,plannedKallioId),version,kallioRoute:ends,inputs:frames.flatMap(f=>Array(6).fill(f)).slice(0,state.tick)}
  expect((await playRecording(packReplay(record))).state).toEqual(state)
  const shapes=debugNetwork(state),presence=shapes.some(s=>s.kind==='junction-sign' && s.code==='E6')
  expect(presence).toBe(version>=51)
  const parking=shapes.find(s=>s.kind==='mark' && s.width===3.5)
  if (version===50) expect(parking?.points[0]).toMatchObject(routePoint(route,route.bayStart,1.75))
  else expect(parking).toBeUndefined()
  expect(shapes.filter(s=>s.kind==='rail')).toHaveLength(version===51 ? 10 : 0)
})

it('places the E6 face toward approaching traffic and clips the mapped sidewalk at the map edge',()=>{
  const loader=vi.spyOn(TextureLoader.prototype,'load').mockReturnValue(new Texture())
  try {
    const world=kallioTransitScenery(),[x,z]=stop.point,[dx,dz]=stop.travel
    const toward=new Vector3(dx,0,dz).normalize()
    const ray=new Raycaster(new Vector3(x-5*dx,2.55,z-5*dz),toward)
    const hit=ray.intersectObjects(world.children)[0]
    expect(((hit.object as Mesh).material as MeshBasicMaterial).map).toBeInstanceOf(Texture)
    expect(hit.face!.normal.dot(toward)).toBeCloseTo(-1,5)
    expect(stop.sidewalk[0][0][1]).toBeCloseTo(-100.075,7)
    expect(stop.sidewalk[0]).toContainEqual(stop.point)
    const track=kallioTracks.find(t=>t.id===327275819)!
    const [a,b]=track.line
    const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2]
    const tx=b[0]-a[0],tz=b[1]-a[1],g=Math.hypot(tx,tz)
    for (const offset of [-0.5,0.5]) {
      const railRay=new Raycaster(new Vector3(mid[0]-offset*tz/g,1,mid[1]+offset*tx/g),new Vector3(0,-1,0))
      expect(railRay.intersectObjects(world.children)[0].point.y).toBeCloseTo(0.006,5)
    }
    expect(debugNetwork(startKallio()).some(s=>s.kind==='junction-sign' && s.code==='E6')).toBe(false)
    world.traverse(obj=>{if(obj instanceof Mesh) obj.geometry.dispose()})
  } finally { loader.mockRestore() }
})
