import { course, reverseTrack } from '../content/course-scenarios'
import { fullLock, wheelbase, type Vehicle } from './vehicle'

const {radius, laneWidth} = course.reverseCorner

// The car crosses the first line along +z and leaves the bend along +x.
// Check the projection of the whole body across each opening, including yaw.
export function reverseGateProgress(passed:number, before:Vehicle, car:Vehicle) {
  const [entry, exit] = reverseTrack.marks
  const sin = Math.abs(Math.sin(car.heading)), cos = Math.abs(Math.cos(car.heading))
  const backing = car.speed < 0 && car.gear === 'R'
  if (passed === 0 && before.z < entry.z && car.z >= entry.z) {
    const fits = Math.abs(car.x - entry.x) + 0.9 * cos + 2.2 * sin <= laneWidth / 2
    return {passed: 1, missed: !backing || !fits}
  }
  if (passed === 1 && before.x < exit.x && car.x >= exit.x) {
    const fits = Math.abs(car.z - exit.z) + 0.9 * sin + 2.2 * cos <= laneWidth / 2
    return {passed: 2, missed: !backing || !fits}
  }
  // Stopping to check is fine. Driving forwards through the bend is not a reverse turn.
  return {passed, missed: passed === 1 && car.speed > 0}
}

export function alignedAfterCorner(car: Vehicle) {
  return -Math.sin(car.heading) > Math.cos(0.20)
}

// Aim for a quarter turn, allowing for the time the steering takes to return
// to centre after key release. This is a prompt only, never a steering input.
export function reverseCornerGuide(car: Vehicle): -1 | 0 | 1 {
  const speed = Math.max(0, -car.speed)
  const fullLockRadius = wheelbase / Math.tan(fullLock)
  // Start the prompt early enough to react and build up steering lock.
  const approach = car.z + speed * 0.52 < radius - fullLockRadius && car.x < -radius / 2
  const error = approach ? car.heading : car.heading + Math.PI / 2
  // Use speed rather than the changing wheel angle so the prompt stays
  // steady as a keyboard or controller springs back to neutral.
  const tolerance = 0.02 + Math.min(0.09, speed * 0.24 / fullLockRadius)
  return error > tolerance ? 1 : error < -tolerance ? -1 : 0
}
