import type { Session } from '../sim/replay'
import { HZ } from '../sim/vehicle'

type Pose = { tick: number, heading: number, speed: number, steering: number }

/**
 * How far the car turns less than its wheels ask for, 0 (full grip) to 1 (sliding).
 * The sim limits the turn rate at the grip limit, so comparing the geometric yaw rate
 * with the heading change between frames finds understeer without new sim state.
 */
export function slipBetween(previous: Pose | undefined, car: Pose) {
  if (!previous || car.tick <= previous.tick || car.tick - previous.tick > 6) return 0
  const speed = Math.abs(car.speed)
  if (speed < 3) return 0
  const wanted = Math.abs(car.speed * Math.tan(car.steering) / 2.65)
  if (wanted < 0.08) return 0
  let turned = car.heading - previous.heading
  turned = Math.atan2(Math.sin(turned), Math.cos(turned))
  const actual = Math.abs(turned) * HZ / (car.tick - previous.tick)
  const lost = (wanted - actual) / wanted
  return Math.max(0, Math.min(1, (lost - 0.08) / 0.5))
}

export function createSlipMeter() {
  let previous: Pose | undefined
  return (state: Session) => {
    const car = state.world === 'exam-road' && state.parking ? state.parking : state
    const pose = { tick: state.tick, heading: car.heading, speed: car.speed, steering: 'steering' in car ? car.steering : 0 }
    const slip = slipBetween(previous, pose)
    previous = pose
    return slip
  }
}
