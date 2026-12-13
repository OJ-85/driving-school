import type {DepartureState} from '../src/sim/departure'
import {neutral,type Input} from '../src/sim/vehicle'

export function mergeInput(s: DepartureState): Input {
  const desired = Math.max(-0.3, Math.min(0.3, (1.8 - s.x) * 0.24))
  const delta = desired - s.heading
  return { ...neutral, gas: true, steer: delta > 0.07 ? 1 : delta < -0.07 ? -1 : 0 }
}
