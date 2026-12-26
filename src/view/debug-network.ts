import type { Session } from '../sim/replay'
import { bodyPoint, type Pose } from '../sim/vehicle'
import { approachMarkings, type RoadGround } from '../content/road-network'
import { tramRoad } from '../content/road-scenarios'
import { priorityRoad } from '../content/priority-road'
import { freeRoad, freeStops, freeLimitSigns, freeCycleCrossing, unsignedPathEnds, freeCrossingPaint } from '../content/free-driving'
import { practiceTrack, reverseTrack, threePointTrack } from '../content/course-scenarios'
import { carriageway, motorwayEntrySign, motorwayRampSign, motorwayBoardLimit, winterMotorway, opposingRoad } from '../content/motorway-road'
import { cornerPavement, cornerEdges, cornerFinish, cornerRuts } from '../content/corner-track'
import { thawOutline, thawRoad } from '../sim/gravel-thaw'
import { ruralRoad, ruralTour } from '../sim/rural-tour'
import { sharedStreet,endSign } from '../sim/shared-street'
import { roadworks, closedLane } from '../sim/roadworks'
import { railway } from '../sim/railway'
import { signedRoadFor, overtakingRoads, ruralEntryRoad, parkingRoads, busRoad, laneChangeRoad, crossingRoad, departureRoad, schoolRoad, narrowRoad, junctionNetwork, roundaboutNetwork, twoLaneRoundabout, turnRoads } from '../content/road-scenarios'
import { junctions, lineZ } from '../sim/intersection'
import { junctionWinter } from '../content/winter-junction'
import { crossings } from '../sim/crossing'
import { nightRoad } from '../sim/night-road'
import { course, gateCones } from '../sim/practice'
import { roundabout, roundaboutMapLine } from '../sim/roundabout-road'
import { examCrosswalk, route, roadPose } from '../sim/exam-road'
import { depotOrigin, depotX } from '../sim/exam-route'

export type Point = Pick<Pose, 'x' | 'z'>
import { approachKerbs, approachPoint, approachWidth, kallioBlock, stopZone } from '../content/kallio-approach'
import { kallioSharedPaths, sharedPathWidth } from '../content/kallio-shared-paths'
import { kallioBusStops, stopSidewalkWidth } from '../content/kallio-bus-stops'
import { kallioRails } from '../content/kallio-tracks'
import { cityRoute } from '../content/city-drives'
import { routePlace } from '../content/city-route'
import { stationFinish, stationLane, stationLights, stationMap, stationPoint, stationRoad } from '../content/kamppi-station'
import { approachCrossingStripes, mappedCrossingStripes, kallioRoadsideSigns } from '../content/kallio-crossings'
import { kallioTurnBans, networkSegments, plannedRoadWidth, recordedKallioRoute, routePoint } from '../content/kallio-route-drive'

interface MapGeometry {
  points: Point[]
  kind: 'road' | 'pavement' | 'cycleway' | 'rail' | 'island' | 'mark' | 'obstacle' | 'route'
  width: number // Metres. A zero width denotes a filled polygon.
}
export type MapShape = MapGeometry | {kind:'speed-limit', points:[Point], width:0, limit:number}
  | {kind:'meeting-sign', points:[Point], width:0, code:'B3'|'B4'}
  | {kind:'junction-sign', points:[Point], width:0, code:'B1'|'B2'|'B5'|'B6'|'B7'|'C18'|'E1'|'E6'|'E7'|'E24'|'E25'|'E26'|'E27'|'E28'|'E29'}
const origin = { x: 0, z: 0, heading: 0 }
const point = (x: number, z: number) => ({ x, z })

