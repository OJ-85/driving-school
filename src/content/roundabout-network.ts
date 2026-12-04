import { shortestPath } from './shortest-path'
import type roundaboutFile from './roundabout.json'
import { approachMarkings, containsLanePoint, importRoadNetwork } from './road-network'
import { nonnegative, requireField } from './scenario-file'

const directions = ['south','east','north','west'] as const
const axes = [[0,1],[1,0],[0,-1],[-1,0]] as const

export function readRoundaboutNetwork(file: typeof roundaboutFile) {
  const {map,spawn,triggers} = file
  const {islandRadius,laneRadius,outerRadius,flareEnd,flareStart,yieldDistance} = map
  requireField([islandRadius,laneRadius,outerRadius,flareStart,flareEnd,yieldDistance].every(Number.isFinite) &&
    islandRadius > 0 && islandRadius+0.9 < laneRadius && laneRadius+0.9 < outerRadius &&
    islandRadius < flareEnd && flareEnd <= outerRadius && outerRadius < yieldDistance && yieldDistance < flareStart &&
    nonnegative(map.extraWidth) && Number.isSafeInteger(map.limit) && map.limit > 0, map.id + '.map')
  const nodes = directions.flatMap((id,i) => {
    const arm = map.arms?.[id]
    requireField(!!arm && Number.isFinite(arm.length) && arm.length > flareStart && arm.width > 3.6, map.id + '.map.arms.'+id)
    const [dx,dz] = axes[i]
    return [{id,x:dx*arm.length,z:dz*arm.length},{id:id+'-mouth',x:dx*flareStart,z:dz*flareStart}]
  })
  const streets = directions.map(id => ({name:map.arms[id].street, width:map.arms[id].width,
    limit:map.arms[id].limit, nodes:[id,id+'-mouth']}))
  const network = importRoadNetwork({nodes,streets})
  // One merge point per arm. The next arm's diverging connector shares that point.
  const ringNodes = directions.map((id,i) => {
    const angle = Math.PI/4 + i*Math.PI/2
    return {id:'ring-'+id, angle, x:laneRadius*Math.sin(angle), z:laneRadius*Math.cos(angle)}
  })
  const circulation = ringNodes.map((from,i) => ({
    from, to:ringNodes[(i+1)%ringNodes.length],
    pointAt(t: number) {
      const angle = from.angle + Math.PI/2*t
      return {x:laneRadius*Math.sin(angle), z:laneRadius*Math.cos(angle)}
    },
  }))
  function readArm(id: typeof directions[number], i: number) {
    const [dx,dz] = axes[i]
    const incoming = network.outgoing.get(id)!.get(id+'-mouth')!
    const outgoing = network.outgoing.get(id+'-mouth')!.get(id)!
    const toWorld = (x: number,z: number) => ({x:dz*x+dx*z, z:dz*z-dx*x})
    const widthAt = (distance: number) => incoming.width + map.extraWidth*Math.max(0,Math.min(1,(flareStart-distance)/(flareStart-flareEnd)))
    const edges = [0,flareEnd,flareStart]
    const throat = [...edges.map(z => toWorld(-widthAt(z),z)), ...edges.reverse().map(z => toWorld(widthAt(z),z))]
    const yieldWidth = widthAt(yieldDistance)
    const paint = approachMarkings('B5',yieldWidth,yieldDistance).map(row => row.map(p => toWorld(p.x,p.z)))
    // The driving line runs 5 cm inside the lane centre, as in the original exercise.
    const pathX = Math.round((incoming.width/2-0.05)*1e6)/1e6
    function bend(t: number, entering: boolean) {
      const u = 1-t, angle = Math.PI/4
      const x = laneRadius*Math.sin(angle), z = laneRadius*Math.cos(angle)
      const curveX = u**3*pathX + 3*u*u*t*pathX + 3*u*t*t*(x-laneRadius/4) + t**3*x
      const curveZ = u**3*flareStart + 3*u*u*t*(flareStart-(flareStart-flareEnd)*2/3) +
        3*u*t*t*(z+laneRadius/4) + t**3*z
      return toWorld(entering ? curveX : -curveX,curveZ)
    }
    function contains(x: number,z: number) {
      const along = x*dx+z*dz, across = x*dz-z*dx
      return along >= 0 && along <= map.arms[id].length && Math.abs(across) <= widthAt(along)
    }
    const ringSegment = circulation[i]
    const entry = {from:incoming.to, to:ringSegment.from, pointAt:(t: number) => bend(t,true)}
    const exit = {from:ringNodes[(i+3)%4], to:outgoing.from, pointAt:(t: number) => bend(1-t,false)}
    return {id,index:i,incoming,outgoing,entry,exit,ringSegment,toWorld,throat,paint,yieldWidth,pathX,contains}
  }
  const arms = directions.map(readArm)
  const [approach,firstExit,exit] = arms
  requireField(containsLanePoint(approach.incoming, {x:spawn.x-0.9,z:spawn.z+2.2}) &&
    containsLanePoint(approach.incoming, {x:spawn.x+0.9,z:spawn.z-2.2}) && spawn.z-2.2 > flareStart, map.id + '.spawn')
  type Segment = typeof approach.entry | typeof approach.exit | typeof approach.ringSegment
  const connections: Segment[] = [...circulation, ...arms.flatMap(arm => [arm.entry, arm.exit])]
  const edges = connections.map(segment => ({from:segment.from.id,to:segment.to.id,length:1,segment}))
  function plan(destination: string) {
    const target = arms.find(arm => arm.id === destination)
    requireField(!!target && target !== approach, map.id + '.destination')
    requireField(triggers.finishDistance > flareStart && containsLanePoint(target.outgoing,
      target.toWorld(-target.pathX,triggers.finishDistance)), map.id + '.triggers.finishDistance')
    // Search in the direction of travel. A mouth on the far side cannot be reached by going backwards around the ring.
    const path = shortestPath(edges,approach.entry.from.id,target.exit.to.id)
    requireField(!!path?.length,map.id+'.destination')
    const segments = path.map(edge => edge.segment)
    return {target,segments,exitNumber:segments.length-1}
  }
  const routes = new Map<string,ReturnType<typeof plan>>()
  for (const variant of Object.values(file.scenarios)) {
    routes.set(variant.id,plan(variant.destination))
    requireField(Array.isArray(variant.traffic) && variant.traffic.length === 1 && variant.traffic.every(car =>
      nonnegative(car.distance) && nonnegative(car.spawnSpread) && car.distance+car.spawnSpread <= (Math.PI+Math.PI/4)*laneRadius), variant.id+'.traffic')
  }
  const ring = {name:map.street,limit:map.limit}
  const signs = arms.flatMap(arm => {
    const {width,street} = arm.incoming
    if (street.limit === ring.limit) return []
    const yaw = arm.index*Math.PI/2
    return [{...arm.toWorld(width+0.55,flareStart),yaw,limit:ring.limit},
      {...arm.toWorld(-width-0.55,flareStart),yaw:yaw+Math.PI,limit:street.limit}]
  })
  function streetAt(front: {x:number,z:number}) {
    const horizontal = Math.abs(front.x) > Math.abs(front.z)
    const arm = horizontal ? arms[front.x>0 ? 1 : 3] : arms[front.z>0 ? 0 : 2]
    const along = horizontal ? Math.abs(front.x) : Math.abs(front.z)
    if (along !== flareStart) return along > flareStart ? arm.incoming.street : ring
    const [dx,dz] = axes[arm.index]
    return front.x*dz-front.z*dx < 0 ? arm.outgoing.street : ring
  }
  return {...network,arms,approach,firstExit,exit,circulation,ring,signs,streetAt,routes}
}

export function readTwoLaneRoundabout(file:typeof roundaboutFile) {
  const {layout,traffic}=file.scenarios.twoLane
  const {innerLaneRadius,laneRadius,islandRadius,outerRadius,flareStart,finishDistance,startSpeed,startAngleDegrees}=layout
  const divider=(laneRadius+innerLaneRadius)/2
  requireField(file.scenarios.twoLane.destination==='north' && islandRadius+1.5<innerLaneRadius && innerLaneRadius+1.5<divider && divider+1.5<laneRadius &&
    laneRadius+1.5<outerRadius && layout.street.trim()!=='' && Number.isFinite(startAngleDegrees) &&
    startSpeed>0 && startSpeed<=file.map.limit/3.6 && traffic.length===1 && traffic[0].speed>0 &&
    traffic[0].speed<=file.map.limit/3.6 && traffic[0].distance>0,file.scenarios.twoLane.id+'.layout')
  const map={...file.map,...layout}
  const network=readRoundaboutNetwork({...file,map,spawn:{...file.spawn,z:flareStart+12},triggers:{...file.triggers,finishDistance}})
  return {map,divider,network}
}
