import { HZ, moveVehicle, type Input, type Vehicle } from './vehicle'

export interface HillStart {
  grade: number
  furthestUphillZ: number
  maxRollback: number
  rollbackTick: number | null
}

export interface ManualLaunch {
  hill?: HillStart
  clutch: number
  running: boolean
  launched: boolean
  stalls: number[]
}

export function startManual(grade: number, startZ: number): ManualLaunch {
  const hill: HillStart = { grade, furthestUphillZ: startZ, maxRollback: 0, rollbackTick: null }
  return { ...(grade > 0 && {hill}), clutch: 0, running: true, launched: false, stalls: [] }
}

// Pedal travel is normalized: 1 disconnects the engine, 0 couples it fully.
export function moveManual(previous: Vehicle, last: ManualLaunch, input: Input, tick: number) {
  const clutch = input.clutch === 'lift' ? Math.max(0, last.clutch - 0.6 / HZ) : input.clutch ?? last.clutch
  let gear = previous.gear
  if (clutch >= 0.95 && (input.selectGear === 'D' || input.selectGear === 'N')) gear = input.selectGear
  let running = last.running || (!!input.restart && clutch >= 0.95 && gear === 'N' && previous.speed === 0)
  const coupling = Math.max(0, Math.min(1, (0.8 - clutch) / 0.7))
  const stalled = running && gear === 'D' && coupling >= 0.95 && previous.speed < 0.7
  if (stalled) running = false
  const driving = running && gear === 'D' && coupling > 0
  const pose = moveVehicle({ ...previous, gear: driving ? 'D' : 'N' }, { ...input, selectGear: undefined },
    undefined, 5, undefined, undefined, {coupling, grade:last.hill?.grade ?? 0})
  let hill = last.hill
  if (hill) {
    const furthestUphillZ = Math.min(hill.furthestUphillZ, pose.z)
    const maxRollback = Math.max(hill.maxRollback, pose.z - furthestUphillZ)
    hill = { ...hill, furthestUphillZ, maxRollback, rollbackTick: hill.rollbackTick ?? (maxRollback >= 0.30 ? tick : null) }
  }
  return { ...pose, gear, manual: { ...(hill && {hill}), clutch, running, launched: last.launched || (driving && clutch <= 0.05 && pose.speed >= 0.7),
    stalls: stalled ? [...last.stalls, tick] : last.stalls } }
}