// These shapes use the same world coordinates as the vehicle, collisions and replay frames.
export function debugNetwork(s: Session, version = 7) {
  const shapes: MapShape[] = []
  function shape(kind: MapGeometry['kind'], points: Point[], width = 0) { shapes.push({ kind, points, width }) }
  function rect(kind: MapGeometry['kind'], x: number, z: number, w: number, h: number, pose = origin) {
    shape(kind, [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) => bodyPoint(pose, x+i*w/2, z+j*h/2)))
  }
  function street(ground:RoadGround) {
    for (const strip of ground.surfaces) rect('road', 0, 0, strip.width, strip.length, strip)
    for (const strip of ground.pavements) rect('pavement', 0, 0, strip.width, strip.length, strip)
    for (const strip of ground.markings) rect('mark', 0, 0, strip.width, strip.length, strip)
  }
  function road(points: Point[], width: number) { shape('road', points, width) }
  function yard(steering: boolean, pose: Pose, entryKmh?: number, avoidance = false, shifting = false) {
    const track = practiceTrack(entryKmh, avoidance, shifting)
    rect('road', 0, 0, course.width, track.length, pose)
    for (const bay of shifting ? [course.shiftBay] : entryKmh !== undefined || avoidance ? track.marks : steering ? [course.steeringBay] : [course.stopBay, course.reverseBay]) {
      rect('mark', bay.x, bay.z, bay.width, bay.length, pose)
    }
    for (const [x,z] of steering ? gateCones : track.cones) rect('obstacle', x, z, 0.48, 0.48, pose)
  }
  if (s.world==='kallio') for (const path of kallioSharedPaths)
    shape('cycleway',path.points.map(([x,z])=>point(x,z)),sharedPathWidth)
  if (s.world==='kallio' && s.route) {
    const route=recordedKallioRoute(s)
    for (const seg of networkSegments) road([seg,point(seg.x+seg.dx*seg.length,seg.z+seg.dz*seg.length)],plannedRoadWidth)
    if (s.reserveTransitSpace) for (const rail of kallioRails) shape('rail',rail.map(([x,z])=>point(x,z)),0.08)
    if (s.reserveTransitSpace) for (const stop of kallioBusStops) {
      for (const path of stop.sidewalk) shape('pavement',path.map(([x,z])=>point(x,z)),stopSidewalkWidth)
      shapes.push({kind:'junction-sign',points:[point(stop.point[0],stop.point[1])],width:0,code:'E6'})
    }
    shape('route',[...route.segments,routePoint(route,route.length)],0.8)
    if (!s.legacyBay) for (const stripe of mappedCrossingStripes) rect('mark',0,0,stripe.width,stripe.length,stripe)
    if (route.through) for (const right of [0,plannedRoadWidth/2]) rect('mark',0,0,0.2,0.2,routePoint(route,route.bayStart,right))
    else shape('mark',Array.from({length:10},(_,i)=>routePoint(route,route.bayStart+i,plannedRoadWidth/4)),plannedRoadWidth/2)
    if (s.enforceTurnBans) for (const {x,z,code} of kallioTurnBans)
      shapes.push({kind:'junction-sign',points:[point(x,z)],width:0,code})
  } else if (s.world==='city-drive') {
    const route=cityRoute(s.scenarioId)
    for (const {half,points} of route.surfaces) road(points.map(([x,z])=>point(x,z)),half*2)
    shape('route',route.path.map(([x,z])=>point(x,z)),0.8)
    for (const {at} of route.lights) rect('mark',0,0,3,0.4,routePlace(route,at))
    rect('mark',0,0,3.2,0.2,routePlace(route,route.finish))
  } else if (s.world==='kamppi') {
    for (const seg of stationRoad) road([seg,stationPoint(seg.at+seg.length)],3.5+2*stationLane(seg.at+seg.length/2))
    for (const line of [stationMap.straight,stationMap.postikatu]) road(line.map(([x,z])=>point(x,z)),3.5)
    for (const {at} of stationLights) rect('mark',0,0,3.5+2*stationLane(at),0.4,stationPoint(at))
    rect('mark',0,0,3.5,0.2,stationPoint(stationFinish))
  } else if (s.world==='kallio') {
    for (const line of [...kallioBlock.streets,kallioBlock.centerline]) road(line.map(([x,z])=>point(x,z)),approachWidth)
    for (const strip of approachKerbs) rect('pavement',0,0,strip.width,strip.length,strip)
    for (const stripe of approachCrossingStripes) rect('mark',0,0,stripe.width,stripe.length,stripe)
    shape('mark',Array.from({length:stopZone.end-stopZone.start+1},(_,i)=>approachPoint(stopZone.start+i,approachWidth/4)),approachWidth/2)
  } else if (s.world === 'course' && s.cornerRun) {
    shape('road', cornerPavement)
    if (s.cornerRun.ruts) for (const rut of cornerRuts) shape('mark', [...rut.innerFloor, ...[...rut.outerFloor].reverse()])
    for (const mark of [...cornerEdges, cornerFinish]) rect('mark', 0, 0, mark.width, mark.length, mark)
  } else if (s.world === 'course' && (s.variant === 'reverseCorner' || s.turn)) {
    const track=s.turn ? threePointTrack : reverseTrack
    const bay=s.turn ? course.threePoint.bay : course.reverseCorner.bay
    rect('road', 0, 0, course.width, track.length)
    for (const mark of [...track.marks, bay]) rect('mark', mark.x, mark.z, mark.width, mark.length)
    for (const [x,z] of track.cones) rect('obstacle', x, z, 0.48, 0.48)
  } else if (s.world === 'course') {
    yard(s.drill === 'steering', origin, s.braking?.entryKmh, s.drill === 'avoidance', s.drill === 'shifting')
  } else if (s.world === 'night-road') {
    rect('road',0,0,nightRoad.map.halfWidth*2,720)
    shapes.push({kind:'speed-limit',points:[nightRoad.map.sign],width:0,limit:nightRoad.map.limit})
    for (const side of [-1,1]) rect('mark',side*(nightRoad.map.halfWidth-0.1),0,0.1,720)
  } else if (s.world === 'exam-road') {
    const end = depotOrigin - course.length / 2
    const spine = []
    for (let at = -80; at < end; at += 6) spine.push(roadPose(at))
    spine.push(roadPose(end))
    road(spine, 8.2)
    for (const at of route.stopLines) {
      road([roadPose(at + lineZ, -47), roadPose(at + lineZ, 47)], 8.2)
      shape('mark', [roadPose(at), roadPose(at, 4.1)], 0.4)
    }
    for (const at of route.crosswalks) {
      const pose = roadPose(at)
      for (const stripe of examCrosswalk.stripes) rect('mark', stripe.x, stripe.z, stripe.width, stripe.length, pose)
    }
    yard(false, roadPose(depotOrigin, depotX))
  } else if (s.world === 'street' || s.world === 'cycle-turn' || s.world === 'left-turn' || s.world === 'crossing' || s.world === 'departure') {
    const crossing = s.world === 'crossing' ? (crossings.scenarios[s.crossing].stoppedVan ? crossingRoad.screened : crossingRoad.open) : undefined
    const priority = s.world === 'street' && junctions[s.junction].control === 'priority-road'
    if (priority) for (const {code,x,z} of priorityRoad.signs) shapes.push({kind:'junction-sign',points:[{x,z}],width:0,code})
    const ground = s.world === 'departure' ? departureRoad : priority ? priorityRoad : crossing ?? junctionNetwork
    const winter = s.world === 'street' ? junctionWinter(s.junction) : undefined
    street(winter ? {...ground, markings:[]} : ground)
    if (s.world === 'street' && s.tram) {
      for (const offset of [-0.5,0.5]) rect('mark',(tramRoad.start+tramRoad.end)/2,tramRoad.z+offset,tramRoad.end-tramRoad.start,0.1)
      shapes.push({kind:'junction-sign',points:[{x:tramRoad.stopX+7.5,z:tramRoad.kerbZ+0.4}],width:0,code:'E7'})
    }
    if (winter) {
      const b = winter.bank
      rect('obstacle', b.x, b.z, b.width, b.length)
    }
    if (version >= 7 && (s.world === 'cycle-turn' || s.world === 'left-turn')) {
      const {solid,arrow} = turnRoads[s.world]
      rect('mark',0,0,solid.width,solid.length,solid)
      shape('mark',arrow)
    }
    if (s.world === 'cycle-turn') {
      const turn = turnRoads['cycle-turn']
      for (const strip of turn.paths) rect('cycleway', 0, 0, strip.width, strip.length, strip)
      for (const mark of turn.crossingMarks) rect('mark', 0, 0, mark.width, mark.length, mark)
      for (const polygon of approachMarkings('B5', turn.exitSide, 0)) {
        shape('mark', polygon.map(p => point(turn.yieldLineX + p.z, turn.center.z - p.x)))
      }
    }
    if (crossing) {
      for (const stripe of crossing.stripes) rect('mark', 0, 0, stripe.width, stripe.length, stripe)
      if (crossing.van) rect('obstacle', 0, 0, crossing.van.width, crossing.van.length, crossing.van)
    }
    const control = s.world === 'street' ? junctions[s.junction].control : s.world === 'left-turn' && s.signalOffsetSeconds !== undefined ? 'signals' : 'equal'
    const width = junctionNetwork.player.street.width/2
    const x = junctionNetwork.player.to.x
    if (!winter) for (const polygon of approachMarkings(control, width, lineZ)) {
      const approaches = control === 'signals' ? 4 : 1
      for (let arm = 0; arm < approaches; arm++) {
        const pose = { x, z:0, heading:arm * Math.PI / 2 }
        shape('mark', polygon.map(p => bodyPoint(pose, p.x, p.z)))
      }
    }
  } else if (s.world === 'roundabout') {
    const {map,network}=s.dual ? twoLaneRoundabout : {map:roundabout.map,network:roundaboutNetwork}
    street(network)
    for (const arm of network.arms) shape('road', arm.throat)
    for (const [kind, r] of [['road', map.outerRadius], ['island', map.islandRadius]] as const) {
      shape(kind, Array.from({length:80}, (_,i) => point(r*Math.sin(i*Math.PI/40), r*Math.cos(i*Math.PI/40))))
    }
    for (const arm of network.arms) for (const polygon of arm.paint) shape('mark', polygon)
    if(s.dual) shape('mark',Array.from({length:80},(_,i)=>point(twoLaneRoundabout.divider*Math.sin(i*Math.PI/40),twoLaneRoundabout.divider*Math.cos(i*Math.PI/40))))
    shape('route', roundaboutMapLine(s.scenarioId), 0.3)
    for (const {x,z,limit} of network.signs) shapes.push({kind:'speed-limit',points:[{x,z}],width:0,limit})
  } else if (s.world==='rural-tour') {
    const spine=[]
    const {pose:ruralPose,sections}=ruralRoad(s)
    for(let d=Math.floor(s.distance/12)*12-180;d<s.distance+185;d+=12) spine.push(ruralPose(d))
    road(spine,ruralTour.map.width)
    if(s.thaw) for(const patch of thawRoad.patches) shape('obstacle',thawOutline(patch))
    for(const section of sections) if(Math.abs(section.at-s.distance)<185) shapes.push({kind:'speed-limit',points:[ruralPose(section.at,5)],width:0,limit:section.limit})
  } else if (s.world === 'free-drive') {
    street(freeRoad)
    if (s.stop) for (const [lane,control] of freeStops) {
      const pose={...lane.to,heading:Math.atan2(lane.dx,-lane.dz)}
      rect('mark',lane.width/2,control.setback-0.2,lane.width-0.1,0.4,pose)
      shapes.push({kind:'junction-sign',code:'B6',points:[bodyPoint(pose,control.signX,control.setback)],width:0})
    }
    if (s.cyclist) {
      const {z,startX,endX,halfPath,marks,signs}=freeCycleCrossing
      if (s.cyclist.entry) {
        for (const {from,to} of unsignedPathEnds) rect('cycleway',(from+to)/2,z,to-from,2*halfPath)
      } else {
        rect('cycleway',(startX+endX)/2,z,endX-startX+5,2*halfPath)
        for (const mark of marks) rect('mark',mark.x,mark.z,mark.width,mark.length)
        for (const sign of signs) shapes.push({kind:'junction-sign',code:'B7',points:[sign],width:0})
      }
    }
    if (s.walker) for (const stripe of freeCrossingPaint.stripes) rect('mark',stripe.x,stripe.z,stripe.width,stripe.length)
    const signs=s.speedLimit===undefined ? freeRoad.signs : [...freeRoad.signs,...freeLimitSigns]
    for (const {x,z,limit} of signs) shapes.push({kind:'speed-limit',points:[{x,z}],width:0,limit})
  } else if (s.world === 'signposted') {
    const road=signedRoadFor(s)
    street(road)
    if (road.closure) rect('obstacle',0,0,road.closure.width,road.closure.length,road.closure)
  } else if (s.world === 'overtaking') {
    street(overtakingRoads.get(s.scenarioId)!)
  } else if (s.world === 'motorway') {
    for (const {x,z,limit} of [motorwayEntrySign(s.mainLimit),motorwayRampSign]) shapes.push({kind:'speed-limit',points:[{x,z}],width:0,limit})
    const display = motorwayBoardLimit(s)
    if (display !== null) {
      const {x,z} = winterMotorway.variableSign
      shapes.push({kind:'speed-limit',points:[{x,z}],width:0,limit:display})
    }
    for (const b of [...carriageway,opposingRoad]) shape('road',[{x:b.leftS,z:b.south},{x:b.rightS,z:b.south},{x:b.rightN,z:b.north},{x:b.leftN,z:b.north}])
  } else if (s.world === 'rural-entry') {
    street(ruralEntryRoad)
    for (const triangle of ruralEntryRoad.yieldPaint) shape('mark',triangle)
    shapes.push({kind:'junction-sign',code:'B5',points:[ruralEntryRoad.yieldSign],width:0})
    for (const {x,z,limit} of ruralEntryRoad.speedSigns) shapes.push({kind:'speed-limit',points:[{x,z}],width:0,limit})
  } else if (s.world === 'parking') {
    const ground = parkingRoads.get(s.scenarioId)!
    street(ground)
    for (const car of ground.parked) rect('obstacle',0,0,1.8,4.4,car)
  } else if(s.world==='shared-street') {
    const {map}=sharedStreet
    const north=s.sign==='E26'?map.exitZ:-125
    rect('road',0,(125+north)/2,map.halfWidth*2,125-north)
    if(s.sign==='E26'){
      rect('road',-19,map.exitZ,38,map.halfWidth*2)
      rect('road',0,(map.exitZ+map.yardEndZ)/2,map.gateHalfWidth*2,map.exitZ-map.yardEndZ)
    }
    for(const [code,z] of [[s.sign,map.entryZ],[endSign[s.sign],map.exitZ]] as const)
      shapes.push({kind:'junction-sign',code,points:[{x:map.halfWidth+.42,z}],width:0})
  } else if (s.world === 'roadworks') {
    const {map} = roadworks
    rect('road',0,0,map.halfWidth*2,300)
    rect('obstacle',closedLane.x,closedLane.z,closedLane.width,closedLane.length)
    for (const [z,limit] of [[map.limitZ,map.workLimit],[map.restoreZ,map.limit]]) {
      shapes.push({kind:'speed-limit',points:[{x:map.halfWidth+0.6,z}],width:0,limit})
    }
  } else if (s.world === 'railway') {
    rect('road',0,70,railway.map.halfWidth*2,340)
    for (const z of [-0.762,0.762]) shape('mark',[{x:-200,z},{x:200,z}],0.12)
  } else if (s.world === 'bus-stop') {
    street(busRoad)
  } else if (s.world === 'lane-change') {
    street(s.zipper ? laneChangeRoad.zipper : laneChangeRoad)
  } else if (s.world === 'school' || s.world === 'narrow-street') {
    const ground = s.world === 'school' ? schoolRoad : narrowRoad
    street(ground)
    for (const {x,z,limit} of ground.signs) shapes.push({kind:'speed-limit', points:[{x,z}], width:0, limit})
    if (s.world === 'narrow-street') {
      const signs = narrowRoad.meetings.get(s.scenarioId)
      if (signs) for (const {code,x,z} of [signs.player,signs.oncoming])
        shapes.push({kind:'meeting-sign',points:[{x,z}],width:0,code})
      for (const car of narrowRoad.parked) rect('obstacle', 0, 0, car.width, car.length, car)
    }
  }
  if (s.world==='kallio') for (const {x,z} of kallioRoadsideSigns(!!s.route))
    shapes.push({kind:'junction-sign',code:'E1',points:[{x,z}],width:0})
  return shapes
}
