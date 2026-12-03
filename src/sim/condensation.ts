import { HZ } from './vehicle'

// Integer units keep clearing and misting reversible on the 60 Hz replay clock.
export const fullMist = 18 * HZ
export interface Condensation { moisture: number, blower: boolean }
export function advanceCondensation(previous: Condensation, request?: boolean): Condensation {
  const blower = request ?? previous.blower
  const moisture = Math.max(0, Math.min(fullMist, previous.moisture + (blower ? -3 : 1)))
  return moisture === previous.moisture && blower === previous.blower ? previous : {moisture,blower}
}
export function viewObscured(glass: Condensation) {
  return glass.moisture > fullMist / 4
}
