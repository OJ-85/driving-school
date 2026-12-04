import { HZ, moveVehicle, type Input, type Vehicle } from './vehicle'

export interface ManualLaunch {
  clutch: number
  running: boolean
  launched: boolean
  stalls: number[]
}

export function startManual(): ManualLaunch {
  return { clutch: 0, running: true, launched: false, stalls: [] }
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
    undefined, 5, undefined, undefined, coupling)
  return { ...pose, gear, manual: { clutch, running, launched: last.launched || (driving && clutch <= 0.05 && pose.speed >= 0.7),
    stalls: stalled ? [...last.stalls, tick] : last.stalls } }
}
