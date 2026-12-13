import { HZ } from '../sim/vehicle'

// The simulation turns the front wheels up to 0.52 rad at full input on a 2.65 m wheelbase.
const fullLock = 0.52
const wheelbase = 2.65
// Lateral acceleration a held key aims for. Real cars hold far more, but a key has no
// feel, so the budget leaves room for a short tap without crossing the lane.
const lateralBudget = 4.5
const keyboardBuildRate = 3

/** Largest steering input, as a fraction of full lock, that keeps a held key within the lateral budget. */
export function steeringLimit(speed: number) {
  const v = Math.abs(speed)
  if (v < 1) return 1
  return Math.min(1, Math.atan(lateralBudget * wheelbase / (v * v)) / fullLock)
}

/** Equivalent delay of a linear ramp from centre to the current keyboard steering limit. */
export function keyboardSteeringDelay(speed:number) {
  return steeringLimit(speed) / (2 * keyboardBuildRate)
}

/**
 * Keyboard steering builds towards the speed-limited lock over about a third of a second
 * and returns to centre faster still, so a tap at road speed is a small correction.
 */
export function keyboardSteer(previous: number, direction: -1 | 0 | 1, speed: number) {
  const limit = steeringLimit(speed)
  const build = keyboardBuildRate / HZ, release = 8 / HZ
  const magnitude = Math.abs(previous)
  // Releasing or reversing the key first returns towards centre at the faster rate.
  if (direction === 0 || Math.sign(previous) === -direction) return Math.sign(previous) * Math.max(0, magnitude - release)
  // The limit tightens as speed rises; follow it down at the release rate.
  if (magnitude > limit) return direction * Math.max(limit, magnitude - release)
  return direction * Math.min(limit, magnitude + build)
}

/** Analog sticks keep their full range when slow and use a gentler curve at road speed. */
export function stickSteer(value: number, speed: number) {
  const limit = steeringLimit(speed)
  // Allow a little more than the keyboard budget since a stick can be held part-way.
  return value * Math.min(1, limit * 1.6)
}

/**
 * Holding the clutch-lift key raises the pedal slowly for the first fifth of a second,
 * then faster and faster. Short taps give fine control near the biting point; holding the
 * key down lets the clutch up quickly, which stalls the engine without enough gas.
 */
export function keyboardClutch(clutch: number, heldTicks: number) {
  const slowTicks = 12, fullRateTicks = 36
  const rate = heldTicks < slowTicks ? 0.6 : Math.min(2.4, 0.6 + (heldTicks - slowTicks) * 1.8 / (fullRateTicks - slowTicks))
  return Math.max(0, clutch - rate / HZ)
}
