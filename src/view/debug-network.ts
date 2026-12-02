import type { Session } from '../sim/replay'
import { bodyPoint, type Pose } from '../sim/vehicle'
import { approachMarkings } from '../content/road-network'
import { crossingRoad, junctionNetwork, turnRoads } from '../content/road-scenarios'
import { junctions, lineZ } from '../sim/intersection'
import { crossings } from '../sim/crossing'
import { course, gateCones } from '../sim/practice'
import { roundabout, armWidth } from '../sim/roundabout-road'
import { narrowStreet } from '../sim/narrow-street'
import { departure } from '../sim/departure'
import { schoolZone } from '../sim/school-zone'
import { examCrosswalk, route, roadPose } from '../sim/exam-road'
import { depotOrigin, depotX } from '../sim/exam-route'

export type Point = Pick<Pose, 'x' | 'z'>
export interface MapShape {
  points: Point[]
  kind: 'road' | 'pavement' | 'cycleway' | 'island' | 'mark' | 'obstacle'
  width: number // Metres. A zero width denotes a filled polygon.
}
const origin = { x: 0, z: 0, heading: 0 }
const point = (x: number, z: number) => ({ x, z })

// These shapes use the same world coordinates as the vehicle, collisions and replay frames.
export function debugNetwork(s: Session) {
  const shapes: MapShape[] = []
  function shape(kind: MapShape['kind'], points: Point[], width = 0) { shapes.push({ kind, points, width }) }
  function rect(kind: MapShape['kind'], x: number, z: number, w: number, h: number, pose = origin) {
    shape(kind, [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) => bodyPoint(pose, x+i*w/2, z+j*h/2)))
  }
  function road(points: Point[], width: number) { shape('road', points, width) }
  function yard(steering: boolean, pose: Pose) {
    rect('road', 0, 0, course.width, course.length, pose)
    for (const bay of steering ? [course.steeringBay] : [course.stopBay, course.reverseBay]) {
      rect('mark', bay.x, bay.z, bay.width, bay.length, pose)
    }
    for (const [x,z] of steering ? gateCones : course.cones) rect('obstacle', x, z, 0.48, 0.48, pose)
  }
  if (s.world === 'course') {
    yard(s.drill === 'steering', origin)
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
  } else if (s.world === 'street' || s.world === 'cycle-turn' || s.world === 'left-turn' || s.world === 'crossing') {
    const crossing = s.world === 'crossing' ? (crossings.scenarios[s.crossing].stoppedVan ? crossingRoad.screened : crossingRoad.open) : undefined
    const ground = crossing ?? junctionNetwork
    for (const surface of ground.surfaces) rect('road', 0, 0, surface.width, surface.length, surface)
    for (const walk of ground.pavements) rect('pavement', 0, 0, walk.width, walk.length, walk)
    if (s.world === 'cycle-turn') {
      const turn = turnRoads['cycle-turn']
      for (const strip of turn.paths) rect('cycleway', 0, 0, strip.width, strip.length, strip)
      for (const mark of turn.crossingMarks) rect('mark', 0, 0, mark.width, mark.length, mark)
      for (const polygon of approachMarkings('B5', turn.exitSide, 0)) {
        shape('mark', polygon.map(p => point(turn.yieldLineX + p.z, turn.center.z - p.x)))
      }
    }
    for (const mark of ground.markings) rect('mark', 0, 0, mark.width, mark.length, mark)
    if (crossing) {
      for (const stripe of crossing.stripes) rect('mark', 0, 0, stripe.width, stripe.length, stripe)
      if (crossing.van) rect('obstacle', 0, 0, crossing.van.width, crossing.van.length, crossing.van)
    }
    const control = s.world === 'street' ? junctions[s.junction].control : 'equal'
    const width = junctionNetwork.player.street.width/2
    const x = junctionNetwork.player.to.x
    for (const polygon of approachMarkings(control, width, lineZ)) shape('mark', polygon.map(p => point(x+p.x, p.z)))
  } else if (s.world === 'roundabout') {
    for (let i = 0; i < 4; i++) {
      const arm = { ...origin, heading: i * Math.PI / 2 }
      const edges = [6,12,18,120]
      shape('road', [...edges.map(z => bodyPoint(arm, -armWidth(z), z)),
        ...edges.reverse().map(z => bodyPoint(arm, armWidth(z), z))])
    }
    for (const [kind, r] of [['road', roundabout.map.outerRadius], ['island', roundabout.map.islandRadius]] as const) {
      shape(kind, Array.from({length:80}, (_,i) => point(r*Math.sin(i*Math.PI/40), r*Math.cos(i*Math.PI/40))))
    }
  } else if (s.world === 'school' || s.world === 'narrow-street') {
    const edge = s.world === 'school' ? schoolZone.map.roadHalfWidth : narrowStreet.map.roadHalfWidth
    road([point(0,-100), point(0,100)], edge * 2)
    if (s.world === 'school') {
      for (const z of [schoolZone.map.entryZ, schoolZone.map.exitZ]) shape('mark', [point(0,z),point(edge,z)], 0.35)
    } else {
      for (const z of narrowStreet.map.parkedZ) rect('obstacle', narrowStreet.map.parkedX, z, 1.8, 4.4)
    }
  } else {
    road([point(0,-122.5),point(0,122.5)], 8.2)
    road([point(-122.5,0),point(122.5,0)], 8.2)
    if (s.world === 'departure') {
      const { roadEdge, outerEdge, nearZ, farZ } = departure.map.bay
      rect('road', (roadEdge+outerEdge)/2, (nearZ+farZ)/2, outerEdge-roadEdge, farZ-nearZ)
    }
  }
  return shapes
}
