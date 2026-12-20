import { junctionNetwork } from '../content/road-scenarios'
import { carHalfSize } from './collisions'
import type { Pose } from './vehicle'

// The last corner of the rotating car must clear the full width of the learner's path.
export function turnerCleared(car:Pose,playerX:number) {
  const halfSpan=carHalfSize.x*Math.abs(Math.cos(car.heading))+carHalfSize.y*Math.abs(Math.sin(car.heading))
  return car.x-halfSpan>playerX+carHalfSize.x
}

const incoming = junctionNetwork.incoming.get(junctionNetwork.through.to.id)!
const exits = junctionNetwork.outgoing.get(junctionNetwork.player.to.id)!
const east = Array.from(exits.values()).find(lane => lane.dx === 1)!

// Distance is measured from the tangent point where the car starts turning left.
export function turningCarPose(distance: number, radius: number) {
  const x = incoming.end.x, z = east.start.z - radius
  if (distance <= 0) return {x, z:z + distance, heading:Math.PI}
  const angle = distance / radius
  if (angle < Math.PI / 2) return {
    x:x + radius * (1 - Math.cos(angle)), z:z + radius * Math.sin(angle), heading:Math.PI - angle,
  }
  return {x:Math.min(east.end.x, x + radius + distance - radius * Math.PI / 2), z:east.start.z, heading:Math.PI / 2}
}

export function startTurningCar(config: {startZ:number, spread:number, speed:number, radius:number}, sample: number) {
  const distance = config.startZ - sample * config.spread - (east.start.z - config.radius)
  return {distance, radius:config.radius, speed:config.speed, ...turningCarPose(distance, config.radius), turnStartedAt:null as number | null}
}

export function advanceTurningCar(car: ReturnType<typeof startTurningCar>, tick: number, dt: number) {
  const distance = car.distance + car.speed * dt
  const pose = turningCarPose(distance, car.radius)
  return {...car, ...pose, distance, speed:pose.x >= east.end.x ? 0 : car.speed,
    turnStartedAt:car.turnStartedAt ?? (distance > 0 ? tick : null)}
}
