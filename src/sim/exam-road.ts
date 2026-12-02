import { crossingPaint } from '../content/crossing-road'
import { examFile } from '../content/exam-scenarios'
import { bodyPoint, type Pose } from './vehicle'

export const examCrosswalk = crossingPaint(-4.1, 4.1, 0, 3)
export const route = { ...examFile.map, finish: examFile.triggers.depotAt }

// Chainage is measured along the road centre. Each bend is a circular arc
// tangent to the straights on either side, so position and heading stay continuous.
function along(start: Pose, length: number, curvature: number): Pose {
  const heading = start.heading + length * curvature
  if (!curvature) return { ...bodyPoint(start, 0, -length), heading }
  return {
    x: start.x + (Math.cos(start.heading) - Math.cos(heading)) / curvature,
    z: start.z - (Math.sin(heading) - Math.sin(start.heading)) / curvature, heading,
  }
}
function alignment() {
  let at = 0
  let pose: Pose = { x: 0, z: 0, heading: 0 }
  const spans: { at: number, pose: Pose, curvature: number }[] = []
  function add(length: number, curvature: number) {
    spans.push({ at, pose, curvature })
    pose = along(pose, length, curvature)
    at += length
  }
  for (const bend of route.bends) {
    add(bend.at - at, 0)
    add(bend.length, bend.degrees * Math.PI / (180 * bend.length))
  }
  add(route.finish - at, 0)
  return spans
}
const spans = alignment()
export function roadPose(distance: number, lateral = 0): Pose {
  let index = spans.length - 1
  while (index && distance < spans[index].at) index--
  const span = spans[index]
  const center = along(span.pose, distance - span.at, span.curvature)
  return { ...bodyPoint(center, lateral, 0), heading: center.heading }
}
export function streetIndex(front: number) {
  let index = route.streets.length - 1
  while (index && front < route.streets[index].at) index--
  return index
}
