import { describe, expect, it } from 'vitest'
import { keyboardSteer, steeringLimit, stickSteer } from '../src/controls/steering'
import { HZ, moveVehicle, type Vehicle } from '../src/sim/vehicle'

function tap(kmh: number, ticks: number) {
  let car: Vehicle = { x: 0, z: 0, heading: 0, speed: kmh / 3.6, gear: 'D', steering: 0, pedal: 0, brake: 0 }
  let steer = 0
  for (let tick = 0; tick < 2 * HZ; tick++) {
    steer = keyboardSteer(steer, tick < ticks ? 1 : 0, car.speed)
    car = moveVehicle(car, { gas: false, brake: false, look: 0, steer }, 7.2, 30, 7)
  }
  return car
}

describe('keyboard steering', () => {
  it('keeps full lock at parking speeds and limits it at road speed', () => {
    expect(steeringLimit(0)).toBe(1)
    expect(steeringLimit(3)).toBe(1)
    expect(steeringLimit(75 / 3.6)).toBeLessThan(0.1)
    expect(steeringLimit(30)).toBeLessThan(steeringLimit(20))
  })

  it('makes a 100 ms tap at 75 km/h a small correction rather than a lane change', () => {
    const car = tap(75, 6)
    // Full lock for the same tap drifted 7.4 m (two lanes) in these two seconds.
    expect(Math.abs(car.x)).toBeLessThan(1)
    expect(Math.abs(car.heading)).toBeLessThan(0.03)
  })

  it('still turns a tight junction corner at walking pace', () => {
    const car = tap(12, 3 * HZ)
    expect(car.heading).toBeGreaterThan(0.8)
  })

  it('returns to centre faster than it builds', () => {
    let steer = 0, built = 0, released = 0
    while (steer < 1) { steer = keyboardSteer(steer, 1, 0); built++ }
    while (steer > 0) { steer = keyboardSteer(steer, 0, 0); released++ }
    expect(released).toBeLessThan(built)
  })

  it('scales sticks with speed but keeps a full range when slow', () => {
    expect(stickSteer(1, 2)).toBe(1)
    expect(stickSteer(1, 25)).toBeLessThan(0.15)
  })
})
