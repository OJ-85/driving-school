import {expect,it} from 'vitest'
import {freeLanes,freeRoad} from '../src/content/free-driving'
import type {RoadStrip} from '../src/content/road-network'
import {startFreeDrive,stepFreeDrive} from '../src/sim/free-driving'
import {neutral} from '../src/sim/vehicle'
import {debugNetwork} from '../src/view/debug-network'

function count(strips:readonly RoadStrip[],x:number,z:number) {
  return strips.filter(s=>{
    const c=Math.cos(s.heading),d=Math.sin(s.heading)
    return Math.abs((x-s.x)*c+(z-s.z)*d)<s.width/2 && Math.abs((x-s.x)*d-(z-s.z)*c)<s.length/2
  }).length
}

it('keeps the entire width of each exit open and closes every missing arm in the street and map',()=>{
  const {pavements,kerbs,surfaces,outgoing}=freeRoad
  const map=debugNetwork(startFreeDrive(0))
  const walks=map.filter(s=>s.kind==='pavement')
  expect(walks).toHaveLength(pavements.length)
  let closed=0
  for(const {id,x,z} of freeRoad.nodes.values()) {
    const lanes=[...outgoing.get(id)!.values()]
    for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]) {
      const open=lanes.some(l=>l.dx===dx && l.dz===dz)
      if(!open) closed++
      for(const lateral of [-4.95,-2.5,0,2.5,4.95]) {
        const at=(d:number,tiles:RoadStrip[])=>count(tiles,x+d*dx-lateral*dz,z+d*dz+lateral*dx)
        expect(at(4.95,surfaces)).toBe(1)
        expect(at(5.1,surfaces)).toBe(Number(open))
        expect(at(5.1,kerbs)).toBe(Number(!open))
        expect(at(6.6,pavements)).toBe(Number(!open))
      }
    }
    for(const sx of [-1,1]) for(const sz of [-1,1]) {
      expect(count(pavements,x+sx*6,z+sz*6)).toBe(1)
      expect(count(surfaces,x+sx*6,z+sz*6)).toBe(0)
    }
  }
  expect(closed).toBe(12)
})

it('matches the front bumper crossing the rendered kerb on each of the 24 approaches',()=>{
  for(const [lane,{dx,dz,end,to}] of freeLanes.entries()) {
    const open=[...freeRoad.outgoing.get(to.id)!.values()].some(l=>l.dx===dx && l.dz===dz)
    function drive(front:number) {
      const x=end.x+(front-2.2)*dx,z=end.z+(front-2.2)*dz
      return stepFreeDrive({...startFreeDrive(0,85,21),x,z,lane,heading:Math.atan2(dx,-dz)},neutral)
    }
    expect(drive(4.99).outcome).toBe('driving')
    expect(drive(5.01).outcome).toBe(open ? 'driving' : 'off-route')
    expect(count(freeRoad.kerbs,end.x+5.01*dx,end.z+5.01*dz)).toBe(Number(!open))
  }
})
