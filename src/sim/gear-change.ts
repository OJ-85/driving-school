import type { Gear, Input } from './vehicle'

export type ForwardGear = 1 | 2 | 3
export const shiftSequence = [1, 2, 3, 2] as const
// Parameters of the practice car: wheel speed (m/s) at the stall and upper rev limits.
const ratios = {
  1: { stall:0.7, limit:5.8, pull:1 },
  2: { stall:1.6, limit:9.5, pull:0.82 },
  3: { stall:2.5, limit:14, pull:0.67 },
}

export interface GearChange {
  selected: ForwardGear
  thirdPeakSpeed: number
  rpm: number
  engagedAt: number[]
  rejected: { tick:number, reason:'clutch' | 'speed' } | null
}

export function startGearChange(): GearChange {
  return { selected:1, thirdPeakSpeed:0, rpm:850, engagedAt:[], rejected:null }
}

export function gearLimit(gear:ForwardGear) {
  return ratios[gear].limit
}

export function selectRatio(last: GearChange, gear: Gear, input: Input, clutch: number, speed: number, tick: number) {
  const request = input.manualGear ?? (input.selectGear === 'D' ? 1 : input.selectGear === 'N' ? 'N' : undefined)
  if (request === undefined) return { shift:last, gear }
  const reason = clutch < 0.95 ? 'clutch' : request !== 'N' && speed > gearLimit(request) ? 'speed' : null
  if (reason) return { shift:{...last, rejected:{tick, reason}}, gear } as const
  return { shift:{...last, selected:request === 'N' ? last.selected : request, rejected:null},
    gear:request === 'N' ? 'N' : 'D' } as const
}

export function gearPower(gear: ForwardGear, speed: number) {
  const { stall, limit, pull } = ratios[gear]
  const taper = Math.max(0, Math.min(1, (limit - speed) / 0.8))
  return { stall, pull:pull * taper }
}

export function shiftRpm(gear: ForwardGear, speed: number, pedal: number, coupling: number) {
  const free = 850 + 3100 * pedal
  const coupled = Math.max(650, 4000 * speed / ratios[gear].limit)
  return Math.round((free + (coupled - free) * coupling) / 10) * 10
}

export function recordEngagement(shift: GearChange, speed: number, tick: number) {
  const stage = shift.engagedAt.length
  if (stage === 3 && shift.selected === 3 && speed > shift.thirdPeakSpeed) return { ...shift, thirdPeakSpeed:speed }
  if (shift.selected !== shiftSequence[stage]) return shift
  const minSpeed = [0.7, 3.2, 5.5, 2][stage]
  if (speed < minSpeed || (stage === 3 && (speed > 6 || shift.thirdPeakSpeed - speed < 0.8))) return shift
  return { ...shift, thirdPeakSpeed:stage === 2 ? speed : shift.thirdPeakSpeed, engagedAt:[...shift.engagedAt, tick] }
}
