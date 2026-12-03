import { isDistractionKind } from '../sim/distraction'
import type overtaking from './overtaking.json'
import { straightRoad } from './residential-roads'
import { nonnegative,requireField } from './scenario-file'

export function readOvertakingRoads(file:typeof overtaking) {
  const {map,spawn,triggers} = file
  const road = straightRoad(map,[],[map.limit],true), [lane] = road.lanes
  requireField(map.limit === 80 && map.roadHalfWidth > 3 && spawn.x === lane.start.x &&
    spawn.z < map.southZ-2.2 && spawn.z > triggers.finishZ && triggers.finishZ > map.northZ+2.2 &&
    [triggers.checkSeconds,triggers.followingSeconds,triggers.returnSeconds].every(n=>Number.isFinite(n) && n>0),map.id+'.map')
  return new Map(Object.values(file.scenarios).map(v=>{
    const [lead,...oncoming] = v.traffic
    requireField(!!lead && lead.kind==='lead' && lead.speed<map.limit/3.6 && lead.z < spawn.z-4.4 && lead.z-lead.spread > triggers.finishZ &&
      oncoming.length>0 && oncoming.every((a,i)=>a.kind==='oncoming' && a.z < lead.z &&
        (!i || a.z < oncoming[i-1].z-oncoming[i-1].spread-4.4)) &&
      v.traffic.every(a=>nonnegative(a.spread) && a.z-a.spread>map.northZ+2.2 && a.speed>0 && a.speed<=map.limit/3.6),v.id+'.traffic')
    if ('hardBrake' in v) {
      const stop=v.hardBrake
      requireField(!!stop && v.solid && [stop.afterSeconds, stop.deceleration, stop.holdSeconds].every(n=>Number.isFinite(n) && n>0) &&
        stop.afterSeconds + lead.speed/stop.deceleration + stop.holdSeconds < triggers.timeLimitSeconds &&
        Number.isFinite(stop.finishZ) && stop.finishZ > map.northZ+2.2 &&
        stop.finishZ < lead.z-lead.spread-lead.speed*stop.afterSeconds-lead.speed**2/(2*stop.deceleration),v.id+'.hardBrake')
    }
    const d = 'distraction' in v ? v.distraction : undefined
    if ('distraction' in v) requireField(!!d && isDistractionKind(d.kind) && Number.isFinite(d.afterSeconds) && d.afterSeconds>0 &&
      d.afterSeconds < triggers.timeLimitSeconds && (d.kind === 'fatigue' ? !!map.restArea && !('hardBrake' in v) : 'hardBrake' in v && d.afterSeconds < v.hardBrake.afterSeconds),v.id+'.distraction')
    const bay = d?.kind === 'fatigue' ? map.restArea : undefined
    const length=map.southZ-map.northZ,z=(map.southZ+map.northZ)/2
    const stripe=(x:number)=>({x,z,length,width:0.11,heading:0})
    const markings=v.solid ? [stripe(-0.14),stripe(0.14)] : [...road.markings]
    const edgeX = map.roadHalfWidth-0.15
    markings.push(stripe(-edgeX))
    const surfaces = [...road.surfaces]
    if (bay) {
      requireField([bay.southZ,bay.northZ,bay.width].every(Number.isFinite) && bay.southZ < spawn.z &&
        bay.southZ-bay.northZ > 12 && bay.northZ > triggers.finishZ && bay.width > 2.8,v.id+'.restArea')
      const strip = (x:number,south:number,north:number,width:number) => ({x,z:(south+north)/2,length:south-north,width,heading:0})
      surfaces.push(strip(map.roadHalfWidth+bay.width/2,bay.southZ,bay.northZ,bay.width))
      markings.push(strip(edgeX,map.southZ,bay.southZ,0.11),strip(edgeX,bay.northZ,map.northZ,0.11),
        strip(map.roadHalfWidth+bay.width-0.15,bay.southZ,bay.northZ,0.11))
      for (let at=bay.southZ;at>=bay.northZ+2;at-=6) markings.push(strip(edgeX,at,at-2,0.11))
    } else markings.push(stripe(edgeX))
    return [v.id,{lane,surfaces,pavements:[],markings,solid:v.solid,bay}]
  }))
}
